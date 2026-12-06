/* ===================== Simulyasiya səhifəsi: öyrən → proqnozlaşdır → canlı xəbərdarlıq =====================
   Hesablama engine/js/simulate.js-dədir (DOM-suz, Node testləri ilə). Bu fayl yalnız göstərir. */
const SIM_UI = { key: null, res: null, show: { fix: true, nofix: true, act: true }, cursor: null, timer: null, resp: 1, learn: true, busy: false };
function simDefaultTE(days) {
  const d0 = days[0].day, d1 = days[days.length - 1].day, mid = new Date((Date.parse(d0) + Date.parse(d1)) / 2);
  const m = new Date(Date.UTC(mid.getUTCFullYear(), mid.getUTCMonth() + (mid.getUTCDate() > 15 ? 1 : 0), 1)).toISOString().slice(0, 10);
  return m > d0 && m < d1 ? m : days[Math.floor(days.length / 2)].day;
}
/* Hesablama mərhələlərlə gedir (brauzer donmasın): 1) ilkin model; 2) proqnoz dövründə model hər ~30 gündə yenidən öyrənir. */
function simCompute(done, progress) {
  const days = S.R.days.map((d) => d.day).sort();
  const iMin = Math.min(120, days.length - 31);
  if (!S.simTE || S.simTE <= days[Math.max(0, iMin - 1)] || S.simTE > days[days.length - 30]) S.simTE = simDefaultTE(S.R.days.slice().sort((a, b) => (a.day < b.day ? -1 : 1)));
  const key = [S.R.total, S.simTE, SIM_UI.resp, SIM_UI.learn, S.cfg.tariff].join("|");
  if (SIM_UI.key === key && SIM_UI.res) return done(SIM_UI.res);
  const eq = Detect.equipment(S.det.eq), an = (te) => Engine.analyze(cloneRaw(), eq, { ...S.cfg, trainEnd: te });
  const R0 = an(S.simTE), testDays = days.length - days.indexOf(S.simTE), step = Math.max(30, Math.ceil(testDays / 6));
  const starts = SIM_UI.learn ? Sim.plan(R0, step) : [S.simTE], segs = [{ start: starts[0], R: R0 }];
  const next = () => {
    if (segs.length < starts.length) { progress(segs.length, starts.length); return setTimeout(() => { segs.push({ start: starts[segs.length], R: an(starts[segs.length]) }); next(); }, 20); }
    const sim = Sim.run(R0, { respDays: SIM_UI.resp }, segs);
    const truth = S.R.findings.map((f) => ({ name: f.id, start: f.start, end: f.end, part: f.part, kwh: f.excess, type: f.type }));
    const bad = new Set(S.R.findings.flatMap((f) => f.idx.map((i) => S.R.rows[i].day)));
    sim.val = Sim.validate(sim, truth); sim.acc = Sim.accuracy(sim.daily, bad); sim.accL = Sim.accuracy(sim.daily, bad, "live");
    SIM_UI.key = key; SIM_UI.res = sim; SIM_UI.cursor = null; done(sim);
  };
  progress(0, starts.length); setTimeout(next, 20);
}
function pSim(P) {
  const X = (en, az) => (S.lang === "az" ? az : en);
  if (SIM_UI.timer) { clearInterval(SIM_UI.timer); SIM_UI.timer = null; }
  const page = S.page;
  simCompute((sim) => { if (S.page === page && document.body.contains(P)) pSimDraw(P, sim); },
    (k, n) => { P.innerHTML = `<div class="card"><h3>${X("Simulation", "Simulyasiya")}</h3><div class="sub">${k === 0 ? X("Learning the period before the split…", "Bölgüdən əvvəlki dövr öyrənilir…") : X(`Moving through the forecast period: the model re-learns (${k} / ${n - 1})…`, `Proqnoz dövrü keçilir: model yenidən öyrənir (${k} / ${n - 1})…`)}</div><div class="sm-prog"><i style="width:${Math.round((100 * k) / n)}%"></i></div></div>`; });
}
function pSimDraw(P, sim) {
  const X = (en, az) => (S.lang === "az" ? az : en), t = L(), tf = S.cfg.tariff || 0.125;
  const D = sim.daily, T0 = D.findIndex((d) => !d.train), TD = D.slice(T0);
  const allDays = S.R.days.map((d) => d.day).sort(), iMin = Math.min(120, allDays.length - 31), iMax = allDays.length - 30, iCur = Math.max(iMin, allDays.indexOf(S.simTE));
  const dx = (id) => (typeof DX_LIB !== "undefined" ? DX_LIB.find((m) => m.id === id) : null);
  const L2 = (p) => (S.lang === "az" ? p[1] : p[0]);
  const owner = (a) => (t.T && t.T[a.type] ? t.T[a.type].o : X("Facility manager", "Bina təsərrüfatı müdiri"));
  const partName = (p) => ({ work: X("work hours", "iş saatlarında"), night: X("at night", "gecə"), early: X("early morning", "səhər tezdən"), evening: X("in the evening", "axşam"), nonwork: X("on non-work days", "qeyri-iş günlərində") })[p] || p;
  const sv = sim.savings, known = sv.knownRealised, V = sim.val, A = sim.alerts;
  const fmtD = (d) => d.slice(8, 10) + "." + d.slice(5, 7) + "." + d.slice(0, 4);
  /* ---------- qrafik ---------- */
  const W = 1100, H = 330, pl = 56, pr = 14, pt = 26, pb = 30;
  /* həftəlik cəmlər (gündəlik qrafikdə həftəsonları mişar dişi kimi görünür): öyrənmə və proqnoz ayrıca həftələnir */
  const wk = [];
  const pushW = (a, b) => { for (let i = a; i < b; i += 7) { const g = D.slice(i, Math.min(b, i + 7)); if (g.length < 4) { if (wk.length && wk[wk.length - 1].test === (i >= T0)) { const w = wk[wk.length - 1]; g.forEach((d) => { w.act += d.act; w.fix += d.fix; w.nofix += d.nofix; w.b2 += d.band * d.band; }); w.i1 = i + g.length - 1; } continue; }
    wk.push({ i0: i, i1: i + g.length - 1, test: i >= T0, act: g.reduce((q, d) => q + d.act, 0), fix: g.reduce((q, d) => q + d.fix, 0), nofix: g.reduce((q, d) => q + d.nofix, 0), b2: g.reduce((q, d) => q + d.band * d.band, 0), cov: g.reduce((q, d) => q + d.cov, 0) / g.length }); } };
  pushW(0, T0); pushW(T0, D.length);
  wk.forEach((w) => { w.n = w.i1 - w.i0 + 1; w.c = (w.i0 + w.i1) / 2; w.band = Math.sqrt(w.b2); ["act", "fix", "nofix"].forEach((k) => (w[k] *= 7 / w.n)); w.band *= Math.sqrt(7 / w.n); });
  const WT = wk.filter((w) => w.test), WL = wk.filter((w) => !w.test);
  const ymax = Math.max(...wk.map((w) => Math.max(w.act, w.nofix, w.fix + w.band))) * 1.06, ymin = Math.min(...wk.map((w) => Math.min(w.act, w.fix - w.band))) * 0.9;
  const xs = (i) => pl + (i / (D.length - 1)) * (W - pl - pr), ys = (v) => pt + (1 - (v - ymin) / (ymax - ymin)) * (H - pt - pb);
  const path = (arr, f) => arr.map((w, i) => (i ? "L" : "M") + xs(w.c).toFixed(1) + " " + ys(f(w)).toFixed(1)).join("");
  const band = path(WT, (w) => w.fix + w.band) + WT.slice().reverse().map((w) => "L" + xs(w.c).toFixed(1) + " " + ys(w.fix - w.band).toFixed(1)).join("") + "Z";
  // faktiki normadan yuxarıdırsa — israf sahəsi (qırmızı), normadan aşağıdırsa — rəngsiz
  const wasteA = WT.map((w, i) => (i ? "L" : "M") + xs(w.c).toFixed(1) + " " + ys(Math.max(w.act, w.fix)).toFixed(1)).join("") + WT.slice().reverse().map((w) => "L" + xs(w.c).toFixed(1) + " " + ys(w.fix).toFixed(1)).join("") + "Z";
  const ticks = []; for (let k = 0; k <= 4; k++) { const v = ymin + (k / 4) * (ymax - ymin); ticks.push(`<line x1="${pl}" x2="${W - pr}" y1="${ys(v)}" y2="${ys(v)}" class="sm-grid"/><text x="${pl - 8}" y="${ys(v) + 4}" text-anchor="end" class="sm-ax">${nf(v / 1000, 0)} MVt·s</text>`); }
  const months = D.map((d, i) => [d.day, i]).filter(([d]) => d.slice(8) === "01").map(([d, i]) => `<text x="${xs(i)}" y="${H - 10}" class="sm-ax" text-anchor="middle">${d.slice(5, 7)}.${d.slice(2, 4)}</text>`).join("");
  const unc = []; for (let i = T0; i < D.length; i++) if (D[i].cov < 0.5) { const a = i; while (i + 1 < D.length && D[i + 1].cov < 0.5) i++; unc.push([a, i]); }
  const uncSvg = unc.map(([a, b]) => `<rect x="${xs(a)}" y="${pt}" width="${Math.max(2, xs(b) - xs(a))}" height="${H - pt - pb}" class="sm-unc"/>`).join("");
  const rtSvg = (sim.starts || []).slice(1).map((d) => { const i = D.findIndex((x) => x.day === d); return i < 0 ? "" : `<g class="sm-rt"><line x1="${xs(i)}" x2="${xs(i)}" y1="${H - pb - 8}" y2="${H - pb}"/><text x="${xs(i)}" y="${H - pb - 11}" text-anchor="middle">↻</text></g>`; }).join("");
  const xT = xs(T0), mk = A.map((a) => { const i = D.findIndex((d) => d.day === a.detect); return `<g class="sm-mk" data-i="${i}" style="display:none"><line x1="${xs(i)}" x2="${xs(i)}" y1="${pt}" y2="${H - pb}"/><path d="M${xs(i) - 6} ${pt - 12}h12l-6 9z"/><text x="${xs(i)}" y="${pt - 15}" text-anchor="middle">${a.id}</text></g>`; }).join("");
  const svg = `<svg viewBox="0 0 ${W} ${H}" class="sm-svg" id="smsvg"><defs><clipPath id="smclip"><rect id="smcr" x="0" y="0" width="${W}" height="${H}"/></clipPath></defs>
    ${ticks.join("")}${months}
    <rect x="${pl}" y="${pt}" width="${xT - pl}" height="${H - pt - pb}" class="sm-train"/>${uncSvg}${rtSvg}
    <text x="${(pl + xT) / 2}" y="${pt + 16}" text-anchor="middle" class="sm-lab">${X("LEARNING", "ÖYRƏNMƏ")} · ${sim.train.days} ${t.days}</text>
    <text x="${(xT + W - pr) / 2}" y="${pt + 16}" text-anchor="middle" class="sm-lab">${X("FORECAST", "PROQNOZ")} · ${sim.test.days} ${t.days}</text>
    <path d="${path(WL, (w) => w.act)}" class="sm-hist"/>
    <path d="${band}" class="sm-band" data-s="fix"/>
    <path d="${wasteA}" class="sm-wa" data-s="act" clip-path="url(#smclip)"/>
    <path d="${path(WT, (w) => w.nofix)}" class="sm-nofix" data-s="nofix"/>
    <path d="${path(WT, (w) => w.fix)}" class="sm-fix" data-s="fix"/>
    <path d="${path(WT, (w) => w.act)}" class="sm-act" data-s="act" clip-path="url(#smclip)"/>
    <line x1="${xT}" x2="${xT}" y1="${pt}" y2="${H - pb}" class="sm-split"/>${mk}
    <line id="smcur" x1="${xT}" x2="${xT}" y1="${pt}" y2="${H - pb}" class="sm-cur" style="display:none"/></svg>`;
  /* ---------- xəbərdarlıq mesajı ---------- */
  const msg = (a) => {
    const c = a.candidates.map(dx).filter(Boolean), m0 = c[0], dpd = a.kwAtDetect * (a.hours / Math.max(1, a.days));
    const rep = a.known && a.knownFrom ? `<div class="sm-rep">${X("Repeat of a problem found in the learning period", "Öyrənmə dövründə tapılan problemin təkrarı")}: <b>${a.knownFrom}</b></div>` : `<div class="sm-rep new">${X("New problem — not seen in the learning period", "Yeni problem — öyrənmə dövründə görünməyib")}</div>`;
    return `<div class="sm-msg" data-d="${a.detect}"><div class="sm-mh"><b>${a.id}</b><span>${fmtD(a.detect)} · 07:00</span><span class="sm-to">${X("To", "Kimə")}: ${owner(a)}</span></div>
      <p>${X(`${a.lag + 1} day(s) ${partName(a.part)} the building uses <b>+${nf(a.kwAtDetect, 1)} kW</b> above the forecast.`, `${a.lag + 1} gündür ${partName(a.part)} bina proqnozdan <b>+${nf(a.kwAtDetect, 1)} kVt</b> artıq işlədir.`)}
      ${X("If it continues", "Davam edərsə")}: ≈ ${nf(dpd)} ${U().kwh}/${X("day", "gün")} ≈ ${nf(dpd * tf)} AZN/${X("day", "gün")}.</p>
      ${m0 ? `<p>${X("Likely cause", "Ehtimal səbəb")}: <b>${L2(m0.n)}</b>${c.length > 1 ? ` (${X("or", "və ya")} ${c.slice(1).map((m) => L2(m.n).toLowerCase()).join(", ")})` : ""}.<br>${X("Check first", "Əvvəl yoxlayın")}: ${m0.chk ? L2(m0.chk[0]) : L2(m0.ind)}. ${X("Confirm with", "Təsdiq üçün")}: ${L2(m0.ind)}.</p>` : ""}
      ${rep}<div class="sm-res">${X("Outcome in the data", "Datada nəticə")}: ${a.end ? `${fmtD(a.start)} – ${fmtD(a.end)}` : ""} · ${nf(a.excess)} ${U().kwh}; ${X(`fixed ${SIM_UI.resp} day(s) after the alert`, `xəbərdarlıqdan ${SIM_UI.resp} gün sonra düzəldilsə`)}: <b>${nf(a.avoidable)} ${U().kwh}</b> ${X("saved", "qənaət")}, ${nf(a.lost)} ${X("lost", "itki")}</div></div>`;
  };
  const sw = (k, lab, cls) => `<label class="sm-sw"><input type="checkbox" data-k="${k}" ${SIM_UI.show[k] ? "checked" : ""}><i class="${cls}"></i><span>${lab}</span></label>`;
  const kpi = (lab, v, sub, col) => `<div class="card sm-k"><div class="tiny">${lab}</div><div class="disp num" style="font-size:30px${col ? ";color:" + col : ""}">${v}</div><div class="small muted">${sub}</div></div>`;
  const modeLab = { always: X("all year in this part of day", "il boyu bu gün hissəsində"), temp: X("at the same temperature", "eyni temperaturda"), once: X("one-off — not projected", "birdəfəlik — proqnoza salınmır") };
  P.innerHTML = `
  <div class="card"><h3>${X("Simulation: learn → forecast → live alerts", "Simulyasiya: öyrən → proqnozlaşdır → canlı xəbərdarlıq")}</h3>
    <div class="sub">${X("Vatora sees only the days before the split. It finds the waste there, then forecasts the rest in two scenarios and replays it day by day as if the meter data were arriving live. An alert is sent only when the same CUSUM rule crosses its threshold — a single noisy day does not trigger a message.", "Vatora yalnız bölgüdən əvvəlki günləri görür. Orada israfı tapır, sonra qalan dövrü iki ssenari ilə proqnozlaşdırır və sayğac datası canlı gəlirmiş kimi gün-gün oynadır. Xəbərdarlıq yalnız əsas qaydanın eyni CUSUM-u həddi keçəndə gedir — tək dalğalanan gün mesaj yaratmır.")}</div>
    <div class="sm-ctl"><span class="small">${X("Learning period ends", "Öyrənmə dövrü bitir")}: <b>${fmtD(S.simTE)}</b> · ${sim.train.days} / ${sim.test.days} ${t.days}</span>
      <input type="range" id="smte" min="${iMin}" max="${iMax}" value="${iCur}">
      <label class="sm-sw small"><input type="checkbox" id="smlearn" ${SIM_UI.learn ? "checked" : ""}><i class="fix"></i><span>${X("Keep learning during the forecast period", "Proqnoz dövründə öyrənməyə davam et")}</span></label>
      <label class="small" title="${X("How many days the maintenance team needs from the alert to the fix. Everything wasted until then is counted as lost, everything after as saved.", "Xəbərdarlıq gələndən problemin düzəldilməsinə qədər texniki xidmətə neçə gün lazımdır. O vaxta qədər gedən israf itki, sonrakı qənaət sayılır.")}">${X("Team fixes the problem", "Texniki xidmət problemi")} <select id="smresp">${[0, 1, 2, 3, 5, 7].map((v) => `<option value="${v}" ${v === SIM_UI.resp ? "selected" : ""}>${v}</option>`).join("")}</select> ${X("day(s) after the alert", "gün sonra düzəldir")}</label></div></div>
  <div class="grid four sm-kpis" style="margin-top:16px">
    ${kpi(X("Forecast accuracy (daily, waste-free days)", "Proqnozun dəqiqliyi (gündəlik, israfsız günlər)"), sim.acc ? "CV " + nf(sim.acc.cv * 100, 1) + "%" : "—", sim.acc ? `${X("bias", "sürüşmə")} ${nf(sim.acc.nmbe * 100, 1)}% · ${nf(sim.acc.inBand * 100)}% ${X("of days inside the band", "gün zolağın içində")}${sim.accL && sim.retrains ? ` · ${X("live norm", "canlı norma")} CV ${nf(sim.accL.cv * 100, 1)}%` : ""} · ${X("covered", "əhatə")} ${nf(sim.test.covered * 100)}%` : X("too few clean days", "israfsız gün azdır"))}
    ${kpi(X("Real problems caught", "Tutulan real problemlər"), `${V.hits} / ${V.total}`, `${X("mean delay", "orta gecikmə")} ${V.meanLag === null ? "—" : nf(V.meanLag, 1)} ${t.days} · ${X("false alerts", "yalançı xəbərdarlıq")}: ${V.falseAlerts.length}`)}
    ${kpi(X("Known problems fixed", "Bilinən problemlər düzəldilsə"), nf(known) + " " + U().kwh, `≈ ${nf(known * tf)} AZN · ${X("forecast", "proqnoz")} ${nf(sv.known)}`, "var(--ok)")}
    ${kpi(X("New problems stopped by alerts", "Yeni problemlər xəbərdarlıqla"), nf(sv.alertsAvoidable) + " " + U().kwh, `≈ ${nf(sv.alertsAvoidable * tf)} AZN · ${sv.newAlerts} ${X("alerts", "xəbərdarlıq")} · ${X("lost before fix", "düzələnə qədər itki")} ${nf(sv.alertsLost)}`, "var(--ok)")}
  </div>
  <div class="grid sm-main" style="margin-top:16px">
    <div class="card"><div class="sm-bar">${sw("fix", X("Problems fixed (forecast)", "Problemlər həll olunsa (proqnoz)"), "fix")}${sw("nofix", X("Problems not fixed (forecast)", "Problemlər həll olunmasa (proqnoz)"), "nofix")}${sw("act", X("Actual meter", "Faktiki sayğac"), "act")}
      <span class="sp"></span><button class="btn volt" id="smplay">▶ ${X("Play live", "Canlı oynat")}</button><button class="btn" id="small">${X("Show all", "Hamısını göstər")}</button></div>
      ${svg}
      <div class="small muted">${unc.length ? `<span class="sm-uncl"></span> ${X("conditions not seen in the learning period — no forecast check, no alerts until learned", "öyrənmə dövründə görünməmiş şərait — öyrənilənə qədər yoxlanmır, xəbərdarlıq getmir")}. ` : ""}${sim.retrains ? `↻ ${X("the model re-learned", "model yenidən öyrəndi")} (${sim.retrains}). ` : ""}${X("Weekly MWh. Blue = what the building should use if every problem is fixed (green band: normal variation). Red area = actual use above that line, i.e. waste that really happened. Dashed orange = what the problems found in the learning period would cost if they came back under the same conditions — a scenario, not a measurement: where it stays above the black line, those problems did not repeat.", "Həftəlik MVt·saat. Mavi — bütün problemlər həll olunsa bina nə qədər işlətməlidir (yaşıl zolaq: normal tərəddüd). Qırmızı sahə — faktiki istehlakın bu xətdən yuxarı hissəsi, yəni həqiqətdə baş verən israf. Kəsik narıncı — öyrənmədə tapılan problemlər eyni şəraitdə təkrarlansaydı nə olardı; bu ölçmə yox, ssenaridir: qara xəttdən yuxarı qaldığı yerdə o problemlər təkrarlanmayıb.")} <span id="smday"></span></div></div>
    <div class="card sm-feed"><h3>${X("Alert feed", "Xəbərdarlıq lenti")}</h3><div class="small muted" id="smfeedn"></div><div id="smfeed"></div></div>
  </div>
  <div class="grid two" style="margin-top:16px">
    <div class="card"><h3>${X("Did the alerts catch the real problems?", "Xəbərdarlıqlar real problemləri tutdumu?")}</h3>
      <div class="sub">${X("Reference: the full-year analysis of the same file (which sees all data). The simulation never saw the forecast period.", "İstinad: eyni faylın tam il analizi (bütün datanı görür). Simulyasiya proqnoz dövrünü əvvəlcədən görməyib.")}</div>
      <table class="dx-db wide"><tr><th>${X("Problem", "Problem")}</th><th>${X("Period", "Dövr")}</th><th>${U().kwh}</th><th>${X("Alert", "Xəbərdarlıq")}</th><th>${X("Delay", "Gecikmə")}</th></tr>
      ${V.rows.map((r) => `<tr><td>${r.name} · ${partName(r.part)}</td><td>${fmtD(r.start)} – ${fmtD(r.end)}</td><td>${nf(r.kwh)}</td><td>${r.alert || "—"}</td><td>${r.lag === null ? "—" : r.lag + " " + t.days}</td></tr>`).join("")}</table>
      ${V.falseAlerts.length ? `<div class="small" style="margin-top:8px">${X("Alerts with no matching problem", "Uyğun problemi olmayan xəbərdarlıqlar")}: ${V.falseAlerts.join(", ")}</div>` : ""}</div>
    <div class="card"><h3>${X("What was learned and how it is projected", "Nə öyrənildi və proqnoza necə salındı")}</h3>
      <table class="dx-db wide"><tr><th>${X("Found in learning", "Öyrənmədə tapıldı")}</th><th>${X("Type", "Tip")}</th><th>${X("In the “not fixed” forecast", "“Həll olunmasa” proqnozunda")}</th></tr>
      ${sim.rules.map((r) => `<tr><td>${r.id}</td><td>${t.T && t.T[r.type] ? t.T[r.type].t : r.type}</td><td>${modeLab[r.mode]}${r.mode === "temp" ? ` (${nf(r.lo, 1)}…${nf(r.hi, 1)} °C)` : ""}${r.mode !== "once" ? ` · +${nf(r.kw, 1)} kVt` : ""}</td></tr>`).join("")}</table>
      <div class="small muted" style="margin-top:10px">${X("Assumptions: the actual outdoor temperature and occupancy of the forecast period are used as inputs (a perfect weather forecast and a known schedule); in operation they come from a weather service and the badge system. The two forecast lines are made once, at the split. Alerts use a live norm: when “keep learning” is on, the model re-learns from all data up to that day every ~30 days (marked ↻), as it would in operation.", "Fərziyyələr: proqnoz dövrünün faktiki xarici temperaturu və adam sayı giriş kimi götürülür (mükəmməl hava proqnozu və məlum iş qrafiki); real işdə bunlar hava xidmətindən və kart sistemindən gəlir. İki proqnoz xətti bir dəfə, bölgü anında qurulur. Xəbərdarlıqlar canlı normaya əsaslanır: “öyrənməyə davam et” açıqdırsa, model real işdə olduğu kimi hər ~30 gündən bir həmin günə qədərki bütün datadan yenidən öyrənir (↻ işarəsi).")}</div></div>
  </div>`;
  /* ---------- hadisələr ---------- */
  const svgEl = $("#smsvg"), cr = $("#smcr"), cur = $("#smcur"), feed = $("#smfeed");
  const applyShow = () => svgEl.querySelectorAll("[data-s]").forEach((el) => (el.style.display = SIM_UI.show[el.dataset.s] ? "" : "none"));
  const setCursor = (ci) => {   // ci: D indeksi; null → hamısı
    const full = ci === null, x = full ? W : xs(ci);
    cr.setAttribute("width", x); cur.style.display = full ? "none" : ""; cur.setAttribute("x1", x); cur.setAttribute("x2", x);
    const day = full ? D[D.length - 1].day : D[ci].day, vis = A.filter((a) => a.detect <= day);
    svgEl.querySelectorAll(".sm-mk").forEach((g) => (g.style.display = +g.dataset.i <= (full ? 1e9 : ci) ? "" : "none"));
    feed.innerHTML = vis.slice().reverse().map(msg).join("") || `<div class="small muted">${X("No alerts yet.", "Hələ xəbərdarlıq yoxdur.")}</div>`;
    $("#smfeedn").textContent = `${vis.length} / ${A.length} · ${X("messages are sent only when the rule's threshold is crossed", "mesaj yalnız qaydanın həddi keçəndə gedir")}`;
    $("#smday").textContent = full ? "" : `· ${fmtD(day)}`;
  };
  svgEl.querySelectorAll(".sm-band").forEach((el) => (el.dataset.s = "fix"));
  applyShow(); setCursor(SIM_UI.cursor === null ? null : SIM_UI.cursor);
  P.querySelectorAll(".sm-sw input").forEach((c) => (c.onchange = () => { SIM_UI.show[c.dataset.k] = c.checked; applyShow(); }));
  $("#smte").onchange = (e) => { clearTimeout(SIM_UI.deb); if (allDays[+e.target.value] !== S.simTE) { S.simTE = allDays[+e.target.value]; pSim(P); } };
  $("#smte").oninput = (e) => {   // sürüşdürmə yalnız "input" göndərir: dayandıqdan 0,7 s sonra hesablanır
    const v = +e.target.value, s = P.querySelector(".sm-ctl b"); if (s) s.textContent = fmtD(allDays[v]);
    clearTimeout(SIM_UI.deb); SIM_UI.deb = setTimeout(() => { if (allDays[v] !== S.simTE) { S.simTE = allDays[v]; pSim(P); } }, 700);
  };
  $("#smresp").onchange = (e) => { SIM_UI.resp = +e.target.value; pSim(P); };
  $("#smlearn").onchange = (e) => { SIM_UI.learn = e.target.checked; pSim(P); };
  $("#small").onclick = () => { if (SIM_UI.timer) { clearInterval(SIM_UI.timer); SIM_UI.timer = null; } SIM_UI.cursor = null; setCursor(null); };
  $("#smplay").onclick = () => {
    if (SIM_UI.timer) { clearInterval(SIM_UI.timer); SIM_UI.timer = null; return; }
    SIM_UI.show.act = true; P.querySelector('.sm-sw input[data-k="act"]').checked = true; applyShow();
    let ci = SIM_UI.cursor === null || SIM_UI.cursor >= D.length - 1 ? T0 : SIM_UI.cursor;
    SIM_UI.timer = setInterval(() => {
      if (!document.body.contains(svgEl)) { clearInterval(SIM_UI.timer); SIM_UI.timer = null; return; }
      ci++; SIM_UI.cursor = ci; setCursor(ci);
      if (A.some((a) => a.detect === D[ci].day)) { const m = feed.firstElementChild; if (m) m.classList.add("flash"); }
      if (ci >= D.length - 1) { clearInterval(SIM_UI.timer); SIM_UI.timer = null; }
    }, 70);
  };
}
