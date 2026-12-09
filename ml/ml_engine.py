"""Efficio ML engine: detect energy waste, explain why it happened, and price it.

Pipeline
  1. load_dataset    read CSV/XLSX, find the header row, map columns onto the data contract
  2. EnergyTwin      XGBoost model of what the building SHOULD use each hour (trained on clean hours)
  3. detectors       baseload drift (change point), weekend left-on (physics rule),
                     hourly episodes (robust z-score on twin residuals, grouped into events)
  4. classify        rule-based root-cause fingerprint + SHAP drivers for every event
  5. savings         kWh, m3, AZN, CO2 per finding and in total, plus annualised potential
  6. evaluate        score against ground-truth labels (synthetic data only)

CLI
  python ml_engine.py data/synthetic.csv --labels data/synthetic_labels.csv
  python ml_engine.py path/to/organisers_file.xlsx
"""
from __future__ import annotations

import argparse
import io
import json
import datetime
import re
import unicodedata
import warnings
from dataclasses import dataclass, field
from pathlib import Path

import numpy as np
import pandas as pd
import xgboost as xgb

import config as C


class XGBRegressor:
    """The few parts of xgboost.XGBRegressor this engine uses, on XGBoost's own training API.
    xgboost.XGBRegressor itself needs scikit-learn installed; this does not (smaller server)."""

    def __init__(self, n_estimators=100, max_depth=6, learning_rate=0.3, subsample=1.0, colsample_bytree=1.0,
                 min_child_weight=1, random_state=0, n_jobs=None):
        self.rounds = n_estimators
        self.params = {"objective": "reg:squarederror", "tree_method": "hist", "max_depth": max_depth,
                       "eta": learning_rate, "subsample": subsample, "colsample_bytree": colsample_bytree,
                       "min_child_weight": min_child_weight, "seed": random_state}
        if n_jobs:
            self.params["nthread"] = n_jobs
        self.booster = None

    def fit(self, X, y):
        self.booster = xgb.train(self.params, xgb.DMatrix(X, label=np.asarray(y, float)), num_boost_round=self.rounds)
        return self

    def predict(self, X):
        return self.booster.predict(xgb.DMatrix(X))

    def get_booster(self):
        return self.booster


class HuberRegressor:
    """Robust linear fit (Huber loss, ε = 1.35, with intercept), solved by iteratively reweighted least squares.
    Replaces scikit-learn's HuberRegressor so the server needs neither scikit-learn nor SciPy (~190 MB)."""

    def __init__(self, epsilon: float = 1.35, max_iter: int = 100):
        self.epsilon, self.max_iter = epsilon, max_iter

    def fit(self, X, y):
        X = np.asarray(X, float).reshape(len(y), -1)
        y = np.asarray(y, float)
        A = np.c_[np.ones(len(y)), X]
        beta = np.linalg.lstsq(A, y, rcond=None)[0]
        for _ in range(self.max_iter):
            r = y - A @ beta
            scale = 1.4826 * np.median(np.abs(r - np.median(r))) or (np.std(r) + 1e-12)
            u = np.abs(r) / (scale * self.epsilon)
            w = np.where(u <= 1, 1.0, 1.0 / np.maximum(u, 1e-12))
            sw = np.sqrt(w)
            new = np.linalg.lstsq(A * sw[:, None], y * sw, rcond=None)[0]
            if np.allclose(new, beta, rtol=1e-8, atol=1e-10):
                beta = new
                break
            beta = new
        self.intercept_, self.coef_ = beta[0], beta[1:]
        return self

    def predict(self, X):
        X = np.asarray(X, float).reshape(-1, len(self.coef_))
        return self.intercept_ + X @ self.coef_

warnings.filterwarnings("ignore", category=UserWarning)


# ═══════════════════════════════ 1. LOADING ═══════════════════════════════════
def _norm(s) -> str:
    """Lower-case, strip accents and Azerbaijani letters so 'İşçi sayı' matches 'isci sayi'."""
    s = str(s).replace("ə", "e").replace("Ə", "e").replace("ı", "i").replace("İ", "i")
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode() if not re.search("[а-яА-Я]", s) else s
    return re.sub(r"\s+", " ", s.casefold()).strip()


# Header keywords per field (AZ / EN / RU). Checked in this order; first match wins.
ALIASES = {
    "workday": ["is_workday", "workday", "day type", "gun tipi", "is / qeyri-is gunu", "qeyri-is gunu", "тип дня", "рабочий день"],
    "hour_type": ["is / qeyri-is saati", "saat tipi", "hour type", "тип часа"],
    "timestamp": ["timestamp", "datetime", "date time", "tarix", "date", "дата", "время"],
    "kwh": ["kwh", "kvt", "elektrik", "electric", "consumption", "serfiyyat", "istehlak", "квт", "электр"],
    "gas_m3": ["gas", "qaz", "m3", "m³", "газ"],
    "outdoor_temp_c": ["outdoor_temp", "temperature", "temperatur", "temp", "°c", "температ"],
    "occupancy": ["occupancy", "occupants", "people", "isci", "istifadeci", "insan", "adam", "персонал", "людей"],
}
HOUR_HEADERS = {"saat", "hour", "hh", "час", "time", "vaxt"}


def _match_columns(headers) -> dict:
    found, used = {}, set()
    for field_name, keys in ALIASES.items():
        for i, h in enumerate(headers):
            n = _norm(h)
            if i in used or not n or n == "nan":
                continue
            if field_name == "gas_m3" and any(k in n for k in ("kvt", "kwh", "квт")):
                continue
            if any(k in n for k in keys):
                found[field_name] = i
                used.add(i)
                break
    for i, h in enumerate(headers):
        if i not in used and _norm(h) in HOUR_HEADERS:
            found["hour"] = i
            break
    return found


def _read_raw(src, name: str) -> pd.DataFrame:
    if name.lower().endswith((".xlsx", ".xlsm", ".xls")):
        return pd.read_excel(src, header=None)
    data = src.read() if hasattr(src, "read") else Path(src).read_bytes()
    text = data.decode("utf-8-sig", errors="replace") if isinstance(data, bytes) else data
    sep = ";" if text.splitlines()[0].count(";") > text.splitlines()[0].count(",") else ","
    return pd.read_csv(io.StringIO(text), header=None, sep=sep, dtype=str)


def _to_bool_workday(s: pd.Series) -> pd.Series:
    def one(v):
        if isinstance(v, (bool, np.bool_)):
            return bool(v)
        n = _norm(v)
        if n in ("1", "true", "yes", "1.0"):
            return True
        if n in ("0", "false", "no", "0.0"):
            return False
        if any(k in n for k in ("qeyri", "non", "нерабоч", "bayram", "holiday", "weekend", "выходн")):
            return False
        if any(k in n for k in ("is gunu", "work", "рабоч")) or n.startswith("is"):
            return True
        return np.nan
    return s.map(one)


@dataclass
class LoadInfo:
    rows: int
    columns: dict
    header_row: int
    gaps_filled: int
    workday_source: str
    period: tuple
    meter_errors: int = 0


def _numeric_below(raw: pd.DataFrame, r: int, c: int, n: int = 48) -> bool:
    v = pd.to_numeric(raw.iloc[r + 1:r + 1 + n, c], errors="coerce")
    return len(v) > 0 and v.notna().mean() >= 0.5


_HH = re.compile(r"^\s*(\d{1,2})[:.]00(?::00)?\s*$")


def _wide_blocks(raw: pd.DataFrame) -> dict:
    """Side tables with dates across the top (as in the organisers' test files):
    - hourly: a label row ("Xarici temperatur (°C)" + dates) followed by rows "00:00" … "23:00"
    - daily: a "Tarix" row with dates, followed by rows "İş / qeyri-iş günü", … one value per date.
    Returns {field: Series indexed by timestamp (hourly) or by date (daily)}."""
    out = {}
    R, C = raw.shape
    for r in range(min(R, 400)):
        row = raw.iloc[r]
        for c in range(C - 14):
            lab = row.iloc[c]
            if not isinstance(lab, str) or not lab.strip():
                continue
            first = row.iloc[c + 1]
            if not (isinstance(first, (pd.Timestamp, datetime.datetime, datetime.date)) or (isinstance(first, str) and re.match(r"^\d{4}-\d{2}-\d{2}", first))):
                continue
            dates = pd.to_datetime(pd.Series(row.iloc[c + 1:].values), errors="coerce")
            if dates.notna().sum() < 14:
                continue
            ok = dates.notna().values
            dcols = [c + 1 + i for i in range(len(ok)) if ok[i]]
            dvals = dates[ok].dt.normalize().values
            nxt = raw.iloc[r + 1, c] if r + 1 < R else None
            if isinstance(nxt, str) and _HH.match(nxt):          # hourly block
                field = next((f for f, m in [(f, _match_columns([lab])) for f in ("outdoor_temp_c", "occupancy", "gas_m3", "workday", "hour_type")] if f in m), None)
                if not field or field in out:
                    continue
                parts = []
                for k in range(1, 25):
                    if r + k >= R:
                        break
                    h = raw.iloc[r + k, c]
                    mm = _HH.match(str(h)) if h is not None else None
                    if not mm:
                        break
                    vals = raw.iloc[r + k, dcols].values
                    parts.append(pd.Series(vals, index=pd.DatetimeIndex(dvals) + pd.Timedelta(hours=int(mm.group(1)))))
                if parts:
                    out[field] = pd.concat(parts).sort_index()
            else:                                                  # daily block: rows of variables under a date row
                for k in range(1, 12):
                    if r + k >= R:
                        break
                    l2 = raw.iloc[r + k, c]
                    if not isinstance(l2, str) or not l2.strip() or _HH.match(l2):
                        break
                    m = _match_columns([l2])
                    if "workday" in m and "workday_daily" not in out:
                        out["workday_daily"] = pd.Series(raw.iloc[r + k, dcols].values, index=pd.DatetimeIndex(dvals))
            break   # one block per row
    return out


def _merge_wide(df: pd.DataFrame, raw: pd.DataFrame, mapping: dict) -> None:
    need = [f for f in ("outdoor_temp_c", "occupancy") if f not in mapping]
    need_wd = "workday" not in mapping
    if not need and not need_wd:
        return
    try:
        W = _wide_blocks(raw)
    except Exception:          # a side table we do not understand never breaks the main one
        return
    for f in need:
        if f in W:
            s = pd.to_numeric(W[f], errors="coerce")
            s = s[~s.index.duplicated()]
            df[f] = df["timestamp"].map(s).values
    if need_wd:
        if "workday" in W:
            s = W["workday"]; s = s[~s.index.duplicated()]
            df["is_workday"] = _to_bool_workday(df["timestamp"].map(s))
        elif "workday_daily" in W:
            s = W["workday_daily"]; s = s[~s.index.duplicated()]
            df["is_workday"] = _to_bool_workday(df["timestamp"].dt.normalize().map(s))


def _clean_meter(df: pd.DataFrame) -> tuple[pd.DataFrame, int]:
    """Remove readings that are meter faults, not consumption: negative values, spikes far above the
    same hour of the week (e.g. a cumulative counter written as hourly), zeros in a running building,
    and a reading frozen for 4+ hours. Removed hours become gaps (short ones are interpolated later)."""
    d = df.sort_values("timestamp").reset_index(drop=True)
    k = d["kwh"].astype(float)
    how = d["timestamp"].dt.dayofweek * 24 + d["timestamp"].dt.hour
    ref = k.where(k > 0).groupby(how).transform("median")
    bad = (k < 0) | (k > 4 * ref.fillna(k.median()) + 1) | ((k == 0) & (ref > 5))
    run = (k.diff() != 0).cumsum()
    bad |= (k.groupby(run).transform("size") >= 4) & (k > 0)
    n = int(bad.sum())
    if n:
        d = d[~bad]
    return d, n



def load_dataset(src, name: str | None = None) -> tuple[pd.DataFrame, LoadInfo]:
    """Read any hourly file into the contract columns. `src` is a path or an uploaded file object."""
    name = name or getattr(src, "name", str(src))
    raw = _read_raw(src, name)
    # find the header row: the first row in the top 30 that maps at least a kWh column and a time column
    header_row, mapping = None, {}
    for r in range(min(30, len(raw))):
        m = _match_columns(raw.iloc[r].tolist())
        # a section title ("ENERJİ İSTEHLAKI MƏLUMATLARI") can match the words too: the real header row
        # is the one whose kWh column holds numbers right below it
        if "kwh" in m and ("timestamp" in m or "hour" in m) and _numeric_below(raw, r, m["kwh"]):
            header_row, mapping = r, m
            break
    if header_row is None:
        raise ValueError("Could not find a header row with a time column and an electricity (kWh) column.")
    body = raw.iloc[header_row + 1:].reset_index(drop=True)
    headers = raw.iloc[header_row].tolist()

    # timestamp: one datetime column, or a date column + an hour column
    ts = pd.to_datetime(body.iloc[:, mapping["timestamp"]], errors="coerce") if "timestamp" in mapping else None
    if "hour" in mapping:
        hour = body.iloc[:, mapping["hour"]].astype(str).str.extract(r"(\d{1,2})")[0].astype(float)
        ts = ts.dt.normalize() + pd.to_timedelta(hour, unit="h")
    df = pd.DataFrame({"timestamp": ts, "kwh": pd.to_numeric(body.iloc[:, mapping["kwh"]], errors="coerce")})
    for col in ("gas_m3", "outdoor_temp_c", "occupancy"):
        if col in mapping:
            df[col] = pd.to_numeric(body.iloc[:, mapping[col]], errors="coerce")
    if "workday" in mapping:
        df["is_workday"] = _to_bool_workday(body.iloc[:, mapping["workday"]])
    df = df.dropna(subset=["timestamp", "kwh"])
    # columns that are missing in the main table may sit in side tables with dates across (wide format)
    _merge_wide(df, raw, mapping)
    if len(df) < 24 * 14:
        raise ValueError(f"Only {len(df)} usable hourly rows; need at least 14 days.")

    # meter errors: they are not energy use, so they must not become "waste"
    df, bad = _clean_meter(df)

    # regular hourly index; fill short gaps (≤ 3 h) only
    wd = df.groupby("timestamp")["is_workday"].first() if "is_workday" in df else None
    df = df.drop(columns=["is_workday"], errors="ignore").groupby("timestamp").mean(numeric_only=True)
    if wd is not None:
        df = df.join(wd)
    full = pd.date_range(df.index.min().floor("h"), df.index.max().floor("h"), freq="h")
    missing = len(full) - len(df)
    df = df.reindex(full)
    num = [c for c in ("kwh", "gas_m3", "outdoor_temp_c", "occupancy") if c in df]
    df[num] = df[num].interpolate(limit=3, limit_area="inside")
    df = df.dropna(subset=["kwh"])
    df.index.name = "timestamp"
    df = df.reset_index()

    # workday flag: from the file, else from occupancy, else Monday-Friday
    day = df["timestamp"].dt.normalize()
    if "is_workday" in df and df["is_workday"].notna().mean() > 0.9:
        df["is_workday"] = df.groupby(day)["is_workday"].transform(lambda s: s.mode().iloc[0] if s.notna().any() else np.nan)
        df["is_workday"] = df["is_workday"].fillna(df["timestamp"].dt.dayofweek < 5).astype(bool)
        source = "file"
    elif "occupancy" in df:
        peak = df.groupby(day)["occupancy"].transform("max")
        df["is_workday"] = peak >= 0.3 * peak.quantile(0.95)
        source = "occupancy"
    else:
        df["is_workday"] = df["timestamp"].dt.dayofweek < 5
        source = "weekday"

    cols = {k: str(headers[v]) for k, v in mapping.items()}
    info = LoadInfo(len(df), cols, header_row, int(missing), source, (df["timestamp"].min(), df["timestamp"].max()), int(bad))
    return df, info


# ─────────────────────────── equipment (sub-meter) file ───────────────────────
# Role of each equipment group, recognised from its name (AZ / EN / RU).
EQUIP_ROLES = [
    ("server", ["server", "data center", "crac", "deqiq", "серверн"]),
    ("chiller", ["chiller", "ciller", "vrf", "soyut", "cooling", "чиллер", "охлажд"]),
    ("ahu", ["ahu", "vav", "ventil", "air handl", "вентил"]),
    ("heating", ["qazan", "boiler", "isitme", "nasos", "pump", "heating", "котел", "котёл", "отоплен", "насос"]),
    ("heaters", ["qizdirici", "rozetka", "heater", "plug", "socket", "обогрев", "розетк"]),
    ("lighting_it", ["isiq", "lift", " it ", "light", "elevator", "освещ", "лифт"]),
]
# Which equipment a root cause points at, most likely first.
CAUSE_EQUIPMENT = {
    "hvac_idle": ["ahu", "heating"], "equipment_left_on": ["heaters", "lighting_it"], "peak_heating": ["heaters"],
    "cooling_degradation": ["chiller"], "cooling_overload": ["chiller"], "heat_cool_clash": ["chiller", "heating"],
    "late_shutdown": ["ahu", "lighting_it"], "baseload_drift": ["lighting_it", "server", "heaters"],
    "weekend_left_on": ["ahu", "lighting_it", "heaters"], "unexplained": [],
}


def load_equipment(src, name: str | None = None) -> pd.DataFrame:
    """Annual consumption per equipment group: a small table with a name column and a kWh column."""
    name = name or getattr(src, "name", str(src))
    raw = _read_raw(src, name)
    best = None
    for c_name in range(raw.shape[1]):
        for c_val in range(raw.shape[1]):
            if c_name == c_val:
                continue
            names = raw.iloc[:, c_name].astype(str).str.strip()
            vals = pd.to_numeric(raw.iloc[:, c_val], errors="coerce")
            ok = vals.notna() & (vals > 0) & ~names.isin(["nan", "", "None"])
            ok &= pd.to_numeric(raw.iloc[:, c_name], errors="coerce").isna()
            if ok.sum() >= 2 and (best is None or vals[ok].sum() > best[2]):
                best = (c_name, c_val, vals[ok].sum())
    if best is None:
        raise ValueError("No equipment table (a name column and a kWh column) found.")
    c_name, c_val, _ = best
    t = pd.DataFrame({"name": raw.iloc[:, c_name].astype(str).str.strip(), "kwh": pd.to_numeric(raw.iloc[:, c_val], errors="coerce")})
    t = t[t["kwh"].notna() & (t["kwh"] > 0) & ~t["name"].isin(["nan", ""])]
    t = t[~t["name"].map(_norm).str.contains(r"^(?:cem|total|sum|итог|всего)", regex=True)]
    if len(t) < 2 or len(t) > 60:
        raise ValueError("No equipment table (a name column and a kWh column) found.")
    if len(t) > 2 and t["kwh"].max() >= 0.98 * t["kwh"].drop(t["kwh"].idxmax()).sum():   # a total row with another label
        t = t.drop(t["kwh"].idxmax())
    t["share"] = t["kwh"] / t["kwh"].sum()
    t["role"] = t["name"].map(lambda n: next((r for r, keys in EQUIP_ROLES if any(k in f" {_norm(n)} " for k in keys)), "other"))
    return t.reset_index(drop=True)


def attach_equipment(res: "Result", eq: pd.DataFrame) -> dict:
    """Link each finding to the equipment it most likely comes from and split the waste between groups
    in proportion to their annual use. Also checks that the sub-meters add up to the main meter."""
    eq = eq.copy()
    eq["waste_kwh"] = 0.0
    eq["waste_azn"] = 0.0
    labels = []
    for i, f in res.findings.iterrows():
        roles = CAUSE_EQUIPMENT.get(f["cause"], [])
        hit = eq[eq["role"].isin(roles)]
        if hit.empty:
            labels.append("")
            continue
        w = hit["kwh"] / hit["kwh"].sum()
        eq.loc[hit.index, "waste_kwh"] += f["waste_kwh"] * w
        eq.loc[hit.index, "waste_azn"] += f["waste_azn"] * w
        labels.append(" · ".join(hit["name"]))
    if len(res.findings):
        res.findings["equipment"] = labels
    period_share = res.summary["period_days"] / 365
    eq["waste_pct_of_group"] = eq["waste_kwh"] / (eq["kwh"] * max(period_share, 1e-9))
    total_hourly = res.summary["total_kwh"] * (365 / max(res.summary["period_days"], 1))
    check = float(eq["kwh"].sum() / max(total_hourly, 1))
    return {"groups": eq, "submeter_vs_main": check}


# ═══════════════════════════════ 2. ENERGY TWIN ═══════════════════════════════
def make_features(df: pd.DataFrame) -> pd.DataFrame:
    X = pd.DataFrame({"hour": df["timestamp"].dt.hour, "is_workday": df["is_workday"].astype(int)}, index=df.index)
    if "outdoor_temp_c" in df and df["outdoor_temp_c"].notna().any():
        t = df["outdoor_temp_c"].ffill().bfill()
        X["temp"] = t
        X["cooling_dh"] = np.maximum(t - 18, 0)      # cooling degree-hours
        X["heating_dh"] = np.maximum(14 - t, 0)      # heating degree-hours
        X["temp_72h"] = t.rolling(72, min_periods=1).mean()  # building thermal mass
    if "occupancy" in df and df["occupancy"].notna().any():
        X["occupancy"] = df["occupancy"].fillna(0)
    return X


class EnergyTwin:
    """XGBoost baseline: expected consumption given hour, calendar, weather and people."""

    def __init__(self, seed: int = 0):
        self.model = XGBRegressor(n_estimators=400, max_depth=5, learning_rate=0.05, subsample=0.9,
                                  colsample_bytree=0.9, min_child_weight=3, random_state=seed, n_jobs=2)

    def fit(self, X: pd.DataFrame, y: pd.Series, train_mask: np.ndarray):
        self.columns = list(X.columns)
        self.model.fit(X[train_mask], y[train_mask])
        return self

    def predict(self, X: pd.DataFrame) -> np.ndarray:
        return np.clip(self.model.predict(X[self.columns]), 0, None)


def out_of_fold(X, y, train_mask, day_codes, k=5, seed=0) -> np.ndarray:
    """Each day is predicted by a model that never saw that day, so the twin cannot
    memorise a waste event and then report it as 'expected'."""
    pred = np.zeros(len(X))
    fold = day_codes % k
    for f in range(k):
        m = EnergyTwin(seed).fit(X, y, train_mask & (fold != f))
        pred[fold == f] = m.predict(X[fold == f])
    return pred


def _quality(y, pred, mask) -> dict:
    """ASHRAE Guideline 14 style metrics on held-out clean hours."""
    a, p = np.asarray(y)[mask], np.asarray(pred)[mask]
    cv = float(np.sqrt(np.mean((a - p) ** 2)) / max(a.mean(), 1e-9) * 100)
    nmbe = float((a - p).sum() / max(a.sum(), 1e-9) * 100)
    return {"cv_rmse_pct": round(cv, 1), "nmbe_pct": round(nmbe, 1), "passes_ashrae": cv <= 30 and abs(nmbe) <= 10, "test_hours": int(mask.sum())}


# ─────────────────────────── tunable detection settings ──────────────────────
# Defaults below; ml/tuned.json (written by tune.py from the team's labels) overrides them.
DEFAULT_PARAMS = {
    "z_min": 3.5,        # an hour is abnormal when its excess is this many robust σ above normal for that hour type
    "rel_min": 0.08,     # ... and at least this share of the expected consumption
    "min_hours": 2,      # shortest episode kept
    "max_gap_h": 2,      # hours of normal use allowed inside one episode
    "weekend_k": 0.5,    # weekend excess must exceed this × normal night noise
    "merge_gap_h": 72,   # same-cause episodes closer than this are one finding
    "unexplained_min_z": 0,  # an "unexplained" finding is reported only if its mean excess is ≥ this many σ (0 = always)
    "min_kwh": 0,        # findings smaller than this many kWh are not reported (0 = no minimum)
}
TUNED_FILE = Path(__file__).with_name("tuned.json")


def load_params(path: Path = TUNED_FILE) -> dict:
    p = dict(DEFAULT_PARAMS)
    try:
        p.update({k: v for k, v in json.loads(path.read_text(encoding="utf-8")).get("params", {}).items() if k in p})
    except (FileNotFoundError, ValueError):
        pass
    return p


# ═══════════════════════════════ 3. DETECTORS ═════════════════════════════════
def off_hours_mask(df) -> np.ndarray:
    h = df["timestamp"].dt.hour
    return (~df["is_workday"] | (h < 6) | (h >= 22)).to_numpy()


def detect_baseload_drift(df: pd.DataFrame) -> tuple[dict | None, np.ndarray]:
    """Change point in off-hours load. Temperature and the trend are fitted TOGETHER, so a
    seasonal change (heating pumps off in May) is not mistaken for drift, and vice versa."""
    drift = np.zeros(len(df))
    off = off_hours_mask(df)
    day = df["timestamp"].dt.normalize()
    basis = pd.DataFrame({"kwh": df["kwh"]})
    if "outdoor_temp_c" in df:
        t = df["outdoor_temp_c"].ffill().bfill()
        for knot in (6, 10, 14, 18, 22, 26):          # piecewise-linear temperature response
            basis[f"t{knot}"] = np.maximum(t - knot, 0)
        basis["t"] = t
    daily = basis[off].groupby(day[off]).mean()
    n = len(daily)
    if n < 14:
        return None, drift
    ref_n = max(5, int(n * 0.3))
    y = daily.pop("kwh").to_numpy()
    T = np.c_[np.ones(n), daily.to_numpy()] if daily.shape[1] else np.ones((n, 1))
    d = np.arange(n, dtype=float)

    def lsq(A, inl):
        coef, *_ = np.linalg.lstsq(A[inl], y[inl], rcond=None)
        return coef, ((y[inl] - A[inl] @ coef) ** 2).sum()

    def fit(inl):
        best = None
        for k in range(max(3, ref_n // 2), n - 3):
            for shape in ("ramp", "step"):
                x = np.maximum(d - k, 0) if shape == "ramp" else (d >= k).astype(float)
                A = np.c_[T, x]
                coef, sse = lsq(A, inl)
                if coef[-1] > 0 and (best is None or sse < best[0]):
                    best = (sse, k, shape, coef, A @ coef)
        return best

    # robust: one-off spikes (an HVAC night, a party) are dropped before the trend is judged
    inl = np.ones(n, bool)
    for _ in range(4):
        best = fit(inl)
        if best is None:
            return None, drift
        r = y - best[4]
        sigma = 1.4826 * np.median(np.abs(r[inl] - np.median(r[inl]))) + 0.3
        new_inl = r < 3 * sigma
        if (new_inl == inl).all():
            break
        inl = new_inl
    sse1, best_k, shape, coef, _ = best
    _, sse0 = lsq(T, inl)
    f_stat = (sse0 - sse1) / max(sse1 / (inl.sum() - T.shape[1] - 1), 1e-9)
    x = np.maximum(d - best_k, 0) if shape == "ramp" else (d >= best_k).astype(float)
    b1 = coef[-1]
    per_day = np.clip(b1 * x, 0, None)[best_k:]
    if f_stat < 20 or per_day[-1] < max(3.0, 2 * sigma):
        return None, drift
    slope = b1 if shape == "ramp" else 0.0
    days_after = daily.index[best_k:]
    lookup = pd.Series(per_day, index=days_after)
    hit = off & day.isin(days_after).to_numpy()
    drift[hit] = lookup.reindex(day[hit]).to_numpy()
    finding = {"detector": "baseload_drift", "start": df.loc[hit, "timestamp"].min(), "end": df.loc[hit, "timestamp"].max(),
               "hours_mask": hit, "kwh": float(drift.sum()), "kw_avg": float(per_day.mean()), "kw_end": float(per_day[-1]),
               "trend_kw_per_day": float(slope), "evidence": f"Off-hours load {'climbed steadily' if shape == 'ramp' else 'jumped'} from {days_after[0]:%d %b} "
               f"and is now {per_day[-1]:.1f} kW above its early level (temperature-adjusted, F = {f_stat:.0f})"}
    return finding, drift


def detect_weekend_left_on(df: pd.DataFrame, exclude: np.ndarray, k: float = 0.5) -> tuple[dict | None, np.ndarray]:
    """Physics rule: an empty non-workday building should not draw more than a workday night
    at the same temperature. Recurring waste hides inside any learned baseline, so it is checked here."""
    waste = np.zeros(len(df))
    h = df["timestamp"].dt.hour
    ref_mask = (df["is_workday"] & ((h >= 22) | (h < 5))).to_numpy() & ~exclude
    nw = (~df["is_workday"]).to_numpy() & ~exclude
    if ref_mask.sum() < 48 or nw.sum() < 48:
        return None, waste
    if "outdoor_temp_c" in df:
        X = lambda m: np.c_[np.maximum(14 - df.loc[m, "outdoor_temp_c"], 0), np.maximum(df.loc[m, "outdoor_temp_c"] - 22, 0)]
        ref = HuberRegressor().fit(X(ref_mask), df.loc[ref_mask, "kwh"])
        expected = ref.predict(X(nw))
    else:
        expected = np.full(nw.sum(), df.loc[ref_mask, "kwh"].median())
    gap = df.loc[nw, "kwh"].to_numpy() - expected
    occ_ok = "occupancy" not in df or df.loc[nw, "occupancy"].mean() <= 1.5 * max(1, df.loc[ref_mask, "occupancy"].mean())
    noise = 1.4826 * np.median(np.abs(df.loc[ref_mask, "kwh"] - df.loc[ref_mask, "kwh"].median()))
    if gap.mean() < max(2.0, k * noise) or not occ_ok:
        return None, waste
    waste[nw] = np.clip(gap, 0, None)
    finding = {"detector": "weekend_left_on", "start": df.loc[nw, "timestamp"].min(), "end": df.loc[nw, "timestamp"].max(),
               "hours_mask": nw, "kwh": float(waste.sum()), "kw_avg": float(gap.mean()),
               "evidence": f"Non-workdays draw {gap.mean():+.1f} kW more than workday nights at the same temperature, "
               f"with no more people inside"}
    return finding, waste


def detect_episodes(df: pd.DataFrame, resid: np.ndarray, expected: np.ndarray, train: np.ndarray,
                    z_min: float = 3.5, rel_min: float = 0.08, min_hours: int = 2, max_gap_h: int = 2) -> list[dict]:
    """Hours whose residual is far above normal noise for that hour type, grouped into events."""
    key = df["is_workday"].astype(int).to_numpy() * 100 + df["timestamp"].dt.hour.to_numpy()
    sig = pd.Series(resid[train]).groupby(key[train]).apply(lambda r: 1.4826 * np.median(np.abs(r - np.median(r))))
    sigma = pd.Series(key).map(sig).fillna(sig.median()).to_numpy()
    sigma = np.maximum(sigma, np.maximum(0.02 * expected, 1.0))
    z = resid / sigma
    flag = (z > z_min) & (resid > rel_min * np.maximum(expected, 1))
    events, cur = [], None
    for i in np.flatnonzero(flag):
        if cur and i - cur[-1] <= max_gap_h:  # allow short normal gaps inside an event
            cur.append(i)
        else:
            if cur:
                events.append(cur)
            cur = [i]
    if cur:
        events.append(cur)
    out = []
    for idx in events:
        idx = np.array(idx)
        kwh = float(np.clip(resid[idx], 0, None).sum())
        if len(idx) < min_hours:              # single-hour blips are start-up/shut-down noise
            continue
        mask = np.zeros(len(df), bool)
        mask[idx] = True
        out.append({"detector": "episode", "start": df["timestamp"].iloc[idx[0]], "end": df["timestamp"].iloc[idx[-1]],
                    "hours_mask": mask, "kwh": kwh, "kw_avg": kwh / len(idx), "z_mean": float(z[idx].mean())})
    return out


# ═══════════════════════════════ 4. ROOT CAUSE ════════════════════════════════
CAUSES = {
    "hvac_idle": dict(title="HVAC running in an empty building", owner="BMS operator", effectiveness=0.95,
                      action="Reset the BMS schedule override; alarm when air handlers run with fewer than 20 people inside."),
    "equipment_left_on": dict(title="Equipment left on out of hours", owner="Facilities", effectiveness=0.8,
                              action="Shutdown checklist at the end of the day; smart plugs on non-critical loads."),
    "peak_heating": dict(title="Electric heaters at peak hours on cold days", owner="Facilities", effectiveness=0.7,
                         action="Fix comfort at the boiler/AHU instead; ban portable heaters; peak-hour alert."),
    "cooling_degradation": dict(title="Cooling efficiency falling (chiller fouling or refrigerant loss)", owner="Chief engineer", effectiveness=0.8,
                                action="Clean condenser coils, check refrigerant charge, log chiller kW per kW of cooling."),
    "cooling_overload": dict(title="Cooling working harder than the weather explains", owner="HVAC operator", effectiveness=0.6,
                             action="Check setpoints (24-26 °C in summer), blinds, doors and windows left open."),
    "heat_cool_clash": dict(title="Heating and cooling running at the same time", owner="HVAC operator", effectiveness=0.85,
                            action="Set a dead band between heating and cooling; one season switch for the whole building."),
    "late_shutdown": dict(title="Systems shut down late after people leave", owner="BMS operator", effectiveness=0.9,
                          action="Switch HVAC off by occupancy, not by a fixed timer."),
    "baseload_drift": dict(title="Off-hours base load creeping up", owner="Facilities", effectiveness=0.8,
                           action="Find what was added or no longer switched off at night; walk-round after 22:00."),
    "weekend_left_on": dict(title="Equipment not switched off for the weekend", owner="BMS operator", effectiveness=0.85,
                            action="Friday shutdown procedure; weekend setback schedule in the BMS."),
    "unexplained": dict(title="Unexplained excess, needs inspection", owner="Chief engineer", effectiveness=0.0,
                        action="Inspect on site before acting; check the meter and recent changes."),
}


def classify(ev: dict, df: pd.DataFrame, gas_resid: np.ndarray | None, gas_sigma: float, t_q: tuple) -> tuple[str, str, str]:
    """Deterministic fingerprint rules. Returns (cause, confidence, evidence)."""
    if ev["detector"] in ("baseload_drift", "weekend_left_on"):
        return ev["detector"], "high", ev["evidence"]
    m = ev["hours_mask"]
    sub = df[m]
    h = sub["timestamp"].dt.hour
    work_hours = (sub["is_workday"] & (h >= C.WORK_START_HOUR) & (h < C.WORK_END_HOUR)).mean()
    evening = (sub["is_workday"] & (h >= C.WORK_END_HOUR) & (h < 22)).mean()
    peak_window = h.between(10, 15).mean()
    temp = df.loc[df["timestamp"].dt.normalize().isin(sub["timestamp"].dt.normalize()), "outdoor_temp_c"].mean() if "outdoor_temp_c" in sub else np.nan
    staff = df.loc[df["is_workday"], "occupancy"].quantile(0.9) if "occupancy" in df else np.nan
    occ_ratio = sub["occupancy"].mean() / staff if "occupancy" in sub and staff > 0 else np.nan
    gas_z = (gas_resid[m].mean() / gas_sigma) if gas_resid is not None and gas_sigma > 0 else 0.0
    days = sub["timestamp"].dt.normalize().nunique()
    daily = pd.Series(np.asarray(ev.get("resid_vals", np.zeros(m.sum())))).groupby(sub["timestamp"].dt.normalize().to_numpy()).sum()
    growth = (np.polyfit(np.arange(len(daily)), daily.to_numpy(), 1)[0] * (len(daily) - 1) / max(daily.iloc[0], 1)) if len(daily) >= 4 else 0.0
    t_lo, t_hi = t_q
    base = f"{len(sub)} h over {days} day(s), +{ev['kw_avg']:.0f} kW on average"
    base += f", {temp:.1f} °C" if not np.isnan(temp) else ""
    base += f", {occ_ratio:.0%} of normal occupancy" if not np.isnan(occ_ratio) else ""

    if work_hours < 0.3 and evening < 0.5:
        if (np.isnan(occ_ratio) or occ_ratio < 0.05) and (gas_z > 2 or ev["kw_avg"] > 30):
            return "hvac_idle", "high" if gas_z > 2 else "medium", base + (f"; gas also {gas_z:.1f}σ above normal" if gas_z > 2 else "")
        return "equipment_left_on", "medium", base
    if evening >= 0.5:
        return "late_shutdown", "medium", base
    if not np.isnan(temp):
        if temp >= max(22, t_hi):
            return ("cooling_degradation", "high", base + f"; excess grew {growth:+.0%} across the episode") if growth > 0.3 \
                else ("cooling_overload", "medium", base)
        if temp <= t_lo and peak_window >= 0.6 and gas_z < 1.5:
            return "peak_heating", "high" if days <= 5 else "medium", base + "; electricity only, gas normal, concentrated at 10:00-15:00"
        if 10 <= temp <= 18:
            return "heat_cool_clash", "medium", base
    return "unexplained", "low", base


def shap_drivers(model: XGBRegressor, X: pd.DataFrame, findings: list[dict], top: int = 3) -> None:
    """Explain each event with SHAP on a model of the RESIDUAL (what drives the excess, not normal use)."""
    # XGBoost's built-in TreeSHAP: the same values as shap.TreeExplainer, without the shap/scikit-learn packages
    sv = model.get_booster().predict(xgb.DMatrix(X), pred_contribs=True)[:, :-1]   # last column = bias
    names = {"hour": "hour of day", "is_workday": "workday", "temp": "outdoor temperature", "cooling_dh": "cooling demand",
             "heating_dh": "heating demand", "temp_72h": "3-day temperature", "occupancy": "people inside"}
    for f in findings:
        contrib = pd.Series(sv[f["hours_mask"]].mean(0), index=X.columns).sort_values(ascending=False)
        f["drivers"] = ", ".join(f"{names.get(k, k)} ({v:+.0f} kWh/h)" for k, v in contrib.head(top).items() if v > 0) or "—"


# ═══════════════════════════════ 5. SAVINGS ═══════════════════════════════════
@dataclass
class Prices:
    elec_azn_per_kwh: float = C.ELECTRICITY_AZN_PER_KWH
    gas_azn_per_m3: float = C.GAS_AZN_PER_M3
    elec_kg_co2_per_kwh: float = C.GRID_KG_CO2_PER_KWH
    gas_kg_co2_per_m3: float = C.GAS_KG_CO2_PER_M3


def savings(findings: pd.DataFrame, prices: Prices, period_days: float) -> dict:
    """Totals for the analysed period, the preventable share, and a simple annualisation."""
    if findings.empty:
        return dict(waste_kwh=0, waste_m3=0, waste_azn=0, waste_co2_t=0, potential_azn=0, potential_kwh=0, potential_m3=0,
                    annual_potential_azn=0, annual_potential_co2_t=0, period_days=period_days)
    pot_kwh = (findings["waste_kwh"] * findings["effectiveness"]).sum()
    pot_m3 = (findings["waste_m3"] * findings["effectiveness"]).sum()
    pot_azn = pot_kwh * prices.elec_azn_per_kwh + pot_m3 * prices.gas_azn_per_m3
    pot_co2 = pot_kwh * prices.elec_kg_co2_per_kwh + pot_m3 * prices.gas_kg_co2_per_m3
    k = 365 / max(period_days, 1)
    return dict(waste_kwh=float(findings["waste_kwh"].sum()), waste_m3=float(findings["waste_m3"].sum()),
                waste_azn=float(findings["waste_azn"].sum()), waste_co2_t=float(findings["co2_kg"].sum() / 1000),
                potential_kwh=float(pot_kwh), potential_m3=float(pot_m3), potential_azn=float(pot_azn),
                annual_potential_azn=float(pot_azn * k), annual_potential_co2_t=float(pot_co2 * k / 1000), period_days=period_days)


# ═══════════════════════════════ 6. PIPELINE ══════════════════════════════════
@dataclass
class Result:
    data: pd.DataFrame          # hourly: actual, expected, waste per hour, finding id
    findings: pd.DataFrame      # one row per finding
    summary: dict               # savings totals
    quality: dict               # baseline accuracy on held-out clean hours
    info: LoadInfo | None = None
    gas_quality: dict = field(default_factory=dict)
    params: dict = field(default_factory=dict)  # detection settings used


@dataclass
class Prepared:
    """Everything the slow part (the XGBoost twin) produces. Detection settings are applied afterwards,
    so tune.py can try many settings without refitting the model."""
    df: pd.DataFrame
    X: pd.DataFrame
    y: pd.Series
    day: pd.Series
    seed: int
    drift_f: dict | None
    drift_kwh: np.ndarray
    drift_hours: np.ndarray
    clean: np.ndarray
    expected: np.ndarray
    resid: np.ndarray
    quality: dict
    gas_resid: np.ndarray | None
    gas_sigma: float
    gas_quality: dict
    gas_exp: np.ndarray | None


def prepare(df: pd.DataFrame, seed: int = 0) -> Prepared:
    df = df.reset_index(drop=True).copy()
    X = make_features(df)
    y = df["kwh"]
    day = df["timestamp"].dt.normalize()
    day_codes = pd.factorize(day)[0]
    rng = np.random.default_rng(seed)
    day_codes = rng.permutation(day_codes.max() + 1)[day_codes]   # shuffle days across folds

    # (a) drift first: it is a slow trend, so the twin must not learn from the drifted off-hours
    drift_f, drift_kwh = detect_baseload_drift(df)
    drift_hours = drift_f["hours_mask"] if drift_f else np.zeros(len(df), bool)

    # (b) two-pass twin with out-of-fold predictions: pass 1 finds suspicious hours, pass 2 learns from clean hours only
    train = ~drift_hours
    p1 = out_of_fold(X, y, train, day_codes, seed=seed)
    r1 = y.to_numpy() - p1
    mad = 1.4826 * np.median(np.abs(r1[train] - np.median(r1[train])))
    suspicious = r1 > np.maximum(3 * mad, 0.1 * np.maximum(p1, 1))
    suspicious = pd.Series(suspicious).rolling(3, center=True, min_periods=1).max().astype(bool).to_numpy()
    clean = train & ~suspicious
    expected = out_of_fold(X, y, clean, day_codes, seed=seed)
    quality = _quality(y, expected, clean)                      # every prediction is out-of-sample
    resid = y.to_numpy() - expected - drift_kwh                 # drift already claimed by its own finding

    gas_resid, gas_sigma, gas_quality, gas_exp = None, 0.0, {}, None
    if "gas_m3" in df and df["gas_m3"].notna().mean() > 0.9:
        g = df["gas_m3"].fillna(0)
        gas_exp = out_of_fold(X, g, clean, day_codes, seed=seed)
        gas_quality = _quality(g, gas_exp, clean)
        gas_resid = g.to_numpy() - gas_exp
        gas_sigma = 1.4826 * np.median(np.abs(gas_resid[clean] - np.median(gas_resid[clean])))

    return Prepared(df, X, y, day, seed, drift_f, drift_kwh, drift_hours, clean, expected, resid, quality,
                    gas_resid, gas_sigma, gas_quality, gas_exp)


def detect(P: Prepared, prices: Prices | None = None, info: LoadInfo | None = None, params: dict | None = None,
           explain: bool = True) -> Result:
    """Apply the detection settings to a prepared twin. explain=False skips SHAP (used while tuning)."""
    prices = prices or Prices()
    prm = {**load_params(), **(params or {})}
    df, X, y, day, seed = P.df, P.X, P.y, P.day, P.seed
    drift_f, drift_kwh, drift_hours, clean = P.drift_f, P.drift_kwh, P.drift_hours, P.clean
    expected, resid, quality = P.expected, P.resid, P.quality
    gas_resid, gas_sigma, gas_quality, gas_exp = P.gas_resid, P.gas_sigma, P.gas_quality, P.gas_exp
    if drift_f:                                   # detection may mutate findings: work on a copy
        drift_f = dict(drift_f)

    # (c) detectors
    episodes = detect_episodes(df, resid, expected, clean, prm["z_min"], prm["rel_min"], int(prm["min_hours"]), int(prm["max_gap_h"]))
    claimed = np.zeros(len(df), bool)
    for e in episodes:
        claimed |= e["hours_mask"]
    weekend_f, weekend_kwh = detect_weekend_left_on(df, claimed | drift_hours, prm["weekend_k"])
    raw = ([drift_f] if drift_f else []) + ([weekend_f] if weekend_f else []) + episodes

    # (d) classify, merge consecutive same-cause work-hour episodes (e.g. a 3-week chiller problem)
    temps = df.groupby(day)["outdoor_temp_c"].mean() if "outdoor_temp_c" in df else pd.Series([np.nan])
    t_q = (temps.quantile(0.25), temps.quantile(0.75))
    for e in raw:
        e["resid_vals"] = np.clip(resid[e["hours_mask"]], 0, None)
        e["cause"], e["confidence"], e["evidence"] = classify(e, df, gas_resid, gas_sigma, t_q)
    raw.sort(key=lambda e: e["start"])
    merged = []
    for e in raw:
        p = merged[-1] if merged else None
        mergeable = e["detector"] == "episode" and p is not None and p["detector"] == "episode" and p["cause"] == e["cause"] \
            and e["cause"] not in ("hvac_idle", "equipment_left_on") and (e["start"] - p["end"]) <= pd.Timedelta(hours=prm["merge_gap_h"])
        if mergeable:
            p["hours_mask"] = p["hours_mask"] | e["hours_mask"]
            p["end"], p["kwh"] = e["end"], p["kwh"] + e["kwh"]
            p["kw_avg"] = p["kwh"] / p["hours_mask"].sum()
            p["z_mean"] = max(p.get("z_mean", 0), e.get("z_mean", 0))
            p["resid_vals"] = np.clip(resid[p["hours_mask"]], 0, None)
            p["cause"], p["confidence"], p["evidence"] = classify(p, df, gas_resid, gas_sigma, t_q)
        else:
            merged.append(e)

    # team feedback levers (tune.py): drop weak "unexplained" findings and very small ones
    merged = [e for e in merged
              if not (e["cause"] == "unexplained" and e.get("z_mean", np.inf) < prm["unexplained_min_z"])
              and e["kwh"] >= prm["min_kwh"]]

    # (e) energy per finding: electricity from its own detector, gas only where gas is clearly abnormal
    hourly_waste = np.zeros(len(df))
    hourly_gas = np.zeros(len(df))
    finding_id = np.array([""] * len(df), dtype=object)
    rows = []
    for i, e in enumerate(sorted(merged, key=lambda e: -e["kwh"]), 1):
        fid = f"F{i:02d}"
        m = e["hours_mask"]
        if e["detector"] == "baseload_drift":
            kwh_h = drift_kwh * m
        elif e["detector"] == "weekend_left_on":
            kwh_h = weekend_kwh * m
        else:
            kwh_h = np.clip(resid, 0, None) * m
        m3_h = np.zeros(len(df))
        gas_causes = ("hvac_idle", "heat_cool_clash", "late_shutdown", "weekend_left_on", "unexplained")
        if gas_resid is not None and e["cause"] in gas_causes and gas_resid[m].mean() > max(2 * gas_sigma, 0.15 * gas_exp[m].mean()):
            m3_h = np.clip(gas_resid, 0, None) * m
        hourly_waste += kwh_h
        hourly_gas += m3_h
        finding_id[m & (finding_id == "")] = fid
        cz = CAUSES[e["cause"]]
        kwh, m3 = float(kwh_h.sum()), float(m3_h.sum())
        rows.append({"id": fid, "cause": e["cause"], "title": cz["title"], "start": e["start"], "end": e["end"],
                     "hours": int(m.sum()), "days": int(df.loc[m, "timestamp"].dt.normalize().nunique()),
                     "waste_kwh": kwh, "waste_m3": m3,
                     "waste_azn": kwh * prices.elec_azn_per_kwh + m3 * prices.gas_azn_per_m3,
                     "co2_kg": kwh * prices.elec_kg_co2_per_kwh + m3 * prices.gas_kg_co2_per_m3,
                     "confidence": e["confidence"], "owner": cz["owner"], "action": cz["action"],
                     "effectiveness": cz["effectiveness"], "evidence": e["evidence"], "hours_mask": m})

    # (f) SHAP: a small XGBoost model of the residual explains which conditions drive each finding
    if rows and explain:
        rmodel = XGBRegressor(n_estimators=200, max_depth=4, learning_rate=0.05, random_state=seed, n_jobs=2)
        rmodel.fit(X, y.to_numpy() - expected)
        shap_drivers(rmodel, X, rows)

    findings = pd.DataFrame(rows)
    if not findings.empty:
        findings["potential_azn"] = findings["waste_azn"] * findings["effectiveness"]
    out = df.copy()
    out["expected_kwh"] = expected + 0.0
    out["baseline_kwh"] = y.to_numpy() - hourly_waste          # what the building would have used without waste
    out["waste_kwh"] = hourly_waste
    out["finding"] = finding_id
    if gas_exp is not None:
        out["expected_m3"] = gas_exp
        out["waste_m3"] = hourly_gas
    period_days = (df["timestamp"].max() - df["timestamp"].min()).total_seconds() / 86400 + 1 / 24
    summ = savings(findings, prices, period_days)
    summ["total_kwh"] = float(y.sum())
    summ["total_m3"] = float(df["gas_m3"].sum()) if "gas_m3" in df else 0.0
    return Result(out, findings, summ, quality, info, gas_quality, prm)


def analyze(df: pd.DataFrame, prices: Prices | None = None, info: LoadInfo | None = None, seed: int = 0,
            params: dict | None = None) -> Result:
    return detect(prepare(df, seed), prices, info, params)


# ═══════════════════════════════ 7. EVALUATION ════════════════════════════════
def evaluate(res: Result, labels: pd.DataFrame) -> dict:
    """Compare detected waste hours and kWh with the generator's ground truth."""
    lab = labels.copy()
    lab["timestamp"] = pd.to_datetime(lab["timestamp"])
    d = res.data.merge(lab, on="timestamp", how="inner", suffixes=("", "_true"))
    truth = d["label"] != "normal"
    pred = d["finding"] != ""
    tp = (truth & pred).sum()
    per_type = {t: float(((d["label"] == t) & pred).sum() / max((d["label"] == t).sum(), 1)) for t in sorted(d.loc[truth, "label"].unique())}
    return {"hour_precision": float(tp / max(pred.sum(), 1)), "hour_recall": float(tp / max(truth.sum(), 1)),
            "recall_by_type": per_type, "true_waste_kwh": float(d["waste_kwh_true"].sum()),
            "detected_waste_kwh": float(d["waste_kwh"].sum()), "kwh_ratio": float(d["waste_kwh"].sum() / max(d["waste_kwh_true"].sum(), 1))}


# ═══════════════════════════════ CLI ══════════════════════════════════════════
def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("file", help="hourly CSV or XLSX")
    ap.add_argument("--labels", help="ground-truth labels CSV from generate_data.py (optional)")
    ap.add_argument("--out", default="data/findings.csv", help="where to write the findings table")
    args = ap.parse_args()

    df, info = load_dataset(args.file)
    print(f"Loaded {info.rows:,} hourly rows ({info.period[0]:%Y-%m-%d} to {info.period[1]:%Y-%m-%d}); "
          f"header on row {info.header_row + 1}; workday flag from {info.workday_source}; {info.gaps_filled} gap hours")
    print("Columns:", ", ".join(f"{k} <- '{v}'" for k, v in info.columns.items()))
    res = analyze(df, info=info)
    q = res.quality
    print(f"\nEnergy twin (XGBoost), held-out clean hours: CV(RMSE) {q['cv_rmse_pct']} %, NMBE {q['nmbe_pct']} % "
          f"-> {'PASSES' if q['passes_ashrae'] else 'FAILS'} ASHRAE Guideline 14 hourly limits")
    if res.gas_quality:
        print(f"Gas twin: CV(RMSE) {res.gas_quality['cv_rmse_pct']} %, NMBE {res.gas_quality['nmbe_pct']} %")
    s = res.summary
    print(f"\nWaste: {s['waste_kwh']:,.0f} kWh ({s['waste_kwh'] / s['total_kwh']:.1%} of electricity)"
          + (f", {s['waste_m3']:,.0f} m3 gas" if s['waste_m3'] else "")
          + f" = {s['waste_azn']:,.0f} AZN, {s['waste_co2_t']:.1f} t CO2")
    print(f"Preventable: {s['potential_azn']:,.0f} AZN in {s['period_days']:.0f} days "
          f"-> about {s['annual_potential_azn']:,.0f} AZN / year if the pattern continues\n")
    cols = ["id", "cause", "start", "end", "hours", "waste_kwh", "waste_m3", "waste_azn", "confidence"]
    if not res.findings.empty:
        print(res.findings[cols].round(1).to_string(index=False))
        for _, f in res.findings.iterrows():
            print(f"\n{f['id']} {f['title']}  [{f['confidence']}]\n   evidence: {f['evidence']}\n   drivers:  {f.get('drivers', '—')}\n   action:   {f['owner']}: {f['action']}")
        Path(args.out).parent.mkdir(parents=True, exist_ok=True)
        res.findings.drop(columns=["hours_mask"]).to_csv(args.out, index=False)
        print(f"\nFindings written to {args.out}")
    if args.labels:
        ev = evaluate(res, pd.read_csv(args.labels))
        print(f"\nScore vs ground truth: hour precision {ev['hour_precision']:.0%}, recall {ev['hour_recall']:.0%}, "
              f"detected {ev['detected_waste_kwh']:,.0f} of {ev['true_waste_kwh']:,.0f} injected kWh ({ev['kwh_ratio']:.0%})")
        print("Recall by type:", {k: f"{v:.0%}" for k, v in ev["recall_by_type"].items()})


if __name__ == "__main__":
    main()
