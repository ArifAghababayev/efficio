# -*- coding: utf-8 -*-
"""
Vatora — proqnoz (geriyə sınaq, "walk-forward")
================================================

Sual: bina sabah saat-saat nə qədər enerji işlətməlidir?
Cavab əkiz saat qaydası ilə verilir, amma YALNIZ KEÇMİŞ datadan:

  Hər həftənin əvvəlində (bazar ertəsi) proqram yalnız o günə qədərki datanı görür.
  1. Keçmiş data üzərində israf axtarışı işlədilir, israflı günlər "təmiz" hovuzdan çıxarılır.
  2. Gələn həftənin hər saatı üçün girişlər götürülür: saat, gün tipi, xarici temperatur
     (real həyatda hava proqnozu), insan sayı (real həyatda iş qrafiki / planlaşdırılan say).
  3. Norma = keçmişin təmiz əkiz saatlarının medianı (eyni insan sayı səviyyəsi, ±0,75 °C,
     dolu binada eyni saat) — gələcək datadan heç nə istifadə olunmur.

Geriyə sınaqda girişlər olaraq faktiki temperatur və insan sayı götürülür ("ideal giriş" proqnozu);
real həyatda hava proqnozunun xətası əlavə olunur.
İlk 2 həftə üçün proqnoz verilmir: keçmiş data hələ azdır.
"""
import sys, time
import numpy as np
import pandas as pd
sys.path.insert(0, "/home/claude/vatora")
import vatora_detect as V
import core_rule as C


def prepare(df):
    df = df.copy()
    R = C.mode_rule(df)
    cls, hk, te = C.conditions(df, R)
    df["cls"], df["hk"], df["te"] = cls, hk, te
    return df, R


def forecast(df, min_days=14, log=True):
    full, R = prepare(df)
    dates = pd.to_datetime(full["date"])
    d0 = dates.min()
    fc = np.full(len(full), np.nan)
    starts = pd.date_range(d0 + pd.Timedelta(days=min_days), dates.max(), freq="W-MON")
    t0 = time.time()
    for k, ws in enumerate(starts):
        we = ws + pd.Timedelta(days=7)
        hm = (dates < ws).values
        tm = ((dates >= ws) & (dates < we)).values
        if not tm.any():
            continue
        hist = df[hm].copy(); hist.attrs = dict(df.attrs)
        try:
            r, F = C.detect(hist)
            bad = np.zeros(hm.sum(), dtype=bool)
            for e in F:
                bad[np.asarray(e["rows"])] = True
        except Exception:
            bad = np.zeros(hm.sum(), dtype=bool)
        comb = full[hm | tm].copy()
        comb.attrs = dict(full.attrs)
        nh = hm.sum()
        kwh = comb["kwh"].values.copy(); kwh[nh:] = np.nan       # gələcəyin faktiki dəyəri görünmür
        comb["kwh"] = kwh
        clean = np.r_[~bad, np.zeros(tm.sum(), dtype=bool)]
        ref, _ = C.reference(comb, clean, 0.5, R)
        fc[np.where(tm)[0]] = ref[nh:]
        if log and k % 8 == 0:
            print(f"  həftə {ws.date()} · {time.time() - t0:.0f} s", flush=True)
    return fc


def g14(y, f):
    ok = np.isfinite(y) & np.isfinite(f)
    y, f = y[ok], f[ok]; n = len(y); ym = y.mean()
    return dict(n=int(n), cv=float(np.sqrt(((y - f) ** 2).sum() / (n - 1)) / ym), nmbe=float((y - f).sum() / ((n - 1) * ym)))


if __name__ == "__main__":
    path = sys.argv[1] if len(sys.argv) > 1 else "/home/claude/vatora/data/dataset_2025.xlsx"
    df, _ = V.load_dataset(path)
    d, F = C.detect(df)
    fc = forecast(df)
    d["fc"] = fc
    waste = np.zeros(len(d), dtype=bool)
    for e in F:
        waste[np.asarray(e["rows"])] = True
    d["waste"] = waste
    y = d["kwh"].values
    res = {
        "proqnoz, bütün saatlar": g14(y, fc),
        "proqnoz, israfsız saatlar": g14(y[~waste], fc[~waste]),
        "norma (nümunədaxili), israfsız saatlar": g14(y[~waste], d["ref"].values[~waste]),
    }
    day = d.groupby("dkey").agg(y=("kwh", "sum"), f=("fc", lambda s: s.sum(min_count=24)), w=("waste", "any"))
    res["proqnoz, gündəlik cəm, israfsız günlər"] = g14(day.y.values[~day.w.values], day.f.values[~day.w.values])
    for k, v in res.items():
        print(f"{k}: n={v['n']}, CV(RMSE)={v['cv']*100:.1f}%, NMBE={v['nmbe']*100:+.1f}%")
    # israf dövrlərində proqnozdan sapma
    for i, e in enumerate(sorted(F, key=lambda e: -e["kwh"]), 1):
        rr = np.asarray(e["rows"]); ok = np.isfinite(fc[rr])
        print(f"  {i}. {e['part']} {e['start']}–{e['end']}: faktiki/proqnoz = {y[rr][ok].sum() / fc[rr][ok].sum() - 1:+.1%}, "
              f"faktiki/norma = {y[rr].sum() / d['ref'].values[rr].sum() - 1:+.1%}, proqnozlu saat {ok.mean():.0%}")
    d[["ts", "kwh", "ref", "fc", "waste"]].to_csv("/home/claude/vatora/proqnoz_2025.csv", index=False)
