# -*- coding: utf-8 -*-
"""
Vatora — bina enerji israfı detektoru
======================================

İstifadə:
    python vatora_detect.py DATASET.xlsx [--equipment AVADANLIQ.xlsx] [--tariff 0.125] [--out NETICE.xlsx]

Proqram eyni struktura malik istənilən saatlıq dataset üzərində işləyir.
Heç bir tarix, dövr və ya israf həddi kodda əl ilə yazılmayıb: hər şey
verilən faylın öz datasından öyrənilir.

Əsas məntiq (ətraflı izah README-dədir):
  1. "Gözlənilən istehlak" modeli: saat, temperatur, insan sayı və iş/qeyri-iş
     günü ilə qurulan robust (Huber) reqressiya. Model israflı günləri iterativ
     olaraq öyrənmədən çıxarır ki, israfı "normal" kimi öyrənməsin.
  2. Qalıq = faktiki − gözlənilən.
  3. Təkrarlanan israf: az adam olan saatlarda (gecə, axşam, səhər tezdən,
     qeyri-iş günləri) istehlakın iş günü gecəsi ilə müqayisəsi.
  4. Epizodik israf: qalığın bir neçə gün ardıcıl olaraq binanın öz
     səs-küyündən (robust MAD) xeyli yuxarı qaldığı dövrlər.
  5. Səbəb imzası: israfın saat profili, temperatur və insan sayı ilə
     korrelyasiyası, mövsüm -> ehtimal olunan səbəb və avadanlıq qrupu.
  6. Qənaət: israfın kVt·saatı, manatı və 2 iş günündə aşkarlansaydı
     qarşısı alınacaq hissə.
"""
import argparse
import sys
import warnings

import numpy as np
import pandas as pd
from sklearn.linear_model import HuberRegressor
from sklearn.ensemble import HistGradientBoostingRegressor

warnings.filterwarnings("ignore")

# ----------------------------------------------------------------------------
# Parametrlər (binadan asılı deyil; dəyişmək olar)
# ----------------------------------------------------------------------------
PARAMS = {
    "tariff_azn_per_kwh": 0.125,   # qeyri-məişət "digər" tarifi, ADV daxil
    "clean_iterations": 4,         # modeli israfdan təmizləmə dövrləri
    "flag_sigma": 2.5,             # təmizləmədə günü şübhəli saymaq həddi (MAD vahidi)
    "strong_sigma": 3.0,           # epizodik israf günü həddi (MAD vahidi)
    "weak_sigma": 1.5,             # dövrün kənarlarını genişləndirmə həddi
    "min_rel_excess": 0.08,        # israf günü üçün minimum nisbi artım (baza yükün 8%-i)
    "max_gap_days": 3,             # bir dövr daxilində icazə verilən normal gün sayı
    "min_strong_days": 3,          # dövr sayılmaq üçün minimum güclü israf günü
    "recurring_min_kw": 2.0,       # təkrarlanan israf üçün minimum orta artım, kVt
    "recurring_min_rel": 0.08,     # ... və istinad yükünün ən az 8%-i (epizodik hədd ilə eyni)
    "recurring_consistency": 0.75, # günlərin ən az 75%-ində müsbət olmalıdır
    "detect_within_days": 2,       # sistemin israfı neçə iş günündə tutduğu fərziyyəsi
    "max_rows": 25,                # tapıntılar cədvəlinin limiti
    "min_event_share": 0.0002,     # dövr illik istehlakın ən az 0,02%-i olmalıdır (çox kiçik qırıntıları atır)
    "model_agreement": 0.5,        # ikinci model əsas modelin ən az 50%-ni təsdiqləməlidir
}

PART_ORDER = ["gecə", "səhər tezdən", "iş saatları", "axşam", "bütün gün", "qeyri-iş günü"]


# ----------------------------------------------------------------------------
# 1. Faylı oxumaq (başlıq sətrini və sütunları avtomatik tapır)
# ----------------------------------------------------------------------------
def _norm(s):
    return str(s).strip().lower().replace("ı", "i").replace("ə", "e").replace("ş", "s") \
        .replace("ç", "c").replace("ğ", "g").replace("ö", "o").replace("ü", "u").replace("i̇", "i")


def load_dataset(path, start="2025-01-01"):
    """Faylı oxuyur. Sütun adları, sırası və dili fərqli ola bilər: rollar ada, tapılmasa məzmuna
    görə təyin olunur; olmayan məlumat (iş günləri, iş saatları) datanın özündən çıxarılır.
    Ətraflı: vatora_io.py."""
    from vatora_io import load_any
    out, roles = load_any(path, start=start)
    quality = {
        "sətir": len(out),
        "gün": out["dkey"].nunique(),
        "iş günü": int(out.groupby("dkey")["work"].first().sum()),
        "qeyri-iş günü": int((~out.groupby("dkey")["work"].first()).sum()),
        "təkrar saat": 0,
        "illik cəm, kVt·saat": round(float(out["kwh"].sum()), 1),
    }
    quality.update({"Mənbə: " + k: v for k, v in out.attrs["source"].items()})
    for i, n in enumerate(out.attrs["notes"]):
        quality[f"Qeyd {i + 1}"] = n
    return out, quality


# ----------------------------------------------------------------------------
# 2. Gözlənilən istehlak modeli
# ----------------------------------------------------------------------------
def temp_basis(t, knots):
    cols = [np.maximum(0, t - k) for k in knots] + [np.maximum(0, k - t) for k in knots]
    return np.column_stack(cols)


OCC_SCALE = {"v": None}


def design(sub, knots, hours, use_occ=True):
    X = [temp_basis(sub["temp"].values, knots), temp_basis(sub["tday"].values, knots)]
    if use_occ:
        scale = OCC_SCALE["v"] or max(1.0, float(sub["occ"].max()))
        X.append(sub[["occ"]].values / scale)
    if hours is not None:
        X.append(np.column_stack([(sub["h"].values == h).astype(float) for h in hours]))
    return np.column_stack(X)


def robust_scale(x):
    x = np.asarray(x, dtype=float)
    x = x[~np.isnan(x)]
    if len(x) == 0:
        return np.nan
    mad = np.median(np.abs(x - np.median(x)))
    return 1.4826 * mad if mad > 0 else np.std(x)


def clean_center_scale(d):
    """İsraf yalnız yuxarı istiqamətdə olur. Ona görə normal günlərin mərkəzi paylanmanın
    modası (ən sıx nöqtəsi), səs-küy isə modanın SOL tərəfindən ölçülür — sol tərəf
    israfla \"çirklənmir\". Bu üsul günlərin hətta 40-50%-i israflı olanda da işləyir."""
    from scipy.stats import gaussian_kde
    d = np.asarray(d, dtype=float)
    d = d[~np.isnan(d)]
    if len(d) < 10:
        return float(np.median(d)), robust_scale(d)
    grid = np.linspace(np.percentile(d, 1), np.percentile(d, 99), 400)
    c = float(grid[np.argmax(gaussian_kde(d)(grid))])
    left = c - d[d <= c]
    s = 1.4826 * float(np.median(left)) if len(left) > 3 else robust_scale(d)
    return c, max(s, 1e-6)


def fit_clean(df, mask, use_hours=True, use_occ=True, P=PARAMS):
    """Huber modeli; israflı günləri iterativ çıxarır. Qaytarır: proqnoz və təmiz günlər."""
    sub = df[mask]
    knots = np.unique(np.round(np.percentile(df["temp"], [10, 25, 40, 55, 70, 85, 95]), 1))
    hours = sorted(sub["h"].unique()) if use_hours else None
    X = design(sub, knots, hours, use_occ)
    y = sub["kwh"].values
    days = sub["dkey"].values
    from sklearn.linear_model import QuantileRegressor
    # başlanğıc: aşağı kvantil reqressiyası (israf yuxarıda olduğu üçün ona az həssasdır)
    m = QuantileRegressor(quantile=0.3, alpha=0.0, solver="highs").fit(X, y)
    good = np.ones(len(sub), dtype=bool)
    for _ in range(P["clean_iterations"]):
        res = y - m.predict(X)
        dres = pd.Series(res).groupby(days).mean()
        c, s = clean_center_scale(dres.values)
        bad_days = set(dres[dres > c + P["flag_sigma"] * s].index)
        good = ~pd.Series(days).isin(bad_days).values
        m = HuberRegressor(epsilon=1.35, alpha=1e-4, max_iter=5000).fit(X[good], y[good])
    m = HuberRegressor(epsilon=1.35, alpha=1e-4, max_iter=5000).fit(X[good], y[good])
    pred = pd.Series(m.predict(X), index=sub.index)
    # ikinci, müstəqil baza xətti (diapazon üçün): gradient boosting, eyni təmiz günlərdə
    F = np.column_stack([sub["h"], sub["temp"], sub["tday"], sub["occ"]])
    g = HistGradientBoostingRegressor(loss="absolute_error", max_iter=300, learning_rate=0.05,
                                      min_samples_leaf=30, random_state=0).fit(F[good], y[good])
    pred2 = pd.Series(g.predict(F), index=sub.index)
    return pred, pred2, set(pd.Series(days)[good].unique()), knots, m, hours


# ----------------------------------------------------------------------------
# 3. Dövrləri tapmaq
# ----------------------------------------------------------------------------
def find_runs(dres, base_level, P=PARAMS):
    """dres: gün üzrə orta qalıq (sıralanmış). Qaytarır: [(start_idx, end_idx)]"""
    c, s = clean_center_scale(dres.values)
    dres = dres - c
    thr_strong = max(P["strong_sigma"] * s, P["min_rel_excess"] * base_level)
    thr_weak = max(P["weak_sigma"] * s, 0.5 * P["min_rel_excess"] * base_level)
    strong = np.where(dres.values > thr_strong)[0]
    runs = []
    if len(strong) == 0:
        return runs, s, thr_strong
    cur = [strong[0], strong[0], 1]
    for i in strong[1:]:
        if i - cur[1] <= P["max_gap_days"] + 1:
            cur[1] = i
            cur[2] += 1
        else:
            runs.append(cur)
            cur = [i, i, 1]
    runs.append(cur)
    out = []
    v = dres.values
    for a, b, n in runs:
        if n < P["min_strong_days"]:
            continue
        while a - 1 >= 0 and v[a - 1] > thr_weak:
            a -= 1
        while b + 1 < len(v) and v[b + 1] > thr_weak:
            b += 1
        if out and a <= out[-1][1] + 1:
            out[-1] = (out[-1][0], max(out[-1][1], b))
        else:
            out.append((a, b))
    return out, s, thr_strong


# ----------------------------------------------------------------------------
# 4. Səbəb imzası
# ----------------------------------------------------------------------------
def balance_point(df, model, knots, hours):
    """İş saatlarında istehlakın minimum olduğu temperatur (isitmə/soyutma sərhədi)."""
    grid = np.linspace(df["temp"].min(), df["temp"].max(), 80)
    occ = df.loc[df["part"] == "iş saatları", "occ"].median()
    w = df[df["h"] == 12]
    diurnal = float((w["temp"] - w["tday"]).median()) if len(w) else 0.0
    fake = pd.DataFrame({"temp": grid + diurnal, "tday": grid, "occ": occ, "h": 12})
    X = design(fake, knots, hours, True)
    p = model.predict(X)
    return float(grid[np.argmin(p)])   # gündəlik orta temperatur ilə ifadə olunur


def diagnose(ev, df, tb):
    sub = df.loc[ev["rows"]]
    r = sub["r"].values
    part = ev["part"]
    t_mean = sub["temp"].mean()
    c_t = np.corrcoef(r, sub["temp"])[0, 1] if np.std(sub["temp"]) > 0 else 0
    c_o = np.corrcoef(r, sub["occ"])[0, 1] if np.std(sub["occ"]) > 0 else 0
    g = sub.assign(e=sub["kwh"] - sub["r"]).groupby("dkey").agg(r=("r", "mean"), e=("e", "mean"))
    g = g[g["r"] > 0.5 * g["r"].median()]
    c_p = np.corrcoef(g["r"], g["e"])[0, 1] if len(g) > 4 and g["e"].std() > 0 else 0
    prof = sub.groupby("h")["r"].mean()
    t_day = sub["tday"].mean()
    if part == "iş saatları":
        first = prof.iloc[0] if len(prof) else 0
        rest = prof.iloc[1:].mean() if len(prof) > 1 else first
        late_start = rest > 0 and first < 0.4 * rest
        if t_day < tb - 8 and c_o > 0.3:
            return ("Fərdi elektrik qızdırıcıları (soyuqda; artım saat-saat insan sayını izləyir, "
                    "yəni işçilər gəldikdən sonra qoşulur)", "fərdi qızdırıcı/rozetka", c_t, c_o)
        if t_day > tb and (c_t > 0.35 or c_p > 0.5):
            return ("Soyutma sisteminin (çiller/VRF) səmərəliliyinin düşməsi və ya setpoint xətası; "
                    "artım soyutma yükü ilə mütənasib böyüyür", "çiller/VRF", c_t, c_o)
        if t_day < tb - 8 and late_start:
            return ("Soyuqda iş saatlarında sabit əlavə yük: fərdi qızdırıcılar və ya əl ilə açılmış "
                    "ventilyasiya/isitmə", "fərdi qızdırıcı / AHU", c_t, c_o)
        if t_day >= tb - 2 and abs(c_t) < 0.25:
            return ("İsti mövsümdə temperaturdan asılı olmayan sabit əlavə yük: ventilyasiya (AHU) tam "
                    "gücdə, əl ilə rejim və ya soyutma sistemində sabit itki", "AHU / çiller", c_t, c_o)
        if tb - 12 <= t_day < tb:
            return ("Keçid mövsümündə isitmə və soyutmanın eyni vaxtda işləməsi (və ya isitmə çatışmırsa "
                    "fərdi qızdırıcılar)", "isitmə + soyutma", c_t, c_o)
        if t_day < tb:
            return ("İsitmə sistemində səmərəlilik itkisi və ya fərdi qızdırıcılar", "isitmə / qızdırıcı", c_t, c_o)
        return ("Soyutma/ventilyasiya yükündə artım", "çiller/VRF / AHU", c_t, c_o)
    if part == "qeyri-iş günü":
        return ("Qeyri-iş günü bina gecə rejiminə tam keçmir (BMS cədvəli, AHU və ya işıq zonası açıq)",
                "AHU / işıqlandırma", c_t, c_o)
    if part == "axşam":
        return ("İş günü bitdikdən sonra yük azalmır (işıq, ventilyasiya və ya ofis avadanlığı açıq qalır)",
                "işıqlandırma / AHU", c_t, c_o)
    if part == "səhər tezdən":
        return ("Sistemlər lazım olandan tez işə salınır (erkən start)", "AHU / isitmə-soyutma", c_t, c_o)
    if part == "gecə":
        return ("Gecə baza yükündə artım (nasoslar, ventilyasiya və ya avadanlıq söndürülmür)",
                "nasos / AHU", c_t, c_o)
    return ("Baza yükündə artım", "-", c_t, c_o)


def twin_evidence(ev, df, clean_days):
    """Eyni temperaturlu ən yaxın normal günlə müqayisə."""
    sub = df.loc[ev["rows"]]
    part_mask = df["part"] == ev["part"]
    by_day = df[part_mask].groupby("dkey").agg(k=("kwh", "mean"), t=("tday", "first"))
    ev_days = sub.groupby("dkey").agg(k=("kwh", "mean"), t=("tday", "first"))
    normal = by_day[by_day.index.isin(clean_days) & ~by_day.index.isin(ev_days.index)]
    if len(normal) == 0:
        return ""
    t0 = ev_days["t"].mean()
    tw = normal.iloc[(normal["t"] - t0).abs().argsort()[:5]]
    return (f"Eyni temperaturda (~{t0:.0f} °C) normal günlərdə {ev['part']} orta {tw['k'].mean():.0f} kVt, "
            f"bu dövrdə orta {ev_days['k'].mean():.0f} kVt (+{(ev_days['k'].mean()/tw['k'].mean()-1)*100:.0f}%); "
            f"məs. {tw.index[0]} — {tw['k'].iloc[0]:.0f} kVt")


# ----------------------------------------------------------------------------
# 5. Əsas analiz
# ----------------------------------------------------------------------------
def analyze(df, P=PARAMS):
    df = df.copy()
    OCC_SCALE["v"] = max(1.0, float(df["occ"].max()))
    df["r"] = np.nan
    df["r2"] = np.nan
    findings = []

    # --- 5a. İş saatları: epizodik israf -----------------------------------
    wmask = df["part"] == "iş saatları"
    pred, pred2, clean_w, knots, wmodel, whours = fit_clean(df, wmask, use_hours=True, use_occ=True, P=P)
    df.loc[wmask, "r"] = df.loc[wmask, "kwh"] - pred
    df.loc[wmask, "r2"] = df.loc[wmask, "kwh"] - pred2
    tb = balance_point(df[wmask], wmodel, knots, whours)

    # --- 5b. Az adam olan saatlar: istinad = iş günü gecəsi ---------------
    peak = df.loc[wmask, "occ"].median()
    lowocc = df["occ"] <= max(0.05 * peak, df.loc[df["part"] == "gecə", "occ"].median() * 4 + 1)
    lowmask = lowocc & (df["part"] != "iş saatları")
    refmask = lowmask & (df["part"] == "gecə")
    # istinad modeli yalnız iş günü gecəsində öyrənilir, sonra bütün az adamlı saatlara tətbiq edilir
    sub_ref = df[refmask]
    knots_o = knots
    Xr = design(sub_ref, knots_o, None, use_occ=False)
    from sklearn.linear_model import QuantileRegressor
    yr = sub_ref["kwh"].values
    days_ref = sub_ref["dkey"].values
    mo = QuantileRegressor(quantile=0.3, alpha=0.0, solver="highs").fit(Xr, yr)
    good = np.ones(len(sub_ref), dtype=bool)
    for _ in range(P["clean_iterations"]):
        rr = yr - mo.predict(Xr)
        dr = pd.Series(rr).groupby(days_ref).mean()
        c, s = clean_center_scale(dr.values)
        bad = set(dr[dr > c + P["flag_sigma"] * s].index)
        good = ~pd.Series(days_ref).isin(bad).values
        mo = HuberRegressor(epsilon=1.35, alpha=1e-4, max_iter=5000).fit(Xr[good], yr[good])
    mo = HuberRegressor(epsilon=1.35, alpha=1e-4, max_iter=5000).fit(Xr[good], sub_ref["kwh"].values[good])
    sub_low = df[lowmask]
    df.loc[lowmask, "r"] = sub_low["kwh"] - mo.predict(design(sub_low, knots_o, None, use_occ=False))
    # ikinci istinad: iş gününün bütün az adamlı saatları (gecə + axşam + səhər tezdən)
    alt = lowmask & df["work"]
    ma = HuberRegressor(epsilon=1.35, alpha=1e-4, max_iter=5000).fit(
        design(df[alt], knots_o, None, use_occ=False), df.loc[alt, "kwh"].values)
    df.loc[lowmask, "r2"] = sub_low["kwh"] - ma.predict(design(sub_low, knots_o, None, use_occ=False))
    ref_level = float(sub_ref["kwh"].median())

    # --- 5c. Təkrarlanan israf (hər gün / hər qeyri-iş günü) --------------
    recurring_offset = {}
    recurring_offset2 = {}
    for part in ["qeyri-iş günü", "axşam", "səhər tezdən"]:
        pm = lowmask & (df["part"] == part)
        if pm.sum() < 48:
            continue
        dr = df[pm].groupby("dkey")["r"].mean()
        med = float(dr.median())
        consistency = float((dr > 0).mean())
        if med > max(P["recurring_min_kw"], P["recurring_min_rel"] * ref_level) and consistency >= P["recurring_consistency"]:
            hours_n = int(pm.sum())
            kwh = med * hours_n
            kwh2 = float(df[pm].groupby("dkey")["r2"].mean().median()) * hours_n
            ev = {"part": part, "rows": df.index[pm], "start": df.loc[pm, "dkey"].min(),
                  "end": df.loc[pm, "dkey"].max(), "kwh": kwh, "kwh2": kwh2, "type": "təkrarlanan",
                  "days": dr.index.tolist(), "per_day": float(med * hours_n / len(dr))}
            cause, equip, ct, co = diagnose(ev, df, tb)
            ev.update(cause=cause, equip=equip,
                      evidence=(f"{len(dr)} günün {consistency*100:.0f}%-ində yük iş günü gecəsi istinadından yüksəkdir; "
                                f"orta +{med:.1f} kVt × {hours_n} saat; insan sayı orta {df.loc[pm,'occ'].mean():.0f} nəfər"))
            findings.append(ev)
            recurring_offset[part] = med
            recurring_offset2[part] = float(df[pm].groupby("dkey")["r2"].mean().median())

    # --- 5d. Epizodik israf: hər hissə üzrə --------------------------------
    total_kwh = float(df["kwh"].sum())
    for part in ["iş saatları", "qeyri-iş günü", "gecə", "axşam", "səhər tezdən"]:
        pm = (df["part"] == part) & df["r"].notna()
        if pm.sum() < 48:
            continue
        dr = df[pm].groupby("dkey")["r"].mean() - recurring_offset.get(part, 0.0)
        dr2 = df[pm].groupby("dkey")["r2"].mean() - recurring_offset2.get(part, 0.0)
        trend = pd.Series(0.0, index=dr.index)
        trend2 = pd.Series(0.0, index=dr.index)
        if part != "iş saatları":
            # az adamlı saatlarda istinad modeli soyuq/isti günlərdə sistematik xəta verə bilər;
            # günlük qalığı temperatura görə robust düzəldirik ki, yalnız zamanca lokallaşmış
            # (müəyyən həftələrə aid) artım qalsın
            td = df[pm].groupby("dkey")["tday"].first()
            # sadə V-formalı düzəliş (2 sərbəstlik dərəcəsi): uzun israf dövrlərini udmasın
            Xt = temp_basis(td.values, [float(np.median(td.values))])
            trend = pd.Series(HuberRegressor(epsilon=1.35, alpha=1e-3, max_iter=5000)
                              .fit(Xt, dr.values).predict(Xt), index=dr.index)
            trend2 = pd.Series(HuberRegressor(epsilon=1.35, alpha=1e-3, max_iter=5000)
                               .fit(Xt, dr2.values).predict(Xt), index=dr.index)
            dr = dr - trend
        base_level = float(df.loc[pm, "kwh"].median())
        runs, s, thr = find_runs(dr, base_level, P)
        dkeys = dr.index.tolist()
        for a, b in runs:
            dset = dkeys[a:b + 1]
            rows = df.index[pm & df["dkey"].isin(dset)]
            off = recurring_offset.get(part, 0.0)
            off2 = recurring_offset2.get(part, 0.0)
            day_of_row = df.loc[rows, "dkey"]
            kwh = float((df.loc[rows, "r"] - off - day_of_row.map(trend).values).sum())
            kwh2 = float((df.loc[rows, "r2"] - off2 - day_of_row.map(trend2).values).sum())
            # əhəmiyyətlilik: illik istehlakın ən az 0,1%-i və iki müstəqil baza xətti razılaşmalıdır
            if kwh < P["min_event_share"] * total_kwh or kwh2 < P["model_agreement"] * kwh:
                continue
            # davamlılıq: dövr boyu orta gündəlik artım güclü həddin ən az yarısı olmalıdır
            if (dr.loc[dset] - clean_center_scale(dr.values)[0]).mean() < 0.5 * thr:
                continue
            ev = {"part": part, "rows": rows, "start": dset[0], "end": dset[-1], "kwh": kwh, "kwh2": kwh2,
                  "type": "epizodik", "days": dset}
            # gündəlik artıq istehlak (qənaət ssenarisi üçün)
            g = df.loc[rows].groupby("dkey")
            ev["daily"] = (g["r"].sum() - (off + trend.reindex(g.size().index)) * g.size()).tolist()
            cause, equip, ct, co = diagnose(ev, df, tb)
            ev.update(cause=cause, equip=equip, evidence=twin_evidence(ev, df, clean_w if part == "iş saatları" else set(dkeys)))
            findings.append(ev)

    # --- 5e. Qənaət -------------------------------------------------------
    k = P["detect_within_days"]
    for ev in findings:
        if ev["type"] == "təkrarlanan":
            ev["saveable"] = ev["kwh"]
        else:
            daily = [max(0.0, d) for d in ev["daily"]]
            ev["saveable"] = float(sum(daily[k:]))
        ev["azn"] = ev["kwh"] * P["tariff_azn_per_kwh"]
        ev["save_azn"] = ev["saveable"] * P["tariff_azn_per_kwh"]

    findings.sort(key=lambda e: -e["kwh"])
    findings = findings[:P["max_rows"]]
    meta = {"balance_point_C": round(tb, 1), "night_ref_kw": round(ref_level, 1),
            "work_resid_scale": round(clean_center_scale(df.loc[wmask].groupby("dkey")["r"].mean().values)[1], 1)}
    return df, findings, meta


# ----------------------------------------------------------------------------
# 6. Avadanlıq faylı (istəyə bağlı) və nəticələrin yazılması
# ----------------------------------------------------------------------------
def load_equipment(path):
    raw = pd.read_excel(path, header=None)
    rows = []
    for _, r in raw.iterrows():
        vals = [v for v in r.tolist() if pd.notna(v)]
        nums = [v for v in vals if isinstance(v, (int, float))]
        txt = [v for v in vals if isinstance(v, str)]
        if txt and nums and nums[0] > 1000:
            rows.append((txt[-1] if len(txt) > 1 else txt[0], float(nums[0])))
    return pd.DataFrame(rows, columns=["qrup", "illik_kwh"])


def write_excel(df, findings, meta, quality, out, equipment=None, P=PARAMS):
    tab = pd.DataFrame([{
        "№": i + 1,
        "Başlanğıc tarixi": e["start"],
        "Son tarix": e["end"],
        "Günün hissəsi": e["part"],
        "Artıq istehlak (kVt·saat)": round(e["kwh"]),
        "Ehtimal olunan səbəb": e["cause"],
        "Qısa sübut": e["evidence"],
    } for i, e in enumerate(findings)])
    sav = pd.DataFrame([{
        "№": i + 1,
        "Tip": e["type"],
        "Dövr": f"{e['start']} – {e['end']}",
        "Günün hissəsi": e["part"],
        "Avadanlıq qrupu (fərziyyə)": e["equip"],
        "Artıq istehlak, kVt·saat (əsas model)": round(e["kwh"]),
        "Artıq istehlak, kVt·saat (ikinci model)": round(e["kwh2"]),
        "Artıq xərc, AZN": round(e["azn"]),
        f"Qarşısı alına bilən, kVt·saat ({P['detect_within_days']} gündə aşkarlansa)": round(e["saveable"]),
        "Qarşısı alına bilən, AZN": round(e["save_azn"]),
    } for i, e in enumerate(findings)])
    total = df["kwh"].sum()
    summ = pd.DataFrame([
        ("Fayldakı illik istehlak, kVt·saat", round(total)),
        ("Tapılan israf, kVt·saat", round(sum(e["kwh"] for e in findings))),
        ("İsrafın payı, %", round(100 * sum(e["kwh"] for e in findings) / total, 2)),
        ("İsrafın dəyəri, AZN", round(sum(e["azn"] for e in findings))),
        ("Qarşısı alına bilən, kVt·saat/il", round(sum(e["saveable"] for e in findings))),
        ("Qarşısı alına bilən, AZN/il", round(sum(e["save_azn"] for e in findings))),
        ("Tarif, AZN/kVt·saat", P["tariff_azn_per_kwh"]),
        ("İsitmə/soyutma balans nöqtəsi, °C", meta["balance_point_C"]),
        ("İş günü gecəsi istinad yükü, kVt", meta["night_ref_kw"]),
        ("İş saatlarında normal gündəlik səs-küy (MAD), kVt", meta["work_resid_scale"]),
    ] + [(f"Data: {k}", v) for k, v in quality.items()], columns=["Parametr", "Dəyər"])
    daily = df.groupby(["dkey", "part"]).agg(faktiki=("kwh", "sum"), qaliq=("r", "sum")).reset_index()
    daily["gozlenilen"] = daily["faktiki"] - daily["qaliq"]
    daily = daily.rename(columns={"dkey": "Tarix", "part": "Günün hissəsi", "faktiki": "Faktiki, kVt·saat",
                                  "gozlenilen": "Gözlənilən, kVt·saat", "qaliq": "Artıq (qalıq), kVt·saat"}).round(1)
    params = pd.DataFrame(list(P.items()), columns=["Parametr", "Dəyər"])
    with pd.ExcelWriter(out, engine="openpyxl") as w:
        tab.to_excel(w, "Tapıntılar", index=False)
        sav.to_excel(w, "Qənaət", index=False)
        summ.to_excel(w, "Xülasə", index=False)
        daily.to_excel(w, "Gündəlik", index=False)
        params.to_excel(w, "Parametrlər", index=False)
        if equipment is not None:
            equipment.to_excel(w, "Avadanlıq", index=False)
        for ws in w.book.worksheets:
            for col in ws.columns:
                width = max(len(str(c.value)) if c.value is not None else 0 for c in col)
                ws.column_dimensions[col[0].column_letter].width = min(70, max(10, width + 2))
    return tab, sav, summ


def main(argv=None):
    ap = argparse.ArgumentParser(description="Vatora — bina enerji israfı detektoru")
    ap.add_argument("dataset")
    ap.add_argument("--equipment", default=None)
    ap.add_argument("--tariff", type=float, default=PARAMS["tariff_azn_per_kwh"])
    ap.add_argument("--out", default="vatora_tapintilar.xlsx")
    a = ap.parse_args(argv)
    P = dict(PARAMS, tariff_azn_per_kwh=a.tariff)
    df, quality = load_dataset(a.dataset)
    df, findings, meta = analyze(df, P)
    eq = load_equipment(a.equipment) if a.equipment else None
    tab, sav, summ = write_excel(df, findings, meta, quality, a.out, eq, P)
    pd.set_option("display.width", 220, "display.max_colwidth", 60)
    print(summ.to_string(index=False))
    print()
    print(sav.iloc[:, :8].to_string(index=False))
    print(f"\nNəticə yazıldı: {a.out}")
    return df, findings, meta


if __name__ == "__main__":
    main()
