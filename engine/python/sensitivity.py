"""Həssaslıq analizi: əsas qaydanın hər həddi bir neçə dəyərlə sınanır.
Eyni 30 süni bina (montecarlo.py, seed 2026), 7 israflı sınaq faylı və 2025 faylı."""
import sys, json, inspect, time
import numpy as np, pandas as pd
from multiprocessing import Pool
sys.path.insert(0, "/home/claude/vatora")
import vatora_detect as V, core_rule as C, montecarlo as M

# qəbul şərtindəki 2σ kodda sabitdir; sınaq üçün parametrə çevrilir (istehsal koduna toxunulmur)
src = inspect.getsource(C.detect).replace("day_mean < 2.0 * s", 'day_mean < R.get("accept_k", 2.0) * s')
assert "accept_k" in src
NS = dict(C.__dict__); exec(src, NS); detect = NS["detect"]

VARIANTS = [("baza", {})]
VARIANTS += [(f"min_rel={v}", {"min_rel": v}) for v in (0.05, 0.06, 0.10, 0.12)]
VARIANTS += [(f"qəbul={v}σ", {"accept_k": v}) for v in (1.5, 2.5, 3.0)]
VARIANTS += [(f"başlama={v}σ", {"sigma_k": v}) for v in (2.0, 4.0)]
VARIANTS += [(f"pəncərə=±{v}", {"temp_window_c": v}) for v in (0.5, 1.0)]
VARIANTS += [(f"boşluq={v}", {"max_gap": v}) for v in (1, 3)]
VARIANTS += [(f"min_həcm={v}", {"min_share": v}) for v in (0.0001, 0.0005)]
if len(sys.argv) > 1 and sys.argv[1] == "extra":
    VARIANTS = [("min_rel=0.07", {"min_rel": 0.07}), ("6% + 0,01%", {"min_rel": 0.06, "min_share": 0.0001}), ("6% + boşluq 1", {"min_rel": 0.06, "max_gap": 1})]
    VARIANTS += [(f"təkrar={v}", {"iterations": v}) for v in (3, 4, 6, 8)]


def buildings():
    rng = np.random.default_rng(2026)
    out = []
    for b in range(30):
        n_ev = 0 if b < 5 else int(rng.integers(3, 7))
        out.append(M.make_building(rng, n_ev))
    return out


BLD = None
REAL = SYN = SYN_TRUTH = None


def init():
    global BLD, REAL, SYN
    BLD = buildings()
    REAL, _ = V.load_dataset("/home/claude/vatora/data/dataset_2025.xlsx")
    SYN, _ = V.load_dataset("/home/claude/vatora/data/sintetik_test_bina.xlsx")


def task(arg):
    vi, b = arg
    name, over = VARIANTS[vi]
    R = dict(C.RULE); R.update(over)
    if b == "real":
        f = detect(REAL, R)[1]
        return vi, b, {"kwh": sum(e["kwh"] for e in f), "n": len(f)}
    if b == "syn":
        f = detect(SYN, R)[1]
        return vi, b, {"found": [dict(part=e["part"], start=str(e["start"]), end=str(e["end"]), kwh=e["kwh"]) for e in f]}
    df, truth = BLD[b]
    f = [dict(part=e["part"], start=e["start"], end=e["end"], kwh=e["kwh"]) for e in detect(df, R)[1]]
    res, fp = M.score(f, truth)
    return vi, b, {"res": [(r["hit"], r["ok"]) for r in res], "fp": fp, "annual": float(df["kwh"].sum()),
                   "true": sum(t["kwh"] for t in truth), "tap": sum(e["kwh"] for e in f)}


if __name__ == "__main__":
    t0 = time.time()
    jobs = [(vi, b) for vi in range(len(VARIANTS)) for b in (list(range(30)) if not VARIANTS[vi][0].startswith("təkrar") else []) + ["real", "syn"]]
    out = []
    with Pool(2, initializer=init) as p:
        for k, r in enumerate(p.imap_unordered(task, jobs, chunksize=2)):
            out.append(r)
            if k % 40 == 0:
                print(k, len(jobs), round(time.time() - t0), flush=True)
    json.dump([[vi, b, d] for vi, b, d in out], open("/home/claude/vatora/sensitivity_raw" + ("_extra" if len(sys.argv) > 1 else "") + ".json", "w"), default=str)
    print("done", round(time.time() - t0))
