/* ===================== Sim: öyrən → proqnozlaşdır → canlı xəbərdarlıq =====================
   DOM-suz, təmiz funksiyalar (brauzerdə və Node-da işləyir). Giriş: Engine.analyze(rows, eq, {…, trainEnd}).
   1. Öyrənmə: trainEnd-dən əvvəlki günlərdə əsas qayda israfı tapır (R.findings).
   2. Proqnoz, iki ssenari:
      • "düzəldilsə"  — yalnız keçmişin təmiz əkiz saatlarından norma (R.rows[i].exp);
      • "düzəldilməsə" — norma + öyrənmə dövründə tapılan israfların EYNİ ŞƏRAİTDƏ təkrarı:
        temperaturdan asılı israf (çiller, AHU, toqquşma, qızdırıcı) eyni gün hissəsində və eyni temperatur
        aralığında, il boyu təkrarlanan israf isə həmin gün hissəsinin bütün saatlarında. Birdəfəlik
        (temperaturdan asılı olmayan, təkrarlanmayan) israf proqnoza salınmır.
   3. Canlı xəbərdarlıq: proqnoz dövrü gün-gün oynadılır; hər analiz vahidində (gün hissəsi × doluluq)
      günlük orta fərq (faktiki − norma) əsas qaydanın EYNİ CUSUM-u ilə izlənir (k = ½·8%·norma, h = 3σ + k,
      σ yalnız öyrənmə dövründən). Tək dalğalanma xəbərdarlıq yaratmır; cəm həddi keçəndə bir xəbərdarlıq
      gedir; problem açıq qaldıqca təkrar mesaj getmir; 3 normal gündən sonra bağlanır. */
const Sim = (() => {
  const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
  const median = (a) => { if (!a.length) return 0; const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : 0.5 * (s[m - 1] + s[m]); };
  const corr = (x, y) => { const mx = mean(x), my = mean(y); let a = 0, b = 0, c = 0; for (let i = 0; i < x.length; i++) { a += (x[i] - mx) * (y[i] - my); b += (x[i] - mx) ** 2; c += (y[i] - my) ** 2; } return b > 0 && c > 0 ? a / Math.sqrt(b * c) : 0; };
  const robust = (a) => { const m = median(a); const mad = median(a.map((v) => Math.abs(v - m))); return mad > 0 ? 1.4826 * mad : Math.sqrt(mean(a.map((v) => (v - mean(a)) ** 2))); };
  const dayNum = (d) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 864e5;
  const TEMP_TYPES = new Set(["chiller", "ahu", "clash", "heaters", "hvac"]);
  // tip → Diaqnoz bazasındakı (fault_db.js) ilkin namizədlər
  const CANDIDATES = { chiller: ["chiller_seq", "chiller_sp", "chiller_degr"], ahu: ["ahu_fan", "economizer", "ahu_empty"], clash: ["clash", "pumps"], heaters: ["heaters", "boiler_night"],
    hvac: ["chiller_sp", "clash"], base: ["ahu_fan", "plugs"], nonwork: ["holiday", "lights", "plugs"], night: ["sched_off", "lights", "plugs"], evening: ["sched_off", "lights"], early: ["sched_off", "setback"] };
  const OWNER = { work: "hvac", night: "facility", early: "hvac", evening: "facility", nonwork: "facility" };

  /** Xəbərdarlığın tipi — əsas qaydanın finding.type məntiqinin eynisi. */
  function typeOf(part, tMean, prop, R) {
    if (part !== "work") return part;
    if (!R.hasT) return prop > 0.5 ? "hvac" : "base";
    if (tMean > R.TC && prop > 0.5) return "chiller";
    if (tMean > R.TC) return "ahu";
    if (tMean >= R.TH) return "clash";
    return "heaters";
  }

  /** Şərait əhatəsi: proqnoz saatının şəraiti (doluluq qrupu + saat, temperatur ±covW) öyrənmə dövründə görünübmü?
      Görünməyibsə norma ekstrapolyasiyadır — həmin saatlar xəbərdarlığa və dəqiqliyə daxil edilmir ("hələ öyrənilir"). */
  function coverage(R, covW) {
    const rows = R.rows, n = rows.length, cov = new Uint8Array(n).fill(1);
    if (!R.hasT) return cov;
    const key = (r) => (r.cls === "empty" ? "E|" + r.part : r.cls + "|" + r.hk), g = new Map();
    rows.forEach((r, i) => { if (!R.inTrain[i]) return; const k = key(r); if (!g.has(k)) g.set(k, []); g.get(k).push(r.te); });
    for (const v of g.values()) v.sort((a, b) => a - b);
    rows.forEach((r, i) => {
      if (R.inTrain[i]) return; const v = g.get(key(r)); if (!v) { cov[i] = 0; return; }
      let lo = 0, hi = v.length; while (lo < hi) { const m = (lo + hi) >> 1; if (v[m] < r.te - covW) lo = m + 1; else hi = m; }
      cov[i] = lo < v.length && v[lo] <= r.te + covW ? 1 : 0;
    });
    return cov;
  }

  /** "Düzəldilməsə" ssenarisi: hər proqnoz saatı üçün gözlənilən təkrar israf (kVt·saat). */
  function projection(R) {
    const rows = R.rows, n = rows.length, proj = new Float64Array(n), src = new Array(n).fill(null), rules = [];
    for (const f of R.findings) {
      const units = new Set(f.trace.units), dayT = new Map();
      for (const i of f.idx) dayT.set(rows[i].day, rows[i].tday);
      const tv = [...dayT.values()], lo = Math.min(...tv) - 0.5, hi = Math.max(...tv) + 0.5;
      // saat üzrə tipik artıq (mediana görə — tək kəskin gün təkrara şişirdilməsin)
      const byH = Array.from({ length: 24 }, () => []);
      for (const i of f.idx) byH[rows[i].h].push(rows[i].res);
      const exH = byH.map((v) => (v.length ? Math.max(0, median(v)) : 0));
      const mode = f.recurring ? "always" : TEMP_TYPES.has(f.type) ? "temp" : "once";
      rules.push({ id: f.id, type: f.type, part: f.part, mode, lo, hi, units: [...units], kw: mean(exH.filter((v) => v > 0)) });
      if (mode === "once") continue;
      for (let i = 0; i < n; i++) {
        if (R.inTrain[i]) continue;
        const r = rows[i]; if (!units.has(r.unit)) continue;
        if (mode === "temp" && (r.tday < lo || r.tday > hi)) continue;
        if (exH[r.h] > proj[i]) { proj[i] = exH[r.h]; src[i] = f.id; }
      }
    }
    return { proj, src, rules };
  }

  /** Proqnoz dövründə canlı CUSUM xəbərdarlıqları. opt.respDays: xəbərdarlıqdan neçə gün sonra düzəldilir. */
  function alerts(R, proj, opt, src, LV) {
    const rows = R.rows, RULE = R.rule, resp = opt.respDays, cov = LV.cov, EXP = LV.exp, RES = LV.res;
    // illik istehlak (öyrənmə dövründən illəşdirilmiş) — əsas qaydanın "ən az 0,02%" həcm testi üçün
    let tk = 0; const td = new Set(); rows.forEach((r, i) => { if (R.inTrain[i]) { tk += r.kwh; td.add(r.day); } });
    const minKwh = RULE.minShare * tk * 365 / Math.max(1, td.size);
    const byUnit = new Map();
    rows.forEach((r, i) => { if (R.inTrain[i]) return; if (!byUnit.has(r.unit)) byUnit.set(r.unit, new Map()); const m = byUnit.get(r.unit); if (!m.has(r.day)) m.set(r.day, []); m.get(r.day).push(i); });
    // əhatə olunmayan günlər (saatların yarıdan çoxu öyrənilməmiş şəraitdə) izlənmir
    for (const dm of byUnit.values()) for (const [d, ii] of [...dm]) { const c = ii.filter((i) => cov[i]); if (c.length * 2 < ii.length) dm.delete(d); else dm.set(d, c); }
    const raw = [];
    for (const [u, dm] of byUnit) {
      // CUSUM parametrləri həmin günün aktiv modelindən (model dövri olaraq yenidən öyrənir)
      const dl = [...dm.keys()].sort().filter((d) => LV.stat(u, d)), e = dl.map((d) => mean(dm.get(d).map((i) => RES[i])));
      if (!dl.length) continue;
      let S = 0, seg = null, al = null, last = null, k = 0, h = 0, kc = 0, st = null; const trail = [];
      const close = (j) => { al.end = dl[last]; al.closed = dl[j]; raw.push(al); al = null; S = 0; seg = null; last = null; };
      for (let j = 0; j < dl.length; j++) {
        st = LV.stat(u, dl[j]); k = 0.5 * RULE.minRel * median(st.ref); h = RULE.sigmaK * st.sigma + k; kc = 2 * k;
        S = Math.max(0, S + e[j] - k); trail.push(S);
        if (S === 0 && !al) seg = null; else if (seg === null) seg = j;
        if (!al && S > h) {
          let a = seg; while (a < j && e[a] <= kc) a++;
          // əsas qaydanın qəbul testləri canlı tətbiq olunur: indiyədək orta artım ≥ 8%·norma və ≥ 2σ.
          // Ödənmirsə xəbərdarlıq getmir, izləmə davam edir (bir günlük dalğalanma mesaj yaratmır).
          const ii = []; for (let q = a; q <= j; q++) ii.push(...dm.get(dl[q]));
          const exM = mean(e.slice(a, j + 1)), refM = mean(ii.map((i) => EXP[i])), kwhSoFar = ii.reduce((q, i) => q + RES[i], 0);
          if (exM >= RULE.minRel * refM && exM >= 2 * st.sigma && kwhSoFar >= minKwh) { al = { unit: u, part: u.split("|")[0], start: dl[a], detect: dl[j], h, k, sigma: st.sigma, sAt: S }; last = j; }
        }
        if (al) { if (e[j] > kc) last = j; if (j - last > RULE.maxGap) close(j); }
      }
      if (al) { al.end = dl[last]; al.closed = null; raw.push(al); }
    }
    // bir problem → bir xəbərdarlıq: eyni gün hissəsində (gecə, səhər tezdən və axşam birlikdə "iş saatından kənar"
    // sayılır) vaxtca üst-üstə düşən vahidlər bir xəbərdarlıqda birləşir
    const grp = (p) => (p === "night" || p === "early" || p === "evening" ? "off" : p);
    raw.sort((a, b) => (a.start < b.start ? -1 : 1));
    const merged = [];
    for (const a of raw) {
      const m = merged.find((x) => grp(x.part) === grp(a.part) && a.start <= x.end && a.end >= x.start);
      if (m) { m.units.push(a.unit); if (!m.parts.includes(a.part)) m.parts.push(a.part); if (a.start < m.start) m.start = a.start; if (a.end > m.end) m.end = a.end; if (a.detect < m.detect) { m.detect = a.detect; m.part = a.part; } m.closed = m.closed && a.closed ? (a.closed > m.closed ? a.closed : m.closed) : null; }
      else merged.push({ ...a, units: [a.unit], parts: [a.part] });
    }
    return merged.map((a, n) => {
      const us = new Set(a.units), idx = [];
      rows.forEach((r, i) => { if (!R.inTrain[i] && cov[i] && us.has(r.unit) && r.day >= a.start && r.day <= a.end) idx.push(i); });
      const days = [...new Set(idx.map((i) => rows[i].day))].sort();
      const dEx = days.map((d) => mean(idx.filter((i) => rows[i].day === d).map((i) => RES[i])));
      const dRef = days.map((d) => mean(idx.filter((i) => rows[i].day === d).map((i) => EXP[i])));
      const tMean = mean(idx.map((i) => rows[i].tday)), prop = days.length > 4 ? corr(dEx, dRef) : 0;
      const type = typeOf(a.part, tMean, prop, R);
      const fixDay = days.find((d) => dayNum(d) >= dayNum(a.detect) + resp) || null;
      let excess = 0, avoidable = 0, known = 0; const from = {};
      for (const i of idx) { const v = Math.max(0, RES[i]); excess += v; if (fixDay && rows[i].day >= fixDay) avoidable += v; if (proj[i] > 0) { known++; from[src[i]] = (from[src[i]] || 0) + 1; } }
      const knownFrom = Object.keys(from).sort((x, y) => from[y] - from[x])[0] || null;
      const atDetect = idx.filter((i) => rows[i].day <= a.detect);
      return { id: "A-" + String(n + 1).padStart(2, "0"), part: a.part, parts: a.parts, units: a.units, start: a.start, detect: a.detect, end: a.end, closed: a.closed,
        lag: dayNum(a.detect) - dayNum(a.start), days: days.length, hours: idx.length, type, tMean, prop,
        kwAtDetect: atDetect.length ? mean(atDetect.map((i) => RES[i])) : 0, avgKw: idx.length ? excess / idx.length : 0,
        excess, avoidable, lost: excess - avoidable, known: idx.length ? known / idx.length >= 0.5 : false, knownFrom,
        candidates: CANDIDATES[type] || [], owner: OWNER[a.part] || "facility" };
    }).sort((x, y) => (x.detect < y.detect ? -1 : 1)).map((a, n) => ({ ...a, id: "A-" + String(n + 1).padStart(2, "0") }));
  }

  /** Gündəlik seriyalar (qrafik üçün) və təhlükəsizlik zolağı. */
  function daily(R, proj, z, cov, LV) {
    const rows = R.rows, m = new Map();
    rows.forEach((r, i) => {
      let d = m.get(r.day); if (!d) m.set(r.day, (d = { day: r.day, train: !!R.inTrain[i], work: r.isWork, act: 0, fix: 0, nofix: 0, tday: r.tday, nh: 0, nc: 0 }));
      d.act += r.kwh; d.fix += r.exp; d.nofix += r.exp + proj[i]; d.nh++; d.nc += cov[i]; d.live = (d.live || 0) + (R.inTrain[i] ? r.exp : LV.exp[i]); d.lc = (d.lc || 0) + (R.inTrain[i] ? 1 : LV.cov[i]);
    });
    const D = [...m.values()].sort((a, b) => (a.day < b.day ? -1 : 1));
    // zolaq: öyrənmə dövrünün israfsız günlərində gündəlik fərqin robust σ-sı (iş / qeyri-iş günü ayrıca)
    const bad = new Set(R.findings.flatMap((f) => f.idx.map((i) => rows[i].day)));
    const sig = {};
    for (const w of [true, false]) { const v = D.filter((d) => d.train && d.work === w && !bad.has(d.day)).map((d) => d.act - d.fix); sig[w] = v.length > 5 ? robust(v) : 0; }
    D.forEach((d) => { d.band = z * sig[d.work]; d.cov = d.train ? 1 : d.nc / d.nh; d.lcov = d.lc / d.nh; });
    return { D, sig };
  }

  /** Doğruluq: proqnoz dövründə real israf (tam il analizi və ya məlum həqiqət) ilə xəbərdarlıqların tutuşdurulması. */
  function validate(sim, truth) {
    const te = sim.trainEnd, H = truth.filter((t) => t.end >= te).map((t) => ({ ...t, start: t.start < te ? te : t.start }));
    const res = H.map((t) => {
      const a = sim.alerts.filter((x) => (x.parts.includes(t.part) || t.part === "all") && x.start <= t.end && x.end >= t.start).sort((x, y) => (x.detect < y.detect ? -1 : 1))[0];
      return { ...t, alert: a ? a.id : null, lag: a ? Math.max(0, dayNum(a.detect) - dayNum(t.start)) : null };
    });
    const falseA = sim.alerts.filter((a) => !H.some((t) => (a.parts.includes(t.part) || t.part === "all") && a.start <= t.end && a.end >= t.start));
    const hit = res.filter((r) => r.alert);
    return { rows: res, hits: hit.length, total: res.length, meanLag: hit.length ? mean(hit.map((r) => r.lag)) : null, falseAlerts: falseA.map((a) => a.id) };
  }

  /** Proqnozun dəqiqliyi: proqnoz dövründə israfsız günlərdə (ASHRAE G14 tərzi). badDays — israflı günlər. */
  function accuracy(D, badDays, which = "fix") {
    const cv = which === "fix" ? "cov" : "lcov";
    const t = D.filter((d) => !d.train && d[cv] >= 0.5 && !badDays.has(d.day)); if (t.length < 5) return null;
    const ym = mean(t.map((d) => d.act)), r = t.map((d) => d.act - d[which]);
    return { days: t.length, cv: Math.sqrt(r.reduce((a, v) => a + v * v, 0) / Math.max(1, t.length - 1)) / ym, nmbe: r.reduce((a, v) => a + v, 0) / (Math.max(1, t.length - 1) * ym),
      inBand: t.filter((d) => Math.abs(d.act - d[which]) <= d.band).length / t.length };
  }

  /** Canlı (gün-gün) izləmə üçün norma: proqnoz dövrü seqmentlərə bölünür, hər seqmentin əvvəlində model həmin günə
      qədərki bütün datanı yenidən öyrənir (segs[k].R = analyze(..., {trainEnd: segs[k].start})). Seqment verilməsə
      bütün dövr üçün ilkin model (R0) işlədilir. */
  function live(R0, segs, covW) {
    const n = R0.rows.length, exp = new Float64Array(n), res = new Float64Array(n), cov = new Uint8Array(n), which = new Int16Array(n).fill(-1);
    const list = segs && segs.length ? segs : [{ start: R0.trainEnd, R: R0 }];
    const maps = list.map((g) => new Map(g.R.unitStats.map((u) => [u.unit, u])));
    list.forEach((g, k) => {
      const Rk = g.R, ck = coverage(Rk, covW), end = list[k + 1] ? list[k + 1].start : "9999";
      if (Rk.rows.length !== n) throw new Error("Sim.live: sətir sayı uyğun gəlmir");
      for (let i = 0; i < n; i++) { const d = R0.rows[i].day; if (R0.inTrain[i] || d < g.start || d >= end) continue; if (Rk.rows[i].ts !== R0.rows[i].ts) throw new Error("Sim.live: sətirlər uyğun gəlmir"); exp[i] = Rk.rows[i].exp; res[i] = Rk.rows[i].res; cov[i] = ck[i]; which[i] = k; }
    });
    const starts = list.map((g) => g.start);
    const stat = (u, d) => { let k = 0; while (k + 1 < starts.length && d >= starts[k + 1]) k++; return maps[k].get(u) || null; };
    return { exp, res, cov, stat, which, starts, retrains: list.length - 1 };
  }
  /** Seqment başlanğıcları: trainEnd-dən başlayaraq hər `step` gündən bir (öyrənmə dövrü uzandıqca model yenilənir). */
  function plan(R0, step) {
    const days = [...new Set(R0.rows.filter((r, i) => !R0.inTrain[i]).map((r) => r.day))].sort(), out = [R0.trainEnd];
    for (let j = step; j < days.length - 7; j += step) out.push(days[j]);
    return out;
  }

  /** Əsas giriş. R — analyze(..., {trainEnd}) nəticəsi; segs (ixtiyari) — live() üçün yenidən öyrədilmiş modellər.
      opt: {respDays=1, z=2, covW=2}. */
  function run(R, opt = {}, segs = null) {
    if (!R.trainEnd) throw new Error("Sim.run: R.trainEnd yoxdur — analyze cfg.trainEnd ilə çağırılmalıdır");
    const o = { respDays: 1, z: 2, covW: 2, ...opt };
    const cov = coverage(R, o.covW), P = projection(R);
    for (let i = 0; i < P.proj.length; i++) if (!cov[i]) { P.proj[i] = 0; P.src[i] = null; }
    const LV = live(R, segs, o.covW), A = alerts(R, P.proj, o, P.src, LV), DD = daily(R, P.proj, o.z, cov, LV);
    const rows = R.rows; let projSum = 0, projReal = 0, fixSum = 0, actSum = 0, nT = 0, nC = 0;
    rows.forEach((r, i) => { if (R.inTrain[i]) return; nT++; nC += cov[i]; fixSum += r.exp; actSum += r.kwh; if (P.proj[i] > 0) { projSum += P.proj[i]; projReal += Math.max(0, r.res); } });
    const newA = A.filter((a) => !a.known);
    return { trainEnd: R.trainEnd, train: { days: DD.D.filter((d) => d.train).length, findings: R.findings, waste: R.waste },
      test: { days: DD.D.filter((d) => !d.train).length, actual: actSum, fixed: fixSum, covered: nT ? nC / nT : 1 },
      retrains: LV.retrains, starts: LV.starts, rules: P.rules, proj: P.proj, projSrc: P.src, alerts: A, daily: DD.D, sigmaDay: DD.sig,
      savings: { known: projSum, knownRealised: projReal, alertsAvoidable: newA.reduce((a, x) => a + x.avoidable, 0), alertsLost: newA.reduce((a, x) => a + x.lost, 0), newAlerts: newA.length },
      opt: o };
  }

  return { run, plan, live, validate, accuracy, projection, alerts, daily, coverage, CANDIDATES };
})();
if (typeof module !== "undefined") module.exports = Sim;
