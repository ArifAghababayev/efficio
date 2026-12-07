# -*- coding: utf-8 -*-
"""Vatora — Optimallaşdırma simulyatoru (istinad tətbiqi, JS: engine/js/optimize.js ilə eyni düsturlar).

Saat-saat iki rejim hesablanır: indiki iş rejimi (baza) və optimallaşdırılmış rejim.
  A. Çiller nasoslarına VFD — sabit sürətli nasos → soyutma yükünə görə sürət.
  B. AHU ventilyatorlarına VFD + CO₂ ilə tələbə uyğun ventilyasiya (DCV).
  C. İşıqlandırmada mövcudluq sensorları.
Baza sistem yükləri ümumi sayğacdan və illik alt-sayğac cəmlərindən kalibrlənir
(saatlıq alt-sayğac datası yoxdur — bu, modeldir, ölçmə deyil).

İstifadə: python3 optimize.py Dataset.xlsx [Avadanliqlar.xlsx]
"""
import json, math, re, sys
import pandas as pd

DEF = dict(
    tariff=0.125,      # AZN/kVt·saat, ƏDV daxil — Tarif Şurası, 29.12.2024, qeyri-əhali "digər" 12,5 qəpik
    co2=0.45,          # kq CO₂/kVt·saat (Vatora ayarı)
    cop=3.0,           # çillerin orta COP-u (Vatora ayarı)
    T0=10.0,           # soyutma balans temperaturu, °C (daxili istilik ilə)
    TH=15.0,           # isitmə balans temperaturu, °C
    occOn=0.10,        # istismar saatı: orta adam sayı zirvənin ≥10 %-i
    pumpShare=0.15,    # nasosların çiller qrupundakı payı (LBNL: 18 %)
    pumpMin=0.50,      # nasosun minimal sürəti (buxarlandırıcının minimal axını)
    pumpExp=2.0,       # güc ∝ sürət^n (kub əvəzinə 2 — təzyiq nəzarəti, konservativ)
    vfdEff=0.97,       # tezlik çeviricisinin FİƏ
    fanMin=0.30,       # ventilyatorun minimal axını
    oaFrac=0.30,       # layihə rejimində xarici havanın təchizatdakı payı
    Rp=2.5, Ra=0.3,    # ASHRAE 62.1 ofis: L/s·nəfər, L/s·m²
    Tsp=24.0,          # daxili soyutma nöqtəsi, °C
    lightFrac=0.60,    # "İşıqlandırma, lift, İT" qrupunda işığın payı
    always=0.15,       # həmişə yanan hissə (dəhliz, təxliyə)
    rooms=660,         # 12 mərtəbə × 55 otaq (təşkilatçılar)
    fanBase="damper",  # bazada ventilyator: "damper" (VAV, VFD-siz) və ya "cav" (sabit həcm)
)
FAN = (0.0013, 0.1470, 0.9506, -0.0998)  # VFD: ASHRAE 90.1 Appendix G, Table G3.1.3.15
DAMP = (0.37073425, 0.97250253, -0.34240761)  # VFD-siz VAV, çıxış damperi: EnergyPlus I/O Reference, Fan:VariableVolume
SHARE_DEF = dict(cool=0.326, ahu=0.218, light=0.103)
ROLES = [("cool", r"çiller|chiller|vrf|soyut|cool"), ("ahu", r"ahu|ventil|hava ötür|air handling"),
         ("boiler", r"qazan|boiler|nasos|pump|isitm"), ("heat", r"qızdır|heater|rozet|socket"),
         ("light", r"işıq|light|lift|elevator|\bit\b"), ("server", r"server|data")]


def fan_curve(s):
    return FAN[0] + FAN[1] * s + FAN[2] * s * s + FAN[3] * s ** 3


def damper_curve(s):
    return DAMP[0] + DAMP[1] * s + DAMP[2] * s * s


def quant(a, q):
    b = sorted(a); i = (len(b) - 1) * q; lo = math.floor(i); hi = math.ceil(i)
    return b[lo] + (b[hi] - b[lo]) * (i - lo)


def simulate(rows, groups, area, staff, P=None):
    """rows: [{h, work, temp, occ, kwh, month}], groups: {role: kWh}."""
    P = dict(DEF, **(P or {}))
    total = sum(r["kwh"] for r in rows)
    G = {k: groups.get(k, SHARE_DEF[k] * total) for k in SHARE_DEF}
    # 1) istismar pəncərəsi: iş günlərində orta adam sayı zirvənin ≥10 %-i olan saatlar
    occH = [0.0] * 24; nH = [0] * 24
    for r in rows:
        if r["work"]: occH[r["h"]] += r["occ"]; nH[r["h"]] += 1
    occH = [o / n if n else 0 for o, n in zip(occH, nH)]
    pk = max(occH) or 1
    win = [o >= P["occOn"] * pk for o in occH]
    on = [r["work"] and win[r["h"]] for r in rows]
    Nd = staff or max(r["occ"] for r in rows) / 0.8
    Ton = [r["temp"] for r, o in zip(rows, on) if o]
    Tdes, Tmin = quant(Ton, 0.995), quant(Ton, 0.005)
    # 2) soyutma yükü (dərəcə-saat): PLR = (T − T0)/(Tlayihə − T0)
    cdh = [max(0.0, r["temp"] - P["T0"]) if o else 0.0 for r, o in zip(rows, on)]
    plrC = [min(1.0, c / max(1e-9, Tdes - P["T0"])) for c in cdh]
    plrH = [min(1.0, max(0.0, P["TH"] - r["temp"]) / max(1e-9, P["TH"] - Tmin)) if o else 0.0 for r, o in zip(rows, on)]
    # A. nasoslar
    plant = [c > 0 for c in cdh]
    nPlant = sum(plant)
    Epump = P["pumpShare"] * G["cool"]
    kwP = Epump / max(1, nPlant)
    pumpB = [kwP if p else 0.0 for p in plant]
    pumpO = [kwP * max(P["pumpMin"], pl) ** P["pumpExp"] / P["vfdEff"] if p else 0.0 for p, pl in zip(plant, plrC)]
    # B. ventilyatorlar + DCV
    nOn = sum(on)
    OAd = P["Rp"] * Nd + P["Ra"] * area                      # L/s, layihə
    Vsup = OAd / P["oaFrac"]
    flow = []
    for r, o, pc, ph in zip(rows, on, plrC, plrH):
        flow.append(max(P["fanMin"], pc, ph, (P["Rp"] * r["occ"] + P["Ra"] * area) / Vsup) if o else 0.0)
    baseCurve = (lambda s: 1.0) if P["fanBase"] == "cav" else damper_curve
    kwF = G["ahu"] / max(1e-9, sum(baseCurve(s) for s, o in zip(flow, on) if o))   # layihə gücü, kVt
    fanB, fanO, oaSave = [], [], []
    for r, o, s in zip(rows, on, flow):
        if not o:
            fanB.append(0.0); fanO.append(0.0); oaSave.append(0.0); continue
        OAr = P["Rp"] * r["occ"] + P["Ra"] * area
        fanB.append(kwF * baseCurve(s)); fanO.append(kwF * fan_curve(s) / P["vfdEff"])
        dV = max(0.0, OAd - OAr) / 1000.0                     # m³/s
        oaSave.append(1.2 * 1.006 * dV * max(0.0, r["temp"] - P["Tsp"]) / P["cop"])  # kW elektrik (yalnız hiss olunan)
    # C. işıqlandırma
    Elt = P["lightFrac"] * G["light"]; c = P["always"]; k = Nd / P["rooms"]
    wB = [1.0 if o else c for o in on]
    kwL = Elt / sum(wB)
    litB, litO = [], []
    for r, o, w in zip(rows, on, wB):
        p = min(1.0, r["occ"] / Nd)
        frac = c + (1 - c) * (1 - (1 - p) ** k)
        litB.append(kwL * w); litO.append(kwL * min(w, frac))
    M = dict(
        A=dict(base=pumpB, opt=pumpO),
        B=dict(base=fanB, opt=[f - s for f, s in zip(fanO, oaSave)]),
        C=dict(base=litB, opt=litO),
    )
    out = dict(window=[h for h in range(24) if win[h]], Nd=Nd, Tdes=Tdes, Tmin=Tmin, kwP=kwP, kwF=kwF, kwL=kwL,
               plantHours=nPlant, onHours=nOn, OAd=OAd, Vsup=Vsup, total=total, groups=G, measures={})
    for key, m in M.items():
        b = sum(m["base"]); o = sum(m["opt"]); s = b - o
        mon = [0.0] * 12
        for r, x, y in zip(rows, m["base"], m["opt"]): mon[r["month"] - 1] += x - y
        out["measures"][key] = dict(base=b, opt=o, save=s, pct=s / b if b else 0, azn=s * P["tariff"], co2t=s * P["co2"] / 1000, monthly=mon)
    out["dcv_part"] = sum(oaSave); out["fan_part"] = sum(fanB) - sum(fanO)
    out["meanFlow"] = sum(flow) / max(1, nOn)
    out["hourly"] = dict(on=on, plrC=plrC, flow=flow, **{k + "b": m["base"] for k, m in M.items()}, **{k + "o": m["opt"] for k, m in M.items()})
    S = sum(m["save"] for m in out["measures"].values())
    out["sum"] = dict(save=S, pct_total=S / total, azn=S * P["tariff"], co2t=S * P["co2"] / 1000,
                      pct_target=S / (G["cool"] + G["ahu"] + Elt))
    return out


def load(path):
    raw = pd.read_excel(path, header=None)
    meta = {}
    for i in range(min(12, len(raw))):
        for j in range(0, raw.shape[1] - 1):
            k = str(raw.iat[i, j]).replace("İ", "I").lower()
            if "sahəsi" in k: meta["area"] = float(raw.iat[i, j + 1])
            if "şçi sayı" in k: meta["staff"] = float(re.findall(r"\d+", str(raw.iat[i, j + 1]))[0])
    hi = next(i for i in range(len(raw)) if str(raw.iat[i, 0]).strip() == "Tarix")
    d = raw.iloc[hi + 1:, :7].dropna(subset=[2]); d.columns = ["date", "hour", "kwh", "day", "hr", "T", "occ"]
    rows = []
    for _, r in d.iterrows():
        dt = pd.to_datetime(r["date"])
        rows.append(dict(h=int(str(r["hour"])[:2]), work=str(r["day"]).startswith("İş"), temp=float(r["T"]),
                         occ=float(r["occ"]), kwh=float(r["kwh"]), month=dt.month))
    return rows, meta


def load_groups(path):
    g = pd.read_excel(path, header=None); out = {}
    for _, r in g.iterrows():
        name, v = str(r[0]), r[1]
        try: v = float(v)
        except (TypeError, ValueError): continue
        if v != v or "cəmi" in name.lower(): continue
        for role, rx in ROLES:
            if re.search(rx, name, re.I): out[role] = out.get(role, 0) + v; break
    return out


if __name__ == "__main__":
    rows, meta = load(sys.argv[1])
    groups = load_groups(sys.argv[2]) if len(sys.argv) > 2 else {}
    res = simulate(rows, groups, meta.get("area", 18600), meta.get("staff"))
    for k in ("A", "B", "C"):
        m = res["measures"][k]; m = {x: (round(y, 2) if isinstance(y, float) else y) for x, y in m.items() if x != "monthly"}
        print(k, m)
    print("sum", {k: round(v, 4) for k, v in res["sum"].items()})
    print({k: (round(v, 2) if isinstance(v, float) else v) for k, v in res.items() if k not in ("measures", "sum", "groups", "hourly")})
    print("dcv", round(res["dcv_part"], 1), "fan", round(res["fan_part"], 1))
