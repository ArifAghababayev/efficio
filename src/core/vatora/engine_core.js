/* ===================== Engine: ƏSAS QAYDA — "eyni şərait → eyni enerji" =====================
   Bina eyni şəraitdə (insan sayı səviyyəsi, xarici temperatur, bina dolu olanda günün saatı) eyni
   enerjini sərf etməlidir. Bina eyni şəraitdə daha az sərf edə bildiyini artıq göstəribsə, ondan
   artıq sərf edilən və bir neçə gün davam edən enerji israfdır. Python core_rule.py ilə eyni qayda. */
const Engine = (() => {
  const RULE = {
    tempWindow: 0.75,   // əkiz saat üçün temperatur pəncərəsi (±), °C
    minTwins: 12,       // ən az əkiz saat (azdırsa pəncərə 1,5 dəfə genişlənir)
    emptyShare: 0.03,   // insan sayı pikin ≤3%-i → boş bina
    fullShare: 0.5,     // insan sayı pikin ≥50%-i → dolu bina
    sigmaK: 3,          // CUSUM həddi: 3σ (+ addım)
    minRel: 0.08,       // israf: istinadın ən az 8%-i
    maxGap: 2,          // dövr ardıcıl 3 normal gündən sonra bağlanır
    iterations: 5,      // istinadın təmizlənmə dövrləri
    minShare: 0.0002,   // dövr illik istehlakın ən az 0,02%-i
    nightWindow: 2,     // boş qeyri-iş günü ↔ iş günü gecəsi müqayisəsi, ±°C
    recurringCover: 0.6,// hissənin günlərinin ≥60%-i israflıdırsa → il boyu təkrarlanan israf
    recurringShare: 0.8,
    detectDays: 2,      // qənaət ssenarisi: israf 2-ci gündə tutulur
    maxFindings: 25,
    maxWindow: 15,      // pəncərə ən çox ±15 °C-yə qədər genişlənir
    // temperatur sütunu yoxdursa "mövsüm rejimi": əkiz saatlar yaxın tarixlərdən (günlərlə)
    seasonWindow: 10, seasonMax: 45, seasonNight: 10,
  };
  let WIN = { w0: RULE.tempWindow, max: RULE.maxWindow, night: RULE.nightWindow };
  // İş saatları faylın "İş / qeyri-iş saatı" sütunundan oxunur; sütun yoxdursa 08:00–18:00.
  // İş saatından kənar: 23–04 gecə, günortaya qədər səhər tezdən, sonra axşam.
  const DEFAULT_WORK_HOURS = Array.from({ length: 24 }, (_, h) => h >= 8 && h <= 17);
  const PART_OF = (work, whour, h) => (!work ? "nonwork" : whour ? "work" : h === 23 || h <= 4 ? "night" : h < 12 ? "early" : "evening");

  /* ---------- statistika ---------- */
  const sortNum = (a) => Float64Array.from(a).sort();
  const qSorted = (s, q) => { const n = s.length; if (!n) return NaN; const p = q * (n - 1), i = Math.floor(p), f = p - i; return i + 1 < n ? s[i] + f * (s[i + 1] - s[i]) : s[i]; };
  const quantile = (a, q) => qSorted(sortNum(a), q);
  const median = (a) => (a.length ? quantile(a, 0.5) : 0);
  const mean = (a) => { let s = 0; for (const v of a) s += v; return a.length ? s / a.length : 0; };
  const std = (a, ddof = 0) => { const m = mean(a); let s = 0; for (const v of a) s += (v - m) ** 2; return Math.sqrt(s / Math.max(1, a.length - ddof)); };
  const corr = (x, y) => { const mx = mean(x), my = mean(y); let sxy = 0, sxx = 0, syy = 0; for (let i = 0; i < x.length; i++) { sxy += (x[i] - mx) * (y[i] - my); sxx += (x[i] - mx) ** 2; syy += (y[i] - my) ** 2; } return sxx > 0 && syy > 0 ? sxy / Math.sqrt(sxx * syy) : NaN; };
  const lowerBound = (a, x) => { let lo = 0, hi = a.length; while (lo < hi) { const m = (lo + hi) >> 1; if (a[m] < x) lo = m + 1; else hi = m; } return lo; };
  const upperBound = (a, x) => { let lo = 0, hi = a.length; while (lo < hi) { const m = (lo + hi) >> 1; if (a[m] <= x) lo = m + 1; else hi = m; } return lo; };
  const roundHalfEven = (x) => { const r = Math.round(x); return Math.abs(x % 1) === 0.5 && r % 2 !== 0 ? r - 1 : r; };
  const robustScale = (x) => { if (!x.length) return NaN; const m = median(x); const mad = median(x.map((v) => Math.abs(v - m))); return mad > 0 ? 1.4826 * mad : std(x); };

  /* Normal tərəddüd (σ): paylanmanın modası tapılır, σ modanın SOL tərəfindən ölçülür —
     israf yalnız yuxarı itələyir, sol tərəf israfla çirklənmir. */
  function centerScale(d) {
    d = d.filter((v) => Number.isFinite(v));
    if (d.length < 10) return [median(d), robustScale(d)];
    const s = sortNum(d), lo = qSorted(s, 0.01), hi = qSorted(s, 0.99);
    const bw = std(d, 1) * Math.pow(d.length, -0.2);
    let c = median(d);
    if (bw > 0) {
      let best = -1;
      for (let k = 0; k < 400; k++) {
        const g = lo + ((hi - lo) * k) / 399; let dens = 0;
        for (const v of d) { const z = (g - v) / bw; dens += Math.exp(-0.5 * z * z); }
        if (dens > best) { best = dens; c = g; }
      }
    }
    const left = d.filter((v) => v <= c).map((v) => c - v);
    const sc = left.length > 3 ? 1.4826 * median(left) : robustScale(d);
    return [c, Math.max(sc, 1e-6)];
  }

  function theilSen(x, y) {
    const sl = [];
    for (let i = 0; i < x.length; i++) for (let j = 0; j < x.length; j++) if (x[i] > x[j]) sl.push((y[i] - y[j]) / (x[i] - x[j]));
    const slope = median(sl);
    return { slope, icpt: median(Array.from(y)) - slope * median(Array.from(x)) };
  }

  /* Əkiz saatların q-kvantili. Əkiz azdırsa pəncərə genişlənir; əkizlər hədəfin bir tərəfinə
     yığılıbsa, temperatur fərqi robust (Theil–Sen) meyllə düzəldilir. */
  function twinQuantile(tp, vp, t, q) {
    const w0 = WIN.w0; let w = w0, a, b;
    for (;;) { a = lowerBound(tp, t - w); b = upperBound(tp, t + w); if (b - a >= RULE.minTwins || w > WIN.max) break; w *= 1.5; }
    if (b <= a) return NaN;
    const x = tp.subarray(a, b), y = vp.subarray(a, b);
    const base = quantile(y, q);
    if (w > 2 * w0 && b - a >= 8 && x[x.length - 1] - x[0] > 1 && Math.abs(median(Array.from(x)) - t) > 0.25 * w) {
      const { slope, icpt } = theilSen(x, y);
      const val = icpt + slope * t + quantile(Array.from(y, (v, i) => v - (icpt + slope * x[i])), q);
      // Hədəf temperatur əkizlərin hamısından kənardadırsa (isti dalğası, şaxta) bu ekstrapolyasiyadır: meyl
      // dəyəri 0,5…2 × baza aralığına sıxılır. Əks halda (əkizlər arasında) köhnə qayda: 0,5…1,5 × bazadan
      // kənardırsa baza qalır.
      const outside = t > x[x.length - 1] || t < x[0];
      if (Number.isFinite(val) && outside) return Math.min(Math.max(val, 0.5 * base), 2 * base);
      if (Number.isFinite(val) && val >= 0.5 * base && val <= 1.5 * base) return val;
    }
    return base;
  }

  /* Otsu: dəyərləri iki qrupa ən yaxşı ayıran hədd; sep = qruplar arası məsafə / tərəddüd */
  function otsu(v) {
    const s = Float64Array.from(v).sort(), n = s.length;
    if (n < 4) return { thr: NaN, sep: 0 };
    const cs = new Float64Array(n); let acc = 0; for (let i = 0; i < n; i++) { acc += s[i]; cs[i] = acc; }
    const tot = cs[n - 1]; let best = -1, kb = 1;
    for (let k = 1; k < n; k++) { const m0 = cs[k - 1] / k, m1 = (tot - cs[k - 1]) / (n - k), b = k * (n - k) * (m0 - m1) ** 2; if (b > best) { best = b; kb = k; } }
    const lo = Array.from(s.subarray(0, kb)), hi = Array.from(s.subarray(kb)), vr = (a) => { const m = mean(a); return mean(a.map((x) => (x - m) ** 2)); };
    return { thr: 0.5 * (s[kb - 1] + s[kb]), sep: (mean(hi) - mean(lo)) / Math.max(1e-9, Math.sqrt(0.5 * (vr(lo) + vr(hi)))) };
  }
  /* İş günü bayrağı və insan sayı yoxdursa: gündüz (10–15) / gecə (00–04) enerji nisbəti iki qrupa ayrılır;
     həftənin hansı günlərinin iş günü olduğu səsvermə ilə tapılır; iş həftəsinin aşağı nisbətli günləri bayramdır. */
  function inferWorkdays(D) {
    const pyWd = (d) => (d.wd + 6) % 7;   // 0 = bazar ertəsi (Python ilə eyni)
    const lr = new Map();
    for (const d of D) {
      const dv = d.rows.filter((r) => r.h >= 10 && r.h <= 15).map((r) => r.kwh); if (!dv.length) continue;
      const nv = d.rows.filter((r) => r.h <= 4).map((r) => r.kwh), dm = mean(dv), nm = nv.length ? mean(nv) : dm;
      lr.set(d.day, Math.log(Math.max(dm, 1e-9) / Math.max(nm, 1e-9)));
    }
    const { thr, sep } = otsu([...lr.values()]);
    const work = new Map();
    if (!Number.isFinite(thr) || sep < 2) { for (const d of D) work.set(d.day, pyWd(d) < 5); return { work, how: "weekday", week: [0, 1, 2, 3, 4] }; }
    const hi = new Map(), cnt = Array(7).fill(0), hit = Array(7).fill(0);
    for (const d of D) if (lr.has(d.day)) { const h = lr.get(d.day) > thr; hi.set(d.day, h); cnt[pyWd(d)]++; hit[pyWd(d)] += h; }
    const week = [0, 1, 2, 3, 4, 5, 6].filter((w) => cnt[w] && hit[w] / cnt[w] >= 0.5);
    for (const d of D) work.set(d.day, hi.get(d.day) === true && (!week.length || week.includes(pyWd(d))));
    return { work, how: "load", week };
  }
  /* İş saatları: iş günlərində insan sayının (yoxdursa enerjinin) saatlıq medianı. İnsan sayı: çoxluq (≥50%) binadadır
     və ya gəliş saatıdır (≥25% və növbəti saat ≥50%). Enerji: gecə ilə pik arasındakı yarı səviyyədən yuxarı. Ən uzun ardıcıl blok. */
  function inferWorkHours(rows, hasO) {
    const by = Array.from({ length: 24 }, () => []);
    for (const r of rows) if (r.isWork) by[r.h].push(hasO ? r.occ : r.kwh);
    const p = by.map((a) => (a.length ? median(a) : -Infinity)), fin = p.filter(Number.isFinite);
    if (!fin.length) return Array(24).fill(false);
    const lo = Math.min(...fin), hi = Math.max(...fin);
    const on = p.map((v, h) => (hasO ? v >= 0.5 * hi || (v >= 0.25 * hi && (h < 23 ? p[h + 1] : -Infinity) >= 0.5 * hi) : v >= lo + 0.5 * (hi - lo)));
    let best = 0, cur = 0, bs = 0, st = 0;
    for (let h = 0; h < 24; h++) { if (on[h]) { if (cur === 0) st = h; cur++; if (cur > best) { best = cur; bs = st; } } else cur = 0; }
    return Array.from({ length: 24 }, (_, h) => h >= bs && h < bs + best);
  }

  /* ---- Data təmizləmə (Python vatora_io.clean_meter / spike_check ilə eyni) ----
     ASHRAE Great Energy Predictor III qaliblərinin əsas dərsi: model yox, datanın təmizlənməsi qərar verir.
     Sayğac xətası israf deyil: onu israf saymaq da, normaya qatmaq da nəticəni korlayır. */
  const CLEAN = { stuckHours: 6, spikeX: 3, spikeRun: 2, spikeCalm: 1.5, spikeDays: 14, tempLo: -40, tempHi: 55, tempJump: 8, occX: 3, scaleX: 8 };
  const iso16 = (t) => new Date(t).toISOString().slice(0, 16);
  function runsOf(m) { const out = []; let st = null; for (let i = 0; i < m.length; i++) { if (m[i] && st === null) st = i; else if (!m[i] && st !== null) { out.push([st, i - 1]); st = null; } } if (st !== null) out.push([st, m.length - 1]); return out; }
  const nansum = (a) => a.reduce((x, v) => (Number.isFinite(v) ? x + v : x), 0);
  function interp(a) {   // xətti interpolyasiya (pandas interpolate + bfill + ffill ilə eyni)
    const idx = []; a.forEach((v, i) => { if (Number.isFinite(v)) idx.push(i); }); if (!idx.length) return a;
    const o = a.slice();
    for (let i = 0; i < idx[0]; i++) o[i] = a[idx[0]];
    for (let j = 0; j + 1 < idx.length; j++) { const p = idx[j], q = idx[j + 1]; for (let i = p + 1; i < q; i++) o[i] = a[p] + ((a[q] - a[p]) * (i - p)) / (q - p); }
    for (let i = idx[idx.length - 1] + 1; i < a.length; i++) o[i] = a[idx[idx.length - 1]];
    return o;
  }
  function cleanMeter(rows0) {
    const n = rows0.length, ts = rows0.map((r) => r.ts), k = rows0.map((r) => r.kwh), checks = [];
    const items = (vals, rs) => rs.map(([a, b]) => [iso16(ts[a]), iso16(ts[b]), b - a + 1, nansum(vals.slice(a, b + 1)), null]);
    const span = n ? Math.round((ts[n - 1] - ts[0]) / 36e5) + 1 : 0, gi = [];
    for (let i = 0; i + 1 < n; i++) { const g = Math.round((ts[i + 1] - ts[i]) / 36e5) - 1; if (g > 0) gi.push([iso16(ts[i]), iso16(ts[i + 1]), g, 0, null]); }
    checks.push({ key: "gap", n: span - n, kwh: 0, action: "report", items: gi.slice(0, 50) });
    checks.push({ key: "dup", n: rows0.dup || 0, kwh: 0, action: "merged", items: [] });
    const med = median(k.slice());
    const neg = k.map((v) => v < 0), zero = k.map((v) => v === 0 && med > 1), stuck = Array(n).fill(false);
    const same = k.map((v, i) => i > 0 && v === k[i - 1]);
    for (const [a, b] of runsOf(same)) { const a0 = a - 1; if (b - a0 + 1 >= CLEAN.stuckHours && k[a0] > 0) for (let i = a0; i <= b; i++) stuck[i] = true; }
    for (let i = 0; i < n; i++) if (zero[i]) stuck[i] = false;
    for (const [key, m] of [["neg", neg], ["zero", zero], ["stuck", stuck]]) checks.push({ key, n: m.filter(Boolean).length, kwh: nansum(k.filter((_, i) => m[i])), action: "removed", items: items(k, runsOf(m)).slice(0, 50) });
    const t = rows0.map((r) => (r.temp === null || r.temp === undefined ? NaN : r.temp));
    if (t.filter(Number.isFinite).length > 0.5 * n) {
      const bt = t.map((v, i) => { if (!Number.isFinite(v)) return false; if (v < CLEAN.tempLo || v > CLEAN.tempHi) return true; const p = t[i - 1], q = t[i + 1]; return i > 0 && i + 1 < n && Number.isFinite(p) && Number.isFinite(q) && Math.abs(v - 0.5 * (p + q)) > CLEAN.tempJump && Math.abs(p - q) < CLEAN.tempJump / 2; });
      checks.push({ key: "temp", n: bt.filter(Boolean).length, kwh: 0, action: "interpolated", items: items(t, runsOf(bt)).slice(0, 50) });
      rows0.forEach((r, i) => { if (bt[i]) r.temp = null; });
    }
    const o = rows0.map((r) => (r.occ === null || r.occ === undefined ? NaN : r.occ));
    if (o.filter(Number.isFinite).length > 0.5 * n && Math.max(...o.filter(Number.isFinite)) > 0) {
      const pos = o.filter((v) => Number.isFinite(v) && v > 0), p99 = pos.length ? quantile(pos, 0.99) : 0;
      const bo = o.map((v) => Number.isFinite(v) && (v < 0 || (p99 > 0 && v > CLEAN.occX * p99)));
      checks.push({ key: "occ", n: bo.filter(Boolean).length, kwh: 0, action: "interpolated", items: items(o, runsOf(bo)).slice(0, 50) });
      rows0.forEach((r, i) => { if (bo[i]) r.occ = null; });
    }
    const rows = rows0.filter((_, i) => !(neg[i] || zero[i] || stuck[i]));
    const dsum = new Map(); for (const r of rows) { const d = new Date(r.ts).toISOString().slice(0, 10); dsum.set(d, (dsum.get(d) || 0) + r.kwh); }
    const dk = [...dsum.keys()].sort(), v = dk.map((d) => dsum.get(d)), sc = [];
    for (let i = 0; i < v.length; i++) { const prev = v.slice(Math.max(0, i - 7), i); if (prev.length >= 3) { const m = median(prev.slice()); if (m > 0 && (v[i] >= CLEAN.scaleX * m || v[i] <= m / CLEAN.scaleX)) sc.push([dk[i], dk[i], 24, v[i], m]); } }
    // düzəliş: ~1000 dəfə fərq → vahid qarışmasıdır (Vt·saat / MVt·saat), o günü çeviririk; başqa böyük sıçrayış → günü çıxarırıq
    const fix = new Map(); let rowsOut = rows;
    for (const it of sc) { const q = it[3] / it[4]; fix.set(it[0], q >= 300 && q <= 3000 ? 0.001 : q <= 1 / 300 && q >= 1 / 3000 ? 1000 : q >= CLEAN.scaleX ? 0 : 1); }
    if (fix.size) {
      rowsOut = [];
      for (const r of rows) { const f = fix.get(new Date(r.ts).toISOString().slice(0, 10)); if (f === undefined || f === 1) rowsOut.push(r); else if (f > 0) { r.kwh *= f; rowsOut.push(r); } }
    }
    checks.push({ key: "scale", n: sc.length, kwh: 0, action: [...fix.values()].some((f) => f !== 1) ? "fixed" : "report", items: sc.slice(0, 50) });
    return { rows: rowsOut, checks, rowsIn: n };
  }
  /* Tək saatlıq sıçrayış: eyni saat, eyni gün tipi, ±14 günün medianından ≥3 dəfə çox → analizdən çıxarılır, siyahıda qalır */
  function spikeCheck(rows) {
    const dn = rows.map((r) => Date.UTC(...r.day.split("-").map((v, k) => (k === 1 ? +v - 1 : +v))) / 864e5), d0 = Math.min(...dn), nd = Math.max(...dn) - d0 + 1;
    const P = Array.from({ length: nd }, () => Array(24).fill(NaN)), W = Array(nd).fill(-1);
    rows.forEach((r, i) => { const j = dn[i] - d0; P[j][r.h] = r.kwh; W[j] = r.isWork ? 1 : 0; });
    const M = Array.from({ length: nd }, () => Array(24).fill(NaN)), L = CLEAN.spikeDays;
    for (let j = 0; j < nd; j++) {
      if (W[j] < 0) continue;
      const c = []; for (let i = Math.max(0, j - L); i < Math.min(nd, j + L + 1); i++) if (i !== j && W[i] === W[j]) c.push(i);
      if (!c.length) continue;
      for (let h = 0; h < 24; h++) { const col = c.map((i) => P[i][h]).filter(Number.isFinite); if (col.length) M[j][h] = median(col); }
    }
    const m = rows.map((r, i) => { const ref = M[dn[i] - d0][r.h]; return Number.isFinite(ref) && r.kwh > CLEAN.spikeX * ref; });
    // yalnız qısa sıçrayış (≤ spikeRun ardıcıl saat) sayğac xətasıdır; uzun artım real hadisədir — qayda onu özü yoxlayır
    // ... və qonşu saatlar normal olmalıdır (≤ spikeCalm × norma): bütün gün yüksəkdirsə, bu sayğac xətası yox, real hadisədir
    const ratio = (q) => { const ref = M[dn[q] - d0][rows[q].h]; return Number.isFinite(ref) && ref > 0 ? rows[q].kwh / ref : 1; };
    const calm = (q, nb) => nb < 0 || nb >= rows.length || Math.abs(rows[nb].ts - rows[q].ts) !== 36e5 || ratio(nb) <= CLEAN.spikeCalm;
    for (let i = 0; i < m.length; ) { if (!m[i]) { i++; continue; } let j = i; while (j + 1 < m.length && m[j + 1] && rows[j + 1].ts - rows[j].ts === 36e5) j++; if (j - i + 1 > CLEAN.spikeRun || !calm(i, i - 1) || !calm(j, j + 1)) for (let q = i; q <= j; q++) m[q] = false; i = j + 1; }
    const items = [], kw = [];
    rows.forEach((r, i) => { if (m[i]) { const ref = M[dn[i] - d0][r.h]; kw.push(r.kwh - ref); items.push([iso16(r.ts), iso16(r.ts), 1, r.kwh, ref]); } });
    return { mask: m, check: { key: "spike", n: items.length, kwh: kw.reduce((a, b) => a + b, 0), action: "removed", items: items.slice(0, 50) } };
  }

  function analyze(rows, equipIn, cfg) {
    const t0 = performance.now();
    const dayKey = (ts) => new Date(ts).toISOString().slice(0, 10);
    const noClean = !!(cfg && cfg.noClean);   // müqayisə üçün: təmizləməsiz hesab
    const CL = noClean ? { rows, checks: [], rowsIn: rows.length } : cleanMeter(rows); rows = CL.rows;
    const hasT = rows.filter((r) => r.temp !== null).length > rows.length * 0.5;
    const hasO = rows.filter((r) => r.occ !== null).length > rows.length * 0.5 && rows.some((r) => r.occ > 0);
    if (hasT) { const tt = interp(rows.map((r) => (r.temp === null ? NaN : r.temp))); rows.forEach((r, i) => (r.temp = tt[i])); } else rows.forEach((r) => (r.temp = 15));
    if (hasO) { const oo = interp(rows.map((r) => (r.occ === null ? NaN : r.occ))); rows.forEach((r, i) => (r.occ = oo[i])); } else rows.forEach((r) => (r.occ = 0));
    rows.forEach((r) => { const d = new Date(r.ts); r.h = d.getUTCHours(); r.wd = d.getUTCDay(); r.day = dayKey(r.ts); });

    /* ---- günlər və iş təqvimi (gün tipi sütunu → turniket → həftənin günü) ---- */
    const days = new Map();
    for (const r of rows) { let d = days.get(r.day); if (!d) days.set(r.day, (d = { day: r.day, rows: [], wd: r.wd })); d.rows.push(r); }
    const D = [...days.values()];
    // günlük orta temperatur Kahan cəmi ilə (pandas ilə bit-bit eyni nəticə üçün: ±0,75 °C sərhədinə düşən saatlar eyni seçilsin)
    const kahanMean = (a) => { let s = 0, c = 0; for (const v of a) { const y = v - c, t = s + y; c = t - s - y; s = t; } return s / a.length; };
    D.forEach((d) => { d.kwh = d.rows.reduce((a, r) => a + r.kwh, 0); d.occMax = Math.max(...d.rows.map((r) => r.occ)); d.tMean = kahanMean(d.rows.map((r) => r.temp)); });
    const occTop = median(D.map((d) => d.occMax).sort((a, b) => b - a).slice(0, Math.ceil(D.length * 0.3)));
    WIN = hasT ? { w0: RULE.tempWindow, max: RULE.maxWindow, night: RULE.nightWindow } : { w0: RULE.seasonWindow, max: RULE.seasonMax, night: RULE.seasonNight };
    const hasDayFlag = rows.filter((r) => r.work !== null).length > rows.length * 0.5;
    const src = {};
    // iş günləri: gün tipi sütunu → insan sayı → enerjinin gündüz/gecə nisbəti (bayramlar da özü tapılır) → həftənin günü
    let inferred = null;
    if (!hasDayFlag && !hasO) inferred = inferWorkdays(D);
    D.forEach((d) => {
      const flag = hasDayFlag ? d.rows.find((r) => r.work !== null) : null;
      if (flag) d.work = flag.work; else if (hasO) d.work = d.occMax > Math.max(1, occTop) * 0.25; else d.work = inferred.work.get(d.day) === true;
      d.rows.forEach((r) => { r.isWork = d.work; r.tday = d.tMean; });
    });
    src.workdays = hasDayFlag ? "flag" : hasO ? "occ" : inferred.how;
    src.workweek = inferred ? inferred.week : null;

    /* ---- iş saatları: fayldakı sütundan; yoxdursa insan sayının, o da yoxdursa enerjinin iş günü profilindən ---- */
    const hasWH = rows.filter((r) => r.whour !== null).length > rows.length * 0.5 && rows.some((r) => r.whour === true);
    let WORK_HOURS;
    if (hasWH) {
      const whCnt = Array(24).fill(0), wdCnt = Array(24).fill(0);
      for (const r of rows) if (r.isWork) { wdCnt[r.h]++; if (r.whour === true) whCnt[r.h]++; }
      WORK_HOURS = whCnt.map((c, h) => wdCnt[h] > 0 && c > wdCnt[h] / 2);
      src.workhours = "flag";
    } else {
      WORK_HOURS = inferWorkHours(rows, hasO);
      src.workhours = WORK_HOURS.some(Boolean) ? (hasO ? "occ" : "load") : "default";
      if (!WORK_HOURS.some(Boolean)) WORK_HOURS = DEFAULT_WORK_HOURS.slice();
    }

    /* ---- tək saatlıq sıçrayışlar analizdən çıxarılır ---- */
    const SP = noClean ? { mask: rows.map(() => false), check: { key: "spike", n: 0, kwh: 0, action: "removed", items: [] } } : spikeCheck(rows);
    if (SP.check.n) { const keep = new Set(rows.filter((_, i) => !SP.mask[i])); rows = rows.filter((r) => keep.has(r)); D.forEach((d) => { d.rows = d.rows.filter((r) => keep.has(r)); d.kwh = d.rows.reduce((a, r) => a + r.kwh, 0); }); }
    const cleaning = { checks: [...CL.checks, SP.check], rowsIn: CL.rowsIn, rowsUsed: rows.length };

    /* ---- 1. Hər saatın şəraiti ---- */
    const day0 = rows.length ? Date.UTC(...rows[0].day.split("-").map((v, k) => (k === 1 ? +v - 1 : +v))) : 0;
    const occs = rows.map((r) => r.occ);
    const peak = Math.max(...occs) > 0 ? quantile(occs, 0.95) : 1;
    for (const r of rows) {
      r.part = PART_OF(r.isWork, hasWH ? r.whour === true : WORK_HOURS[r.h], r.h);
      if (hasO) r.cls = r.occ <= RULE.emptyShare * peak ? "empty" : r.occ >= RULE.fullShare * peak ? "full" : "partial";
      else r.cls = r.part === "nonwork" || r.part === "night" ? "empty" : "full";   // adam sayı yoxdursa: gecə və qeyri-iş günü boş, qalan saatlar öz saatı ilə
      r.hk = r.cls === "empty" ? -1 : r.h;                              // boş binada saatın fərqi yoxdur
      r.te = hasT ? 0.5 * (r.temp + r.tday) : (Date.UTC(...r.day.split("-").map((v, k) => (k === 1 ? +v - 1 : +v))) - day0) / 864e5;   // temperatur yoxdursa: tarix (gün)
      r.unit = r.part + "|" + r.cls;                                    // analiz vahidi
    }
    const n = rows.length, total = rows.reduce((a, r) => a + r.kwh, 0);
    /* Simulyasiya / proqnoz rejimi: cfg.trainEnd ("YYYY-MM-DD") verilibsə, qayda yalnız o tarixdən əvvəlki
       günləri öyrənir və israfı yalnız orada axtarır. Sonrakı saatlar üçün istinad (r.exp) = yalnız keçmişin
       təmiz əkiz saatlarından proqnoz. Girişlər (saat, gün tipi, temperatur, insan sayı) gələcək üçün də
       məlum sayılır (hava proqnozu, təqvim, iş qrafiki). trainEnd yoxdursa heç nə dəyişmir. */
    const TE = cfg && cfg.trainEnd ? String(cfg.trainEnd) : null;
    const inTrain = Uint8Array.from(rows, (r) => (!TE || r.day < TE ? 1 : 0));
    const trainOnly = (idx) => (TE ? idx.filter((i) => inTrain[i]) : idx);
    const totalT = TE ? rows.reduce((a, r, i) => a + (inTrain[i] ? r.kwh : 0), 0) : total;

    /* ---- 2. İstinad: eyni şəraitdəki təmiz əkiz saatların kvantili ---- */
    const sortedPool = (pool) => { const o = pool.slice().sort((i, j) => rows[i].te - rows[j].te); return [Float64Array.from(o, (i) => rows[i].te), Float64Array.from(o, (i) => rows[i].kwh)]; };
    const occGroups = new Map(), emptyGroups = new Map();
    rows.forEach((r, i) => { const m = r.cls === "empty" ? emptyGroups : occGroups, k = r.cls === "empty" ? r.part : r.cls + "|" + r.hk; if (!m.has(k)) m.set(k, []); m.get(k).push(i); });
    function reference(clean, q) {
      const ref = new Float64Array(n).fill(NaN);
      for (const idx of occGroups.values()) {
        let pool = idx.filter((i) => clean[i]); if (pool.length < RULE.minTwins) pool = trainOnly(idx);
        const [tp, vp] = sortedPool(pool);
        for (const i of idx) ref[i] = twinQuantile(tp, vp, rows[i].te, q);
      }
      const pools = new Map();
      for (const [p, gi] of emptyGroups) { let pool = gi.filter((i) => clean[i]); if (pool.length < Math.max(5 * RULE.minTwins, 0.3 * trainOnly(gi).length)) pool = trainOnly(gi); pools.set(p, sortedPool(pool)); }
      const night = pools.get("night");
      for (const [p, gi] of emptyGroups) {
        const [tp, vp] = pools.get(p);
        for (const i of gi) {
          let own = twinQuantile(tp, vp, rows[i].te, q);
          if (p === "nonwork" && night) {   // boş qeyri-iş günü ↔ binanın sübut olunmuş istirahət səviyyəsi (iş günü gecəsi)
            const [nt, nv] = night, te = rows[i].te;
            if (upperBound(nt, te + WIN.night) - lowerBound(nt, te - WIN.night) >= RULE.minTwins) { const v = twinQuantile(nt, nv, te, q); if (v < own) own = v; }
          }
          ref[i] = own;
        }
      }
      const byCls = {};
      for (const c of ["empty", "partial", "full"]) byCls[c] = median(rows.filter((r, i) => r.cls === c && inTrain[i]).map((r) => r.kwh));
      for (let i = 0; i < n; i++) if (!Number.isFinite(ref[i])) ref[i] = byCls[rows[i].cls];
      return ref;
    }

    /* ---- 3–6. Gündəlik fərq, σ, CUSUM, təmizləmə — 5 dövr ---- */
    const unitRows = new Map();
    rows.forEach((r, i) => { if (!unitRows.has(r.unit)) unitRows.set(r.unit, []); unitRows.get(r.unit).push(i); });
    const units = [...unitRows.keys()].sort();
    function cusum(e, k, h, gap) {
      const kc = 2 * k, out = []; let S = 0, segStart = null, alarm = false, start = null, lastPos = null;
      for (let i = 0; i < e.length; i++) {
        const x = e[i]; S = Math.max(0, S + x - k);
        if (S === 0 && !alarm) segStart = null; else if (segStart === null) segStart = i;
        if (!alarm && S > h) { alarm = true; start = segStart; lastPos = i; let f = false; for (let j = start; j <= i; j++) if (e[j] > kc) { lastPos = j; f = true; } if (!f) lastPos = i; }
        if (alarm) { if (x > kc) lastPos = i; if (i - lastPos > gap) { out.push([start, lastPos]); alarm = false; S = 0; segStart = null; lastPos = null; } }
      }
      if (alarm && lastPos !== null) out.push([start, lastPos]);
      return out.map(([a, b]) => { while (a < b && e[a] <= kc) a++; return [a, b]; });
    }
    let clean = Uint8Array.from(inTrain), ref = null, ex = null, state = new Map();
    const history = [], exHist = [];
    let cleanUsed = clean;
    for (let it = 0; it < RULE.iterations; it++) {
      cleanUsed = clean;
      ref = reference(clean, it === 0 ? 0.25 : 0.5);   // ilk dövr: aşağı kvantil, sonra median
      ex = Float64Array.from(rows, (r, i) => r.kwh - ref[i]);
      exHist.push(ex);
      state = new Map(); const bad = new Uint8Array(n);
      for (const u of units) {
        const idx = trainOnly(unitRows.get(u)); if (idx.length < 48) continue;
        const byDay = new Map(); for (const i of idx) { const d = rows[i].day; if (!byDay.has(d)) byDay.set(d, []); byDay.get(d).push(i); }
        const dl = [...byDay.keys()].sort(), exs = dl.map((d) => mean(byDay.get(d).map((i) => ex[i]))), refs = dl.map((d) => mean(byDay.get(d).map((i) => ref[i])));
        const s = centerScale(exs)[1], k = 0.5 * RULE.minRel * median(refs);
        const segs = cusum(exs, k, RULE.sigmaK * s + k, RULE.maxGap);
        state.set(u, { dl, byDay, s, segs, exs, refs, c: centerScale(exs)[0] });
        for (const [a, b] of segs) for (let j = a; j <= b; j++) for (const i of byDay.get(dl[j])) bad[i] = 1;
      }
      clean = Uint8Array.from(bad, (b, i) => (1 - b) & inTrain[i]);
      let nb = 0, eb = 0, nT = 0; for (let i = 0; i < n; i++) { if (bad[i]) { nb++; eb += ex[i]; } nT += inTrain[i]; }
      history.push({ it: it + 1, q: it === 0 ? 0.25 : 0.5, badHours: nb, badShare: nb / nT, excess: eb });
    }
    // ASHRAE Guideline 14: israfsız saatlarda norma faktiki istehlakı nə qədər dəqiq izləyir
    const g14 = (() => {
      const ci = []; for (let i = 0; i < n; i++) if (clean[i]) ci.push(i);
      const m = ci.length, ym = ci.reduce((a, i) => a + rows[i].kwh, 0) / m;
      const out = { hours: m, cvH: Math.sqrt(ci.reduce((a, i) => a + (rows[i].kwh - ref[i]) ** 2, 0) / (m - 1)) / ym, nmbeH: ci.reduce((a, i) => a + (rows[i].kwh - ref[i]), 0) / ((m - 1) * ym) };
      const mo = new Map(); for (const i of ci) { const k = rows[i].day.slice(0, 7); const v = mo.get(k) || [0, 0]; v[0] += rows[i].kwh; v[1] += ref[i]; mo.set(k, v); }
      const mv = [...mo.keys()].sort().map((k) => mo.get(k)), nm = mv.length, mm = mv.reduce((a, v) => a + v[0], 0) / nm;
      out.months = nm; out.cvM = nm > 1 ? Math.sqrt(mv.reduce((a, v) => a + (v[0] - v[1]) ** 2, 0) / (nm - 1)) / mm : NaN; out.nmbeM = nm > 1 ? mv.reduce((a, v) => a + (v[0] - v[1]), 0) / ((nm - 1) * mm) : NaN;
      out.monthly = [...mo.keys()].sort().map((k) => [k, mo.get(k)[0], mo.get(k)[1]]);
      return out;
    })();
    const unitStats = units.filter((u) => state.has(u)).map((u) => { const st = state.get(u); return { unit: u, part: u.split("|")[0], days: st.dl, ex: st.exs, ref: st.refs, center: st.c, sigma: st.s, segs: st.segs }; });

    /* ---- 7. Qəbul, təkrarlanan israf, birləşdirmə, kənarların dəqiqləşdirilməsi ---- */
    const dailyOf = (idx) => { const m = new Map(); for (const i of idx) { const d = rows[i].day; if (!m.has(d)) m.set(d, []); m.get(d).push(i); } return new Map([...m.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1))); };
    const sumEx = (idx) => idx.reduce((a, i) => a + ex[i], 0);
    let F = [];
    const segLog = [];
    for (const u of units) {
      const st = state.get(u); if (!st) continue;
      for (const [a, b] of st.segs) {
        const dset = st.dl.slice(a, b + 1), idx = dset.flatMap((d) => st.byDay.get(d));
        const kwh = sumEx(idx), exMean = kwh / idx.length, refMean = mean(idx.map((i) => ref[i]));
        const dayMean = mean(dset.map((d) => mean(st.byDay.get(d).map((i) => ex[i]))));
        const chk = { unit: u, start: dset[0], end: dset[dset.length - 1], days: dset.length, kwh, share: kwh / totalT, rel: exMean / refMean, dayMean, s: st.s,
          okShare: kwh >= RULE.minShare * totalT, okRel: exMean >= RULE.minRel * refMean, okSigma: dayMean >= 2 * st.s };
        segLog.push(chk);
        if (!(chk.okShare && chk.okRel && chk.okSigma)) continue;
        F.push({ part: u.split("|")[0], unit: u, start: dset[0], end: dset[dset.length - 1], idx, recurring: dset.length / st.dl.length >= RULE.recurringShare, sigma: st.s, checks: [chk] });
      }
    }
    for (const u of units) {
      const st = state.get(u), fu = F.filter((f) => f.unit === u); if (!st || !fu.length) continue;
      const covered = fu.reduce((a, f) => a + new Set(f.idx.map((i) => rows[i].day)).size, 0);
      if (covered / st.dl.length >= RULE.recurringCover) {
        const prev = F.filter((f) => f.unit === u);
        F = F.filter((f) => f.unit !== u);
        F.push({ part: u.split("|")[0], unit: u, start: st.dl[0], end: st.dl[st.dl.length - 1], idx: trainOnly(unitRows.get(u)).slice(), recurring: true, sigma: st.s,
          checks: prev.flatMap((f) => f.checks), cover: covered / st.dl.length, coverDays: covered, unitDays: st.dl.length });
      }
    }
    F.sort((x, y) => (x.part < y.part ? -1 : x.part > y.part ? 1 : x.start < y.start ? -1 : x.start > y.start ? 1 : 0));
    const merged = [];
    for (const e of F) {
      const m = merged[merged.length - 1];
      if (m && m.part === e.part && e.start <= m.end) { m.idx = [...new Set([...m.idx, ...e.idx])].sort((a, b) => a - b); if (e.end > m.end) m.end = e.end; m.recurring = m.recurring || e.recurring; m.checks = [...m.checks, ...e.checks]; m.mergedFrom = (m.mergedFrom || 1) + 1; }
      else merged.push({ ...e, idx: e.idx.slice().sort((a, b) => a - b), mergedFrom: 1 });
    }
    /* İl boyu təkrarlanan israfın içindəki kəskin epizod (məs. bayram həftəsində bina iş günü kimi işləyir) ayrıca
       tapıntıdır: günlük artıq təkrarlanan səviyyənin 3 mislindən və 4σ-dan böyük olan, bir-birindən ≤3 gün aralı
       ən az 2 gün. Həmin günlər təkrarlanan tapıntıdan çıxarılır və yeni epizodik tapıntı olur. */
    for (const e of merged.slice()) {
      if (!e.recurring) continue;
      const g = dailyOf(e.idx), dl = [...g.keys()], dv = dl.map((d) => sumEx(g.get(d)));
      if (dl.length < 10) continue;
      const lvl = median(dv), sd = robustScale(dv), thr = Math.max(3 * lvl, lvl + 4 * sd);
      const hot = dl.map((d, j) => dv[j] > thr && lvl > 0);
      const dn = (d) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 864e5;
      const runs = []; let cur = null;
      dl.forEach((d, j) => { if (!hot[j]) return; if (cur && dn(d) - dn(dl[cur[cur.length - 1]]) <= 3) cur.push(j); else runs.push((cur = [j])); });
      for (const r of runs) {
        if (r.length < 2) continue;
        const days = new Set(r.map((j) => dl[j])), idx = e.idx.filter((i) => days.has(rows[i].day)), kwh = sumEx(idx);
        if (kwh < RULE.minShare * totalT) continue;
        e.idx = e.idx.filter((i) => !days.has(rows[i].day));
        merged.push({ part: e.part, unit: e.unit, start: dl[r[0]], end: dl[r[r.length - 1]], idx, recurring: false, sigma: e.sigma, burst: true,
          checks: [{ unit: e.unit, start: dl[r[0]], end: dl[r[r.length - 1]], days: r.length, kwh, share: kwh / totalT, rel: NaN, dayMean: NaN, s: e.sigma, okShare: true, okRel: true, okSigma: true, burst: { level: lvl, thr } }], mergedFrom: 1 });
      }
    }
    for (const e of merged) {
      if (e.recurring || e.burst) continue;
      const g = dailyOf(e.idx), dl = [...g.keys()], rel = dl.map((d) => { const ii = g.get(d); return mean(ii.map((i) => ex[i])) / mean(ii.map((i) => ref[i])); });
      const cut = Math.max(RULE.minRel, 0.5 * median(rel));
      let a = 0, b = rel.length - 1; while (a < b && rel[a] < cut) a++; while (b > a && rel[b] < cut) b--;
      const keep = new Set(dl.slice(a, b + 1));
      e.trim = { from: e.start, to: e.end, cut, removedStart: dl.slice(0, a), removedEnd: dl.slice(b + 1) };
      e.idx = e.idx.filter((i) => keep.has(rows[i].day)); e.start = dl[a]; e.end = dl[b];
    }

    /* ---- 8. Səbəb imzası: neytral temperatur zonası, soyutma yükü ilə mütənasiblik ---- */
    const full = rows.map((r, i) => i).filter((i) => rows[i].cls === "full");
    const bins = new Map(); for (const i of full) { const k = roundHalfEven(rows[i].tday); if (!bins.has(k)) bins.set(k, []); bins.get(k).push(ref[i]); }
    const bm = [...bins.entries()].map(([k, v]) => [k, median(v)]), bmin = Math.min(...bm.map((x) => x[1]));
    const flat = bm.filter((x) => x[1] <= 1.05 * bmin).map((x) => x[0]);
    const tLo = flat.length ? Math.min(...flat) : 12, tHi = flat.length ? Math.max(...flat) : 18;
    rows.forEach((r, i) => { r.exp = ref[i]; r.res = ex[i]; });
    D.forEach((d) => { d.exp = d.rows.reduce((a, r) => a + r.exp, 0); d.res = d.kwh - d.exp; d.ratio = d.res / Math.max(1, d.exp); });
    const occRef = Math.max(1, peak);
    const badDays = new Set(rows.filter((r, i) => inTrain[i] && !clean[i]).map((r) => r.day));
    const nightRef = median(rows.filter((r, i) => r.part === "night" && clean[i]).map((r) => r.kwh)) || median(rows.filter((r) => !r.isWork).map((r) => r.kwh));

    /* izləmə üçün: bir saatın əkizləri (son dövrün istinadı ilə eyni hovuz) */
    function twinDetail(i0) {
      const r = rows[i0]; let pool;
      if (r.cls !== "empty") { const idx = occGroups.get(r.cls + "|" + r.hk); pool = idx.filter((i) => cleanUsed[i]); if (pool.length < RULE.minTwins) pool = trainOnly(idx); }
      else { const gi = emptyGroups.get(r.part); pool = gi.filter((i) => cleanUsed[i]); if (pool.length < Math.max(5 * RULE.minTwins, 0.3 * trainOnly(gi).length)) pool = trainOnly(gi); }
      const o = pool.slice().sort((a, b) => rows[a].te - rows[b].te), tp = Float64Array.from(o, (i) => rows[i].te), t = r.te;
      let w = WIN.w0, a, b;
      for (;;) { a = lowerBound(tp, t - w); b = upperBound(tp, t + w); if (b - a >= RULE.minTwins || w > WIN.max) break; w *= 1.5; }
      const tw = o.slice(a, b), vals = tw.map((i) => rows[i].kwh), med = vals.length ? median(vals.slice()) : NaN;
      const x = tw.map((i) => rows[i].te);
      const corrected = w > 2 * WIN.w0 && tw.length >= 8 && x.length && x[x.length - 1] - x[0] > 1 && Math.abs(median(x.slice()) - t) > 0.25 * w;
      return { i: i0, day: r.day, h: r.h, te: t, temp: r.temp, occ: r.occ, cls: r.cls, part: r.part, w, n: tw.length, pool: pool.length, median: med, ref: ref[i0], kwh: r.kwh, corrected,
        nightUsed: r.cls === "empty" && r.part === "nonwork" && ref[i0] < med - 1e-9,
        twins: tw.map((i) => [rows[i].day, rows[i].h, rows[i].te, rows[i].kwh]).sort((p, q) => p[3] - q[3]) };
    }
    let findings = merged.map((e) => {
      const g = dailyOf(e.idx), dl = [...g.keys()];
      const excess = sumEx(e.idx), refSum = e.idx.reduce((a, i) => a + ref[i], 0);
      const daily = dl.map((d) => Math.max(0, sumEx(g.get(d))));
      const avoidable = Math.max(0, Math.min(excess, e.recurring ? excess : daily.slice(RULE.detectDays).reduce((a, v) => a + v, 0)));
      const tMean = mean(e.idx.map((i) => rows[i].tday));
      const dMeanEx = dl.map((d) => mean(g.get(d).map((i) => ex[i]))), dMeanRef = dl.map((d) => mean(g.get(d).map((i) => ref[i])));
      const prop = dl.length > 4 && std(dMeanRef) > 0 ? corr(dMeanEx, dMeanRef) : 0;
      const occCorr = std(e.idx.map((i) => rows[i].occ)) > 0 ? corr(e.idx.map((i) => ex[i]), e.idx.map((i) => rows[i].occ)) : 0;
      let type;
      if (e.part !== "work") type = e.part;                       // nonwork · night · early · evening
      else if (!hasT) type = prop > 0.5 ? "hvac" : "base";        // temperatur yoxdur: yükə mütənasib / sabit
      else if (tMean > tHi && prop > 0.5) type = "chiller";       // artım soyutma yükü ilə böyüyür
      else if (tMean > tHi) type = "ahu";                         // istidə sabit əlavə yük
      else if (tMean >= tLo) type = "clash";                      // neytral zonada artıq yük
      else type = "heaters";                                      // soyuqda əlavə yük
      // 24 saatlıq barmaq izi: dövr günlərində hər saatın orta (faktiki − istinad)
      const prof = Array(24).fill(0), cnt = Array(24).fill(0), daySet = new Set(dl);
      for (const d of D) if (daySet.has(d.day)) for (const r of d.rows) { prof[r.h] += r.res; cnt[r.h]++; }
      const profile = prof.map((v, h) => v / (cnt[h] || 1));
      const workShare = profile.reduce((a, v, h) => a + (WORK_HOURS[h] ? Math.max(0, v) : 0), 0) / Math.max(1e-9, profile.reduce((a, v) => a + Math.max(0, v), 0));
      const kind = e.part === "nonwork" ? "nonwork" : "work";
      const units = new Set(e.idx.map((i) => rows[i].unit));
      const meanOn = (ii) => mean(ii.map((i) => rows[i].kwh));
      // sübut: dövrün ən israflı günü və eyni şəraitdə (temperatur, insan sayı) normal gün
      const pk = dl.reduce((best, d) => { const v = mean(g.get(d).map((i) => ex[i])); return v > best.v ? { d, v } : best; }, { d: dl[0], v: -Infinity }).d;
      const pkRows = g.get(pk), pkT = mean(pkRows.map((i) => rows[i].tday)), pkOcc = Math.max(...pkRows.map((i) => rows[i].occ)), pkOccM = mean(pkRows.map((i) => rows[i].occ));
      const peakO = { day: pk, kwh: meanOn(pkRows), exp: mean(pkRows.map((i) => ref[i])), t: pkT, occ: pkOcc };
      let twin = null;
      if (kind === "work") {
        const cand = new Map();
        for (const u of units) { const st = state.get(u); if (!st) continue; for (const d of st.dl) { if (daySet.has(d)) continue; const ii = st.byDay.get(d); if (ii.some((i) => !clean[i])) continue; if (!cand.has(d)) cand.set(d, []); cand.get(d).push(...ii); } }
        let best = null;
        for (const [d, ii] of cand) { const s = Math.abs(mean(ii.map((i) => rows[i].tday)) - pkT) * 3 + (Math.abs(mean(ii.map((i) => rows[i].occ)) - pkOccM) / occRef) * 20; if (!best || s < best.s) best = { d, ii, s }; }
        if (best) twin = { day: best.d, kwh: meanOn(best.ii), t: mean(best.ii.map((i) => rows[i].tday)), occ: Math.max(...best.ii.map((i) => rows[i].occ)) };
      }
      return {
        kind, type, part: e.part, recurring: e.recurring, start: e.start, end: e.end, days: dl.length, workdays: dl.length,
        excess, pct: excess / Math.max(1, refSum), tMean, profile, corr: prop, occCorr, workShare, sigma: e.sigma,
        detectDay: dl[Math.min(RULE.detectDays - 1, dl.length - 1)], caughtLoss: excess - avoidable, avoidable,
        avgKw: excess / Math.max(1, e.idx.length), occ: median(dl.map((d) => Math.max(...g.get(d).map((i) => rows[i].occ)))), nightRef,
        hours: e.idx.length, peak: peakO, twin, idx: e.idx,
        trace: { iters: exHist.map((x) => e.idx.reduce((a, i) => a + x[i], 0)), checks: e.checks || [], cover: e.cover, coverDays: e.coverDays, unitDays: e.unitDays,
          trim: e.trim || null, mergedFrom: e.mergedFrom || 1, units: [...units], refSum,
          example: twinDetail(pkRows.reduce((b, i) => (ex[i] > ex[b] ? i : b), pkRows[0])) },
      };
    });
    /* "Bütün gün": eyni günlərdə (başlanğıc və son ±3 gün) iş saatlarında VƏ gecə + ən az bir başqa iş saatından
       kənar hissədə oxşar güclü (0,5…2 ×) artım — bir səbəb 24 saat işləyir (məs. server kondisioneri). Texniki
       tapşırıqda bu "bütün gün" sətridir; hissələr bir tapıntıda birləşir, kVt·saat toplanır. */
    const dnum = (d) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 864e5;
    const OFF = ["night", "early", "evening"], gone = new Set();
    for (const w of findings.filter((f) => f.part === "work" && !f.recurring).sort((a, b) => b.excess - a.excess)) {
      const near = (g) => !gone.has(g) && !g.recurring && OFF.includes(g.part) && Math.abs(dnum(g.start) - dnum(w.start)) <= 3 && Math.abs(dnum(g.end) - dnum(w.end)) <= 3 && g.avgKw >= 0.5 * w.avgKw && g.avgKw <= 2 * w.avgKw;
      const comp = OFF.map((p) => findings.filter((g) => g.part === p && near(g)).sort((a, b) => b.excess - a.excess)[0]).filter(Boolean);
      if (!comp.some((g) => g.part === "night") || comp.length < 2) continue;
      // həmin günlərə düşən qeyri-iş günü epizodu (həftəsonu) da 24 saatlıq səbəbin hissəsidir
      const nw = findings.filter((g) => !gone.has(g) && !g.recurring && g.part === "nonwork" && dnum(g.start) >= dnum(w.start) - 3 && dnum(g.end) <= dnum(w.end) + 3);
      const all = [w, ...comp, ...nw]; all.forEach((g) => gone.add(g));
      const idx = [...new Set(all.flatMap((g) => g.idx))].sort((a, b) => a - b), dl = [...new Set(idx.map((i) => rows[i].day))].sort();
      const refSum = all.reduce((a, g) => a + g.trace.refSum, 0), exc = all.reduce((a, g) => a + g.excess, 0);
      const prof = Array(24).fill(0), cnt = Array(24).fill(0), daySet = new Set(dl);
      for (const d of D) if (daySet.has(d.day)) for (const r of d.rows) { prof[r.h] += r.res; cnt[r.h]++; }
      findings.push({ ...w, part: "all", type: "allday", start: dl[0], end: dl[dl.length - 1], days: dl.length, workdays: dl.length, idx, excess: exc, pct: exc / Math.max(1, refSum),
        avoidable: all.reduce((a, g) => a + g.avoidable, 0), caughtLoss: all.reduce((a, g) => a + g.caughtLoss, 0), hours: idx.length, avgKw: exc / Math.max(1, idx.length),
        profile: prof.map((v, h) => v / (cnt[h] || 1)), workShare: 0,
        trace: { ...w.trace, units: [...new Set(all.flatMap((g) => g.trace.units))], refSum, checks: all.flatMap((g) => g.trace.checks),
          components: all.map((g) => ({ part: g.part, start: g.start, end: g.end, excess: g.excess, hours: g.hours, avgKw: g.avgKw })) } });
    }
    for (let i = findings.length - 1; i >= 0; i--) if (gone.has(findings[i])) findings.splice(i, 1);
    findings.sort((a, b) => b.excess - a.excess).splice(RULE.maxFindings);
    findings.forEach((f, i) => (f.id = (f.kind === "nonwork" ? "N-" : "W-") + String(i + 1).padStart(2, "0")));

    /* ---- avadanlıq (barmaq izinə görə fərziyyə), cəmlər, aylar ---- */
    const groups = matchGroups(equipIn, total);
    const share = { allday: { server: 0.5, ahu: 0.25, light: 0.25 }, hvac: { cool: 0.5, boiler: 0.5 }, base: { ahu: 0.5, light: 0.5 }, chiller: { cool: 1 }, ahu: { ahu: 1 }, heaters: { heat: 1 }, clash: { cool: 0.5, boiler: 0.5 }, nonwork: { light: 0.5, ahu: 0.5 }, night: { boiler: 0.5, ahu: 0.5 }, evening: { light: 0.5, ahu: 0.5 }, early: { ahu: 0.5, cool: 0.25, boiler: 0.25 } };
    groups.forEach((g) => (g.waste = 0));
    for (const f of findings) for (const [role, s] of Object.entries(share[f.type])) { const g = groups.find((g) => g.role === role) || groups.find((g) => g.role === "other") || groups[0]; if (g) g.waste += f.excess * s; }
    groups.forEach((g) => { g.normal = Math.max(0, g.kwh - g.waste); g.pct = g.waste / Math.max(1, g.normal); });
    const waste = findings.reduce((a, f) => a + f.excess, 0), avoid = findings.reduce((a, f) => a + f.avoidable, 0);
    const months = Array.from({ length: 12 }, (_, m) => ({ m, kwh: 0, exp: 0, waste: 0 }));
    rows.forEach((r) => { const mm = new Date(r.ts).getUTCMonth(); months[mm].kwh += r.kwh; months[mm].exp += r.exp; });
    for (const f of findings) for (const i of f.idx) months[new Date(rows[i].ts).getUTCMonth()].waste += ex[i];
    const clashKwh = findings.filter((f) => f.type === "clash").reduce((a, f) => a + f.excess, 0);
    const gas = { kwhTh: (clashKwh * cfg.cop) / cfg.boilerEff, m3: (clashKwh * cfg.cop) / cfg.boilerEff / 9.3 };
    const cleanDays = D.filter((d) => d.work && !badDays.has(d.day));
    const mape = cleanDays.reduce((a, d) => a + Math.abs(d.res) / Math.max(1, d.kwh), 0) / Math.max(1, cleanDays.length);
    return {
      rows, days: D, total, waste, trainEnd: TE, inTrain, avoid, findings, groups, months, gas, workHours: WORK_HOURS, occRef, TC: tHi, TH: tLo, hasT, hasO, src, rule: RULE, cleaning, history, g14, unitStats, segLog, win: { ...WIN }, twinDetail,
      period: { from: rows[0] && dayKey(rows[0].ts), to: rows.length && dayKey(rows[rows.length - 1].ts) },
      quality: { n: rows.length, workDays: D.filter((d) => d.work).length, nonWorkDays: D.filter((d) => !d.work).length, excludedDays: badDays.size, mape, ms: Math.round(performance.now() - t0) },
    };
  }

  const ROLES = [
    ["cool", /çiller|chiller|vrf|soyut|cool|охлажд|кондиц/i],
    ["ahu", /ahu|ventil|вентил|hava ötür|air handling/i],
    ["boiler", /qazan|boiler|nasos|pump|котел|насос|isitm/i],
    ["heat", /qızdır|heater|rozet|socket|обогрев|розет/i],
    ["light", /işıq|light|lift|elevator|it\b|освещ|лифт/i],
    ["server", /server|сервер|data/i],
  ];
  function matchGroups(equip, total) {
    if (!equip || !equip.length) return [{ name: "Bina (ümumi)", kwh: total, role: "other" }];
    return equip.map((g) => { const r = ROLES.find(([, re]) => re.test(g.name)); return { name: g.name, kwh: g.kwh, role: r ? r[0] : "other" }; });
  }

  return { analyze, median, RULE };
})();

export { Engine };
