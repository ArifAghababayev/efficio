/* ===================== Reliability: hər tapıntıya etibarlılıq (yüksək / orta / aşağı) =====================
   DOM-suz. Giriş: Engine.analyze nəticəsi R və tapıntı f. Bal 6 dəlildən yığılır, hər biri izahı ilə:
     1. Siqnal gücü     — günlük orta artıq / normal gündəlik tərəddüd (σ)
     2. Nisbi böyüklük  — artıq / norma
     3. Davamlılıq      — israflı gün sayı
     4. Sabitlik        — 5 təmizləmə dövrünün son üçündə kVt·saat nə qədər dəyişir
     5. Əkiz dəstəyi    — normanı verən əkiz saatlar kifayətdirmi, temperatur ekstrapolyasiyası varmı
     6. Həcm            — illik istehlakdakı payı
   Ən çox 10 bal: ≥7 yüksək, 4–6 orta, ≤3 aşağı; norma ekstrapolyasiyadırsa, nəticə sabit deyilsə və tapıntı qısa və ya kiçikdirsə — aşağı. Hədlər tests/reliability/calibrate.js ilə Silva + sintetik
   həqiqətə görə yoxlanılıb (yalançı tapıntılar aşağı, real olanlar orta və ya yüksək çıxmalıdır). */
const Reliability = (() => {
  const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
  function rate(R, f) {
    const rows = R.rows, byDay = new Map();
    for (const i of f.idx) { const d = rows[i].day; if (!byDay.has(d)) byDay.set(d, []); byDay.get(d).push(rows[i].res); }
    const dayMean = mean([...byDay.values()].map(mean)), sig = f.sigma || (f.trace && f.trace.checks[0] && f.trace.checks[0].s) || 0;
    const z = sig > 0 ? dayMean / sig : 0, rel = f.pct || 0, days = byDay.size;
    const it = (f.trace && f.trace.iters) || [], last = it.slice(-3), stab = last.length >= 2 && Math.abs(last[last.length - 1]) > 0 ? (Math.max(...last) - Math.min(...last)) / Math.abs(last[last.length - 1]) : 0;
    const ex = f.trace && f.trace.example, w0 = R.win ? R.win.w0 : 0.75, twinsOk = ex ? ex.n >= R.rule.minTwins && ex.w <= 2 * w0 : true, extrap = ex ? ex.w > 4 * w0 : false;
    const share = f.excess / Math.max(1, R.total);
    const E = [
      ["z", z >= 4 ? 2 : z >= 2.5 ? 1 : 0, 2, z],
      ["rel", rel >= 0.15 ? 2 : rel >= 0.08 ? 1 : 0, 2, rel],
      ["days", days >= 10 ? 2 : days >= 4 ? 1 : 0, 2, days],
      ["stab", stab <= 0.05 ? 1 : 0, 1, stab],
      ["twins", twinsOk ? 2 : extrap ? 0 : 1, 2, ex ? ex.n : null],
      ["share", share >= 0.005 ? 1 : 0, 1, share],
    ];
    const score = E.reduce((a, e) => a + e[1], 0);
    // iki qırmızı bayraq birlikdə: norma ekstrapolyasiyadır VƏ nəticə təmizləmə dövrlərində sabit deyil → aşağı
    const flag = E[4][1] === 0 && E[3][1] === 0 && (days < 10 || share < 0.005);
    return { score, max: 10, level: flag ? "low" : score >= 7 ? "high" : score >= 4 ? "mid" : "low", flag, ev: E.map(([k, p, m, v]) => ({ k, p, m, v })), extrap };
  }
  return { rate };
})();
// (CommonJS export removed for the browser build)

export { Reliability };
