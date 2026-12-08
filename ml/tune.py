"""Tune Efficio's detection settings from ground truth and the team's feedback.

Where the score comes from
  1. Synthetic buildings with known, injected waste (generate_data.py): hour-level F1.
  2. Team labels in ml/labels/*.json (exported from the AI tab: "Düzdür" / "Səhv həyəcan"),
     scored on the matching hourly file in ml/train_data/: share of labels the engine gets right
     (real waste found, false alarms not raised).
  Score = average of the two parts (synthetic only, when there are no usable labels), 0-100.

Usage
  python tune.py                     report the current settings (ml/tuned.json or defaults)
  python tune.py --search --write    search better settings, write ml/tuned.json if the score improves
  python tune.py --check             fail (exit 1) if the current code scores worse than tuned.json says (for PRs)

The XGBoost twin is fitted once per dataset; only the cheap detection step is repeated.
"""
from __future__ import annotations

import argparse
import itertools
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
import pandas as pd

import generate_data as G
import ml_engine as M

HERE = Path(__file__).parent
LABELS_DIR = HERE / "labels"
DATA_DIR = HERE / "train_data"

# values the search may try for each setting
GRID = {
    "z_min": [2.5, 3.0, 3.5, 4.0, 4.5, 5.0, 6.0],
    "rel_min": [0.04, 0.06, 0.08, 0.10, 0.12, 0.16],
    "min_hours": [1, 2, 3, 4],
    "max_gap_h": [1, 2, 3],
    "weekend_k": [0.3, 0.5, 0.8, 1.2, 2.0],
    "merge_gap_h": [24, 48, 72, 120],
    "unexplained_min_z": [0, 4, 6, 8, 12, 20, 1e9],   # 1e9 = never report "unexplained"
    "min_kwh": [0, 50, 100, 200, 400],
}
SYNTHETIC = [dict(days=120, seed=11, start="2025-01-06"), dict(days=365, seed=3, start="2025-01-06")]
MIN_GAIN = 0.5          # points needed before new settings replace the old ones
MAX_SYNTH_DROP = 2.0    # labels may not buy a better score by breaking the ground-truth part


# ─────────────────────────────── datasets ───────────────────────────────────
def synthetic_sets():
    out = []
    for spec in SYNTHETIC:
        df, labels, _ = G.generate(**spec)
        df["timestamp"] = pd.to_datetime(df["timestamp"])
        out.append({"name": f"synthetic {spec['days']}d (seed {spec['seed']})", "P": M.prepare(df), "truth": labels})
    return out


def _find_data(name: str) -> Path | None:
    if not DATA_DIR.exists():
        return None
    for p in DATA_DIR.iterdir():
        if p.name.lower() == name.lower():
            return p
    stem = Path(name).stem.lower()
    for p in DATA_DIR.iterdir():
        if p.stem.lower() == stem:
            return p
    return None


def label_sets(log):
    """Group label files by source file; when teammates disagree on a finding, the majority wins (ties dropped)."""
    groups: dict[str, dict] = {}
    for f in sorted(LABELS_DIR.glob("*.json")) if LABELS_DIR.exists() else []:
        try:
            doc = json.loads(f.read_text(encoding="utf-8"))
        except ValueError as e:
            log(f"  ! {f.name}: not valid JSON ({e}), skipped")
            continue
        src = doc.get("source", {})
        g = groups.setdefault(src.get("name", ""), {"source": src, "votes": {}, "files": []})
        g["files"].append(f.name)
        for lab in doc.get("labels", []):
            k = (lab["start"], lab["end"])
            g["votes"].setdefault(k, []).append(lab)
    out = []
    for name, g in groups.items():
        path = _find_data(name)
        if path is None:
            log(f"  ! labels for '{name}' ({', '.join(g['files'])}): no matching file in ml/train_data/, skipped")
            continue
        items = []
        for (start, end), votes in g["votes"].items():
            real = sum(v["verdict"] == "real" for v in votes)
            false = sum(v["verdict"] == "false" for v in votes)
            if real == false:
                continue
            causes = [v.get("correct_cause") or v["cause"] for v in votes if v["verdict"] == "real"]
            items.append({"start": pd.Timestamp(start), "end": pd.Timestamp(end) + pd.Timedelta(minutes=59),
                          "real": real > false, "cause": max(set(causes), key=causes.count) if causes else None})
        if not items:
            continue
        df, info = M.load_dataset(path)
        out.append({"name": f"{path.name} ({len(items)} labels from {len(g['files'])} file(s))", "P": M.prepare(df), "labels": items})
    return out


# ─────────────────────────────── scoring ────────────────────────────────────
def score_synthetic(res: M.Result, truth: pd.DataFrame) -> dict:
    ev = M.evaluate(res, truth)
    p, r = ev["hour_precision"], ev["hour_recall"]
    f1 = 2 * p * r / (p + r) if p + r else 0.0
    return {"f1": f1, "precision": p, "recall": r, "kwh_ratio": ev["kwh_ratio"]}


def score_labels(res: M.Result, items: list[dict]) -> dict:
    """A label counts as found when the engine flags at least a quarter of its hours (or 3 hours) —
    matched on flagged hours, not date ranges, because a weekend finding spans the whole year."""
    d = res.data
    ts, fid = d["timestamp"].to_numpy(), d["finding"].to_numpy()
    cause_of = dict(zip(res.findings["id"], res.findings["cause"])) if len(res.findings) else {}
    ok = cause_ok = cause_n = 0
    misses = []
    for it in items:
        win = (ts >= np.datetime64(it["start"])) & (ts <= np.datetime64(it["end"]))
        flagged = fid[win & (fid != "")]
        found = len(flagged) >= min(3, max(1, win.sum() // 4))
        if it["real"]:
            ok += found
            if found and it["cause"]:
                cause_n += 1
                cause_ok += it["cause"] in {cause_of.get(x) for x in set(flagged)}
            if not found:
                misses.append(f"missed real waste {it['start']:%d.%m %H:%M}")
        else:
            ok += not found
            if found:
                misses.append(f"false alarm still raised {it['start']:%d.%m %H:%M}")
    return {"accuracy": ok / len(items), "cause_accuracy": cause_ok / cause_n if cause_n else None, "n": len(items), "misses": misses}


def evaluate_all(params: dict, syn, lab) -> dict:
    s_parts = [score_synthetic(M.detect(d["P"], params=params, explain=False), d["truth"]) for d in syn]
    l_parts = [score_labels(M.detect(d["P"], params=params, explain=False), d["labels"]) for d in lab]
    syn_score = 100 * float(np.mean([p["f1"] for p in s_parts]))
    if l_parts:
        n = sum(p["n"] for p in l_parts)
        lab_score = 100 * sum(p["accuracy"] * p["n"] for p in l_parts) / n
        total = 0.5 * syn_score + 0.5 * lab_score
    else:
        lab_score, total = None, syn_score
    return {"score": round(total, 2), "synthetic": round(syn_score, 2), "labels": None if lab_score is None else round(lab_score, 2),
            "detail_synthetic": s_parts, "detail_labels": l_parts}


def search(start: dict, syn, lab, log) -> tuple[dict, dict]:
    """Coordinate descent: change one setting at a time, keep any improvement, repeat until nothing improves."""
    best_p, best = dict(start), evaluate_all(start, syn, lab)
    log(f"  start: {best['score']:.2f}")
    for rnd in range(4):
        improved = False
        for key, values in GRID.items():
            for v in values:
                if v == best_p[key]:
                    continue
                cand = {**best_p, key: v}
                r = evaluate_all(cand, syn, lab)
                if r["score"] > best["score"] + 1e-9:
                    best_p, best, improved = cand, r, True
                    log(f"  round {rnd + 1}: {key} = {v} -> {r['score']:.2f}")
        if not improved:
            break
    # finally try pairs of the two strongest settings together
    for z, rel in itertools.product(GRID["z_min"], GRID["rel_min"]):
        cand = {**best_p, "z_min": z, "rel_min": rel}
        r = evaluate_all(cand, syn, lab)
        if r["score"] > best["score"] + 1e-9:
            best_p, best = cand, r
            log(f"  pair: z_min = {z}, rel_min = {rel} -> {r['score']:.2f}")
    return best_p, best


# ─────────────────────────────── report ─────────────────────────────────────
def report(title: str, params: dict, r: dict, syn, lab) -> str:
    lines = [f"### {title}", "", f"**Score {r['score']:.1f} / 100**  (ground truth {r['synthetic']:.1f}"
             + (f", team labels {r['labels']:.1f})" if r["labels"] is not None else ", no usable team labels yet)"), "",
             "| Setting | Value |", "|---|---|"] + [f"| `{k}` | {v} |" for k, v in params.items()]
    lines += ["", "| Dataset | Result |", "|---|---|"]
    for d, p in zip(syn, r["detail_synthetic"]):
        lines.append(f"| {d['name']} | F1 {p['f1']:.0%} · precision {p['precision']:.0%} · recall {p['recall']:.0%} · kWh found {p['kwh_ratio']:.0%} |")
    for d, p in zip(lab, r["detail_labels"]):
        c = f" · right cause {p['cause_accuracy']:.0%}" if p["cause_accuracy"] is not None else ""
        lines.append(f"| {d['name']} | {p['accuracy']:.0%} of labels right{c} |")
    misses = [m for p in r["detail_labels"] for m in p["misses"]]
    if misses:
        lines += ["", "Still wrong: " + "; ".join(misses[:12]) + (" …" if len(misses) > 12 else "")]
    return "\n".join(lines) + "\n"


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--search", action="store_true", help="look for better settings")
    ap.add_argument("--write", action="store_true", help="save to ml/tuned.json when the score improves")
    ap.add_argument("--check", action="store_true", help="exit 1 if the current settings score below tuned.json")
    ap.add_argument("--summary", help="also append the markdown report to this file (GitHub step summary)")
    args = ap.parse_args()
    log = lambda m: print(m, flush=True)

    stored = json.loads(M.TUNED_FILE.read_text(encoding="utf-8")) if M.TUNED_FILE.exists() else {}
    current = M.load_params()
    log("Preparing datasets (fitting the XGBoost twin once per dataset)…")
    syn = synthetic_sets()
    lab = label_sets(log)
    log(f"  {len(syn)} synthetic building(s), {len(lab)} labelled file(s)")
    now = evaluate_all(current, syn, lab)
    md = report("Current settings", current, now, syn, lab)

    if args.check:
        ref = stored.get("score")
        print(md)
        if args.summary:
            Path(args.summary).open("a", encoding="utf-8").write(md)
        if ref is not None and now["score"] < ref - 1.0:
            print(f"FAIL: score {now['score']:.2f} is below the stored {ref:.2f}. This change makes the AI less precise.")
            sys.exit(1)
        print(f"OK: score {now['score']:.2f}" + (f" (stored {ref:.2f})" if ref is not None else ""))
        return

    if args.search:
        log("Searching…")
        best_p, best = search(current, syn, lab, log)
        gain = best["score"] - now["score"]
        synth_drop = now["synthetic"] - best["synthetic"]
        accept = gain >= MIN_GAIN and synth_drop <= MAX_SYNTH_DROP and bool(lab)   # never retune on our own generator alone
        md += "\n" + report("Best settings found", best_p, best, syn, lab)
        if not lab:
            md += "\nNo team labels with matching data yet, so the settings are not changed. Add files to ml/labels/ and ml/train_data/.\n"
        md += f"\n{'**Accepted**' if accept else '**Kept the current settings**'}: score change {gain:+.2f} " \
              f"(needs ≥ +{MIN_GAIN}), ground-truth change {-synth_drop:+.2f} (may not fall more than {MAX_SYNTH_DROP}).\n"
        if accept and args.write:
            M.TUNED_FILE.write_text(json.dumps({
                "params": best_p, "score": best["score"], "synthetic": best["synthetic"], "labels": best["labels"],
                "labels_used": sum(p["n"] for p in best["detail_labels"]),
                "updated": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC"),
            }, indent=2) + "\n", encoding="utf-8")
            log(f"Wrote {M.TUNED_FILE.name}: score {now['score']:.2f} -> {best['score']:.2f}")
        elif args.write and not stored:
            # first run: record the baseline so later checks have something to compare with
            M.TUNED_FILE.write_text(json.dumps({"params": current, "score": now["score"], "synthetic": now["synthetic"],
                                                "labels": now["labels"], "labels_used": sum(p["n"] for p in now["detail_labels"]),
                                                "updated": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")}, indent=2) + "\n",
                                     encoding="utf-8")
            log(f"Wrote baseline {M.TUNED_FILE.name}: score {now['score']:.2f}")
    print(md)
    if args.summary:
        Path(args.summary).open("a", encoding="utf-8").write(md)


if __name__ == "__main__":
    main()
