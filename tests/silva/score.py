# -*- coding: utf-8 -*-
"""Tapıntıları gizli həqiqətlə texniki tapşırığın qaydası ilə tutuşdurur.

    python tests/silva/score.py findings.json heqiqet.csv

findings.json: [{"part": "work|night|early|evening|nonwork|all" və ya Azərbaycanca ad, "start", "end", "kwh"}]
Qayda (texniki tapşırıq, 5-ci bölmə): sətrin dövrü israfın faktiki dövrü ilə kəsişməli, ondan 2 dəfədən çox uzun
olmamalı və günün hissəsi düzgün olmalıdır; kVt·saat ±30% daxilindədirsə əlavə bal. Eyni tapıntını hissələrə
bölən sətirlər bir sayılır, həcmləri toplanır. Uyğun gəlməyən sətir — yalançı tapıntı.
"""
import sys, json, datetime as dt
PART = {"work": "iş saatları", "night": "gecə", "early": "səhər tezdən", "evening": "axşam", "nonwork": "qeyri-iş günü", "all": "bütün gün"}
d = lambda s: dt.date.fromisoformat(s[:10])
def load_truth(p):
    out = []
    for l in open(p, encoding="utf-8").read().strip().split("\n")[1:]:
        c = l.split(","); out.append(dict(ad=c[0], start=c[1], end=c[2], part=c[3], kwh=float(c[4])))
    return out
def score(found, truth):
    for f in found: f["part"] = PART.get(f["part"], f["part"])
    used, rows = set(), []
    for t in truth:
        L = (d(t["end"]) - d(t["start"])).days + 1
        m = [i for i, f in enumerate(found) if f["part"] == t["part"] and d(f["start"]) <= d(t["end"]) and d(f["end"]) >= d(t["start"])
             and (d(f["end"]) - d(f["start"])).days + 1 <= 2 * L]
        k = sum(found[i]["kwh"] for i in m); used |= set(m)
        rows.append(dict(t, hit=bool(m), found=round(k, 1), err=round(100 * (k / t["kwh"] - 1), 1) if m else None, ok30=bool(m) and abs(k / t["kwh"] - 1) <= 0.3, rows=len(m)))
    fp = [f for i, f in enumerate(found) if i not in used]
    return rows, fp
if __name__ == "__main__":
    found = json.load(open(sys.argv[1], encoding="utf-8")); truth = load_truth(sys.argv[2])
    rows, fp = score(found, truth)
    for r in rows:
        print(f"{'✓' if r['hit'] else '✗'}{'★' if r['ok30'] else ' '} {r['ad'][:50]:<50} {r['part']:<14} {r['kwh']:>9,.0f} → {r['found']:>9,.0f} ({'' if r['err'] is None else f'{r[chr(101)+chr(114)+chr(114)]:+.0f}%'})")
    print(f"Tapıldı {sum(r['hit'] for r in rows)}/{len(rows)} · ±30% daxilində {sum(r['ok30'] for r in rows)} · yalançı sətir {len(fp)} ({sum(f['kwh'] for f in fp):,.0f} kVt·saat)")
    for f in fp: print("   yalançı:", f["part"], f["start"], f["end"], round(f["kwh"]))
