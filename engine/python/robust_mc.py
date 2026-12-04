# Dayanıqlılıq: 30 süni bina (montecarlo.py ilə eyni, seed 2026) × sütun variantları, fayl oxuyucudan keçməklə
import sys, os, json, numpy as np, pandas as pd
from multiprocessing import Pool
sys.path.insert(0, "/home/claude/vatora")
import montecarlo as M, vatora_detect as V, core_rule as C
D = "/home/claude/vatora/robust_files/mc"; os.makedirs(D, exist_ok=True)
VAR = {"tam": None, "temperatur yox": ["temp"], "insan sayı yox": ["occ"], "bayraqlar yox": ["day", "whour"],
       "yalnız tarix+saat+enerji": ["temp", "occ", "day", "whour"]}
rng = np.random.default_rng(2026); B = []
for b in range(30):
    n_ev = 0 if b < 5 else int(rng.integers(3, 7))
    df, truth = M.make_building(rng, n_ev)
    t = pd.DataFrame({"Tarix": df["dkey"], "Saat": df["h"].map(lambda h: f"{h:02d}:00"), "Sərfiyyat kVt·saat": df["kwh"].round(2),
                      "İş / qeyri-iş günü": np.where(df["work"], "İş günü", "Qeyri-iş günü"),
                      "İş / qeyri-iş saatı": np.where(df["part"] == "iş saatları", "İş saatı", "Qeyri-iş saatı"),
                      "Temperatur": df["temp"].round(1), "İşçi sayı": df["occ"].round(0)})
    B.append((b, t, truth, float(df["kwh"].sum())))
COLS = {"temp": "Temperatur", "occ": "İşçi sayı", "day": "İş / qeyri-iş günü", "whour": "İş / qeyri-iş saatı"}
def job(a):
    b, t, truth, tot, vn = a
    drop = [COLS[c] for c in (VAR[vn] or [])]
    p = f"{D}/b{b}_{vn.replace(' ', '_').replace('+', '')}.csv"; t.drop(columns=drop).to_csv(p, index=False)
    d, q = V.load_dataset(p); _, f = C.detect(d)
    found = [dict(part=e["part"], start=e["start"], end=e["end"], kwh=e["kwh"]) for e in f]
    res, fp = M.score(found, truth)
    return dict(b=b, v=vn, n=len(truth), hit=sum(r["hit"] for r in res), ok=sum(r["ok"] for r in res), fp=fp / tot,
                wh=d.attrs["work_hours"], wdays=q["iş günü"], types=[(r["type"], r["hit"], r["ok"]) for r in res])
if __name__ == "__main__":
    jobs = [(b, t, tr, tot, vn) for (b, t, tr, tot) in B for vn in VAR]
    with Pool(2) as P:
        out = P.map(job, jobs, chunksize=1)
    json.dump(out, open("/home/claude/vatora/robust_mc.json", "w"), ensure_ascii=False, default=str)
    df = pd.DataFrame(out)
    s = df.groupby("v").agg(n=("n", "sum"), hit=("hit", "sum"), ok=("ok", "sum"), fp_mean=("fp", "mean"), fp_max=("fp", "max"))
    s["tapılan %"] = (100 * s.hit / s.n).round(1); s["dəqiq %"] = (100 * s.ok / s.n).round(1)
    s["yalançı orta %"] = (100 * s.fp_mean).round(2); s["yalançı maks %"] = (100 * s.fp_max).round(2)
    print(s[["n", "tapılan %", "dəqiq %", "yalançı orta %", "yalançı maks %"]].to_string())
    print(df.groupby("v")["wdays"].describe()[["min", "max"]])
    print(df.groupby("v")["wh"].agg(lambda x: pd.Series([str(v[0]) + "-" + str(v[-1] + 1) for v in x]).value_counts().to_dict()))
