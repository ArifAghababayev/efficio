/* Vatora — özünü yoxlama (Python selfcheck.py ilə eyni qaydalar və hədlər).
   Nəticə göstərilməzdən əvvəl sütun seçimini və nəticənin ağlabatanlığını yoxlayır:
   səhv olanda bu SƏSSİZ qalmasın. Səviyyələr: ok | info | warn | err. */
const Check = (() => {
  const LIM = { rowsPerDay: 20, tempSpread: 8, indoorLo: 14, indoorHi: 30, unusedCols: 10, tempDays: 120, cvHour: 0.3, nmbe: 0.1,
    wasteHi: 0.35, wasteLo: 0.002, workLo: 0.45, workHi: 0.85, dayNight: 1.05, kwhHi: 50000, kwhLo: 0.05 };
  const OTHER = /co2|co₂|ppm|rutubet|humid|nem\b|radiasiya|radiation|irradi|solar|gunes|w\/m|vt\/m|\bqaz\b|\bgas\b|m³|m3\b|\bsu\b|water|daxili|indoor|inside|internal/;
  const MAPK = ["kwh_name", "temp_range", "ignored_cols", "kwh_other_named", "units", "day_night"];
  const pct = (q, a) => { const s = a.slice().sort((x, y) => x - y), p = q * (s.length - 1), i = Math.floor(p); return i + 1 < s.length ? s[i] + (p - i) * (s[i + 1] - s[i]) : s[i]; };
  const med = (a) => pct(0.5, a);
  const nf = (x, d = 1) => x.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d }).replace(/,/g, " ");
  const r0 = (x) => { const v = Math.round(x); return String(v === 0 ? 0 : v); };
  const P = (x, d = 0) => (100 * x).toFixed(d) + "%";

  function run(R, info, lang) {
    const az = lang === "az", T = (a, e) => (az ? a : e), out = [], add = (k, lv, t) => out.push({ k, lv, t });
    const ci = info || {}, rows = R.rows || [];
    // 1. saatlıq
    const rpd = ci.rowsPerDay ?? 24;
    if (rpd < LIM.rowsPerDay) add("hourly", "err", T(`Data saatlıq deyil: gündə orta hesabla ${rpd.toFixed(0)} sətir var. Qayda saatlıq data tələb edir.`, `Data is not hourly: about ${rpd.toFixed(0)} rows per day. The rule needs hourly data.`));
    else add("hourly", "ok", T(`Data saatlıqdır (${rows.length} saat).`, `Data is hourly (${rows.length} hours).`));
    // 2. enerji
    if (OTHER.test(ci.kwhKey || "")) add("kwh_other", "err", T(`Enerji kimi «${ci.kwhCol}» götürülüb — bu, enerji sütununa oxşamır (CO₂ / qaz / temperatur …).`, `«${ci.kwhCol}» was taken as energy — it does not look like an energy column (CO₂ / gas / temperature …).`));
    if (ci.kwhWhy && ci.kwhWhy !== "name") add("kwh_name", "warn", T(`Enerji sütunu adına görə yox, məzmununa görə seçildi: «${ci.kwhCol}». Sütun xəritəsini yoxlayın.`, `The energy column was chosen by content, not by name: «${ci.kwhCol}». Check the column map.`));
    else add("kwh_name", "ok", T(`Enerji: «${ci.kwhCol}» (adına görə).`, `Energy: «${ci.kwhCol}» (by name).`));
    if ((ci.kwhNamedOtherBigger || []).length) add("kwh_other_named", "warn", T("Adında enerji olan və daha böyük olan başqa sütun var: ", "Another, larger energy-named column exists: ") + ci.kwhNamedOtherBigger.map((c) => `«${c}»`).join(", ") + ".");
    else if ((ci.kwhNamedOther || []).length) add("kwh_other_named", "info", T("Başqa enerji sütunları da var (alt sayğaclar ola bilər): ", "Other energy columns exist (possibly sub-meters): ") + ci.kwhNamedOther.slice(0, 4).map((c) => `«${c}»`).join(", ") + T(". Ən böyüyü — ümumi sayğac götürüldü.", ". The largest — the main meter — was used."));
    const kv = rows.map((r) => r.kwh).filter(Number.isFinite), mk = kv.length ? med(kv) : 0;
    if (mk > LIM.kwhHi) add("units", "warn", T(`Saatlıq orta enerji çox böyükdür (${nf(mk, 0)}). Vahid Vt·saat ola bilər.`, `Hourly energy is very large (${nf(mk, 0)}). The unit may be Wh.`));
    else if (mk > 0 && mk < LIM.kwhLo) add("units", "warn", T(`Saatlıq orta enerji çox kiçikdir (${mk.toFixed(3)}). Vahid MVt·saat ola bilər.`, `Hourly energy is very small (${mk.toFixed(3)}). The unit may be MWh.`));
    // 3. temperatur
    if (R.hasT) {
      const by = new Map(); for (const r of rows) if (Number.isFinite(r.temp)) { const a = by.get(r.day) || [0, 0]; a[0] += r.temp; a[1]++; by.set(r.day, a); }
      const dm = [...by.values()].map((a) => a[0] / a[1]);
      if (dm.length >= LIM.tempDays) {
        const lo = pct(0.05, dm), hi = pct(0.95, dm);
        if (hi - lo < LIM.tempSpread || (lo >= LIM.indoorLo && hi <= LIM.indoorHi)) add("temp_range", "warn", T(`«${ci.tempCol}» il ərzində ${r0(lo)}…${r0(hi)} °C aralığında qalır — bu, xarici yox, daxili temperatura oxşayır.`, `«${ci.tempCol}» stays within ${r0(lo)}…${r0(hi)} °C all year — it looks like indoor, not outdoor, temperature.`));
        else add("temp_range", "ok", T(`Xarici temperatur: «${ci.tempCol}», gündəlik orta ${r0(lo)}…${r0(hi)} °C.`, `Outdoor temperature: «${ci.tempCol}», daily mean ${r0(lo)}…${r0(hi)} °C.`));
      }
    } else add("temp_range", "warn", T("Xarici temperatur tapılmadı → mövsüm rejimi (əkizlər yaxın tarixlərdən). Bu rejimdə nəticə temperaturlu hesabdan ±35 %-ə qədər fərqlənə bilər.", "No outdoor temperature found → season mode (twins from nearby dates). In this mode the result can differ by up to ±35 % from a temperature-based run."));
    // 4. quruluş
    if ((ci.unusedCols || 0) > LIM.unusedCols) add("ignored_cols", "warn", T(`Cədvəldə ${ci.unusedCols} sütun istifadə olunmayıb — vərəqin quruluşu tanınmamış ola bilər (məs. tarixlər sütunlarda).`, `${ci.unusedCols} columns of the table were not used — the sheet layout may not have been recognised (e.g. dates across columns).`));
    if (ci.untangled) add("ignored", "info", T("Vərəqin sağındakı tarix başlıqlı bloklar (saatlıq / gündəlik) cədvələ birləşdirildi.", "Date-header blocks to the right of the table (hourly / daily) were merged into the table."));
    // 5. iş günləri, gündüz / gecə
    const dw = new Map(); for (const r of rows) if (!dw.has(r.day)) dw.set(r.day, !!r.isWork);
    const ws = dw.size ? [...dw.values()].filter(Boolean).length / dw.size : 0;
    if (ws < LIM.workLo || ws > LIM.workHi) add("workdays", "warn", T(`Günlərin ${P(ws)}-i iş günü sayılıb — adi ofis üçün qeyri-adidir.`, `${P(ws)} of days were treated as work days — unusual for an office.`));
    const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN);
    const day = mean(rows.filter((r) => r.part === "work").map((r) => r.kwh)), night = mean(rows.filter((r) => r.isWork && r.h <= 4).map((r) => r.kwh));
    if (Number.isFinite(day) && Number.isFinite(night) && night > 0 && day / night < LIM.dayNight) add("day_night", "warn", T(`İş saatlarında enerji gecədən çox deyil (${nf(day)} / ${nf(night)}). Enerji sütunu və ya iş saatları səhv ola bilər.`, `Energy in work hours is not above night (${nf(day)} / ${nf(night)}). The energy column or work hours may be wrong.`));
    // 6. norma və nəticə
    const g = R.g14;
    if (g) {
      if (g.cvH > LIM.cvHour || Math.abs(g.nmbeH) > LIM.nmbe) add("g14", "warn", T(`Norma binanı zəif izah edir: CV(RMSE) ${P(g.cvH)}, NMBE ${(g.nmbeH >= 0 ? "+" : "") + P(g.nmbeH, 1)} (ASHRAE G14: ≤30 %, ±10 %).`, `The norm explains the building poorly: CV(RMSE) ${P(g.cvH)}, NMBE ${(g.nmbeH >= 0 ? "+" : "") + P(g.nmbeH, 1)} (ASHRAE G14: ≤30 %, ±10 %).`));
      else add("g14", "ok", T(`Norma ASHRAE G14 həddindədir: CV(RMSE) ${P(g.cvH, 1)}, NMBE ${(g.nmbeH >= 0 ? "+" : "") + P(g.nmbeH, 1)}.`, `The norm meets ASHRAE G14: CV(RMSE) ${P(g.cvH, 1)}, NMBE ${(g.nmbeH >= 0 ? "+" : "") + P(g.nmbeH, 1)}.`));
    }
    const sh = R.total > 0 ? R.waste / R.total : 0;
    if (sh > LIM.wasteHi) add("waste_share", "warn", T(`İsraf istehlakın ${P(sh)}-i — çox böyükdür, sütunları yoxlayın.`, `Waste is ${P(sh)} of consumption — very large, check the columns.`));
    else if (sh < LIM.wasteLo) add("waste_share", "info", T(`İsraf demək olar yoxdur (${P(sh, 2)}). Bu nadirdir — sütun xəritəsinə bir baxın.`, `Almost no waste (${P(sh, 2)}). That is rare — take a look at the column map.`));
    const mapw = out.filter((x) => (MAPK.includes(x.k) && x.lv === "warn") || x.k === "waste_share");
    if (mapw.length >= 2) out.unshift({ k: "mapping", lv: "err", t: T(`${mapw.length} ayrı yoxlama sütun seçimini şübhəli göstərir — sütun xəritəsi çox güman səhvdir. Nəticəyə etibar etməzdən əvvəl Data səhifəsində sütunları yoxlayın.`, `${mapw.length} separate checks find the column choice suspicious — the column map is probably wrong. Check the columns on the Data page before trusting the result.`) });
    const level = out.some((x) => x.lv === "err") ? "err" : out.some((x) => x.lv === "warn") ? "warn" : "ok";
    return { level, checks: out };
  }
  return { run, LIM };
})();

export { Check };
