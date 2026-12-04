# 7 gizli israflı sınaq faylına sayğac xətaları əlavə edir (təmizləmə sınağı üçün)
import numpy as np, pandas as pd, sys
sys.path.insert(0, "/home/claude/vatora")
import vatora_detect as V
d, _ = V.load_dataset("/home/claude/vatora/data/sintetik_test_bina.xlsx")
t = pd.DataFrame({"Tarix": d["dkey"], "Saat": d["h"].map(lambda h: f"{h:02d}:00"), "Elektrik enerjisi sərfiyyatı (kVt·saat)": d["kwh"].round(2),
                  "İş / qeyri-iş günü": np.where(d["work"], "İş günü", "Qeyri-iş günü"), "İş / qeyri-iş saatı": np.where(d["whour"], "İş saatı", "Qeyri-iş saatı"),
                  "Xarici temperatur (°C)": d["temp"], "İşçi / istifadəçi sayı": d["occ"].round(0)})
K = "Elektrik enerjisi sərfiyyatı (kVt·saat)"
def at(day, h): return t.index[(t["Tarix"] == day) & (t["Saat"] == f"{h:02d}:00")][0]
inj = []
i = at("2025-04-03", 10); t.loc[i:i + 5, K] = 0.0; inj.append("sıfır 6 saat 03.04 10:00")
i = at("2025-05-20", 6); t.loc[i:i + 9, K] = t.loc[i, K]; inj.append("donmuş 10 saat 20.05 06:00")
i = at("2025-06-11", 2); t.loc[i:i + 1, K] = -t.loc[i:i + 1, K]; inj.append("mənfi 2 saat 11.06 02:00")
for day, h in [("2025-03-18", 14), ("2025-09-02", 3), ("2025-11-21", 11)]:
    i = at(day, h); t.loc[i, K] = t.loc[i, K] * 5; inj.append(f"sıçrayış ×5 {day} {h}:00")
for day, h, v in [("2025-01-22", 9, 99.9), ("2025-07-05", 15, -50.0)]:
    i = at(day, h); t.loc[i, "Xarici temperatur (°C)"] = v; inj.append(f"temperatur {v} {day}")
i = at("2025-10-14", 11); t.loc[i, "İşçi / istifadəçi sayı"] = 99999; inj.append("insan sayı 99999")
i = at("2025-08-25", 0); t = t.drop(index=range(i, i + 30)); inj.append("30 saat yoxdur 25.08")
dup = t.iloc[100:105].copy(); t = pd.concat([t.iloc[:105], dup, t.iloc[105:]]); inj.append("5 təkrar sətir")
t.to_excel("/home/claude/vatora/data/sintetik_xetali.xlsx", index=False)
print("\n".join(inj))
