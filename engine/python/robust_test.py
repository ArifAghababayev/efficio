# -*- coding: utf-8 -*-
"""Dayanıqlılıq sınağı: eyni datanı fərqli formatlarda / çatışmayan sütunlarla yazıb detektoru işlədir."""
import sys, os, json, time
import numpy as np, pandas as pd
sys.path.insert(0, "/home/claude/vatora")
import vatora_detect as V
import core_rule as C

OUT = "/home/claude/vatora/robust_files"
os.makedirs(OUT, exist_ok=True)


def base_table(path):
    d, _ = V.load_dataset(path)
    t = pd.DataFrame({
        "date": d["date"].dt.strftime("%Y-%m-%d"), "hour": d["h"].map(lambda h: f"{h:02d}:00"),
        "kwh": d["kwh"].round(2), "day": np.where(d["work"], "İş günü", "Qeyri-iş günü"),
        "whour": np.where(d["whour"], "İş saatı", "Qeyri-iş saatı"), "temp": d["temp"], "occ": d["occ"].round(0)})
    return t


def variants(t):
    v = {}
    v["1 İngiliscə adlar, qarışıq sıra, CSV ; və vergüllü onluq"] = ("csv;", t.rename(columns={
        "date": "Date", "hour": "Hour", "kwh": "Electricity consumption (kWh)", "day": "Day type",
        "whour": "Working hour", "temp": "Outdoor temperature", "occ": "Occupancy"})[
        ["Outdoor temperature", "Occupancy", "Date", "Electricity consumption (kWh)", "Hour", "Working hour", "Day type"]])
    r = pd.DataFrame({"Дата и время": t["date"] + " " + t["hour"], "Потребление, кВт·ч": t["kwh"],
                      "Температура наружная": t["temp"], "Число сотрудников": t["occ"],
                      "Тип дня": np.where(t["day"] == "İş günü", "рабочий", "выходной")})
    v["2 Rusca adlar, tarix+saat bir sütunda, saat bayrağı yoxdur"] = ("xlsx", r)
    g = t.copy(); g.columns = [f"X{i}" for i in range(7)]
    v["3 Mənasız adlar (X0…X6): yalnız məzmuna görə"] = ("xlsx", g)
    v["4 Temperatur yoxdur"] = ("xlsx", t.drop(columns=["temp"]))
    v["5 İnsan sayı yoxdur"] = ("xlsx", t.drop(columns=["occ"]))
    v["6 İş günü və iş saatı bayraqları yoxdur"] = ("xlsx", t.drop(columns=["day", "whour"]))
    v["7 Yalnız tarix, saat, enerji"] = ("xlsx", t[["date", "hour", "kwh"]])
    v["8 Yalnız enerji (tarix yoxdur)"] = ("xlsx", t[["kwh"]].rename(columns={"kwh": "Enerji"}))
    q = t.loc[t.index.repeat(4)].reset_index(drop=True)
    mins = np.tile([0, 15, 30, 45], len(t))
    q["Vaxt"] = pd.to_datetime(q["date"] + " " + q["hour"]) + pd.to_timedelta(mins, unit="m")
    q["Sayğac göstəricisi, kVt·saat"] = (q["kwh"] / 4).cumsum().round(3) + 100000
    v["9 15 dəqiqəlik, sayğacın yığılan göstəricisi"] = ("xlsx", q[["Vaxt", "Sayğac göstəricisi, kVt·saat", "temp", "occ", "day", "whour"]])
    return v


def write(kind, df, name):
    p = os.path.join(OUT, name)
    if kind == "csv;":
        p += ".csv"
        x = df.copy()
        for c in x.columns:
            if x[c].dtype.kind == "f":
                x[c] = x[c].map(lambda z: f"{z}".replace(".", ","))
        x.to_csv(p, sep=";", index=False)
    else:
        p += ".xlsx"
        df.to_excel(p, index=False)
    return p


def score(found, truth):
    hit = ok = 0
    for _, t in truth.iterrows():
        m = [f for f in found if f["part"] == t["hisse"] and f["start"] <= t["son"] and f["end"] >= t["bas"]]
        k = sum(f["kwh"] for f in m)
        hit += bool(m); ok += bool(m) and abs(k / t["kwh"] - 1) <= 0.3
    fp = sum(f["kwh"] for f in found if not any(f["part"] == t["hisse"] and f["start"] <= t["son"] and f["end"] >= t["bas"] for _, t in truth.iterrows()))
    return hit, ok, fp


if __name__ == "__main__":
    which = sys.argv[1] if len(sys.argv) > 1 else "sint"
    src = {"sint": "data/sintetik_test_bina.xlsx", "2025": "data/dataset_2025.xlsx"}[which]
    truth = pd.read_csv("/home/claude/vatora/data/sintetik_heqiqet.csv") if which == "sint" else None
    t = base_table("/home/claude/vatora/" + src)
    res = []
    for name, (kind, df) in variants(t).items():
        p = write(kind, df, f"{which}_{name.split()[0]}")
        t0 = time.time()
        try:
            d, q = V.load_dataset(p)
            _, f = C.detect(d)
        except Exception as e:
            res.append(dict(variant=name, error=repr(e))); print(name, "XƏTA", e, flush=True); continue
        found = [dict(part=e["part"], start=e["start"], end=e["end"], kwh=e["kwh"]) for e in f]
        r = dict(variant=name, n=len(f), kwh=round(sum(e["kwh"] for e in f)), sec=round(time.time() - t0, 1),
                 workdays=q["iş günü"], wh=d.attrs["work_hours"][0] if d.attrs["work_hours"] else None,
                 wh_end=d.attrs["work_hours"][-1] + 1 if d.attrs["work_hours"] else None,
                 src={k: v for k, v in q.items() if k.startswith("Mənbə") or k.startswith("Qeyd")})
        if truth is not None:
            r["hit"], r["ok"], r["fp"] = score(found, truth); r["fp"] = round(r["fp"])
        r["periods"] = [(e["part"], e["start"], e["end"], round(e["kwh"])) for e in f]
        res.append(r)
        print(json.dumps({k: v for k, v in r.items() if k not in ("src", "periods")}, ensure_ascii=False), flush=True)
    json.dump(res, open(f"/home/claude/vatora/robust_{which}.json", "w"), ensure_ascii=False, indent=1, default=str)
