# -*- coding: utf-8 -*-
"""
Vatora — ƏSAS QAYDA: "eyni şərait → eyni enerji"
=================================================

Qayda:
    Eyni şəraitdə bina eyni enerjini sərf etməlidir. Şərait = binadakı insan sayı səviyyəsi
    (boş / qismən / dolu), xarici temperatur və bina dolu olanda günün saatı. Bina eyni şəraitdə
    daha az sərf edə bildiyini artıq göstəribsə, ondan artıq sərf edilən və bir neçə gün davam
    edən enerji israfdır.

Hesablama:
    1. Hər saat üçün "əkiz saatlar": eyni insan sayı səviyyəsi, ±0,75 °C (az olarsa pəncərə
       genişlənir və temperatur fərqi düzəldilir), bina doludursa eyni saat. Boş qeyri-iş günü
       həm də binanın "istirahət" səviyyəsi — iş günü gecəsi ilə müqayisə olunur.
    2. İstinad = təmiz əkiz saatların medianı. Fərq = faktiki − istinad.
    3. Günün hər hissəsi üçün gündəlik orta fərq. Binanın normal tərəddüdü (σ) paylanmanın sol
       tərəfindən ölçülür (israf o tərəfə toxunmur).
    4. Davamlılıq testi (CUSUM): S = max(0, S + fərq − 4%·istinad); S > 3σ olanda israf dövrü
       başlayır, ardıcıl 3 gün fərq < 8%·istinad olanda bağlanır.
    5. Qəbul: dövr boyu orta fərq ≥ 8%·istinad və ≥ 2σ, həcm ≥ illik istehlakın 0,02%-i.
    6. İsraf günləri istinaddan çıxarılır, 1–5 beş dəfə təkrarlanır.
    7. Dövrün israfı = dövrdəki bütün saatların (faktiki − istinad) cəmi.

İstifadə:
    python core_rule.py DATASET.xlsx [--out netice.xlsx] [--tariff 0.125]
"""
import argparse
import warnings

import numpy as np
import pandas as pd

from vatora_detect import load_dataset, clean_center_scale

warnings.filterwarnings("ignore")

RULE = {
    "temp_window_c": 0.75,      # əkiz saat üçün temperatur pəncərəsi (±), °C
    "min_twins": 12,            # ən az əkiz saat sayı (azdırsa pəncərə genişlənir)
    "empty_share": 0.03,        # insan sayı pikin ≤3%-i → "boş bina"
    "full_share": 0.50,         # insan sayı pikin ≥50%-i → "dolu bina"
    "sigma_k": 3.0,             # israf günü həddi: 3σ
    "min_rel": 0.08,            # ... və istinadın ən az 8%-i
    "weak_k": 1.5,              # dövr kənarlarını genişləndirmə həddi
    "min_days": 3,              # dövr üçün minimum israf günü
    "max_gap": 2,               # dövr daxilində icazə verilən normal gün
    "iterations": 5,
    "min_share": 0.0002,        # dövr illik istehlakın ən az 0,02%-i
    "tariff": 0.125,            # AZN/kVt·saat
    "detect_days": 2,           # qənaət ssenarisi: israf 2 iş günündə tutulur
    "compare_to_night": ("qeyri-iş günü",),  # boş bina hissələri ki, iş günü gecəsi ilə müqayisə olunur
    "max_window": 15.0,         # pəncərənin genişlənə biləcəyi maksimum (°C)
    "night_window": 2.0,        # qeyri-iş gününü iş günü gecəsi ilə müqayisə pəncərəsi (±), °C
    # temperatur sütunu olmayan fayl üçün "mövsüm rejimi": temperaturun yerinə tarix yaxınlığı
    "season_window_days": 10.0, # əkiz saatlar ±10 gün içindən
    "season_max_days": 45.0,    # ... azdırsa ±45 günə qədər genişlənir
    "season_night_days": 10.0,
}


def mode_rule(df, R=RULE):
    """Faylda temperatur yoxdursa qaydanın pəncərələri günlərlə ölçülür (mövsüm rejimi)."""
    if df.attrs.get("has_temp", True):
        return R
    return dict(R, temp_window_c=R["season_window_days"], max_window=R["season_max_days"],
                night_window=R["season_night_days"])


def conditions(df, R=RULE):
    if df.attrs.get("has_occ", df["occ"].max() > 0):
        peak = float(np.percentile(df["occ"], 95)) if df["occ"].max() > 0 else 1.0
        occ = df["occ"].values
        cls = np.where(occ <= R["empty_share"] * peak, "boş",
                       np.where(occ >= R["full_share"] * peak, "dolu", "qismən"))
    else:
        # insan sayı yoxdursa: gecə və qeyri-iş günü bina boş, qalan saatlar öz saatı ilə müqayisə olunur
        cls = np.where(np.isin(df["part"].values, ["qeyri-iş günü", "gecə"]), "boş", "dolu")
    # boş binada saatın fərqi olmamalıdır; dolu/qismən binada saat fəaliyyət profilini göstərir
    hk = np.where(cls == "boş", -1, df["h"].values)
    if df.attrs.get("has_temp", True):
        te = 0.5 * (df["temp"].values + df["tday"].values)   # saatlıq və günlük temperaturun ortası
    else:
        # mövsüm rejimi: "şərait" = tarix; əkizlər yaxın günlərdən (mövsüm eyni → hava təxminən eyni)
        d = pd.to_datetime(df["date"]).values.astype("datetime64[D]").astype(np.int64)
        te = (d - d.min()).astype(float)
    return cls, hk, te


def _twin_quantile(tp, vp, t, q, R):
    """Əkiz saatların q-kvantili. Dar pəncərədə kifayət qədər əkiz yoxdursa pəncərə genişlənir və
    temperatur fərqi əkizlər üzərində qurulan yerli xətti düzəlişlə kompensasiya olunur."""
    w0 = w = R["temp_window_c"]
    while True:
        a, b = np.searchsorted(tp, t - w), np.searchsorted(tp, t + w, side="right")
        if b - a >= R["min_twins"] or w > R.get("max_window", 15.0):
            break
        w *= 1.5
    if b <= a:
        return np.nan, 0
    x, y = tp[a:b], vp[a:b]
    base = float(np.quantile(y, q))
    # əkizlər hədəf temperaturun bir tərəfinə yığılıbsa, temperatur fərqi robust (Theil–Sen) meyllə düzəldilir
    if w > 2 * w0 and b - a >= 8 and np.ptp(x) > 1.0 and abs(np.median(x) - t) > 0.25 * w:
        from scipy.stats import theilslopes
        slope, icpt, _, _ = theilslopes(y, x)
        val = float(icpt + slope * t + np.quantile(y - (icpt + slope * x), q))
        # hədəf əkizlərin hamısından kənardadırsa (isti dalğası, şaxta) — ekstrapolyasiya: 0,5…2 × bazaya sıxılır
        if np.isfinite(val) and (t > x[-1] or t < x[0]):
            return float(min(max(val, 0.5 * base), 2 * base)), b - a
        if np.isfinite(val) and 0.5 * base <= val <= 1.5 * base:
            return val, b - a
    return base, b - a


def reference(df, clean_mask, q, R=RULE):
    """Hər saat üçün istinad: eyni şəraitdəki təmiz əkiz saatların q-kvantili (sonda median).
    Boş binada əkizlər günün hər hissəsi (gecə, axşam, səhər tezdən, qeyri-iş günü) üzrə ayrıca
    götürülür və ən aşağı səviyyə istinad olur: bina boş ikən o səviyyəyə enə bildiyini artıq göstərib."""
    ref = np.full(len(df), np.nan)
    te = df["te"].values; kwh = df["kwh"].values
    occ_rows = np.where(df["cls"].values != "boş")[0]
    keys = pd.Series(list(zip(df["cls"].values[occ_rows], df["hk"].values[occ_rows])), index=occ_rows)
    for key, idx in keys.groupby(keys).groups.items():
        idx = np.asarray(idx)
        pool = idx[clean_mask[idx]]
        if len(pool) < R["min_twins"]:
            pool = idx
        o = np.argsort(te[pool]); tp, vp = te[pool][o], kwh[pool][o]
        for i in idx:
            ref[i] = _twin_quantile(tp, vp, te[i], q, R)[0]
    empty = np.where(df["cls"].values == "boş")[0]
    if len(empty):
        parts = df["part"].values
        sorted_pools = {}
        for p in np.unique(parts[empty]):
            gi = empty[parts[empty] == p]
            pool = gi[clean_mask[gi]]
            if len(pool) < max(5 * R["min_twins"], 0.3 * len(gi)):
                pool = gi
            o = np.argsort(te[pool]); sorted_pools[p] = (te[pool][o], kwh[pool][o])
        night = sorted_pools.get("gecə")
        for i in empty:
            own = _twin_quantile(*sorted_pools[parts[i]], te[i], q, R)[0]
            if parts[i] in R["compare_to_night"] and night is not None:
                # boş qeyri-iş günü binanın sübut olunmuş "istirahət" səviyyəsi ilə — iş günü gecəsi ilə müqayisə olunur;
                # yalnız gecələrdə həmin temperaturda kifayət qədər əkiz varsa (ekstrapolyasiya yoxdur)
                tp, vp = night
                nw = R.get("night_window", 2.0)
                a_, b_ = np.searchsorted(tp, te[i] - nw), np.searchsorted(tp, te[i] + nw, side="right")
                if b_ - a_ >= R["min_twins"]:
                    own = min(own, _twin_quantile(tp, vp, te[i], q, R)[0])
            ref[i] = own
    # ehtiyat: istinad tapılmayan saatlar üçün eyni insan sayı səviyyəsinin medianı
    miss = ~np.isfinite(ref)
    if miss.any():
        med = df.assign(_k=kwh).groupby("cls")["_k"].median()
        ref = np.where(miss, df["cls"].map(med).values, ref).astype(float)
    return ref, None


def cusum_segments(e, k, h, gap, k_close=None):
    """Page CUSUM: S_t = max(0, S_{t-1} + e_t − k). S > h olanda israf dövrü başlayır.
    Dövr ardıcıl gap+1 gün e_t ≤ k_close olanda bağlanır (k_close = minimal israf həddi), ona görə
    böyük israfdan sonra gələn normal günlər dövrə qoşulmur. Qaytarır: [(başlanğıc, son)]."""
    k_close = 2 * k if k_close is None else k_close
    S, seg_start, alarm, start, last_pos, out = 0.0, None, False, None, None, []
    for i, x in enumerate(e):
        S = max(0.0, S + x - k)
        if S == 0.0 and not alarm:
            seg_start = None
        elif seg_start is None:
            seg_start = i
        if not alarm and S > h:
            alarm, start = True, seg_start
            last_pos = max([j for j in range(start, i + 1) if e[j] > k_close], default=i)
        if alarm:
            if x > k_close:
                last_pos = i
            if i - last_pos > gap:
                out.append((start, last_pos)); alarm, S, seg_start, last_pos = False, 0.0, None, None
    if alarm and last_pos is not None:
        out.append((start, last_pos))
    trimmed = []
    for a, b in out:
        while a < b and e[a] <= k_close:
            a += 1
        trimmed.append((a, b))
    return trimmed


def runs_of(flags, gap):
    idx = np.where(flags)[0]
    if len(idx) == 0:
        return []
    out, a, b, n = [], idx[0], idx[0], 1
    for i in idx[1:]:
        if i - b <= gap + 1:
            b, n = i, n + 1
        else:
            out.append((a, b, n)); a, b, n = i, i, 1
    out.append((a, b, n))
    return out


def _robust_scale(x):
    x = np.asarray(x, float); m = np.median(x); mad = np.median(np.abs(x - m))
    return float(1.4826 * mad) if mad > 0 else float(np.std(x))


def detect(df, R=RULE):
    R = mode_rule(df, R)
    df = df.copy()
    df["cls"], df["hk"], df["te"] = conditions(df, R)
    df["unit"] = df["part"] + "|" + df["cls"]   # analiz vahidi: günün hissəsi × insan sayı səviyyəsi
    total = float(df["kwh"].sum())
    clean = np.ones(len(df), dtype=bool)
    parts = sorted(df["unit"].unique())
    history = []
    for it in range(R["iterations"]):
        q = 0.25 if it == 0 else 0.5          # ilk dövr: aşağı kvantil (israfa az həssas), sonra median
        ref, ntw = reference(df, clean, q, R)
        df["ref"], df["ex"] = ref, df["kwh"].values - ref
        state = {}
        bad_rows = np.zeros(len(df), dtype=bool)
        for p in parts:
            pm = (df["unit"] == p).values
            if pm.sum() < 48:
                continue
            g = df[pm].groupby("dkey").agg(ex=("ex", "mean"), ref=("ref", "mean"))
            # sıfır nöqtəsi istinadın özüdür (əkizlərin medianı); σ yalnız tərəddüdün ölçüsüdür
            _, s = clean_center_scale(g["ex"].values)
            k = 0.5 * R["min_rel"] * float(g["ref"].median())  # CUSUM addımı: minimal israfın yarısı
            segs = cusum_segments(g["ex"].values, k, R["sigma_k"] * s + k, R["max_gap"])
            state[p] = (g, s, segs)
            bad_days = set(d for a, b in segs for d in g.index[a:b + 1])
            bad_rows |= pm & df["dkey"].isin(bad_days).values
        clean = ~bad_rows
        history.append(dict(it=it + 1, q=q, bad_hours=int(bad_rows.sum()), bad_share=float(bad_rows.mean()),
                            excess=float(df["ex"].values[bad_rows].sum())))
    # son istinad (median) və dövrlər
    findings = []
    for p in parts:
        if p not in state:
            continue
        g, s, segs = state[p]
        pm = (df["unit"] == p).values
        days = g.index.tolist()
        for a, b in segs:
            dset = days[a:b + 1]
            rows = df.index[pm & df["dkey"].isin(dset).values]
            ex = df.loc[rows, "ex"]
            kwh = float(ex.sum())
            # qəbul şərtləri: dövr boyu orta artıq istinadın ən az 8%-i, həcm illik istehlakın ≥0,02%-i
            day_mean = df.loc[rows].groupby("dkey")["ex"].mean().mean()
            if (kwh < R["min_share"] * total or ex.mean() < R["min_rel"] * df.loc[rows, "ref"].mean()
                    or day_mean < 2.0 * s):
                continue
            daily = df.loc[rows].groupby("dkey")["ex"].sum()
            share = len(dset) / len(days)
            findings.append(dict(part=p.split("|")[0], unit=p, start=dset[0], end=dset[-1], kwh=kwh, rows=rows,
                                 type="təkrarlanan" if share >= 0.8 else "epizodik",
                                 daily=daily.clip(lower=0).tolist(), sigma=s))
    # bir hissənin günlərinin ≥60%-i israflıdırsa, bu, hər gün təkrarlanan israfdır: bir sətirdə birləşdirilir
    for p in parts:
        fp = [e for e in findings if e["unit"] == p]
        if p not in state or not fp:
            continue
        ndays = len(state[p][0])
        covered = sum(len(set(df.loc[e["rows"], "dkey"])) for e in fp)
        if covered / ndays >= 0.6:
            pm = (df["unit"] == p).values
            rows = df.index[pm]
            daily = df.loc[rows].groupby("dkey")["ex"].sum()
            findings = [e for e in findings if e["unit"] != p]
            findings.append(dict(part=p.split("|")[0], unit=p, start=daily.index[0], end=daily.index[-1], kwh=float(daily.sum()),
                                 rows=rows, type="təkrarlanan", daily=daily.clip(lower=0).tolist(),
                                 sigma=state[p][1]))
    # üst-üstə düşən dövrləri birləşdir
    findings.sort(key=lambda e: (e["part"], e["start"]))
    merged = []
    for e in findings:
        if merged and merged[-1]["part"] == e["part"] and e["start"] <= merged[-1]["end"]:
            m = merged[-1]
            rows = m["rows"].union(e["rows"])
            daily = df.loc[rows].groupby("dkey")["ex"].sum()
            m.update(end=max(e["end"], m["end"]), rows=rows, kwh=float(daily.sum()),
                     daily=daily.clip(lower=0).tolist(),
                     type="təkrarlanan" if "təkrarlanan" in (m["type"], e["type"]) else "epizodik")
        else:
            merged.append(e)
    # il boyu təkrarlanan israfın içindəki kəskin epizod (bayram həftəsi və s.) ayrıca tapıntıdır (JS ilə eyni qayda):
    # günlük artıq ≥ max(3 × səviyyə, səviyyə + 4σ), bir-birindən ≤3 gün aralı ən az 2 gün, həcm ≥ 0,02%
    for e in list(merged):
        if e["type"] != "təkrarlanan":
            continue
        dv = df.loc[e["rows"]].groupby("dkey")["ex"].sum()
        if len(dv) < 10:
            continue
        lvl = float(np.median(dv.values)); sd = _robust_scale(dv.values); thr = max(3 * lvl, lvl + 4 * sd)
        if lvl <= 0:
            continue
        hot = [d for d, v in dv.items() if v > thr]
        runs, cur = [], None
        for d in hot:
            if cur and (pd.Timestamp(d) - pd.Timestamp(cur[-1])).days <= 3: cur.append(d)
            else: cur = [d]; runs.append(cur)
        for r in runs:
            if len(r) < 2:
                continue
            sub = df.loc[e["rows"]]; rows = sub.index[sub["dkey"].isin(r)]
            kwh = float(df.loc[rows, "ex"].sum())
            if kwh < R["min_share"] * total:
                continue
            e["rows"] = e["rows"].difference(rows)
            daily = df.loc[e["rows"]].groupby("dkey")["ex"].sum(); e.update(kwh=float(daily.sum()), daily=daily.clip(lower=0).tolist())
            bd = df.loc[rows].groupby("dkey")["ex"].sum()
            merged.append(dict(part=e["part"], unit=e["unit"], start=r[0], end=r[-1], kwh=kwh, rows=rows, type="epizodik", burst=True,
                               daily=bd.clip(lower=0).tolist(), sigma=e.get("sigma")))
    # kənar günlərin dəqiqləşdirilməsi: dövrün əvvəlində və sonunda artımı dövrün tipik (median)
    # artımının yarısından az olan günlər dövrə daxil edilmir — başlanğıc və son tarix dəqiq olsun
    for e in merged:
        if e["type"] != "epizodik" or e.get("burst"):
            continue
        sub = df.loc[e["rows"]]
        g = sub.groupby("dkey").agg(ex=("ex", "mean"), ref=("ref", "mean"))
        rel = (g["ex"] / g["ref"]).values
        cut = max(R["min_rel"], 0.5 * float(np.median(rel)))
        a, b = 0, len(rel) - 1
        while a < b and rel[a] < cut:
            a += 1
        while b > a and rel[b] < cut:
            b -= 1
        keep = g.index[a:b + 1]
        rows = sub.index[sub["dkey"].isin(keep)]
        daily = df.loc[rows].groupby("dkey")["ex"].sum()
        e.update(start=keep[0], end=keep[-1], rows=rows, kwh=float(daily.sum()), daily=daily.clip(lower=0).tolist())
    for e in merged:
        e.update(explain(e, df))
        d = e["daily"]
        e["save"] = e["kwh"] if e["type"] == "təkrarlanan" else float(sum(d[R["detect_days"]:]))
    # "bütün gün": iş saatları + gecə + ən az bir başqa iş saatından kənar hissə, başlanğıc/son ±3 gün, oxşar güc (JS ilə eyni)
    OFF = ["gecə", "səhər tezdən", "axşam"]; gone = set()
    dd = lambda a, b: abs((pd.Timestamp(a) - pd.Timestamp(b)).days)
    kw = lambda e: e["kwh"] / max(1, len(e["rows"]))
    for w in sorted([e for e in merged if e["part"] == "iş saatları" and e["type"] == "epizodik"], key=lambda e: -e["kwh"]):
        near = lambda g: id(g) not in gone and g["type"] == "epizodik" and g["part"] in OFF and dd(g["start"], w["start"]) <= 3 and dd(g["end"], w["end"]) <= 3 and 0.5 * kw(w) <= kw(g) <= 2 * kw(w)
        comp = [c for c in (sorted([g for g in merged if g["part"] == p and near(g)], key=lambda e: -e["kwh"])[:1] for p in OFF) for c in c]
        if not any(g["part"] == "gecə" for g in comp) or len(comp) < 2:
            continue
        nw = [g for g in merged if id(g) not in gone and g["type"] == "epizodik" and g["part"] == "qeyri-iş günü"
              and (pd.Timestamp(g["start"]) - pd.Timestamp(w["start"])).days >= -3 and (pd.Timestamp(g["end"]) - pd.Timestamp(w["end"])).days <= 3]
        al = [w] + comp + nw; gone |= {id(g) for g in al}
        rows = al[0]["rows"]
        for g in al[1:]: rows = rows.union(g["rows"])
        daily = df.loc[rows].groupby("dkey")["ex"].sum()
        new = dict(w); new.update(part="bütün gün", start=min(g["start"] for g in al), end=max(g["end"] for g in al), rows=rows,
                                  kwh=float(sum(g["kwh"] for g in al)), daily=daily.clip(lower=0).tolist(), save=float(sum(g["save"] for g in al)),
                                  components=[(g["part"], g["start"], g["end"], g["kwh"]) for g in al])
        merged.append(new)
    merged = [e for e in merged if id(e) not in gone]
    merged.sort(key=lambda e: -e["kwh"])
    df.attrs["history"] = history
    df.attrs["g14"] = g14(df, clean)
    return df, merged[:25]


def g14(df, clean):
    """ASHRAE Guideline 14 keyfiyyət göstəriciləri: israfsız saatlarda norma faktiki istehlakı nə qədər dəqiq izləyir.
    Hədd: saatlıq CV(RMSE) ≤ 30%, NMBE ±10%; aylıq CV(RMSE) ≤ 15%, NMBE ±5%."""
    y, f = df["kwh"].values[clean], df["ref"].values[clean]
    n = len(y); ym = y.mean()
    out = dict(hours=int(n), cv_h=float(np.sqrt(((y - f) ** 2).sum() / (n - 1)) / ym), nmbe_h=float((y - f).sum() / ((n - 1) * ym)))
    m = pd.DataFrame({"m": pd.to_datetime(df["date"].values[clean]).strftime("%Y-%m"), "y": y, "f": f}).groupby("m").sum()
    nm = len(m); mm = m["y"].mean()
    out.update(months=int(nm), cv_m=float(np.sqrt(((m["y"] - m["f"]) ** 2).sum() / (nm - 1)) / mm) if nm > 1 else float("nan"),
               nmbe_m=float((m["y"] - m["f"]).sum() / ((nm - 1) * mm)) if nm > 1 else float("nan"))
    return out


def explain(e, df):
    """Səbəb imzası və sübut (əkiz şəraitlə müqayisə)."""
    sub = df.loc[e["rows"]]
    t = sub["tday"].mean()
    occ_corr = np.corrcoef(sub["ex"], sub["occ"])[0, 1] if sub["occ"].std() > 0 else 0
    g = sub.groupby("dkey").agg(ex=("ex", "mean"), ref=("ref", "mean"))
    prop = np.corrcoef(g["ex"], g["ref"])[0, 1] if len(g) > 4 and g["ref"].std() > 0 else 0
    # binanın isitmə/soyutma balans nöqtəsi: dolu saatlarda istinadın minimum olduğu temperatur
    # neytral temperatur zonası: dolu binada istinadın minimuma yaxın (≤5%) olduğu temperaturlar
    full = df[(df["cls"] == "dolu")]
    bins = full.groupby(full["tday"].round())["ref"].median()
    flat = bins[bins <= 1.05 * bins.min()].index if len(bins) else pd.Index([12.0, 18.0])
    t_lo, t_hi = float(min(flat)), float(max(flat))
    p = e["part"]
    has_t = df.attrs.get("has_temp", True)
    if not has_t:
        t = float("nan")
    if p == "qeyri-iş günü":
        cause = "Qeyri-iş günü bina boş olsa da iş günü gecəsi səviyyəsinə enmir (BMS həftəsonu cədvəli, AHU və ya işıq zonası açıq qalır)"
    elif p == "axşam":
        cause = "İş günü bitdikdən sonra yük azalmır (işıq, ventilyasiya və ya ofis avadanlığı açıq qalır)"
    elif p == "səhər tezdən":
        cause = "Sistemlər insanlar gəlməmiş çox tez işə salınır"
    elif p == "gecə":
        cause = "Gecə boş binada baza yükü artıb (isitmə nasosları, ventilyasiya və ya avadanlıq söndürülmür)"
    elif not has_t and prop > 0.5:
        cause = ("Artım binanın öz yükü ilə mütənasib böyüyür: əsas sistemin (soyutma və ya isitmə) səmərəliliyi düşüb "
                 "(temperatur sütunu olmadığı üçün mövsüm dəqiqləşdirilmədi)")
    elif not has_t:
        cause = ("İş saatlarında yükdən asılı olmayan sabit əlavə yük: ventilyasiya (AHU) tam gücdə, əl ilə idarə rejimi "
                 "və ya söndürülməyən avadanlıq (temperatur sütunu olmadığı üçün mövsüm dəqiqləşdirilmədi)")
    elif t > t_hi and prop > 0.5:
        cause = "Soyutma sisteminin (çiller/VRF) səmərəliliyi düşüb: artım soyutma yükü ilə birlikdə böyüyür"
    elif t > t_hi:
        cause = "Soyutma mövsümündə temperaturdan asılı olmayan sabit əlavə yük: AHU tam gücdə və ya əl ilə idarə rejimi"
    elif t >= t_lo:
        cause = ("Neytral temperatur zonasında (bina ən az enerji tələb etməli olduğu halda) artıq yük: isitmə və soyutmanın "
                 "eyni vaxtda işləməsi və ya ventilyasiyanın lazımsız rejimi")
    elif occ_corr > 0.3:
        cause = "Fərdi elektrik qızdırıcıları: soyuqda, artım insanların gəlişini izləyir"
    else:
        cause = "İsitmə mövsümündə əlavə yük: isitmə sistemində səmərəlilik itkisi və ya fərdi elektrik qızdırıcıları"
    cond = f"~{t:.0f} °C" if has_t else "±10 gün yaxın tarixlər"
    evidence = (f"Eyni şəraitdə (insan sayı səviyyəsi eyni, {cond}) əkiz saatlarda orta {sub['ref'].mean():.0f} kVt, "
                f"bu dövrdə orta {sub['kwh'].mean():.0f} kVt (+{sub['ex'].mean():.0f} kVt, "
                f"+{100 * sub['ex'].mean() / sub['ref'].mean():.0f}%); normal tərəddüd σ={e['sigma']:.1f} kVt")
    return dict(cause=cause, evidence=evidence)


def to_excel(df, findings, out, R=RULE):
    tab = pd.DataFrame([{
        "№": i + 1, "Başlanğıc tarixi": e["start"], "Son tarix": e["end"], "Günün hissəsi": e["part"],
        "Artıq istehlak (kVt·saat)": round(e["kwh"]), "Ehtimal olunan səbəb": e["cause"], "Qısa sübut": e["evidence"],
    } for i, e in enumerate(findings)])
    sav = pd.DataFrame([{
        "№": i + 1, "Tip": e["type"], "Dövr": f"{e['start']} – {e['end']}", "Günün hissəsi": e["part"],
        "Artıq, kVt·saat": round(e["kwh"]), "Artıq, AZN": round(e["kwh"] * R["tariff"]),
        f"Qarşısı alına bilən ({R['detect_days']} gündə tutulsa), kVt·saat": round(e["save"]),
        "Qarşısı alına bilən, AZN": round(e["save"] * R["tariff"]),
    } for i, e in enumerate(findings)])
    tot = df["kwh"].sum(); w = sum(e["kwh"] for e in findings); sv = sum(e["save"] for e in findings)
    summ = pd.DataFrame([("İllik istehlak, kVt·saat", round(tot)), ("İsraf, kVt·saat", round(w)),
                         ("İsrafın payı, %", round(100 * w / tot, 2)), ("İsrafın dəyəri, AZN", round(w * R["tariff"])),
                         ("Qarşısı alına bilən, kVt·saat/il", round(sv)), ("Qarşısı alına bilən, AZN/il", round(sv * R["tariff"]))],
                        columns=["Parametr", "Dəyər"])
    hourly = df[["ts", "part", "cls", "occ", "temp", "kwh", "ref", "ex"]].rename(columns={
        "ts": "Tarix-saat", "part": "Günün hissəsi", "cls": "İnsan sayı səviyyəsi", "occ": "İnsan sayı",
        "temp": "Temperatur, °C", "kwh": "Faktiki, kVt·saat", "ref": "İstinad (əkiz saatlar), kVt·saat",
        "ex": "Fərq, kVt·saat"}).round(2)
    with pd.ExcelWriter(out, engine="openpyxl") as w_:
        tab.to_excel(w_, "Tapıntılar", index=False)
        sav.to_excel(w_, "Qənaət", index=False)
        summ.to_excel(w_, "Xülasə", index=False)
        hourly.to_excel(w_, "Saatlıq", index=False)
        pd.DataFrame(list(R.items()), columns=["Parametr", "Dəyər"]).to_excel(w_, "Qayda parametrləri", index=False)
        for ws in w_.book.worksheets:
            for col in ws.columns:
                ws.column_dimensions[col[0].column_letter].width = min(70, max(10, max(len(str(c.value or "")) for c in col[:200]) + 2))
    return tab, sav, summ


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("dataset"); ap.add_argument("--out", default="vatora_esas_qayda.xlsx")
    ap.add_argument("--tariff", type=float, default=RULE["tariff"])
    a = ap.parse_args()
    R = dict(RULE, tariff=a.tariff)
    data, q = load_dataset(a.dataset)
    d, f = detect(data, R)
    tab, sav, summ = to_excel(d, f, a.out, R)
    pd.set_option("display.width", 220)
    print(summ.to_string(index=False)); print(sav.to_string(index=False))
