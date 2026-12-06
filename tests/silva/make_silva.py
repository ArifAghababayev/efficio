# -*- coding: utf-8 -*-
"""
"Silva" — hakaton səviyyəsində, qəsdən çətin sınaq faylı (təşkilatçıların quruluşunda).

Bina fiziki modeldən yaradılır (heç bir detektordan asılı deyil), sonra ona israf, sayğac xətaları və
format tələləri gizlədilir. Cavab açarı ayrıca fayllardadır — Vatora onları görmür.

    python tests/silva/make_silva.py OUT_DIR [seed]

Çıxış: Silva_2026.xlsx, silva_heqiqet.csv (jüri formatı), silva_acar.json (hər şeyin izahı).

Zorlanan limitlər
  İsraf:  temperaturla yavaş artan çiller (başlanğıcı bulanıq); keçid mövsümündə toqquşma (yalnız 12–20 °C);
          eyni dövrdə müstəqil ikinci israf (axşam işıqları); faylın ilk günündən başlayan israf; faylın son
          gününə qədər davam edən israf; 3 günlük qısa israf; il boyu həftəsonu israfı; Novruz bayramında
          binanın iş günü kimi işləməsi; bütün gün (24 saat) israfı; isitmədən soyutmaya keçən dövrdə AHU.
  Tələ (israf YOX):  isti dalğası (+6 °C), şaxta (−8 °C), uzaqdan iş həftəsi (az adam, az enerji),
          körpü gün (iş günü kimi işarələnib, bina doludur).
  Sayğac: mənfi, sıfır, donmuş, tək saatlıq sıçrayış, Vt·saat günü, itmiş gün, təkrar saatlar,
          temperatur sensoru kəsintisi (boş xanalar) və donması, adam sayı xətası.
  Format: 2026-cı il (2025 deyil), tarix bəzən mətn, bəzən Excel tarixi; saat "8:00" / "08:00" / vaxt;
          bəzi rəqəmlər vergüllə mətn ("245,7"); "Qeyd" sütununda yazılar; data arasında boş sətir;
          sonda "CƏMİ" sətri.
"""
import sys, os, json, datetime as dt
import numpy as np, openpyxl
from openpyxl.styles import Font

OUT = sys.argv[1] if len(sys.argv) > 1 else "."
SEED = int(sys.argv[2]) if len(sys.argv) > 2 else 7
rng = np.random.default_rng(SEED)
Y = 2026
D0 = dt.date(Y, 1, 1)
days = [D0 + dt.timedelta(d) for d in range(365)]
HOL = {dt.date(Y, m, d) for m, d in [(1, 1), (1, 2), (1, 20), (3, 9), (3, 20), (3, 23), (3, 24), (3, 25), (3, 26), (3, 27),
                                     (5, 11), (5, 28), (5, 27), (6, 15), (6, 26), (11, 9), (11, 10), (12, 31)]}
BRIDGE = dt.date(Y, 5, 29)   # körpü gün: iş günü kimi işarələnib, bina doludur (tələ)
work = {d: d.weekday() < 5 and d not in HOL for d in days}
N = 365 * 24
ts = [dt.datetime(Y, 1, 1) + dt.timedelta(hours=i) for i in range(N)]
dI = np.array([i // 24 for i in range(N)]); hI = np.array([t.hour for t in ts])
isW = np.array([work[days[k]] for k in dI])
whour = isW & (hI >= 8) & (hI <= 17)

# ---------------- hava (Bakı tipli) ----------------
doy = np.arange(365)
season = 15.5 - 12.0 * np.cos(2 * np.pi * (doy - 15) / 365)
ar = np.zeros(365)
for k in range(1, 365): ar[k] = 0.75 * ar[k - 1] + rng.normal(0, 1.6)
dayT = season + ar
heat_wave = [d for d in range(365) if dt.date(Y, 7, 18) <= days[d] <= dt.date(Y, 7, 31)]
cold_snap = [d for d in range(365) if dt.date(Y, 1, 26) <= days[d] <= dt.date(Y, 2, 4)]
dayT[heat_wave] += 6.0; dayT[cold_snap] -= 8.0
temp = dayT[dI] + 4.0 * np.sin(2 * np.pi * (hI - 9) / 24) + rng.normal(0, 0.5, N)

# ---------------- adam sayı ----------------
remote = [d for d in range(365) if dt.date(Y, 12, 21) <= days[d] <= dt.date(Y, 12, 25)]   # uzaqdan iş həftəsi (tələ)
occ = np.zeros(N)
for i in range(N):
    d, h = dI[i], hI[i]
    if isW[i]:
        base = 1450 if days[d].weekday() < 4 else 1250
        if d in remote: base = 320
        prof = 0.03 if h < 7 or h > 19 else {7: 0.15, 8: 0.7, 9: 0.95, 10: 1, 11: 1, 12: 0.85, 13: 0.9, 14: 1, 15: 1, 16: 0.95, 17: 0.8, 18: 0.3, 19: 0.1}[h]
        occ[i] = max(0, round(base * prof * rng.uniform(0.92, 1.05)))
    else:
        occ[i] = rng.integers(2, 7)

# ---------------- fiziki yük ----------------
te = 0.5 * temp + 0.5 * dayT[dI]
occf = np.clip(occ / 1450, 0, 1.1)
act = np.clip(occf * 1.6, 0.22, 1.0)                    # boş binada gecə rejimi ~22%
heatW, coolW = 9.0 * np.maximum(0, 14 - te) * act, 22.0 * np.maximum(0, te - 20) * act
light = np.where(whour, 95 * occf + 20, 14.0)
plugs = 0.06 * occ + 6
server = 31.0 + 0.004 * np.arange(N) / 24               # IT yükü il boyu yavaş artır (israf deyil)
ahu = np.where(isW & (hI >= 7) & (hI <= 18), 58.0, 4.0)
load = server + light + plugs + ahu + heatW + coolW
fday = np.zeros(365)
for k in range(1, 365): fday[k] = 0.6 * fday[k - 1] + rng.normal(0, 0.02)
load = load * (1 + fday[dI]) + rng.normal(0, 0.015 * load + 0.6, N)
coolpart = coolW.copy()

# ---------------- gizli israflar ----------------
truth, add = [], np.zeros(N)
PARTN = {"work": "iş saatları", "night": "gecə", "early": "səhər tezdən", "evening": "axşam", "nonwork": "qeyri-iş günü", "all": "bütün gün"}
def inject(name, a, b, part, mask_fn, kw_fn, why):
    a, b = dt.date.fromisoformat(a), dt.date.fromisoformat(b)
    sel = np.array([a <= days[dI[i]] <= b for i in range(N)]) & mask_fn()
    v = np.zeros(N); v[sel] = kw_fn(sel)[sel] if callable(kw_fn) else kw_fn
    add[:] += v
    dd = sorted({days[dI[i]] for i in np.where(v > 0)[0]})
    truth.append(dict(ad=name, bas=str(dd[0]), son=str(dd[-1]), hisse=PARTN[part], kwh=round(float(v.sum()), 2), neden=why, saat=int((v > 0).sum())))
night = (hI >= 23) | (hI <= 4); early = (hI >= 5) & (hI <= 7); evening = (hI >= 18) & (hI <= 22)
inject("S1 çiller səmərəliliyini itirir (yavaş artır)", "2026-07-06", "2026-08-14", "work", lambda: whour,
       lambda s: coolpart * np.clip((np.array([(days[dI[i]] - dt.date(Y, 7, 6)).days for i in range(N)]) / 20.0), 0, 1) * 0.38, "başlanğıcı bulanıq: ilk günlər çox kiçik")
inject("S2 isitmə–soyutma toqquşması (yalnız 12–20 °C)", "2026-04-13", "2026-05-08", "work", lambda: whour & (dayT[dI] >= 12) & (dayT[dI] <= 20), 70.0, "yalnız mülayim günlərdə; isti/soyuq gündə yoxdur")
inject("S3 axşam işıqları (S2 ilə eyni vaxtda, müstəqil)", "2026-04-20", "2026-05-15", "evening", lambda: isW & (hI >= 19) & (hI <= 22), 18.0, "eyni dövrdə ikinci problem, başqa gün hissəsi")
inject("S4 gecə nasosları", "2026-02-02", "2026-03-19", "night", lambda: isW & night, 12.0, "şaxta dövrünə düşür")
inject("S5 səhər tezdən erkən start (faylın sonuna qədər)", "2026-10-26", "2026-12-31", "early", lambda: isW & early, 25.0, "faylın son gününə qədər açıq")
inject("S6 həftəsonu bina gecə rejiminə keçmir (il boyu)", "2026-01-01", "2026-12-31", "nonwork", lambda: ~isW & ~np.isin(dI, [days.index(d) for d in HOL if d.month == 3 and 20 <= d.day <= 27]), 9.0, "kiçik, il boyu")
inject("S7 Novruzda bina iş günü kimi işləyir", "2026-03-20", "2026-03-27", "nonwork", lambda: ~isW & (hI >= 8) & (hI <= 17), 150.0, "bayram həftəsi")
inject("S8 qısa kəskin israf (3 gün)", "2026-06-16", "2026-06-18", "work", lambda: whour, 200.0, "cəmi 3 gün")
inject("S9 faylın ilk günündən qızdırıcılar", "2026-01-05", "2026-01-23", "work", lambda: whour & (dayT[dI] < 6), 45.0, "faylın əvvəlinə yaxın, yalnız soyuq günlər")
inject("S10 server otağı kondisioneri — bütün gün", "2026-11-16", "2026-11-27", "all", lambda: np.ones(N, bool), 30.0, "24 saat, iş və qeyri-iş saatları birlikdə")
inject("S11 AHU sabit artıq (isitmədən soyutmaya keçid)", "2026-09-07", "2026-10-09", "work", lambda: whour, 55.0, "mövsüm keçidi")
load = load + add
kwh = np.round(load, 2)
# körpü gün: iş günü kimi, normal dolu bina — israf yoxdur (artıq yuxarıda iş günü sayılıb, çünki HOL-da deyil)

# ---------------- sayğac xətaları ----------------
meter = []
def at(d, h): return (dt.date.fromisoformat(d) - D0).days * 24 + h
for d, h, v in [("2026-03-03", 10, -35.0), ("2026-08-11", 14, -12.5)]:
    meter.append(dict(nov="mənfi", yer=f"{d} {h:02d}:00", evvel=float(kwh[at(d, h)]), sonra=v)); kwh[at(d, h)] = v
for h in range(9, 15): kwh[at("2026-04-29", h)] = 0.0
meter.append(dict(nov="sıfır (6 saat)", yer="2026-04-29 09–14"))
v0 = kwh[at("2026-06-10", 6)]
for h in range(6, 17): kwh[at("2026-06-10", h)] = v0
meter.append(dict(nov="donmuş sayğac (11 saat)", yer="2026-06-10 06–16"))
for d, h, x in [("2026-02-17", 11, 5), ("2026-09-22", 3, 7), ("2026-12-01", 15, 5)]:
    meter.append(dict(nov="tək sıçrayış", yer=f"{d} {h:02d}:00", x=x)); kwh[at(d, h)] = round(kwh[at(d, h)] * x, 2)
for h in range(24): kwh[at("2026-01-27", h)] = round(kwh[at("2026-01-27", h)] * 1000, 0)
meter.append(dict(nov="Vt·saat günü (×1000)", yer="2026-01-27"))
t_err = temp.copy()
for h in range(30): t_err[at("2026-08-03", 0) + h] = np.nan          # sensor kəsintisi
meter.append(dict(nov="temperatur boş (30 saat)", yer="2026-08-03 00:00 – 08-04 05:00"))
tv = t_err[at("2026-11-02", 0)]
for h in range(20): t_err[at("2026-11-02", 0) + h] = tv
meter.append(dict(nov="temperatur donub (20 saat)", yer="2026-11-02"))
occ_err = occ.copy(); occ_err[at("2026-03-17", 10)] = 99999
meter.append(dict(nov="adam sayı xətası", yer="2026-03-17 10:00"))

# ---------------- Excel (təşkilatçı quruluşu + format tələləri) ----------------
wb = openpyxl.Workbook(); ws = wb.active; ws.title = "Dataset"
ws.append(["HAKATON ÜÇÜN ENERJİ İSTEHLAKI DATASETİ (2026)"]); ws["A1"].font = Font(bold=True)
ws.append(["Obyektin adı:", "S binası — inzibati bina (Bakı)", None, None, "Obyektin təyinatı:", "İnzibati / dövlət binası"])
ws.append(["Obyektin sahəsi (m²):", 21400, None, None, "İşçi sayı:", "1500 (ştat) / qeyri-iş günləri növbətçi heyət (2–6 nəfər)"])
ws.append(["İş günləri:", "Bazar ertəsi – cümə (binanın iş təqviminə görə qeyri-iş günləri istisna)", None, None, "İş saatları:", "08:00 - 18:00"])
ws.append(["Məlumatların əhatə etdiyi dövr:", "2026-01-01 / 2026-12-31 (12 ay / 1 illik)", None, None, "Məlumat intervalı:", "1 saatlıq "])
ws.append(["Əsas enerji istehlak edən sistem və avadanlıqlar:", "Mərkəzi çiller/VRF soyutma, qazanxana ilə isitmə, işıqlandırma, AHU ventilyasiyası, liftlər, server otağı"])
ws.append(['Qeyd: "Saat" sütunu saatlıq intervalın başlanğıcını göstərir (məs., 08:00 = 08:00–08:59).'])
ws.append([]); ws.append(["ENERJİ İSTEHLAKI MƏLUMATLARI"])
ws.append(["Tarix", "Saat", "Elektrik enerjisi sərfiyyatı (kVt·saat)", "İş / qeyri-iş günü", "İş / qeyri-iş saatı", "Xarici temperatur (°C)", "İşçi / istifadəçi sayı (mövcuddursa)", "Qeyd (mövcuddursa)"])
skip_day = at("2026-10-13", 0)                       # itmiş gün
dup = set(range(at("2026-07-07", 9), at("2026-07-07", 12)))
notes = {at("2026-04-29", 9): "rabitə kəsintisi", at("2026-06-10", 6): "sayğac yoxlanılır", at("2026-09-01", 0): "sayğac dəyişdirildi"}
for i in range(N):
    if skip_day <= i < skip_day + 24: continue
    t = ts[i]; d = t.date()
    dcell = t.strftime("%Y-%m-%d") if i % 7 else dt.datetime(d.year, d.month, d.day)       # bəzən Excel tarixi
    hcell = f"{t.hour}:00" if (i % 11 == 0) else (dt.time(t.hour) if i % 13 == 0 else f"{t.hour:02d}:00")
    kv = kwh[i]; kcell = (f"{kv:.1f}".replace(".", ",")) if i % 97 == 0 else float(kv)            # bəzən vergüllü mətn
    wd = "İş günü" if isW[i] else "Qeyri-iş günü"
    wh = ("İş saatı" if whour[i] else "Qeyri-iş saatı") if isW[i] else "Qeyri-iş günü"
    tc = None if np.isnan(t_err[i]) else round(float(t_err[i]), 1)
    row = [dcell, hcell, kcell, wd, wh, tc, int(occ_err[i]), notes.get(i)]
    ws.append(row)
    if i in dup: ws.append(row)
    if i == at("2026-05-04", 23): ws.append([])                                               # data arasında boş sətir
ws.append(["CƏMİ", None, round(float(np.nansum([k for k in kwh if k > 0 and k < 5000])), 1)])
os.makedirs(OUT, exist_ok=True)
wb.save(os.path.join(OUT, "Silva_2026.xlsx"))
with open(os.path.join(OUT, "silva_heqiqet.csv"), "w", encoding="utf-8") as f:
    f.write("ad,bas,son,hisse,kwh\n")
    for t in truth: f.write(f"{t['ad'].replace(',', ';')},{t['bas']},{t['son']},{t['hisse']},{t['kwh']}\n")
json.dump(dict(seed=SEED, il=Y, israflar=truth, sayqac_xetalari=meter,
               tələlər=["isti dalğası 2026-07-18..31 (+6 °C)", "şaxta 2026-01-26..02-04 (−8 °C)", "uzaqdan iş həftəsi 2026-12-21..25 (320 nəfər)",
                        "körpü gün 2026-05-29 (iş günü, dolu)", "IT yükü il boyu yavaş artır (israf deyil)"],
               format=["2026-cı il", "tarix: mətn və Excel tarixi qarışıq", "saat: '8:00', '08:00', vaxt obyekti", "hər 97-ci enerji dəyəri vergüllü mətn",
                       "Qeyd sütununda yazılar", "2026-05-04-dən sonra boş sətir", "sonda CƏMİ sətri", "2026-10-13 yoxdur", "2026-07-07 09–11 iki dəfə"],
               illik_kwh=round(float(load.sum()), 1), israf_cemi=round(float(add.sum()), 1)),
          open(os.path.join(OUT, "silva_acar.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(f"Silva: {len(truth)} israf = {add.sum():,.0f} kVt·saat ({100 * add.sum() / load.sum():.1f}%), illik {load.sum():,.0f}")
for t in truth: print(f"  {t['ad']:<52} {t['bas']}..{t['son']} {t['hisse']:<14} {t['kwh']:>9,.0f}")
