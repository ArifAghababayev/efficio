/* ===================== Ledger: qəbzin "kumbarası" — israf gün-gün necə yığılır =====================
   DOM-suz. Giriş: Engine.analyze nəticəsi (R) və onun bir tapıntısı (f). Hər gün üçün addım-addım:
   ④ gün hissəsi → ⑤ şərait → ⑥–⑦ əkiz saatlar və norma → ⑧ fərq → ⑨ σ → ⑩ CUSUM → ⑪ təmizləmə →
   ⑬ birləşdirmə/kəsmə → ⑭ həmin günün "qəpiyi" (Σ faktiki − norma, tapıntının saatları üzrə).
   Bütün qəpiklərin cəmi qəbzin kVt·saatına qəpiyinə qədər bərabərdir (check.diff ≈ 0) — bu, sübutun özüdür. */
const Ledger = (() => {
  const median = (a) => { if (!a.length) return 0; const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : 0.5 * (s[m - 1] + s[m]); };
  const dn = (d) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 864e5;

  /** Əsas qaydanın CUSUM-unu (engine_core.cusum) bir vahidin günlük orta fərqləri üzərində təkrarlayır və hər günün
      S dəyərini, həddini və vəziyyətini qaytarır. */
  function cusumTrail(us, RULE) {
    const k = 0.5 * RULE.minRel * median(us.ref), h = RULE.sigmaK * us.sigma + k, kc = 2 * k, out = [];
    let S = 0, alarm = false, last = null;
    for (let j = 0; j < us.days.length; j++) {
      const x = us.ex[j], Sp = S; S = Math.max(0, S + x - k);
      let ev = "";
      if (!alarm && S > h) { alarm = true; last = j; ev = "alarm"; }
      if (alarm) { if (x > kc) last = j; if (j - last > RULE.maxGap) { alarm = false; ev = "close"; out.push({ day: us.days[j], x, S, Sp, alarm: false, ev }); S = 0; last = null; continue; } }
      out.push({ day: us.days[j], x, S, Sp, alarm, ev });
    }
    return { k, h, kc, sigma: us.sigma, refMed: median(us.ref), minRel: RULE.minRel, sigmaK: RULE.sigmaK, trail: out };
  }

  function build(R, f) {
    const rows = R.rows, RULE = R.rule;
    // tapıntının saatları günə görə
    const byDay = new Map();
    for (const i of f.idx) { const d = rows[i].day; if (!byDay.has(d)) byDay.set(d, []); byDay.get(d).push(i); }
    // əsas vahid (ən çox saatı olan) — CUSUM və σ onun üzərindədir
    const cnt = new Map(); for (const i of f.idx) cnt.set(rows[i].unit, (cnt.get(rows[i].unit) || 0) + 1);
    const units = [...cnt.entries()].sort((a, b) => b[1] - a[1]).map((x) => x[0]);
    const stats = new Map((R.unitStats || []).map((u) => [u.unit, u]));
    const main = stats.get(units[0]) || null, C = main ? cusumTrail(main, RULE) : null;
    const cmap = new Map(C ? C.trail.map((t) => [t.day, t]) : []);
    // göstəriləcək günlər: kəsilən kənarlar və 3 günlük kontekst daxil
    const trim = f.trace && f.trace.trim, from = trim ? trim.from : f.start, to = trim ? trim.to : f.end;
    const uDays = main ? main.days : [...byDay.keys()].sort();
    const a = Math.max(0, uDays.findIndex((d) => d >= from) - 3), bIdx = (() => { let j = uDays.length - 1; while (j > 0 && uDays[j] > to) j--; return Math.min(uDays.length - 1, j + 3); })();
    const showDays = new Set(f.recurring ? [...byDay.keys()] : uDays.slice(a, bIdx + 1));
    for (const d of byDay.keys()) showDays.add(d);
    const trimmed = new Set(trim ? [...trim.removedStart, ...trim.removedEnd] : []);
    const dayRows = new Map(); for (const r of rows) if (showDays.has(r.day)) { if (!dayRows.has(r.day)) dayRows.set(r.day, []); dayRows.get(r.day).push(r); }
    let total = 0, alarmSeen = false;
    const days = [...showDays].sort().map((d) => {
      const ii = byDay.get(d) || [], c = cmap.get(d) || null, all = dayRows.get(d) || [];
      const act = ii.reduce((q, i) => q + rows[i].kwh, 0), norm = ii.reduce((q, i) => q + rows[i].exp, 0), coin = ii.reduce((q, i) => q + rows[i].res, 0);
      let status;
      if (ii.length) status = c && c.ev === "alarm" ? "alarm" : C && c && c.x <= C.kc ? "quiet" : "in";
      else if (trimmed.has(d)) status = "trim";
      else if (d < f.start) status = c && c.S > 0 ? "build" : "before";
      else status = "after";
      if (c && c.ev === "alarm") alarmSeen = true;
      total += coin;
      const peak = ii.length ? ii.reduce((b, i) => (rows[i].res > rows[b].res ? i : b), ii[0]) : null;
      return { day: d, wd: new Date(dn(d) * 864e5).getUTCDay(), work: all.length ? all[0].isWork : null, tday: all.length ? all[0].tday : null,
        occ: all.length ? Math.max(...all.map((r) => r.occ)) : null, hours: ii.length, hoursList: ii.map((i) => rows[i].h), units: [...new Set(ii.map((i) => rows[i].unit))],
        act, norm, coin, total, status, peak, S: c ? c.S : null, Sp: c ? c.Sp : null, x: c ? c.x : null, alarm: c ? c.alarm : false };
    });
    const firstAlarm = days.find((x) => x.status === "alarm" || (x.S !== null && C && x.S > C.h && x.hours));
    return { id: f.id, part: f.part, type: f.type, start: f.start, end: f.end, recurring: f.recurring, units, cusum: C ? { k: C.k, h: C.h, kc: C.kc, sigma: C.sigma, refMed: C.refMed, minRel: C.minRel, sigmaK: C.sigmaK } : null,
      days, alarmDay: firstAlarm ? firstAlarm.day : null, checks: (f.trace && f.trace.checks) || [], trim: trim || null, components: (f.trace && f.trace.components) || null,
      coins: total, excess: f.excess, diff: total - f.excess, iters: f.trace ? f.trace.iters : null };
  }
  return { build, cusumTrail };
})();
// (CommonJS export removed for the browser build)

export { Ledger };
