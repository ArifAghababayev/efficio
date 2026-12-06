/* ===================== İsraf necə tapıldı → Kumbara: hər qəbz gün-gün, addım-addım =====================
   Hesablama engine/js/ledger.js-dədir (DOM-suz, test: tests/ledger/test_ledger.js). Bu fayl yalnız göstərir. */
const BANK = { id: null, i: null, timer: null };
function pBank(P) {
  const X = (en, az) => (S.lang === "az" ? az : en), t = L(), R = S.R, tf = S.cfg.tariff || 0.125;
  if (BANK.timer) { clearInterval(BANK.timer); BANK.timer = null; }
  const F = R.findings; if (!F.length) { P.innerHTML = `<div class="card"><div class="sub">${X("No receipts.", "Qəbz yoxdur.")}</div></div>`; return; }
  if (!F.some((f) => f.id === BANK.id)) { BANK.id = F[0].id; BANK.i = null; }
  const f = F.find((x) => x.id === BANK.id), LG = Ledger.build(R, f), D = LG.days;
  const PN = { work: X("work hours", "iş saatları"), night: X("night", "gecə"), early: X("early morning", "səhər tezdən"), evening: X("evening", "axşam"), nonwork: X("non-work day", "qeyri-iş günü"), all: X("all day", "bütün gün") };
  const WD = S.lang === "az" ? ["bazar", "bazar ertəsi", "çərşənbə axşamı", "çərşənbə", "cümə axşamı", "cümə", "şənbə"] : ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const fmtD = (d) => d.slice(8, 10) + "." + d.slice(5, 7) + "." + d.slice(0, 4), kw = (v, d = 0) => nf(v, d);
  const ST = { build: [X("evidence building up", "sübut yığılır"), "#C08A00"], alarm: [X("threshold crossed — period opens", "hədd keçildi — dövr açılır"), "#D2452E"], in: [X("waste day", "israf günü"), "#D2452E"],
    quiet: [X("normal day inside the period", "dövrün içində normal gün"), "#8A96A1"], trim: [X("trimmed edge — not counted", "kəsilən kənar — sayılmır"), "#8A96A1"], before: [X("before the period", "dövrdən əvvəl"), "#B9C2C8"], after: [X("after the period", "dövrdən sonra"), "#B9C2C8"] };
  const C = LG.cusum, hrs = (l) => { if (!l.length) return "—"; const s = [...new Set(l)].sort((a, b) => a - b); return s.length > 2 ? `${String(s[0]).padStart(2, "0")}:00–${String(s[s.length - 1]).padStart(2, "0")}:59` : s.map((h) => String(h).padStart(2, "0") + ":00").join(", "); };
  const chk = LG.checks.filter((c) => c.okShare !== undefined), ok = (b) => `<b style="color:${b ? "var(--ok)" : "var(--waste)"}">${b ? "✓" : "✗"}</b>`;
  /* ---------- bir günün addımları ---------- */
  const dayCard = (j) => {
    const d = D[j]; if (!d) return "";
    const tw = d.peak !== null && R.twinDetail ? R.twinDetail(d.peak) : null, st = ST[d.status];
    const step = (n, title, body) => `<div class="bk-st"><span class="bk-n">${n}</span><div><b>${title}</b><div>${body}</div></div></div>`;
    return `<div class="bk-day"><div class="bk-dh"><b>${fmtD(d.day)}</b> <span class="muted">${WD[d.wd]} · ${X("day", "gün")} ${j + 1} / ${D.length}</span><span class="bk-tag" style="background:${st[1]}">${st[0]}</span></div>
      ${step("④", X("Part of the day", "Günün hissəsi"), d.hours ? `${PN[f.part] || f.part} · ${hrs(d.hoursList)} · <b>${d.hours}</b> ${X("hours of this receipt", "saat bu qəbzə aiddir")}` : X("no hours of this receipt on this day", "bu gün qəbzə aid saat yoxdur"))}
      ${step("⑤", X("Conditions", "Şərait"), d.tday === null ? "—" : `${X("outdoor", "xarici")} ${kw(d.tday, 1)} °C · ${X("max occupancy", "ən çox adam")} ${kw(d.occ)} · ${d.work ? X("work day", "iş günü") : X("non-work day", "qeyri-iş günü")}`)}
      ${tw ? step("⑥", X("Twin hours", "Əkiz saatlar"), `${X("most wasteful hour", "ən israflı saat")} ${String(tw.h).padStart(2, "0")}:00 → <b>${tw.n}</b> ${X("twin hours", "əkiz saat")} (±${kw(tw.w, 2)} °C, ${X("same occupancy and hour", "eyni doluluq və saat")}); ${X("their median", "onların medianı")} ${kw(tw.median, 1)} ${U().kwh}${tw.corrected ? ` · ${X("temperature-corrected", "temperatura görə düzəldilib")}` : ""}`) : ""}
      ${d.hours ? step("⑦", X("Norm", "Norma"), `Σ ${X("over", "")} ${d.hours} ${X("hours", "saat üzrə")} = <b>${kw(d.norm)}</b> ${U().kwh}`) : ""}
      ${d.hours ? step("⑧", X("Difference", "Fərq"), `${X("actual", "faktiki")} ${kw(d.act)} − ${X("norm", "norma")} ${kw(d.norm)} = <b style="color:${d.coin >= 0 ? "var(--waste)" : "var(--ok)"}">${d.coin >= 0 ? "+" : ""}${kw(d.coin)}</b> ${U().kwh} (${X("per hour", "saatda")} ${d.coin >= 0 ? "+" : ""}${kw(d.coin / d.hours, 1)} kVt)`) : ""}
      ${C ? step("⑨", "σ", `${X("normal daily noise of this part of the day", "bu gün hissəsinin normal gündəlik tərəddüdü")}: σ = ${kw(C.sigma, 1)} kVt · k = ${kw(C.k, 1)} · h = 3σ + k = ${kw(C.h, 1)}`) : ""}
      ${C && d.S !== null ? step("⑩", "CUSUM", `${X("daily mean difference", "günün orta fərqi")} ${kw(d.x, 1)} kVt → S = max(0, S + ${kw(d.x, 1)} − ${kw(C.k, 1)}) = <b>${kw(d.S, 1)}</b> ${d.S > C.h ? `> h ${kw(C.h, 1)} ✓` : `≤ h ${kw(C.h, 1)}`}<div class="bk-bar"><i style="width:${Math.min(100, (100 * d.S) / Math.max(1e-9, 1.5 * C.h))}%"></i><em style="left:${100 / 1.5}%"></em></div>`) : ""}
      ${d.hours ? step("⑪", X("Clean and repeat", "Təmizləyib təkrarlamaq"), X("this day is marked wasteful, so it is excluded from the twin pool of every other day (the norm is not learned from waste).", "bu gün israflı sayıldığı üçün başqa günlərin əkiz hovuzundan çıxarılır (norma israfdan öyrənilmir).")) : ""}
      ${step("⑬", X("Merge and trim", "Birləşdirmək və kəsmək"), d.status === "trim" ? X("an edge day whose increase is below half of the period's typical increase — cut off so that the start and end dates are exact.", "artımı dövrün tipik artımının yarısından az olan kənar gün — başlanğıc və son tarix dəqiq olsun deyə kəsilir.") : d.hours ? X("inside the period", "dövrün içindədir") : d.status === "build" ? X("not yet proven — the sum has not crossed the threshold", "hələ sübut olunmayıb — cəm həddi keçməyib") : X("outside the period", "dövrdən kənardadır"))}
      ${step("⑭", X("Coin into the jar", "Kumbaraya qəpik"), `<b style="font-size:16px;color:${d.coin >= 0 ? "var(--waste)" : "var(--ok)"}">${d.coin >= 0 ? "+" : "−"}${kw(Math.abs(d.coin), 2)}</b> ${U().kwh} → ${X("in the jar", "kumbarada")} <b>${kw(d.total, 2)}</b> / ${kw(LG.excess, 2)}`)}
    </div>`;
  };
  /* ---------- kumbara ---------- */
  const jar = (total) => {
    const fr = Math.max(0, Math.min(1, total / Math.max(1e-9, LG.excess))), H = 190, y = 40 + (1 - fr) * H;
    return `<svg viewBox="0 0 200 260" class="bk-jar"><defs><clipPath id="bkc"><path d="M40 40 h120 v170 q0 30 -30 30 h-60 q-30 0 -30 -30z"/></clipPath></defs>
      <rect x="70" y="18" width="60" height="14" rx="4" class="bk-lid"/><rect x="90" y="22" width="20" height="4" rx="2" fill="#fff"/>
      <g clip-path="url(#bkc)"><rect x="40" y="${y}" width="120" height="${260 - y}" class="bk-fill"/>${Array.from({ length: Math.round(fr * 14) }, (_, k) => `<ellipse cx="${60 + ((k * 37) % 80)}" cy="${236 - (k * 13) % (H - 10)}" rx="9" ry="3.5" class="bk-coin"/>`).join("")}</g>
      <path d="M40 40 h120 v170 q0 30 -30 30 h-60 q-30 0 -30 -30z" class="bk-glass"/>
      <text x="100" y="${Math.max(62, y - 8)}" text-anchor="middle" class="bk-pct">${Math.round(fr * 100)}%</text></svg>`;
  };
  const ix = BANK.i === null ? D.length - 1 : Math.min(BANK.i, D.length - 1);
  const rowsT = D.map((d, j) => `<tr class="bk-r ${d.hours ? "" : "dim"}${j === ix ? " cur" : ""}" data-j="${j}"><td>${fmtD(d.day)}</td><td><span class="bk-dot" style="background:${ST[d.status][1]}"></span>${ST[d.status][0]}</td><td>${d.hours || ""}</td><td>${d.tday === null ? "" : kw(d.tday, 1)}</td><td>${d.hours ? kw(d.act) : ""}</td><td>${d.hours ? kw(d.norm) : ""}</td><td>${d.S === null ? "" : kw(d.S, 1)}</td><td class="${d.coin < 0 ? "neg" : ""}">${d.hours ? (d.coin >= 0 ? "+" : "") + kw(d.coin, 2) : ""}</td><td><b>${kw(d.total, 2)}</b></td></tr>`).join("");
  P.innerHTML = `
  <div class="card"><h3>${X("The jar: how every receipt fills up, day by day", "Kumbara: hər qəbz gün-gün necə dolur")}</h3>
    <div class="sub">${X("Pick a receipt. Every day of its period goes through the same steps of the rule; the day's difference (actual − norm over the receipt's hours) is the coin that drops into the jar. When the last day is counted, the jar equals the receipt — to the hundredth of a kWh.", "Qəbzi seçin. Dövrün hər günü qaydanın eyni addımlarından keçir; günün fərqi (qəbzin saatları üzrə faktiki − norma) kumbaraya düşən qəpikdir. Son gün sayılanda kumbara qəbzə bərabər olur — kVt·saatın yüzdə birinə qədər.")}</div>
    <div class="bk-chips">${F.map((x) => `<button class="bk-chip${x.id === f.id ? " on" : ""}" data-id="${x.id}"><b>${x.id}</b> ${PN[x.part] || x.part} · ${kw(x.excess)}</button>`).join("")}</div></div>
  <div class="grid bk-main" style="margin-top:16px">
    <div class="card bk-left">${jar(D[ix] ? D[ix].total : 0)}
      <div class="bk-sum"><div class="tiny">${X("In the jar", "Kumbarada")}</div><div class="disp num" id="bktot">${kw(D[ix] ? D[ix].total : 0, 2)}</div><div class="small muted">${X("receipt", "qəbz")} ${f.id}: ${kw(LG.excess, 2)} ${U().kwh} ≈ ${kw(LG.excess * tf)} AZN</div></div>
      <div class="bk-ctl"><button class="btn" id="bkprev">◀</button><button class="btn volt" id="bkplay">▶ ${X("Play", "Oynat")}</button><button class="btn" id="bkpause" disabled title="${X("Pause — like the campaign: switch off", "Kampaniyanın adı ilə: söndür və qazan")}">⏸ ${X("Switch off", "Söndür")}</button><button class="btn" id="bknext">▶|</button><button class="btn" id="bkstart">⟲</button></div>
      <div class="bk-proof ${Math.abs(LG.diff) < 0.005 ? "ok" : "bad"}">${X("Σ coins", "Σ qəpiklər")} = ${kw(LG.coins, 2)} · ${X("receipt", "qəbz")} = ${kw(LG.excess, 2)} · ${X("difference", "fərq")} = ${kw(Math.abs(LG.diff), 2)} ${Math.abs(LG.diff) < 0.005 ? "✓" : "✗"}</div>
      <div class="bk-per"><div class="tiny">${X("Period-level steps", "Dövr səviyyəsində addımlar")}</div>
        <div>⑫ ${X("Acceptance tests", "Qəbul şərtləri")}: ${chk.length ? chk.slice(0, 3).map((c) => `${fmtD(c.start)}–${fmtD(c.end)}: ${X("share", "pay")} ${ok(c.okShare)} · ≥8% ${ok(c.okRel)} · ≥2σ ${ok(c.okSigma)}`).join("<br>") : "—"}</div>
        ${LG.trim ? `<div>⑬ ${X("Trimmed", "Kəsildi")}: ${LG.trim.removedStart.length + LG.trim.removedEnd.length} ${X("edge day(s)", "kənar gün")} (${X("cut-off", "hədd")} ${kw(LG.trim.cut * 100)}% ${X("of the norm", "norma")})</div>` : ""}
        ${LG.recurring ? `<div>⑬ ${X("Recurring all year", "İl boyu təkrarlanan")}</div>` : ""}
        ${LG.components ? `<div>⑬ ${X("All-day receipt made of", "Bütün gün qəbzi bunlardan ibarətdir")}: ${LG.components.map((c) => `${PN[c.part]} ${kw(c.excess)}`).join(" + ")}</div>` : ""}
        ${LG.iters ? `<div>⑪ ${X("Self-cleaning iterations", "Təmizləmə dövrləri")}: ${LG.iters.map((v) => kw(v)).join(" → ")} ${U().kwh}</div>` : ""}</div></div>
    <div class="card" id="bkday">${dayCard(ix)}</div>
  </div>
  <div class="card" style="margin-top:16px"><h3>${X("Every day of the period", "Dövrün bütün günləri")}</h3>
    <div class="bk-tw"><table class="bk-t"><tr><th>${X("Date", "Tarix")}</th><th>${X("Status", "Vəziyyət")}</th><th>${X("Hours", "Saat")}</th><th>°C</th><th>${X("Actual", "Faktiki")}</th><th>${X("Norm", "Norma")}</th><th>CUSUM S</th><th>${X("Coin", "Qəpik")}</th><th>${X("Jar", "Kumbara")}</th></tr>${rowsT}
    <tr class="bk-tot"><td colspan="7">${X("Total = receipt", "Cəm = qəbz")} ${f.id}</td><td>${kw(LG.coins, 2)}</td><td>${kw(LG.excess, 2)} ${Math.abs(LG.diff) < 0.005 ? "✓" : "✗"}</td></tr></table></div></div>`;
  /* ---------- hadisələr ---------- */
  const go = (j) => { BANK.i = Math.max(0, Math.min(D.length - 1, j)); const L0 = P.querySelector(".bk-left svg"); if (L0) L0.outerHTML = jar(D[BANK.i].total);
    $("#bkday").innerHTML = dayCard(BANK.i); $("#bktot").textContent = kw(D[BANK.i].total, 2);
    P.querySelectorAll(".bk-r").forEach((r) => r.classList.toggle("cur", +r.dataset.j === BANK.i)); const cur = P.querySelector(".bk-r.cur"), box = P.querySelector(".bk-tw");
    // səhifə yerindən tərpənmir: yalnız cədvəlin öz qutusu daxilində sürüşdürülür
    if (cur && box && BANK.timer) { const top = cur.offsetTop - box.clientHeight / 2; box.scrollTop = Math.max(0, top); } };
  P.querySelectorAll(".bk-chip").forEach((b) => (b.onclick = () => { BANK.id = b.dataset.id; BANK.i = null; pBank(P); }));
  P.querySelectorAll(".bk-r").forEach((r) => (r.onclick = () => { stop(); go(+r.dataset.j); }));
  $("#bkprev").onclick = () => go((BANK.i === null ? D.length - 1 : BANK.i) - 1);
  $("#bknext").onclick = () => go((BANK.i === null ? D.length - 1 : BANK.i) + 1);
  $("#bkstart").onclick = () => { stop(); go(0); };
  const stop = () => { if (BANK.timer) { clearInterval(BANK.timer); BANK.timer = null; } const pb = $("#bkpause"), pl = $("#bkplay"); if (pb) pb.disabled = true; if (pl) pl.disabled = false; };
  $("#bkpause").onclick = stop;
  $("#bkplay").onclick = () => {
    if (BANK.timer) return;
    $("#bkpause").disabled = false; $("#bkplay").disabled = true;
    let j = BANK.i === null || BANK.i >= D.length - 1 ? 0 : BANK.i; go(j);
    BANK.timer = setInterval(() => { if (!document.body.contains(P) || S.page !== "flow") { stop(); return; } j++; if (j >= D.length) { stop(); return; } go(j); }, D.length > 60 ? 350 : 900);
  };
}
