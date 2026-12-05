# -*- coding: utf-8 -*-
"""
"Düşmən" test paketi: eyni sintetik binanı (cavabı məlum) 22 fərqli, çətin quruluşda yazır.
Məqsəd: Vatora hər faylda ya DÜZ nəticə versin, ya da özünü yoxlamada XƏBƏRDARLIQ etsin.
Səssiz səhv (nəticə səhvdir, amma yoxlama "ok" deyir) qəbul olunmur.

İstifadə: python tests/make_trap_pack.py  → tests/trap_pack/*.xlsx|csv + manifest.json
"""
import os, json, shutil
import numpy as np
import pandas as pd

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "trap_pack")
BASE = os.path.join(HERE, "..", "data", "sintetik_test_bina.xlsx")
rng = np.random.default_rng(7)

raw = pd.read_excel(BASE, header=None)
B = raw.iloc[10:].copy()
B.columns = ["date", "hour", "kwh", "day", "whour", "temp", "occ", "note"]
B = B.dropna(subset=["date"]).reset_index(drop=True)
B["kwh"] = B["kwh"].astype(float); B["temp"] = B["temp"].astype(float); B["occ"] = B["occ"].astype(float)
N = len(B)
h = B["hour"].str[:2].astype(int).values
work_h = (B["whour"] == "İş saatı").values
co2 = np.round(420 + 9 * B["occ"].values + rng.normal(0, 25, N))
tin = np.round(21.5 + 0.08 * (B["temp"].values - 15) + rng.normal(0, 0.6, N), 1)
gas_day = None

AZ = ["Tarix", "Saat", "Elektrik enerjisi sərfiyyatı (kVt·saat)", "İş / qeyri-iş günü", "İş / qeyri-iş saatı", "Xarici temperatur (°C)", "İşçi / istifadəçi sayı (mövcuddursa)"]
std = lambda: pd.DataFrame({AZ[0]: B["date"], AZ[1]: B["hour"], AZ[2]: B["kwh"], AZ[3]: B["day"], AZ[4]: B["whour"], AZ[5]: B["temp"], AZ[6]: B["occ"]})

MAN = []


def save(name, df_or_sheets, desc, expect, header_rows=None, csv=False, sep=",", dec="."):
    path = os.path.join(OUT, name)
    if csv:
        df_or_sheets.to_csv(path, index=False, sep=sep, decimal=dec, encoding="utf-8")
    elif isinstance(df_or_sheets, dict):
        with pd.ExcelWriter(path) as w:
            for sh, d in df_or_sheets.items():
                d.to_excel(w, sheet_name=sh, index=False, header=not isinstance(d.columns, pd.RangeIndex))
    else:
        with pd.ExcelWriter(path) as w:
            if header_rows:
                pd.DataFrame(header_rows).to_excel(w, index=False, header=False)
                df_or_sheets.to_excel(w, index=False, startrow=len(header_rows) + 1)
            else:
                df_or_sheets.to_excel(w, index=False)
    MAN.append(dict(file=name, desc=desc, expect=expect))


def main():
    if os.path.exists(OUT):
        shutil.rmtree(OUT)
    os.makedirs(OUT)
    title = [["HAKATON ÜÇÜN ENERJİ İSTEHLAKI DATASETİ (2025)"], ["Obyektin adı:", "T binası"], []]
    SAME = {"kind": "same"}
    # 01 baza
    save("01_baza.xlsx", std(), "Baza fayl (sintetik bina, adi quruluş)", SAME, header_rows=title)
    # 02 TEST v4 quruluşu: sağda tarix başlıqlı bloklar
    dates = sorted(B["date"].unique()); hrs = [f"{i:02d}:00" for i in range(24)]
    left = pd.DataFrame({"Tarix": B["date"], "Saat": B["hour"], AZ[2]: B["kwh"], AZ[6]: B["occ"],
                         "HVAC rejimi": np.where(work_h, "Soyutma", np.where(h < 6, "Söndürülüb", "Ventilyasiya")), "Daxili temperatur (°C)": tin, "Daxili CO₂ (ppm)": co2})
    piv = lambda col: B.pivot(index="hour", columns="date", values=col).reindex(hrs)[dates]
    W = left.shape[1] + 1
    rows = [[None] * (W + 1 + len(dates)) for _ in range(12 + N)]
    rows[0][0] = "ENERJİ İSTEHLAKI MƏLUMATLARI"
    for j, c in enumerate(left.columns):
        rows[1][j] = c
    for i in range(N):
        for j, c in enumerate(left.columns):
            rows[2 + i][j] = left.iat[i, j]
    def block(r0, name, mat=None, daily=None):
        rows[r0][W] = name
        for k, d in enumerate(dates):
            rows[r0][W + 1 + k] = d
        if mat is not None:
            for a, hh in enumerate(hrs):
                rows[r0 + 1 + a][W] = hh
                for k, d in enumerate(dates):
                    rows[r0 + 1 + a][W + 1 + k] = mat.loc[hh, d]
            return r0 + 26
        for a, (lab, vals) in enumerate(daily):
            rows[r0 + 1 + a][W] = lab
            for k, d in enumerate(dates):
                rows[r0 + 1 + a][W + 1 + k] = vals[k]
        return r0 + 2 + len(daily)
    dflag = B.groupby("date")["day"].first().reindex(dates).values
    wdn = pd.to_datetime(pd.Series(dates)).dt.day_name().values
    gas = np.round(np.clip(200 - 8 * B.groupby("date")["temp"].mean().reindex(dates).values, 0, None), 1)
    r = block(1, "Tarix", daily=[("İş / qeyri-iş günü", dflag), ("Həftənin günü", wdn), ("Gündəlik təbii qaz sərfiyyatı (m³)", gas)])
    r = block(r, "Xarici temperatur (°C)", mat=piv("temp"))
    r = block(r, "İş / qeyri-iş saatı", mat=piv("whour"))
    pd.DataFrame(rows).dropna(how="all").to_excel(os.path.join(OUT, "02_bloklar_sagda.xlsx"), index=False, header=False)
    MAN.append(dict(file="02_bloklar_sagda.xlsx", desc="TEST v4 quruluşu: temperatur, iş saatı, iş günü sağda tarix başlıqlı bloklarda; solda CO₂, daxili temperatur, HVAC rejimi", expect=SAME))
    # 03 CO₂ enerjidən əvvəl
    d = std(); d.insert(2, "Daxili CO₂ (ppm)", co2)
    save("03_co2_evvelde.xlsx", d, "CO₂ sütunu enerji sütunundan əvvəl", SAME)
    # 04 daxili temperatur xaricidən əvvəl
    d = std(); d.insert(5, "Daxili temperatur (°C)", tin)
    save("04_daxili_temp.xlsx", d, "Daxili temperatur xarici temperaturdan əvvəl", SAME)
    # 05 yalnız daxili temperatur
    d = std().drop(columns=[AZ[5]]); d.insert(5, "Daxili temperatur (°C)", tin)
    save("05_yalniz_daxili_temp.xlsx", d, "Xarici temperatur yoxdur, yalnız daxili", {"kind": "loose", "tol": 0.45})
    # 06 qaz gündəlik sütunu enerjidən əvvəl
    d = std(); d.insert(2, "Təbii qaz sərfiyyatı (m³)", np.repeat(gas, 24)[:N])
    save("06_qaz_evvelde.xlsx", d, "Qaz sərfiyyatı (m³) enerjidən əvvəl", SAME)
    # 07 Vt·saat
    d = std(); d[AZ[2]] = d[AZ[2]] * 1000; d = d.rename(columns={AZ[2]: "Elektrik enerjisi (Vt·saat)"})
    save("07_vt_saat.xlsx", d, "Enerji Vt·saat ilə", SAME)
    # 08 MVt·saat
    d = std(); d[AZ[2]] = d[AZ[2]] / 1000; d = d.rename(columns={AZ[2]: "Energy (MWh)"})
    save("08_mvt_saat.xlsx", d, "Enerji MVt·saat ilə", SAME)
    # 09 alt sayğaclar
    d = std(); k = d.pop(AZ[2])
    d.insert(2, "Lighting (kWh)", np.round(0.25 * k, 2)); d.insert(3, "HVAC (kWh)", np.round(0.45 * k, 2)); d.insert(4, "Total electricity (kWh)", k)
    save("09_alt_sayqaclar.xlsx", d, "Alt sayğaclar (işıq, HVAC) ümumi sayğacdan əvvəl", SAME)
    # 10 bir neçə vərəq
    info = pd.DataFrame({"Parametr": ["Bina", "Sahə (m²)", "İşçi sayı"], "Dəyər": ["T binası", 12000, 450]})
    eq = pd.DataFrame({"Avadanlıq": ["Çiller", "AHU-1", "Qazan"], "Güc (kVt)": [180, 45, 400]})
    save("10_bir_nece_vereq.xlsx", {"Info": info, "Data": std(), "Avadanlıq": eq}, "Info + Data + Avadanlıq vərəqləri", SAME)
    # 11 iki sətirli başlıq
    d = std(); hdr2 = pd.DataFrame([["", "", "kVt·saat", "", "", "°C", "nəfər"]], columns=d.columns)
    save("11_iki_setirli_basliq.xlsx", pd.concat([hdr2, d], ignore_index=True), "Başlığın altında vahid sətri", SAME)
    # 12 dd.mm.yyyy və saat 1–24
    d = std(); d[AZ[0]] = pd.to_datetime(d[AZ[0]]).dt.strftime("%d.%m.%Y"); d[AZ[1]] = h + 1
    save("12_tarix_nöqtəli_saat_1_24.xlsx", d, "Tarix dd.mm.yyyy, saat 1–24", SAME)
    # 13 tək datetime sütunu, ingiliscə, rütubət
    d = pd.DataFrame({"Timestamp": pd.to_datetime(B["date"] + " " + B["hour"]), "Humidity (%)": np.round(55 + rng.normal(0, 8, N)),
                      "Electricity (kWh)": B["kwh"], "Outdoor temp (°C)": B["temp"], "People": B["occ"], "Working day": np.where(B["day"] == "İş günü", "Yes", "No")})
    save("13_datetime_ingilisce_rutubet.xlsx", d, "Tək datetime sütunu, ingiliscə adlar, rütubət", SAME)
    # 14 rusca, qarışıq sıra, CO₂
    d = pd.DataFrame({"Температура наружного воздуха": B["temp"], "CO2 (ppm)": co2, "Дата": B["date"], "Час": B["hour"], "Потребление электроэнергии (кВт·ч)": B["kwh"],
                      "Количество сотрудников": B["occ"], "Рабочий день": np.where(B["day"] == "İş günü", "рабочий", "нерабочий")})
    save("14_rusca_qarisiq_co2.xlsx", d, "Rusca adlar, qarışıq sıra, CO₂", SAME)
    # 15 gündəlik data
    g = B.groupby("date").agg(kwh=("kwh", "sum"), temp=("temp", "mean")).reset_index()
    save("15_gundelik.xlsx", g.rename(columns={"date": "Tarix", "kwh": "Gündəlik enerji (kVt·saat)", "temp": "Orta temperatur (°C)"}), "Gündəlik cəmlər (saatlıq deyil)", {"kind": "flag", "level": "err"})
    # 16 30 gün boşluq
    d = std(); d = d[~pd.to_datetime(d[AZ[0]]).dt.month.eq(3)]
    save("16_mart_yoxdur.xlsx", d, "Mart ayı tamamilə yoxdur", {"kind": "loose", "tol": 0.25})
    # 17 HVAC rejimi var, iş saatı bayrağı yoxdur
    d = std().drop(columns=[AZ[4]]); d.insert(4, "HVAC rejimi", np.where(work_h, "Soyutma", np.where(h < 6, "Söndürülüb", "Ventilyasiya")))
    save("17_hvac_rejimi_bayraq_yox.xlsx", d, "İş saatı bayrağı yoxdur, əvəzində HVAC rejimi (3 dəyər)", {"kind": "loose", "tol": 0.10})
    # 18 CSV ; və vergüllü onluq, qeydlər
    d = std(); d["Qeyd"] = np.where((pd.to_datetime(d[AZ[0]]).dt.day == 15) & work_h, "Planlı tədbir", "")
    save("18_csv_noqteli_vergul.csv", d, "CSV, ; ayırıcı, vergüllü onluq, qeyd sütunu", SAME, csv=True, sep=";", dec=",")
    # 19 kVt (orta güc)
    d = std().rename(columns={AZ[2]: "Aktiv güc (kW)"})
    save("19_kvt_guc.xlsx", d, "Enerji əvəzinə saatlıq orta güc (kW)", SAME)
    # 20 enerji yoxdur, yalnız CO₂
    d = std().drop(columns=[AZ[2]]); d.insert(2, "Daxili CO₂ (ppm)", co2)
    save("20_enerji_yoxdur.xlsx", d, "Enerji sütunu yoxdur (yalnız CO₂)", {"kind": "flag", "level": "err"})
    # 21 mənasız adlar + gizli CO₂
    d = std(); d.insert(3, "Sensor 2", co2); d.columns = [f"V{i}" for i in range(d.shape[1])]
    save("21_menasiz_adlar_gizli_co2.xlsx", d, "Mənasız adlar (V0…V7), aralarında adsız CO₂", {"kind": "same_or_flag"})
    # 22 başlıq yoxdur
    d = std()
    save("22_basliq_yoxdur.xlsx", pd.DataFrame(d.values), "Başlıq sətri yoxdur, yalnız dəyərlər", {"kind": "same_or_flag"})
    json.dump(MAN, open(os.path.join(OUT, "manifest.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(len(MAN), "fayl →", OUT)


if __name__ == "__main__":
    main()
