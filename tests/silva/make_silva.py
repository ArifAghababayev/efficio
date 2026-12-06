# -*- coding: utf-8 -*-
"""
"Silva" — təşkilatçıların verdiyi iki faylın EYNİ formasında, amma məzmunca çətin sınaq cütü.

    python tests/silva/make_silva.py DATASET_TEMPLATE.xlsx AVADANLIQ_TEMPLATE.xlsx OUT_DIR [seed]

Şablon kimi təşkilatçıların faylları götürülür (pasport sətirləri, başlıq üslubu, sütun enləri, 2025 iş təqvimi,
iş saatı sütunu eynidir). Bina isə fiziki modeldən yaradılır — heç bir detektordan asılı deyil. Çıxış:
  Dataset_2025_SILVA.xlsx              — saatlıq data (8 760 sətir, təşkilatçı faylı ilə eyni quruluş)
  Avadanliqlar_Uzre_Illik_Istehlak_2025_SILVA.xlsx — 6 qrup üzrə illik istehlak (cəmi saatlıq cəmlə üst-üstə düşür)
  silva_heqiqet.csv, silva_acar.json   — gizli cavab açarı (Vatora görmür)

Çətinlik formada yox, məzmundadır:
  İsraf (11): temperaturla yavaş artan çiller; yalnız 12–20 °C-də toqquşma; eyni vaxtda müstəqil axşam israfı;
  ilin ilk həftələrində qızdırıcılar; ilin sonuna qədər erkən start; 3 günlük qısa israf; il boyu həftəsonu israfı;
  Novruz bayramında bina iş günü kimi işləyir; 24 saat ("bütün gün") server kondisioneri; mövsüm keçidində AHU;
  gecə nasosları.
  Tələ (israf YOX): isti dalğası (+6 °C), şaxta (−8 °C), az adamlı iş həftəsi, IT yükünün il boyu yavaş artması.
"""
import sys, os, json, shutil, datetime as dt
import numpy as np, openpyxl

TPL_D, TPL_E, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
SEED = int(sys.argv[4]) if len(sys.argv) > 4 else 7
rng = np.random.default_rng(SEED)
os.makedirs(OUT, exist_ok=True)

# ---------------- təqvim şablondan (2025, Azərbaycan bayramları) ----------------
src = openpyxl.load_workbook(TPL_D).active
H0 = next(r for r in range(1, 40) if src.cell(r, 1).value == "Tarix") + 1
rows_t = [[src.cell(r, c).value for c in range(1, 9)] for r in range(H0, H0 + 8760)]
assert len(rows_t) == 8760 and rows_t[0][0] == "2025-01-01"
Y, D0 = 2025, dt.date(2025, 1, 1)
days = [D0 + dt.timedelta(d) for d in range(365)]
N = 8760
dI = np.repeat(np.arange(365), 24); hI = np.tile(np.arange(24), 365)
isW = np.array([r[3] == "İş günü" for r in rows_t]); whour = np.array([r[4] == "İş saatı" for r in rows_t])
HOL = sorted({days[dI[i]] for i in range(N) if not isW[i] and days[dI[i]].weekday() < 5})

# ---------------- hava (Bakı tipli, şablondan müstəqil) ----------------
doy = np.arange(365)
ar = np.zeros(365)
for k in range(1, 365): ar[k] = 0.75 * ar[k - 1] + rng.normal(0, 1.6)
dayT = 15.0 - 11.5 * np.cos(2 * np.pi * (doy - 15) / 365) + ar
def span(a, b): return [d for d in range(365) if dt.date.fromisoformat(a) <= days[d] <= dt.date.fromisoformat(b)]
heat_wave, cold_snap = span("2025-07-18", "2025-07-31"), span("2025-01-27", "2025-02-05")
dayT[heat_wave] += 6.0; dayT[cold_snap] -= 8.0
temp = dayT[dI] + 4.0 * np.sin(2 * np.pi * (hI - 9) / 24) + rng.normal(0, 0.5, N)

# ---------------- adam sayı (şablondakı səviyyələr: gündüz ~1 100–1 400, gecə 2–8) ----------------
quiet = set(span("2025-12-22", "2025-12-26"))     # az adamlı iş həftəsi (tələ)
occ = np.zeros(N)
PROF = {7: 0.12, 8: 0.72, 9: 0.95, 10: 1, 11: 1, 12: 0.85, 13: 0.9, 14: 1, 15: 1, 16: 0.95, 17: 0.82, 18: 0.25, 19: 0.06}
for i in range(N):
    d, h = dI[i], hI[i]
    if isW[i] and h in PROF:
        base = (1320 if days[d].weekday() < 4 else 1180) * (0.25 if d in quiet else 1)
        occ[i] = max(2, round(base * PROF[h] * rng.uniform(0.93, 1.04)))
    else:
        occ[i] = rng.integers(2, 9)

# ---------------- fiziki yük, qruplar üzrə ----------------
te = 0.5 * temp + 0.5 * dayT[dI]
occf = np.clip(occ / 1320, 0, 1.1)
act = np.clip(occf * 1.6, 0.22, 1.0)
G = {"cool": 22.0 * np.maximum(0, te - 16) ** 0.75 * np.clip(act, 0.35, 1),                                # çiller / VRF
     "ahu": np.where(isW & (hI >= 7) & (hI <= 18), 60.0, 4.0),                    # AHU / VAV
     "heat": 8.0 * np.maximum(0, 14 - te) * act + 3.0,                            # qazanxana, nasoslar
     "plug": 0.055 * occ + 7.0,                                                   # qızdırıcılar, rozetkalar
     "light": np.where(whour, 90 * occf + 22, 13.0) + 4.0,                        # işıq, lift, İT
     "server": 30.0 + 0.004 * np.arange(N) / 24}                                  # server (IT yükü yavaş artır — israf deyil)
# qrupların illik payı şablondakı avadanlıq faylına uyğunlaşdırılır (forma təkcə görünüşdə yox, rəqəmlərdə də eyni olsun)
tpl_e = openpyxl.load_workbook(TPL_E).active
share = {k: float(tpl_e.cell(5 + j, 3).value) for j, k in enumerate(["cool", "ahu", "heat", "plug", "light", "server"])}
tot0 = sum(v.sum() for v in G.values())
for k in G: G[k] = G[k] * (share[k] / 100 * tot0 / G[k].sum())
noise_d = np.zeros(365)
for k in range(1, 365): noise_d[k] = 0.6 * noise_d[k - 1] + rng.normal(0, 0.02)
mult = (1 + noise_d[dI]) * (1 + rng.normal(0, 0.015, N))
for k in G: G[k] = G[k] * mult

# ---------------- gizli israflar (hər biri avadanlıq qrupuna yazılır) ----------------
truth, add = [], {k: np.zeros(N) for k in G}
PARTN = {"work": "iş saatları", "night": "gecə", "early": "səhər tezdən", "evening": "axşam", "nonwork": "qeyri-iş günü", "all": "bütün gün"}
dmask = lambda a, b: np.isin(dI, span(a, b))
def inject(name, a, b, part, mask, kw, groups, why):
    sel = dmask(a, b) & mask
    v = np.where(sel, kw if np.isscalar(kw) else kw, 0.0) * sel
    for g, sh in groups.items(): add[g] += v * sh
    dd = sorted({days[dI[i]] for i in np.where(v > 0)[0]})
    truth.append(dict(ad=name, bas=str(dd[0]), son=str(dd[-1]), hisse=PARTN[part], kwh=round(float(v.sum()), 2), neden=why, qrup=groups, saat=int((v > 0).sum())))
night = (hI >= 23) | (hI <= 4); early = (hI >= 5) & (hI <= 7)
ramp = np.clip((dI - span("2025-07-07", "2025-07-07")[0]) / 20.0, 0, 1)
inject("S1 çiller səmərəliliyini itirir (yavaş artır)", "2025-07-07", "2025-08-14", "work", whour, G["cool"] * ramp * 0.16, {"cool": 1}, "başlanğıcı bulanıq; isti dalğası ilə üst-üstə düşür")
inject("S2 isitmə–soyutma toqquşması (yalnız 12–20 °C)", "2025-04-14", "2025-05-09", "work", whour & (dayT[dI] >= 12) & (dayT[dI] <= 20), 70.0, {"cool": 0.5, "heat": 0.5}, "yalnız mülayim günlərdə")
inject("S3 axşam işıqları (S2 ilə eyni vaxtda, müstəqil)", "2025-04-21", "2025-05-16", "evening", isW & (hI >= 19) & (hI <= 22), 18.0, {"light": 1}, "eyni dövrdə ikinci problem")
inject("S4 gecə nasosları", "2025-02-03", "2025-03-19", "night", isW & night, 12.0, {"heat": 1}, "şaxta dövrünə düşür")
inject("S5 səhər tezdən erkən start (ilin sonuna qədər)", "2025-10-27", "2025-12-31", "early", isW & early, 25.0, {"ahu": 1}, "faylın son gününə qədər")
novruz = span("2025-03-20", "2025-03-26")
inject("S6 həftəsonu bina gecə rejiminə keçmir (il boyu)", "2025-01-01", "2025-12-31", "nonwork", ~isW & ~np.isin(dI, novruz), 9.0, {"light": 0.5, "ahu": 0.5}, "kiçik, il boyu")
inject("S7 Novruzda bina iş günü kimi işləyir", "2025-03-20", "2025-03-26", "nonwork", ~isW & (hI >= 8) & (hI <= 17), 150.0, {"ahu": 0.4, "light": 0.3, "heat": 0.3}, "bayram həftəsi")
inject("S8 qısa kəskin israf (3 gün)", "2025-06-17", "2025-06-19", "work", whour, 200.0, {"ahu": 1}, "cəmi 3 gün")
inject("S9 ilin ilk həftələrində qızdırıcılar", "2025-01-06", "2025-01-24", "work", whour & (dayT[dI] < 6), 45.0, {"plug": 1}, "yalnız soyuq günlər")
inject("S10 server otağı kondisioneri — bütün gün", "2025-11-17", "2025-11-28", "all", np.ones(N, bool), 30.0, {"server": 1}, "24 saat")
inject("S11 AHU sabit artıq (isitmədən soyutmaya keçid)", "2025-09-08", "2025-10-10", "work", whour, 55.0, {"ahu": 1}, "mövsüm keçidi")

tot_g = {k: G[k] + add[k] for k in G}
kwh = np.round(sum(tot_g.values()) + rng.normal(0, 0.6, N), 2)
waste = sum(add.values())

# ---------------- Dataset (şablonun özü kopyalanır, yalnız dəyərlər dəyişir) ----------------
fd = os.path.join(OUT, "Dataset_2025_SILVA.xlsx"); shutil.copy(TPL_D, fd)
wb = openpyxl.load_workbook(fd); ws = wb.active
ws["B2"] = "S binası — inzibati bina (Bakı)"
for i in range(N):
    r = H0 + i
    ws.cell(r, 3).value = float(kwh[i]); ws.cell(r, 6).value = round(float(temp[i]), 1); ws.cell(r, 7).value = int(occ[i])
wb.save(fd)

# ---------------- Avadanlıq faylı (6 qrup; cəmi = saatlıq cəm) ----------------
order = [("cool", "Mərkəzi çiller və VRF soyutma"), ("ahu", "AHU ventilyasiyası və VAV"), ("heat", "Mərkəzi isitmə: qazanxana və nasoslar"),
         ("plug", "Fərdi elektrik qızdırıcıları və rozetkalar"), ("light", "İşıqlandırma, liftlər və İT avadanlıqları"), ("server", "Server otağının dəqiq kondisionerləri")]
total = round(float(kwh.sum()), 2)
raw = np.array([tot_g[k].sum() for k, _ in order]); vals = np.round(raw / raw.sum() * total, 2); vals[-1] = round(total - vals[:-1].sum(), 2)
fe = os.path.join(OUT, "Avadanliqlar_Uzre_Illik_Istehlak_2025_SILVA.xlsx"); shutil.copy(TPL_E, fe)
we = openpyxl.load_workbook(fe); se = we.active
assert se["A5"].value == order[0][1] and se["A11"].value == "CƏMİ"
for j, (_, name) in enumerate(order):
    se.cell(5 + j, 1).value = name; se.cell(5 + j, 2).value = float(vals[j]); se.cell(5 + j, 3).value = round(100 * vals[j] / total, 1)
se["B11"] = total; se["C11"] = 100
we.save(fe)

# ---------------- cavab açarı ----------------
with open(os.path.join(OUT, "silva_heqiqet.csv"), "w", encoding="utf-8") as f:
    f.write("ad,bas,son,hisse,kwh\n")
    for t in truth: f.write(f"{t['ad'].replace(',', ';')},{t['bas']},{t['son']},{t['hisse']},{t['kwh']}\n")
json.dump(dict(seed=SEED, israflar=truth, israf_cemi=round(float(waste.sum()), 1), illik_kwh=total,
               avadanliq={name: float(vals[j]) for j, (_, name) in enumerate(order)},
               avadanliq_israf={name: round(float(add[k].sum()), 1) for k, name in order},
               telelər=["isti dalğası 2025-07-18..31 (+6 °C)", "şaxta 2025-01-27..02-05 (−8 °C)", "az adamlı iş həftəsi 2025-12-22..26", "IT yükü il boyu yavaş artır"]),
          open(os.path.join(OUT, "silva_acar.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(f"Silva: {len(truth)} israf = {waste.sum():,.0f} kVt·saat ({100 * waste.sum() / total:.1f}%), illik {total:,.0f}")
for t in truth: print(f"  {t['ad']:<52} {t['bas']}..{t['son']} {t['hisse']:<14} {t['kwh']:>9,.0f}")
