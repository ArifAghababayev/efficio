"""Efficio ML API: lets the React website use the XGBoost engine.

Run:   uvicorn api:app --port 8000          (from the ml/ folder, venv active)
Docs:  http://localhost:8000/docs

Endpoints
  GET  /api/health      is the engine up? (the website checks this every 20 s)
  POST /api/analyze     upload one or more files (hourly data, optional equipment sub-meter table)
                        -> findings, KPIs, chart series, waste per equipment group
  GET  /api/sample      the same for the synthetic sample building

Files are analysed in memory and never written to disk or logged.
"""
from __future__ import annotations

import io
import math
import os
import time

import numpy as np
import pandas as pd
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.concurrency import run_in_threadpool
from typing import List, Optional
from fastapi.middleware.cors import CORSMiddleware

import config as C
import ml_engine as M

MAX_BYTES = 50 * 1024 * 1024
HOURLY_LIMIT = 24 * 62        # send hour-by-hour series for up to ~2 months, daily beyond that

app = FastAPI(title="Efficio ML API", version="1.1")

# The website runs on localhost:5173 (npm run dev) or 4173 (npm run preview), on Vercel (*.vercel.app) or GitHub Pages.
# Add more origins with EFFICIO_ORIGINS="https://a.example,https://b.example".
origins = ["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:4173", "http://127.0.0.1:4173"]
origins += [o.strip() for o in os.getenv("EFFICIO_ORIGINS", "").split(",") if o.strip()]
app.add_middleware(CORSMiddleware, allow_origins=origins, allow_origin_regex=r"https://([a-z0-9-]+\.github\.io|[a-z0-9-]+\.vercel\.app)",
                   allow_methods=["GET", "POST"], allow_headers=["*"])


def _num(v, nd=2):
    if v is None or (isinstance(v, float) and (math.isnan(v) or math.isinf(v))):
        return None
    if isinstance(v, (np.bool_, bool)):
        return bool(v)
    if isinstance(v, (np.integer,)):
        return int(v)
    if isinstance(v, (np.floating, float)):
        return round(float(v), nd)
    return v


def _iso(t):
    return pd.Timestamp(t).strftime("%Y-%m-%dT%H:%M")


def to_json(res: M.Result, name: str, prices: M.Prices, ms: int, files: list | None = None, equip: dict | None = None) -> dict:
    d, F, S = res.data, res.findings, res.summary
    has_gas = "waste_m3" in d
    findings = []
    for _, f in F.iterrows():
        findings.append({
            "id": f["id"], "cause": f["cause"], "title": f["title"], "start": _iso(f["start"]), "end": _iso(f["end"]),
            "hours": int(f["hours"]), "days": int(f["days"]),
            "kwh": _num(f["waste_kwh"], 1), "m3": _num(f["waste_m3"], 1), "azn": _num(f["waste_azn"], 2),
            "co2_kg": _num(f["co2_kg"], 1), "potential_azn": _num(f["potential_azn"], 2),
            "effectiveness": _num(f["effectiveness"]), "confidence": f["confidence"], "owner": f["owner"],
            "action": f["action"], "evidence": f["evidence"], "drivers": f.get("drivers", ""),
            "equipment": f.get("equipment", "") or "",
        })
    causes = []
    if len(F):
        g = F.groupby(["cause", "title"], as_index=False).agg(
            n=("id", "count"), kwh=("waste_kwh", "sum"), m3=("waste_m3", "sum"), azn=("waste_azn", "sum"),
            potential_azn=("potential_azn", "sum")).sort_values("azn", ascending=False)
        causes = [{k: _num(v, 1) if not isinstance(v, str) else v for k, v in r.items()} for r in g.to_dict("records")]

    cols = ["kwh", "expected_kwh", "waste_kwh"] + (["gas_m3", "expected_m3", "waste_m3"] if has_gas else [])
    daily = d.set_index("timestamp")[cols].resample("D").sum()
    temp = d.set_index("timestamp")["outdoor_temp_c"].resample("D").mean() if "outdoor_temp_c" in d else None

    def pack(frame, fmt):
        out = {"t": [x.strftime(fmt) for x in frame.index]}
        for c in cols:
            out[c] = [round(float(v), 1) for v in frame[c]]
        return out

    series = {"daily": pack(daily, "%Y-%m-%d")}
    if temp is not None:
        series["daily"]["temp"] = [None if np.isnan(v) else round(float(v), 1) for v in temp]
    if len(d) <= HOURLY_LIMIT:
        h = d.set_index("timestamp")[cols]
        series["hourly"] = pack(h, "%Y-%m-%dT%H:%M")
        series["hourly"]["finding"] = d["finding"].tolist()

    info = res.info
    return {
        "engine": {"name": "Efficio ML", "model": "XGBoost energy twin (5-fold out-of-fold)", "explainer": "SHAP", "ms": ms},
        "source": {"name": name, "rows": info.rows, "from": _iso(info.period[0]), "to": _iso(info.period[1]),
                   "header_row": info.header_row + 1, "workday_source": info.workday_source, "gaps_filled": info.gaps_filled, "meter_errors": getattr(info, "meter_errors", 0),
                   "columns": info.columns, "has_gas": has_gas},
        "prices": prices.__dict__,
        "params": res.params,
        "quality": {k: _num(v) for k, v in res.quality.items()},
        "gas_quality": {k: _num(v) for k, v in res.gas_quality.items()},
        "summary": {k: _num(v) for k, v in S.items()},
        "findings": findings,
        "causes": causes,
        "series": series,
        "files": files or [{"name": name, "role": "hourly"}],
        "equipment": None if equip is None else {
            "submeter_vs_main": _num(equip["submeter_vs_main"], 4),
            "groups": [{"name": g["name"], "role": g["role"], "annual_kwh": _num(g["kwh"], 1), "share": _num(g["share"], 4),
                        "waste_kwh": _num(g["waste_kwh"], 1), "waste_azn": _num(g["waste_azn"], 2),
                        "waste_pct_of_group": _num(g["waste_pct_of_group"], 4)} for _, g in equip["groups"].iterrows()],
        },
    }


def _analyze(uploads: list[tuple[str, bytes]], prices: M.Prices) -> dict:
    """Sort the uploaded files into hourly data and an equipment table, then run the engine."""
    t0 = time.perf_counter()
    hourly, equipment, files = [], None, []
    for name, raw in uploads:
        try:
            df, info = M.load_dataset(io.BytesIO(raw), name=name)
            hourly.append((name, df, info))
            continue
        except ValueError as e_hourly:
            err = str(e_hourly)
        try:
            eq = M.load_equipment(io.BytesIO(raw), name=name)
            if equipment is None:
                equipment = (name, eq)
                files.append({"name": name, "role": "equipment", "groups": len(eq)})
            else:
                files.append({"name": name, "role": "ignored", "reason": "a second equipment table"})
        except ValueError:
            files.append({"name": name, "role": "ignored", "reason": err})
    if not hourly:
        raise HTTPException(422, "None of the files has hourly data (a time column and an electricity kWh column).")
    hourly.sort(key=lambda h: -h[2].rows)
    name, df, info = hourly[0]
    files.insert(0, {"name": name, "role": "hourly", "rows": info.rows})
    files += [{"name": n, "role": "ignored", "reason": "another hourly file; the longest one is used"} for n, _, _ in hourly[1:]]
    try:
        res = M.analyze(df, prices, info=info)
    except ValueError as e:
        raise HTTPException(422, str(e))
    equip = M.attach_equipment(res, equipment[1]) if equipment else None
    return to_json(res, name, prices, int((time.perf_counter() - t0) * 1000), files, equip)


@app.get("/api/health")
def health():
    return {"ok": True, "engine": "xgboost", "version": app.version}


@app.post("/api/analyze")
async def analyze(files: Optional[List[UploadFile]] = File(None), file: Optional[UploadFile] = File(None),
                  elec_azn_per_kwh: float = Form(C.ELECTRICITY_AZN_PER_KWH),
                  gas_azn_per_m3: float = Form(C.GAS_AZN_PER_M3),
                  elec_kg_co2_per_kwh: float = Form(C.GRID_KG_CO2_PER_KWH),
                  gas_kg_co2_per_m3: float = Form(C.GAS_KG_CO2_PER_M3)):
    items = (files or []) + ([file] if file else [])
    if not items:
        raise HTTPException(400, "Send at least one file")
    if len(items) > 10:
        raise HTTPException(400, "At most 10 files at a time")
    uploads, total = [], 0
    for f in items:
        name = f.filename or "upload.csv"
        if not name.lower().endswith((".csv", ".txt", ".xlsx", ".xlsm", ".xls")):
            raise HTTPException(415, f"{name}: upload .csv or .xlsx files")
        raw = await f.read(MAX_BYTES + 1)
        total += len(raw)
        if len(raw) > MAX_BYTES or total > MAX_BYTES:
            raise HTTPException(413, "Files are larger than 50 MB in total")
        uploads.append((name, raw))
    # the model training is CPU work: run it off the event loop so /api/health keeps answering meanwhile
    return await run_in_threadpool(_analyze, uploads, M.Prices(elec_azn_per_kwh, gas_azn_per_m3, elec_kg_co2_per_kwh, gas_kg_co2_per_m3))


@app.get("/api/sample")
def sample(elec_azn_per_kwh: float = C.ELECTRICITY_AZN_PER_KWH, gas_azn_per_m3: float = C.GAS_AZN_PER_M3,
           elec_kg_co2_per_kwh: float = C.GRID_KG_CO2_PER_KWH, gas_kg_co2_per_m3: float = C.GAS_KG_CO2_PER_M3):
    path = os.path.join(os.path.dirname(__file__), "data", "synthetic.csv")
    if os.path.exists(path):
        with open(path, "rb") as fh:
            raw = fh.read()
    else:
        # generate in memory; saving is optional (Vercel's file system is read-only)
        import generate_data as G
        df, labels, events = G.generate(days=30)
        raw = df.to_csv(index=False).encode()
        try:
            os.makedirs(os.path.dirname(path), exist_ok=True)
            df.to_csv(path, index=False)
            labels.to_csv(path.replace(".csv", "_labels.csv"), index=False)
            events.to_csv(path.replace(".csv", "_events.csv"), index=False)
        except OSError:
            pass
    return _analyze([("synthetic.csv", raw)], M.Prices(elec_azn_per_kwh, gas_azn_per_m3, elec_kg_co2_per_kwh, gas_kg_co2_per_m3))
