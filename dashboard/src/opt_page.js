/* ===================== Optimallaşdırma: israfı tapmaqdan qarşısını almağa =====================
   Hesablama engine/js/optimize.js-dədir (DOM-suz, Python ilə paritet: tests/optimize/parity.py). Bu fayl yalnız göstərir.
   Alt bölmələr: 0 Simulyator · 1 Metodika və fərziyyələr · 2 Təkrarlanmanın qarşısı */
const OPT = { on: { A: true, B: true, C: true, D: true }, P: {}, day: null, sys: "B", cache: null };
const OPT_COL = { A: "#2E86AB", B: "#0B6E4F", C: "#E3B341", D: "#D2452E" };
function optRun() {
  const R = S.R, cfg = S.cfg, meta = (S.det && S.det.ts && S.det.ts.meta) || {};
  const staff = +String(meta.staff || "").replace(/\s/g, "").match(/\d+/)?.[0] || null, area = bldArea();
  const P = Object.assign({ tariff: cfg.tariff || 0.125, co2: cfg.co2 || 0.45, cop: cfg.cop || 3 }, OPT.P);
  const key = JSON.stringify([R.total, R.rows.length, staff, area, P]);
  if (OPT.cache && OPT.cache.key === key) return OPT.cache;
  const F = Opt.fromR(R);
  if (!R.hasO) { const Nd = staff || 1600; F.rows.forEach((r, i) => (r.occ = R.rows[i].whour ? Nd : 0)); }
  const res = Opt.simulate(F.rows, F.groups, area, staff, P), rng = Opt.range(F.rows, F.groups, area, staff, P);
  OPT.cache = { key, res, rng, F, staff, area, P };
  return OPT.cache;
}
function pOptimize(P) {
  if (S.sub === 1) return pOptMethod(P);
  if (S.sub === 2) return pOptPrevent(P);
  pOptSim(P);
}
const optX = (en, az) => (S.lang === "az" ? az : en);
function optNames() {
  const X = optX;
  return {
    A: [X("Chiller pumps → VFD", "Çiller nasosları → VFD"), X("Pump speed follows the cooling load", "Nasos sürəti soyutma yükünə bağlanır")],
    B: [X("AHU fans → VFD + CO₂ (DCV)", "AHU ventilyatorları → VFD + CO₂ (DCV)"), X("Airflow follows load and people", "Hava sərfi yükə və adam sayına bağlanır")],
    C: [X("Lighting → occupancy sensors", "İşıqlandırma → mövcudluq sensorları"), X("Empty rooms go dark", "Boş otaqda işıq sönür")],
    D: [X("Vatora dashboard → stop the found waste", "Vatora paneli → tapılan israfı dayandır"), X("Measured, not simulated", "Ölçülüb, simulyasiya deyil")],
  };
}
/* ---------- 0. Simulyator ---------- */
function pOptSim(P) {
  const X = optX, R = S.R, u = U(), N = optNames();
  const C = optRun(), res = C.res, M = res.measures, tf = C.P.tariff;
  const days = R.days.filter((d) => d.work);
  if (OPT.day === null || !R.days[OPT.day]) { const hot = days.slice().sort((a, b) => a.tMean - b.tMean)[Math.floor(days.length * 0.5)] || R.days[0]; OPT.day = R.days.indexOf(hot); }
  const totals = () => {
    const M0 = optRun().res.measures; let s = 0; for (const k of ["A", "B", "C"]) if (OPT.on[k]) s += M0[k].save;
    if (OPT.on.D) s += R.waste; return s;
  };
  const sw = (k) => `<label class="op-sw"><input type="checkbox" data-op="${k}" ${OPT.on[k] ? "checked" : ""}><i style="--c:${OPT_COL[k]}"></i></label>`;
  const sl = (k, min, max, step, lab, fmt) => `<label class="op-sl"><span>${lab}</span><input type="range" min="${min}" max="${max}" step="${step}" value="${C.P[k] ?? Opt.DEF[k]}" data-p="${k}"><b data-pv="${k}">${fmt(C.P[k] ?? Opt.DEF[k])}</b></label>`;
  const pc = (v) => Math.round(v * 100) + "%";
  const card = (k, body, sliders) => {
    const m = k === "D" ? { save: R.waste, azn: R.waste * tf } : M[k];
    return `<div class="card op-m${OPT.on[k] ? "" : " off"}" style="--c:${OPT_COL[k]}"><div class="op-mh">${sw(k)}<div><b>${N[k][0]}</b><div class="muted small">${N[k][1]}</div></div></div>
      <div class="op-mv"><span class="num" data-ms="${k}">${nf(m.save)}</span> <small>${u.kwh}</small> · <span class="num" data-ma="${k}">${nf(m.azn)}</span> <small>AZN</small></div>
      <div class="small muted" data-mr="${k}">${body}</div>${sliders ? `<details class="op-adv"><summary>${X("Assumptions", "Fərziyyələr")}</summary>${sliders}</details>` : ""}</div>`;
  };
  const rg = (k) => `${X("range", "aralıq")}: ${nf(C.rng[k][0])}–${nf(C.rng[k][1])} ${u.kwh} · ${pc(M[k].pct)} ${X("of the system", "sistemin")}`;
  const S1 = totals();
  P.innerHTML = `<div class="card op-hero"><div><div class="tiny">${X("Simulation prototype · 2 modes, hour by hour", "Simulyasiya prototipi · 2 rejim, saat-saat")}</div>
      <div class="op-big"><span class="num" data-tot>${nf(S1)}</span> <small>${u.kwh}/${X("yr", "il")}</small> = <span class="num" data-totA>${nf(S1 * tf)}</span> <small>AZN/${X("yr", "il")}</small></div>
      <div class="small" data-totp>${optTotLine(S1)}</div></div>
      <div class="op-note small">${X("Current mode = the building as metered in", "İndiki rejim = binanın sayğacda göründüyü kimi")} ${R.period.from.slice(0, 4)}. ${X("Optimized = the same hours, same weather and same people, with the measures switched on.", "Optimallaşdırılmış = eyni saatlar, eyni hava, eyni adamlar — tədbirlər işə salınmış halda.")} ${C.F.hasGroups ? "" : `<b>${X("No equipment file: organiser shares used.", "Avadanlıq faylı yoxdur: təşkilatçıların payları götürülüb.")}</b>`} ${R.hasO ? "" : `<b>${X("No people count: C and DCV are not computed.", "Adam sayı yoxdur: C və DCV hesablanmır.")}</b>`}</div></div>
    <div class="grid op-ms" style="margin-top:16px">
      ${card("A", rg("A"), sl("pumpShare", 0.05, 0.3, 0.01, X("Pump share of chiller group", "Nasosların çiller qrupunda payı"), pc) + sl("pumpMin", 0.3, 0.8, 0.05, X("Minimum pump speed", "Nasosun minimal sürəti"), pc))}
      ${card("B", rg("B"), sl("fanMin", 0.2, 0.6, 0.05, X("Minimum airflow", "Minimal hava sərfi"), pc) + `<label class="op-sl"><span>${X("Fans today", "Ventilyator bu gün")}</span><select data-p="fanBase"><option value="damper"${C.P.fanBase !== "cav" ? " selected" : ""}>${X("VAV with dampers, no VFD", "VAV, damperlə, VFD-siz")}</option><option value="cav"${C.P.fanBase === "cav" ? " selected" : ""}>${X("Constant volume", "Sabit həcm (CAV)")}</option></select></label>`)}
      ${card("C", rg("C"), sl("lightFrac", 0.3, 0.9, 0.05, X("Lighting share of its group", "İşığın öz qrupunda payı"), pc) + sl("always", 0.05, 0.3, 0.01, X("Always-on part (corridors)", "Həmişə yanan hissə (dəhliz)"), pc))}
      ${card("D", `${R.findings.length} ${X("receipts", "qəbz")} · ${X("details in Waste receipts", "təfərrüat İsraf qəbzlərində")}`, "")}
    </div>
    <div class="card chartcard" style="margin-top:16px"><div class="op-dh"><h3>${X("One day, hour by hour", "Bir gün, saat-saat")}</h3>
      <input type="range" class="op-day" min="0" max="${R.days.length - 1}" value="${OPT.day}" data-day><b class="num" data-dayl></b>
      <div class="op-tabs">${["A", "B", "C"].map((k) => `<button class="${OPT.sys === k ? "on" : ""}" data-sys="${k}" style="--c:${OPT_COL[k]}">${k}</button>`).join("")}</div></div>
      <div class="grid two" style="gap:16px"><div><div class="small muted">${X("Whole building, kWh per hour", "Bütün bina, kVt·saat/saat")}</div><div data-dayc></div></div><div><div class="small muted" data-sysl></div><div data-sysc></div></div></div>
      <div class="small muted" data-dayn style="margin-top:6px"></div></div>
    <div class="grid two" style="margin-top:16px;align-items:start">
      <div class="card"><h3>${X("Savings by month", "Aylar üzrə qənaət")}</h3><div data-mon></div></div>
      <div class="card"><h3>${X("Annual result", "İllik nəticə")}</h3><div data-tab></div></div></div>`;
  const redraw = () => { optTable(P); optMonths(P); optDay(P); };
  redraw();
  const syncTop = () => {
    const C2 = optRun(), M2 = C2.res.measures, s = totals(), tf2 = C2.P.tariff;
    $("[data-tot]", P).textContent = nf(s); $("[data-totA]", P).textContent = nf(s * tf2); $("[data-totp]", P).innerHTML = optTotLine(s);
    for (const k of ["A", "B", "C"]) { $(`[data-ms="${k}"]`, P).textContent = nf(M2[k].save); $(`[data-ma="${k}"]`, P).textContent = nf(M2[k].azn); $(`[data-mr="${k}"]`, P).innerHTML = `${X("range", "aralıq")}: ${nf(C2.rng[k][0])}–${nf(C2.rng[k][1])} ${u.kwh} · ${pc(M2[k].pct)} ${X("of the system", "sistemin")}`; }
  };
  P.querySelectorAll("[data-op]").forEach((el) => (el.onchange = () => { OPT.on[el.dataset.op] = el.checked; el.closest(".op-m").classList.toggle("off", !el.checked); syncTop(); redraw(); }));
  let tm = null;
  P.querySelectorAll("input[data-p]").forEach((el) => (el.oninput = () => {
    const k = el.dataset.p; OPT.P[k] = +el.value; $(`[data-pv="${k}"]`, P).textContent = pc(+el.value);
    clearTimeout(tm); tm = setTimeout(() => { syncTop(); redraw(); }, 250);
  }));
  P.querySelectorAll("select[data-p]").forEach((el) => (el.onchange = () => { OPT.P[el.dataset.p] = el.value; syncTop(); redraw(); }));
  $("[data-day]", P).oninput = (e) => { OPT.day = +e.target.value; optDay(P); };
  P.querySelectorAll("[data-sys]").forEach((b) => (b.onclick = () => { OPT.sys = b.dataset.sys; P.querySelectorAll("[data-sys]").forEach((x) => x.classList.toggle("on", x === b)); optDay(P); }));
}
function optTotLine(s) {
  const X = optX, R = S.R, C = optRun(), G = C.res.groups;
  const big = G.cool + G.ahu;
  return `${X("That is", "Bu,")} <b>${pct(s / R.total)}</b> ${X("of the building's annual use", "binanın illik istehlakıdır")} · CO₂: <b>${nf((s * C.P.co2) / 1000, 1)}</b> ${U().t}/${X("yr", "il")} · ${X("main target: chiller/VRF + AHU/VAV =", "əsas hədəf: çiller/VRF + AHU/VAV =")} <b>${pct(big / R.total)}</b> ${X("of use", "istehlak")}`;
}
function optTable(P) {
  const X = optX, R = S.R, C = optRun(), M = C.res.measures, N = optNames(), u = U(), tf = C.P.tariff;
  let tb = 0, to = 0, ts = 0;
  const rows = ["A", "B", "C"].filter((k) => OPT.on[k]).map((k) => { const m = M[k]; tb += m.base; to += m.opt; ts += m.save; return `<tr><td><i class="op-dot" style="background:${OPT_COL[k]}"></i><b>${k}</b> ${N[k][0]}</td><td class="num">${nf(m.base)}</td><td class="num">${nf(m.opt)}</td><td class="num"><b>${nf(m.save)}</b></td><td class="num">${pct(m.pct)}</td><td class="num">${nf(m.azn)}</td></tr>`; });
  if (OPT.on.D) { ts += R.waste; rows.push(`<tr><td><i class="op-dot" style="background:${OPT_COL.D}"></i><b>D</b> ${N.D[0]}</td><td class="num">—</td><td class="num">—</td><td class="num"><b>${nf(R.waste)}</b></td><td class="num">${pct(R.waste / R.total)}*</td><td class="num">${nf(R.waste * tf)}</td></tr>`); }
  $("[data-tab]", P).innerHTML = `<table class="t op-t"><thead><tr><th></th><th>${X("Current", "İndiki")}, ${u.kwh}</th><th>${X("Optimized", "Optimal")}, ${u.kwh}</th><th>${X("Saved", "Qənaət")}, ${u.kwh}</th><th>%</th><th>AZN</th></tr></thead><tbody>${rows.join("")}
    <tr class="op-tot"><td>${X("Total", "Cəmi")}</td><td class="num">${nf(tb)}</td><td class="num">${nf(to)}</td><td class="num">${nf(ts)}</td><td class="num">${pct(ts / R.total)}**</td><td class="num">${nf(ts * tf)}</td></tr></tbody></table>
    <div class="small muted" style="margin-top:8px">${X("% for A–C is of that system; * and ** are of the whole building.", "A–C üçün % həmin sistemin istehlakındandır; * və ** bütün binanın istehlakındandır.")} ${X("Tariff", "Tarif")}: ${nf(tf * 100, 1)} ${X("qəpik/kWh incl. VAT (Tariff Council, 29.12.2024, non-household “other”)", "qəpik/kVt·saat, ƏDV daxil (Tarif Şurası, 29.12.2024, qeyri-əhali “digər”)")}. ${X("D acts on the excess above the energy twin; A–C act on the normal load, so they do not overlap.", "D enerji əkizindən yuxarı artıqlığa, A–C normal yükə təsir edir — üst-üstə düşmür.")}</div>`;
}
function optMonths(P) {
  const X = optX, R = S.R, C = optRun(), M = C.res.measures;
  const mw = new Array(12).fill(0);
  // D: qəbzin artıqlığı günlərə bərabər paylanır (gün-gün sübutdakı paylar kimi dəqiq deyil — burada yalnız aylıq görüntü üçün)
  if (OPT.on.D) for (const f of R.findings) { const ds = R.days.filter((d) => d.day >= f.start && d.day <= f.end); ds.forEach((d) => (mw[+d.day.slice(5, 7) - 1] += f.excess / ds.length)); }
  const ks = ["A", "B", "C"].filter((k) => OPT.on[k]);
  const tot = mw.map((v, i) => v + ks.reduce((a, k) => a + M[k].monthly[i], 0)), mx = Math.max(1, ...tot);
  const W = 560, H = 230, l = 46, b = 24, bw = (W - l - 8) / 12;
  let bars = "";
  for (let i = 0; i < 12; i++) {
    let y = H - b;
    for (const k of [...ks, "D"]) { const v = k === "D" ? (OPT.on.D ? mw[i] : 0) : M[k].monthly[i]; if (v <= 0) continue; const hh = (v / mx) * (H - b - 14); y -= hh; bars += `<rect x="${l + i * bw + 3}" y="${y}" width="${bw - 6}" height="${hh}" fill="${OPT_COL[k]}" rx="1.5"><title>${k}: ${nf(v)}</title></rect>`; }
    bars += `<text x="${l + i * bw + bw / 2}" y="${H - 8}" text-anchor="middle" class="op-ax">${i + 1}</text>`;
  }
  const grid = [0, 0.5, 1].map((q) => `<line x1="${l}" x2="${W}" y1="${H - b - q * (H - b - 14)}" y2="${H - b - q * (H - b - 14)}" class="op-g"/><text x="${l - 6}" y="${H - b - q * (H - b - 14) + 4}" text-anchor="end" class="op-ax">${nf(mx * q)}</text>`).join("");
  $("[data-mon]", P).innerHTML = `<svg viewBox="0 0 ${W} ${H}" class="op-svg">${grid}${bars}</svg><div class="legend small">${[...ks, ...(OPT.on.D ? ["D"] : [])].map((k) => `<span><i style="background:${OPT_COL[k]}"></i>${k}</span>`).join("")} <span class="muted">${X("kWh per month", "kVt·saat/ay")}</span></div>`;
}
function optDay(P) {
  const X = optX, R = S.R, C = optRun(), H = C.res.hourly, d = R.days[OPT.day];
  const idx = []; R.rows.forEach((r, i) => { if (r.day === d.day) idx.push(i); });
  const WD = S.lang === "az" ? ["bazar", "bazar ertəsi", "çərşənbə axşamı", "çərşənbə", "cümə axşamı", "cümə", "şənbə"] : ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  $("[data-dayl]", P).textContent = `${d.day.slice(8, 10)}.${d.day.slice(5, 7)}.${d.day.slice(0, 4)} · ${WD[d.wd]} · ${nf(d.tMean, 1)} °C`;
  const act = idx.map((i) => R.rows[i].kwh), ks = ["A", "B", "C"].filter((k) => OPT.on[k]);
  const sav = idx.map((i) => ks.map((k) => H[k + "b"][i] - H[k + "o"][i]));
  const opt = act.map((v, j) => v - sav[j].reduce((a, x) => a + x, 0));
  const W = 520, Ht = 230, l = 40, b = 22, mx = Math.max(10, ...act) * 1.08;
  const x = (h) => l + (h / 23) * (W - l - 8), y = (v) => Ht - b - (v / mx) * (Ht - b - 10);
  // yığılmış qənaət zolaqları: faktiki xətdən aşağı
  let bands = "", top = act.slice();
  for (let q = 0; q < ks.length; q++) {
    const bot = top.map((v, j) => v - sav[j][q]);
    bands += `<path d="M${top.map((v, j) => `${x(j)},${y(v)}`).join("L")}L${bot.map((v, j) => `${x(j)},${y(v)}`).reverse().join("L")}Z" fill="${OPT_COL[ks[q]]}" opacity=".55"/>`;
    top = bot;
  }
  const line = (a, cls) => `<path d="M${a.map((v, j) => `${x(j)},${y(v)}`).join("L")}" class="${cls}"/>`;
  const ax = [0, 6, 12, 18, 23].map((h) => `<text x="${x(h)}" y="${Ht - 6}" text-anchor="middle" class="op-ax">${String(h).padStart(2, "0")}</text>`).join("") + [0, 0.5, 1].map((q) => `<line x1="${l}" x2="${W}" y1="${y(mx * q)}" y2="${y(mx * q)}" class="op-g"/><text x="${l - 5}" y="${y(mx * q) + 4}" text-anchor="end" class="op-ax">${nf(mx * q)}</text>`).join("");
  $("[data-dayc]", P).innerHTML = `<svg viewBox="0 0 ${W} ${Ht}" class="op-svg">${ax}${bands}${line(act, "op-act")}${line(opt, "op-opt")}</svg><div class="legend small"><span><i style="background:var(--ink)"></i>${X("Current (meter)", "İndiki (sayğac)")}</span><span><i style="background:var(--petrol2)"></i>${X("Optimized (simulation)", "Optimal (simulyasiya)")}</span>${ks.map((k) => `<span><i style="background:${OPT_COL[k]};opacity:.6"></i>${k}</span>`).join("")}</div>`;
  const daySave = sav.reduce((a, r) => a + r.reduce((x, y) => x + y, 0), 0), dayAct = act.reduce((a, v) => a + v, 0);
  $("[data-dayn]", P).innerHTML = `${X("This day", "Bu gün")}: ${nf(dayAct)} → ${nf(dayAct - daySave)} ${U().kwh} (−${nf(daySave)}, ${pct(daySave / Math.max(1, dayAct))}). ${X("D is not drawn per hour — see Day-by-day proof.", "D saat-saat çəkilmir — Gün-gün sübut bölməsinə baxın.")}`;
  // seçilən sistem: baza ↔ optimal güc + sürücü (temperatur / hava sərfi / adam sayı)
  const k = OPT.sys, B = idx.map((i) => H[k + "b"][i]), O = idx.map((i) => H[k + "o"][i]);
  const drv = k === "A" ? idx.map((i) => H.plrC[i]) : k === "B" ? idx.map((i) => H.flow[i]) : idx.map((i) => Math.min(1, R.rows[i].occ / C.res.Nd));
  const dl = { A: X("cooling load share (PLR)", "soyutma yükünün payı (PLR)"), B: X("airflow needed", "lazım olan hava sərfi"), C: X("people / staff", "adam sayı / ştat") }[k];
  const m2 = Math.max(1, ...B, ...O) * 1.1, y2 = (v) => Ht - b - (v / m2) * (Ht - b - 10), y3 = (v) => Ht - b - v * (Ht - b - 10);
  const ax2 = [0, 6, 12, 18, 23].map((h) => `<text x="${x(h)}" y="${Ht - 6}" text-anchor="middle" class="op-ax">${String(h).padStart(2, "0")}</text>`).join("") + [0, 0.5, 1].map((q) => `<line x1="${l}" x2="${W}" y1="${y2(m2 * q)}" y2="${y2(m2 * q)}" class="op-g"/><text x="${l - 5}" y="${y2(m2 * q) + 4}" text-anchor="end" class="op-ax">${nf(m2 * q)}</text>`).join("");
  const N = optNames();
  $("[data-sysl]", P).innerHTML = `<b style="color:${OPT_COL[k]}">${k}</b> ${N[k][0]} · kVt`;
  $("[data-sysc]", P).innerHTML = `<svg viewBox="0 0 ${W} ${Ht}" class="op-svg">${ax2}<path d="M${drv.map((v, j) => `${x(j)},${y3(v)}`).join("L")}" class="op-drv"/><path d="M${B.map((v, j) => `${x(j)},${y2(v)}`).join("L")}" class="op-act"/><path d="M${O.map((v, j) => `${x(j)},${y2(v)}`).join("L")}" style="fill:none;stroke:${OPT_COL[k]};stroke-width:2.4"/></svg><div class="legend small"><span><i style="background:var(--ink)"></i>${X("today", "bu gün")}</span><span><i style="background:${OPT_COL[k]}"></i>${X("optimized", "optimal")}</span><span><i class="op-dl"></i>${dl} (0–100%)</span></div>`;
}
/* ---------- 1. Metodika və fərziyyələr ---------- */
function pOptMethod(P) {
  const X = optX, C = optRun(), r = C.res, Pp = C.P, u = U(), A = C.area, R = S.R;
  const tr = (a, b, c = "") => `<tr><td>${a}</td><td class="num"><b>${b}</b></td><td class="muted small">${c}</td></tr>`;
  const tbl = (rows) => `<table class="t op-mt"><thead><tr><th>${X("Parameter", "Parametr")}</th><th>${X("Value", "Dəyər")}</th><th>${X("Source / why", "Mənbə / niyə")}</th></tr></thead><tbody>${rows.join("")}</tbody></table>`;
  const fx = (s) => `<div class="op-fx">${s}</div>`;
  const pc = (v) => nf(v * 100, 0) + "%";
  const W = r.window, win = `${String(W[0]).padStart(2, "0")}:00–${String(W[W.length - 1]).padStart(2, "0")}:59`;
  const sec = (k, title, body) => `<details class="card op-sec" ${k === "0" ? "open" : ""}><summary><b>${title}</b></summary><div class="op-sb">${body}</div></details>`;
  P.innerHTML = `<div class="card"><h3>${X("How the simulation works", "Simulyasiya necə işləyir")}</h3><div class="sub">${X(
    "The building has one main meter. There is no hourly sub-meter for each system, so each system's hourly load is modelled and calibrated so that its annual sum equals the sub-meter total from the equipment file. Then every hour of the year is computed twice: as the building runs today and with the measure. The difference is the saving.",
    "Binada bir əsas sayğac var. Hər sistemin saatlıq alt-sayğacı yoxdur, ona görə hər sistemin saatlıq yükü modelləşdirilir və illik cəmi avadanlıq faylındakı alt-sayğac rəqəminə bərabər olacaq şəkildə kalibrlənir. Sonra ilin hər saatı iki dəfə hesablanır: bina bu gün necə işləyirsə, bir də tədbir tətbiq olunmuş halda. Fərq qənaətdir.")}</div>
    <ol class="op-steps"><li>${X("Read the hour: outdoor temperature, people, work day.", "Saatı oxu: xarici temperatur, adam sayı, iş günü.")}</li><li>${X("Find the building's operating hours from the people count:", "Adam sayından binanın istismar saatlarını tap:")} <b>${win}</b> ${X("on work days", "iş günlərində")} (${nf(r.onHours)} ${X("h/yr", "saat/il")}).</li><li>${X("Compute each system's load share this hour (cooling, heating, ventilation, light).", "Bu saat hər sistemin yük payını hesabla (soyutma, isitmə, ventilyasiya, işıq).")}</li><li>${X("Power today and power with the measure — from published equipment curves.", "Bugünkü güc və tədbirlə güc — dərc olunmuş avadanlıq əyrilərindən.")}</li><li>${X("Sum over 8 760 hours → kWh → AZN and CO₂.", "8 760 saatı topla → kVt·saat → AZN və CO₂.")}</li></ol></div>
  ${sec("0", X("Common inputs (from the files)", "Ümumi girişlər (fayllardan)"), tbl([
    tr(X("Building area", "Binanın sahəsi"), nf(A) + " m²", X("dataset header", "datasetin başlığı")),
    tr(X("Staff (design people)", "Ştat (layihə adam sayı)"), nf(r.Nd), C.staff ? X("dataset header", "datasetin başlığı") : X("not in file: max people ÷ 0.8", "faylda yoxdur: maks. adam ÷ 0,8")),
    tr(X("Chiller/VRF group", "Çiller/VRF qrupu"), nf(r.groups.cool) + " " + u.kwh, X("equipment file", "avadanlıq faylı")),
    tr(X("AHU/VAV group", "AHU/VAV qrupu"), nf(r.groups.ahu) + " " + u.kwh, X("equipment file", "avadanlıq faylı")),
    tr(X("Lighting, lifts, IT group", "İşıq, lift, İT qrupu"), nf(r.groups.light) + " " + u.kwh, X("equipment file", "avadanlıq faylı")),
    tr(X("Operating hours", "İstismar saatları"), `${win} · ${nf(r.onHours)} ${X("h", "saat")}`, X("hours when the average work-day people count is ≥ 10% of its peak", "iş günü orta adam sayının zirvənin ≥ 10%-i olduğu saatlar")),
    tr(X("Design outdoor temperature", "Layihə xarici temperaturu"), nf(r.Tdes, 1) + " °C", X("99.5th percentile of operating hours", "istismar saatlarının 99,5-ci faizi")),
    tr(X("Tariff", "Tarif"), nf(Pp.tariff * 100, 1) + " " + X("qəpik/kWh", "qəpik/kVt·saat"), X("Tariff Council 29.12.2024, non-household “other”, VAT incl. — Settings", "Tarif Şurası 29.12.2024, qeyri-əhali “digər”, ƏDV daxil — Ayarlar")),
    tr(X("Grid CO₂ factor", "Şəbəkənin CO₂ əmsalı"), nf(Pp.co2, 2) + " kg/kWh", X("Settings", "Ayarlar")),
  ]))}
  ${sec("A", `A · ${optNames().A[0]} — ${nf(r.measures.A.save)} ${u.kwh}`, `
    <p>${X("Today the chilled-water pumps run at full speed whenever the chillers run, whatever the load. With a VFD the speed follows the cooling load; power falls roughly with the square of speed.", "Bu gün soyuq su nasosları çiller işlədikcə yükdən asılı olmayaraq tam sürətlə fırlanır. VFD ilə sürət soyutma yükünə bağlanır; güc təxminən sürətin kvadratı ilə düşür.")}</p>
    ${fx(`PLR = (T − ${nf(Pp.T0, 0)} °C) ÷ (${nf(r.Tdes, 1)} − ${nf(Pp.T0, 0)})`)}${fx(`P<sub>${X("today", "bu gün")}</sub> = ${nf(r.kwP, 1)} kVt · P<sub>VFD</sub> = ${nf(r.kwP, 1)} × max(${nf(Pp.pumpMin, 2)}; PLR)<sup>${nf(Pp.pumpExp, 1)}</sup> ÷ ${nf(Pp.vfdEff, 2)}`)}
    ${tbl([
      tr(X("Pump share of chiller group", "Nasosların çiller qrupunda payı"), pc(Pp.pumpShare), X("LBNL best practice: pumps were 18% of chiller-plant power; ACEEE 2015: up to 25%. Conservative 15%.", "LBNL: nasoslar çiller sisteminin gücünün 18%-i; ACEEE 2015: 25%-ə qədər. Konservativ 15%.")),
      tr(X("Pump power today", "Nasosun bugünkü gücü"), nf(r.kwP, 1) + " kVt", `${pc(Pp.pumpShare)} × ${nf(r.groups.cool)} ÷ ${nf(r.plantHours)} ${X("chiller hours", "çiller saatı")}`),
      tr(X("Cooling balance temperature", "Soyutma balans temperaturu"), nf(Pp.T0, 0) + " °C", X("internal gains of an office (people, light, IT) start cooling at mild weather", "ofisin daxili istiliyi (adam, işıq, İT) mülayim havada soyutma tələb edir")),
      tr(X("Minimum speed", "Minimal sürət"), pc(Pp.pumpMin), X("minimum evaporator flow of the chiller", "çiller buxarlandırıcısının minimal axını")),
      tr(X("Power exponent", "Güc üstü"), nf(Pp.pumpExp, 1), X("affinity law gives 3; 2 because of the pressure set-point (conservative)", "affinitet qanunu 3 verir; təzyiq nəzarəti üçün 2 (konservativ)")),
      tr(X("VFD efficiency", "VFD-nin FİƏ"), pc(Pp.vfdEff), X("drive losses", "çeviricinin itkisi")),
      tr(X("Result", "Nəticə"), `${nf(r.measures.A.base)} → ${nf(r.measures.A.opt)} ${u.kwh}`, `−${pc(r.measures.A.pct)}`),
    ])}`)}
  ${sec("B", `B · ${optNames().B[0]} — ${nf(r.measures.B.save)} ${u.kwh}`, `
    <p>${X("Each hour the AHU needs only as much air as the largest of three demands: cooling, heating, or fresh air for the people inside (ASHRAE 62.1). Today the fans throttle with dampers; with a VFD the motor slows down. DCV also brings in less outdoor air when fewer people are in, so the chiller cools less hot air.", "Hər saat AHU-ya üç tələbin ən böyüyü qədər hava lazımdır: soyutma, isitmə və ya içəridəki adamlar üçün təmiz hava (ASHRAE 62.1). Bu gün ventilyator damperlə boğulur; VFD ilə mühərrik yavaşıyır. DCV adam az olanda xaricdən daha az hava alır, ona görə çiller daha az isti hava soyudur.")}</p>
    ${fx(`s = max(${nf(Pp.fanMin, 2)}; PLR<sub>${X("cool", "soyutma")}</sub>; PLR<sub>${X("heat", "isitmə")}</sub>; V<sub>${X("fresh", "təmiz")}</sub> ÷ V<sub>${X("supply", "təchizat")}</sub>)`)}
    ${fx(`V<sub>${X("fresh", "təmiz")}</sub> = ${nf(Pp.Rp, 1)} × ${X("people", "adam")} + ${nf(Pp.Ra, 1)} × ${nf(A)} m² (L/s)`)}
    ${fx(`P<sub>${X("today", "bu gün")}</sub> = ${nf(r.kwF, 1)} × ${Pp.fanBase === "cav" ? "1" : "(0,371 + 0,973·s − 0,342·s²)"} · P<sub>VFD</sub> = ${nf(r.kwF, 1)} × (0,0013 + 0,147·s + 0,9506·s² − 0,0998·s³) ÷ ${nf(Pp.vfdEff, 2)}`)}
    ${fx(`DCV: ΔP = 1,2 × 1,006 × ΔV × (T − ${nf(Pp.Tsp, 0)} °C) ÷ COP ${nf(Pp.cop, 1)}`)}
    ${tbl([
      tr(X("Fan design power", "Ventilyatorun layihə gücü"), `${nf(r.kwF, 1)} kVt · ${nf((r.kwF * 1000) / A, 1)} W/m²`, X("calibrated to the AHU/VAV annual total", "AHU/VAV illik cəminə kalibrlənib")),
      tr(X("Fans today", "Ventilyator bu gün"), Pp.fanBase === "cav" ? X("constant volume", "sabit həcm") : X("VAV, dampers, no VFD", "VAV, damper, VFD-siz"), X("curve: EnergyPlus Fan:VariableVolume, discharge dampers", "əyri: EnergyPlus Fan:VariableVolume, çıxış damperi")),
      tr(X("With VFD", "VFD ilə"), X("variable speed", "dəyişən sürət"), X("curve: ASHRAE 90.1 Appendix G, Table G3.1.3.15", "əyri: ASHRAE 90.1 Appendix G, Cədvəl G3.1.3.15")),
      tr(X("Minimum airflow", "Minimal hava sərfi"), pc(Pp.fanMin), X("VAV boxes and fan stability", "VAV qutuları və ventilyatorun dayanıqlığı")),
      tr(X("Fresh air rates", "Təmiz hava normaları"), `${nf(Pp.Rp, 1)} L/s·${X("person", "nəfər")} + ${nf(Pp.Ra, 1)} L/s·m²`, X("ASHRAE 62.1, office space", "ASHRAE 62.1, ofis sahəsi")),
      tr(X("Design fresh air / supply", "Layihə təmiz hava / təchizat"), `${nf(r.OAd)} / ${nf(r.Vsup)} L/s`, `${X("fresh-air share", "təmiz havanın payı")} ${pc(Pp.oaFrac)}`),
      tr(X("Average airflow with VFD", "VFD ilə orta hava sərfi"), pc(r.meanFlow), X("of design, in operating hours", "layihədən, istismar saatlarında")),
      tr(X("Fan part / DCV part", "Ventilyator hissəsi / DCV hissəsi"), `${nf(r.fanPart)} / ${nf(r.dcvPart)} ${u.kwh}`, X("DCV counts only sensible cooling; latent and heating gas are left out (conservative)", "DCV-də yalnız hiss olunan soyutma sayılır; gizli istilik və isitmə qazı sayılmır (konservativ)")),
      tr(X("Result", "Nəticə"), `${nf(r.measures.B.base)} → ${nf(r.measures.B.opt)} ${u.kwh}`, `−${pc(r.measures.B.pct)}`),
    ])}`)}
  ${sec("C", `C · ${optNames().C[0]} — ${nf(r.measures.C.save)} ${u.kwh}`, `
    <p>${X("A room's lights stay on only while someone is in it. If p is the share of staff present and k is people per room, the chance a room is empty is (1 − p)<sup>k</sup>. Corridors and emergency light always stay on.", "Otağın işığı yalnız içəridə kimsə olanda yanır. p — ştatın binada olan payı, k — otağa düşən adam sayıdırsa, otağın boş olma ehtimalı (1 − p)<sup>k</sup>-dır. Dəhliz və təxliyə işığı həmişə yanır.")}</p>
    ${fx(`${X("lit share", "yanan pay")} = ${nf(Pp.always, 2)} + ${nf(1 - Pp.always, 2)} × (1 − (1 − p)<sup>k</sup>) · k = ${nf(r.Nd)} ÷ ${nf(Pp.rooms)} = ${nf(r.Nd / Pp.rooms, 2)}`)}
    ${tbl([
      tr(X("Lighting share of its group", "İşığın öz qrupunda payı"), pc(Pp.lightFrac), X("assumption: the group also holds lifts and IT", "fərziyyə: qrupda lift və İT də var")),
      tr(X("Lighting power", "İşığın gücü"), `${nf(r.kwL, 1)} kVt · ${nf((r.kwL * 1000) / A, 1)} W/m²`, X("calibrated: full on in operating hours, always-on part outside", "kalibrlənib: istismar saatlarında tam, qalan vaxt həmişə yanan hissə")),
      tr(X("Rooms", "Otaqlar"), nf(Pp.rooms), X("organisers: 12 floors × 55 rooms", "təşkilatçılar: 12 mərtəbə × 55 otaq")),
      tr(X("Result", "Nəticə"), `${nf(r.measures.C.base)} → ${nf(r.measures.C.opt)} ${u.kwh}`, `−${pc(r.measures.C.pct)}`),
      tr(X("Cross-check", "Yoxlama"), "24%", X("LBNL meta-analysis (Williams et al. 2012): average occupancy-sensor saving. Ours is lower because ~78% of staff are in at peak — savings come in mornings, evenings and lunch.", "LBNL meta-analizi (Williams və b., 2012): mövcudluq sensorlarının orta qənaəti. Bizdə azdır, çünki zirvədə ştatın ~78%-i binadadır — qənaət səhər, axşam və nahar saatlarındadır.")),
    ])}`)}
  ${sec("D", `D · ${optNames().D[0]} — ${nf(R.waste)} ${u.kwh}`, `<p>${X("This is not a simulation. It is the waste Vatora measured against the energy twin (same conditions → same energy). The dashboard stops it from repeating: each receipt becomes a work order, and if the load drifts again the alarm returns within days.", "Bu simulyasiya deyil. Vatora-nın enerji əkizinə qarşı ölçdüyü israfdır (eyni şərait → eyni enerji). Panel onun təkrarlanmasının qarşısını alır: hər qəbz iş tapşırığına çevrilir, yük yenidən sürüşsə siqnal bir neçə günə qayıdır.")}</p>`)}
  ${sec("L", X("What the simulation does not know", "Simulyasiyanın bilmədikləri"), `<ul class="op-ul">
    <li>${X("Hourly sub-meters per system — the hourly split is a model, only the annual sums are measured.", "Hər sistemin saatlıq alt-sayğacı — saatlıq bölgü modeldir, yalnız illik cəmlər ölçülüb.")}</li>
    <li>${X("Whether the BMS exists and what the equipment nameplates say — pump and fan power are calibrated, not read from nameplates.", "BMS-in olub-olmadığı və avadanlıq pasportları — nasos və ventilyator gücü kalibrlənib, pasportdan oxunmayıb.")}</li>
    <li>${X("Humidity — DCV latent savings are not counted, so B is a lower bound in a humid Baku summer.", "Rütubət — DCV-nin gizli istilik qənaəti sayılmır, ona görə rütubətli Bakı yayında B aşağı sərhəddir.")}</li>
    <li>${X("Costs and payback — they need supplier quotes; savings in AZN are ready for that comparison.", "Xərc və geri ödəmə — təchizatçı qiymətləri lazımdır; AZN qənaəti bu müqayisəyə hazırdır.")}</li>
    <li>${X("Checks: Python and the browser give the same numbers to the kWh (tests/optimize/parity.py).", "Yoxlama: Python və brauzer eyni rəqəmi verir (tests/optimize/parity.py).")}</li></ul>`)}`;
}
/* ---------- 2. Təkrarlanmanın qarşısı ---------- */
function pOptPrevent(P) {
  const X = optX, R = S.R, u = U();
  const steps = [
    [X("Measure", "Ölç"), X("Main meter every hour + people + outdoor temperature.", "Əsas sayğac hər saat + adam sayı + xarici temperatur.")],
    [X("Compare", "Müqayisə et"), X("Energy twin: same conditions → same energy.", "Enerji əkizi: eyni şərait → eyni enerji.")],
    [X("Alarm", "Siqnal"), X("CUSUM collects small excesses; a waste is flagged in days, not at the year-end bill.", "CUSUM kiçik artıqlıqları yığır; israf il sonunda hesabda yox, bir neçə günə görünür.")],
    [X("Work order", "İş tapşırığı"), X("Who, where, the likely cause, what to check, saving if fixed.", "Kimə, harada, ehtimallı səbəb, nəyi yoxlamalı, düzəlsə qənaət.")],
    [X("Automate", "Avtomatlaşdır"), X("The fix becomes a rule: VFD set-points, CO₂, sensors, schedule, Vatora Node.", "Həll qaydaya çevrilir: VFD tənzimləri, CO₂, sensorlar, qrafik, Vatora Düyünü.")],
    [X("Verify", "Təsdiqlə"), X("After the fix the optimized mode becomes the new twin. If a VFD is left in “hand” at 100%, the saving disappears and Vatora raises a receipt.", "Düzəlişdən sonra optimal rejim yeni əkiz olur. VFD “əl” rejimində 100%-də qalarsa, qənaət itir və Vatora qəbz açır.")],
  ];
  const MX = [
    [X("Chiller / VRF + pumps", "Çiller / VRF + nasoslar"), "—", X("cooling load from outdoor T → pump speed; season lock", "xarici T-dən soyutma yükü → nasos sürəti; mövsüm kilidi"), X("plant off outside operating hours", "istismar saatlarından kənar söndür")],
    [X("AHU / VAV fans", "AHU / VAV ventilyatorlar"), X("CO₂ / people → fresh air (DCV)", "CO₂ / adam sayı → təmiz hava (DCV)"), X("cooling/heating load → airflow", "soyutma/isitmə yükü → hava sərfi"), X("start 1 h before arrival, stop after the last person", "gəlişdən 1 saat əvvəl start, son adam çıxanda stop")],
    [X("Lighting", "İşıqlandırma"), X("occupancy sensor per room", "hər otaqda mövcudluq sensoru"), "—", X("off outside the schedule, corridors only", "qrafikdən kənar yalnız dəhliz")],
    [X("Sockets, heaters", "Rozetkalar, qızdırıcılar"), X("Vatora Node: on only when people are in", "Vatora Düyünü: adam olanda yanır"), X("heater off above the season limit", "mövsüm həddindən yuxarı qızdırıcı sönür"), X("whitelist on non-work days", "qeyri-iş günü ağ siyahı")],
  ];
  const FIX = {
    chiller: ["A", X("VFD + chiller efficiency watched against the twin", "VFD + çiller səmərəliliyi əkizə qarşı izlənir")], hvac: ["A", X("VFD + plant efficiency watched against the twin", "VFD + sistem səmərəliliyi əkizə qarşı izlənir")],
    ahu: ["B", X("DCV ties airflow to people", "DCV hava sərfini adam sayına bağlayır")], clash: ["B", X("season lock by outdoor T", "xarici T-yə görə mövsüm kilidi")],
    night: ["B·C", X("schedule + people start/stop", "qrafik + adam sayı ilə start/stop")], evening: ["B·C", X("stop after the last person, sensors", "son adamdan sonra stop, sensorlar")], early: ["B", X("optimal start, 1 h before arrival", "optimal start, gəlişdən 1 saat əvvəl")],
    nonwork: ["B·C", X("work calendar in the BMS, duty zone", "iş təqvimi BMS-də, növbətçi zona")], heaters: ["Node", X("whitelist + season limit", "ağ siyahı + mövsüm həddi")], base: ["Node", X("whitelist", "ağ siyahı")], allday: ["Node", X("24 h load: whitelist and server room check", "24 saat yük: ağ siyahı və server otağı yoxlaması")],
  };
  const rec = R.findings.map((f) => { const m = FIX[f.type] || ["D", X("Vatora alarm + work order", "Vatora siqnalı + iş tapşırığı")]; return `<tr><td><b>${f.id}</b></td><td>${L().T && L().T[f.type] ? L().T[f.type].t : f.type}</td><td class="num">${nf(f.excess)}</td><td><b>${m[0]}</b></td><td class="small">${m[1]}</td></tr>`; }).join("");
  P.innerHTML = `<div class="card"><h3>${X("From finding waste to preventing it", "İsrafı tapmaqdan qarşısını almağa")}</h3><div class="sub">${X("A one-off fix wears off: someone puts a VFD in “hand”, a schedule is overwritten, a heater comes back. Vatora closes the loop so the same waste cannot return unnoticed.", "Birdəfəlik düzəliş zamanla itir: kimsə VFD-ni “əl” rejiminə keçirir, qrafik silinir, qızdırıcı qayıdır. Vatora dövrəni bağlayır ki, eyni israf xəbərsiz qayıtmasın.")}</div>
    <div class="op-loop">${steps.map((s, i) => `<div class="op-ls"><span class="op-ln">${i + 1}</span><b>${s[0]}</b><div class="small">${s[1]}</div></div>`).join("")}</div></div>
    <div class="card" style="margin-top:16px"><h3>${X("Control rules: people × outdoor temperature × schedule", "İdarəetmə qaydaları: adam sayı × xarici temperatur × iş qrafiki")}</h3>
      <table class="t op-mt"><thead><tr><th>${X("System", "Sistem")}</th><th>${X("People", "Adam sayı")}</th><th>${X("Outdoor temperature", "Xarici temperatur")}</th><th>${X("Schedule", "İş qrafiki")}</th></tr></thead><tbody>${MX.map((r) => `<tr>${r.map((c, i) => (i ? `<td class="small">${c}</td>` : `<td><b>${c}</b></td>`)).join("")}</tr>`).join("")}</tbody></table>
      <div class="small muted" style="margin-top:8px">${X("The BMS and its installation options are unknown, so these rules are proven in the simulation first (Simulator tab) and then written to the BMS or the Vatora Node.", "BMS və quraşdırma imkanları məlum deyil, ona görə bu qaydalar əvvəlcə simulyasiyada sübut olunur (Simulyator), sonra BMS-ə və ya Vatora Düyününə yazılır.")}</div></div>
    <div class="card" style="margin-top:16px"><h3>${X("Which mechanism stops each found waste from repeating", "Tapılan hər israfın təkrarını hansı mexanizm dayandırır")}</h3>
      <table class="t op-mt"><thead><tr><th>${X("Receipt", "Qəbz")}</th><th>${X("Type", "Növ")}</th><th>${u.kwh}</th><th>${X("Measure", "Tədbir")}</th><th>${X("How", "Necə")}</th></tr></thead><tbody>${rec}</tbody></table></div>`;
}
