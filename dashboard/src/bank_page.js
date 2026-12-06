/* ===================== İsraf necə tapıldı → Gün-gün sübut: hər qəbz gün-gün, addım-addım =====================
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
  /* ---------- düstur kartları: ⓘ basılanda açılır, hər komponent dairədə, öz dəyəri ilə ---------- */
  const info = (k) => `<button class="fx-i" data-fx="${k}" title="${X("What does this formula mean?", "Bu düstur nə deməkdir?")}">i</button>`;
  const chip = (sym, col, name, val, txt) => `<div class="fx-c"><span class="fx-s" style="--c:${col}">${sym}</span><div><b>${name}</b>${val !== null ? ` = <b class="num">${val}</b>` : ""}<div class="muted">${txt}</div></div></div>`;
  const card = (k, d) => {
    if (!C) return "";
    const pct = Math.round(C.minRel * 100);
    if (k === "sk") return `<div class="fx-card" data-card="sk" hidden>
      <div class="fx-t">${X("Three numbers that set the bar", "Hündürlüyü təyin edən üç rəqəm")}</div>
      ${chip("x", "#145A73", X("daily mean difference", "günün orta fərqi"), kw(d.x === null ? 0 : d.x, 1) + " kVt", X("For this part of the day: (actual − norm) averaged over its hours. Positive = the building used more than its twins.", "Bu gün hissəsi üçün: hər saatın (faktiki − norma) fərqinin ortası. Müsbətdirsə — bina əkizlərindən çox işlədib."))}
      ${chip("σ", "#6B5BD2", X("sigma — normal noise", "siqma — normal tərəddüd"), kw(C.sigma, 1) + " kVt", X("How much x wobbles on ordinary days. Measured only on the left side of the most common value, because waste pushes x up and never pollutes the left side.", "Adi günlərdə x nə qədər yuxarı-aşağı oynayır. Yalnız ən çox rast gəlinən dəyərin sol tərəfindən ölçülür, çünki israf x-i yalnız yuxarı itələyir və sol tərəfi çirkləndirmir."))}
      ${chip("k", "#C08A00", X("allowance per day", "gündəlik güzəşt"), kw(C.k, 1) + " kVt", X(`Half of the smallest waste we care about: ½ × ${pct}% × typical norm (${kw(C.refMed, 0)} kVt). Every day this much is forgiven, so small noise never accumulates.`, `Axtardığımız ən kiçik israfın yarısı: ½ × ${pct}% × tipik norma (${kw(C.refMed, 0)} kVt). Hər gün bu qədər "bağışlanır" ki, kiçik dalğalanmalar yığılmasın.`))}
      ${chip("h", "#D2452E", X("alarm threshold", "həyəcan həddi"), kw(C.h, 1) + " kVt", X(`h = ${C.sigmaK} × σ + k = ${C.sigmaK} × ${kw(C.sigma, 1)} + ${kw(C.k, 1)}. The collected evidence S must climb above this before a period is opened — three times the normal noise, so one bad day cannot do it alone.`, `h = ${C.sigmaK} × σ + k = ${C.sigmaK} × ${kw(C.sigma, 1)} + ${kw(C.k, 1)}. Toplanan sübut (S) bundan yuxarı qalxmalıdır ki, dövr açılsın — normal tərəddüdün 3 misli, ona görə tək bir pis gün bunu bacarmaz.`))}
    </div>`;
    return `<div class="fx-card" data-card="cu" hidden>
      <div class="fx-t">${X("CUSUM — evidence that accumulates day by day", "CUSUM — gün-gün yığılan sübut")}</div>
      <div class="fx-eq"><span class="fx-s" style="--c:#D2452E">S</span> = max( 0 ; <span class="fx-s" style="--c:#8A96A1">S₋₁</span> + <span class="fx-s" style="--c:#145A73">x</span> − <span class="fx-s" style="--c:#C08A00">k</span> )</div>
      <div class="fx-eq num">${kw(d.S, 1)} = max( 0 ; ${kw(d.Sp, 1)} + ${kw(d.x, 1)} − ${kw(C.k, 1)} )</div>
      ${chip("S₋₁", "#8A96A1", X("yesterday's evidence", "dünənki sübut"), kw(d.Sp, 1), X("What had been collected up to yesterday. It starts at 0.", "Dünənə qədər yığılan. 0-dan başlayır."))}
      ${chip("x", "#145A73", X("today's difference", "bugünkü fərq"), kw(d.x, 1) + " kVt", X("Today's average (actual − norm) for this part of the day.", "Bu gün hissəsində bugünkü orta (faktiki − norma)."))}
      ${chip("k", "#C08A00", X("daily allowance", "gündəlik güzəşt"), kw(C.k, 1) + " kVt", X("Subtracted every day. If x is smaller than k, S goes down — a normal day erases evidence.", "Hər gün çıxılır. x k-dan kiçikdirsə, S azalır — normal gün sübutu silir."))}
      ${chip("max(0;…)", "#5B6770", X("never below zero", "sıfırdan aşağı düşmür"), null, X("Good days cannot build up \"credit\" that would hide a later problem.", "Yaxşı günlər sonrakı problemi gizlədəcək \"ehtiyat\" yığa bilməz."))}
      ${chip("S > h", "#D2452E", X("decision", "qərar"), `${kw(d.S, 1)} ${d.S > C.h ? ">" : "≤"} ${kw(C.h, 1)}`, d.S > C.h ? X("The evidence is above the threshold: this is not noise, the period is open.", "Sübut həddən yuxarıdır: bu dalğalanma deyil, dövr açıqdır.") : X("Not enough evidence yet — keep watching, no alarm.", "Hələ sübut azdır — izləmə davam edir, həyəcan yoxdur."))}
      <div class="small muted" style="margin-top:6px">${X("The period closes after 3 normal days in a row (x ≤ 2k). This is the same rule used in industrial quality control (Page, 1954) and in energy monitoring (Carbon Trust M&T).", "Dövr ardıcıl 3 normal gündən sonra bağlanır (x ≤ 2k). Bu, sənaye keyfiyyət nəzarətində (Page, 1954) və enerji monitorinqində (Carbon Trust M&T) istifadə olunan eyni qaydadır.")}</div>
    </div>`;
  };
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
      ${C ? step("⑨", `σ, k, h ${info("sk")}`, `σ = ${kw(C.sigma, 1)} kVt · k = ${kw(C.k, 1)} kVt · h = ${C.sigmaK}σ + k = ${kw(C.h, 1)} kVt${card("sk", d)}`) : ""}
      ${C && d.S !== null ? step("⑩", `CUSUM ${info("cu")}`, `S = max(0; ${kw(d.Sp, 1)} + ${kw(d.x, 1)} − ${kw(C.k, 1)}) = <b>${kw(d.S, 1)}</b> ${d.S > C.h ? `> h = ${kw(C.h, 1)} ✓` : `≤ h = ${kw(C.h, 1)}`}<div class="bk-bar"><i style="width:${Math.min(100, (100 * d.S) / Math.max(1e-9, 1.5 * C.h))}%"></i><em style="left:${100 / 1.5}%"></em></div>${card("cu", d)}`) : ""}
      ${d.hours ? step("⑪", X("Clean and repeat", "Təmizləyib təkrarlamaq"), X("this day is marked wasteful, so it is excluded from the twin pool of every other day (the norm is not learned from waste).", "bu gün israflı sayıldığı üçün başqa günlərin əkiz hovuzundan çıxarılır (norma israfdan öyrənilmir).")) : ""}
      ${step("⑬", X("Merge and trim", "Birləşdirmək və kəsmək"), d.status === "trim" ? X("an edge day whose increase is below half of the period's typical increase — cut off so that the start and end dates are exact.", "artımı dövrün tipik artımının yarısından az olan kənar gün — başlanğıc və son tarix dəqiq olsun deyə kəsilir.") : d.hours ? X("inside the period", "dövrün içindədir") : d.status === "build" ? X("not yet proven — the sum has not crossed the threshold", "hələ sübut olunmayıb — cəm həddi keçməyib") : X("outside the period", "dövrdən kənardadır"))}
      ${step("⑭", X("Day's share", "Günün payı"), `<b style="font-size:16px;color:${d.coin >= 0 ? "var(--waste)" : "var(--ok)"}">${d.coin >= 0 ? "+" : "−"}${kw(Math.abs(d.coin), 2)}</b> ${U().kwh} → ${X("collected", "yığılan")} <b>${kw(d.total, 2)}</b> / ${kw(LG.excess, 2)}`)}
    </div>`;
  };
  /* ---------- kumbara ---------- */
  const jar = (total) => {   // ölçü silindri: qəbzin neçə faizi artıq yığılıb
    const fr = Math.max(0, Math.min(1, total / Math.max(1e-9, LG.excess))), H = 190, y = 40 + (1 - fr) * H;
    const ticks = [0, 0.25, 0.5, 0.75, 1].map((q) => { const yy = 40 + (1 - q) * H; return `<line x1="150" x2="164" y1="${yy}" y2="${yy}" stroke="#9AB3BE" stroke-width="2"/><text x="170" y="${yy + 4}" font-size="11" fill="#8A96A1">${Math.round(q * 100)}%</text>`; }).join("");
    return `<svg viewBox="0 0 210 250" class="bk-jar"><defs><clipPath id="bkc"><rect x="50" y="40" width="100" height="${H}" rx="10"/></clipPath></defs>
      <g clip-path="url(#bkc)"><rect x="50" y="${y}" width="100" height="${250 - y}" class="bk-fill"/></g>
      <rect x="50" y="40" width="100" height="${H}" rx="10" class="bk-glass"/>${ticks}
      <text x="100" y="${Math.max(62, y - 8)}" text-anchor="middle" class="bk-pct">${Math.round(fr * 100)}%</text></svg>`;
  };
  const ix = BANK.i === null ? D.length - 1 : Math.min(BANK.i, D.length - 1);
  const rowsT = D.map((d, j) => `<tr class="bk-r ${d.hours ? "" : "dim"}${j === ix ? " cur" : ""}" data-j="${j}"><td>${fmtD(d.day)}</td><td><span class="bk-dot" style="background:${ST[d.status][1]}"></span>${ST[d.status][0]}</td><td>${d.hours || ""}</td><td>${d.tday === null ? "" : kw(d.tday, 1)}</td><td>${d.hours ? kw(d.act) : ""}</td><td>${d.hours ? kw(d.norm) : ""}</td><td>${d.S === null ? "" : kw(d.S, 1)}</td><td class="${d.coin < 0 ? "neg" : ""}">${d.hours ? (d.coin >= 0 ? "+" : "") + kw(d.coin, 2) : ""}</td><td><b>${kw(d.total, 2)}</b></td></tr>`).join("");
  P.innerHTML = `
  <div class="card"><h3>${X("Day-by-day proof: how every receipt adds up", "Gün-gün sübut: hər qəbz necə yığılır")}</h3>
    <div class="sub">${X("Pick a receipt. Every day of its period goes through the same steps of the rule; the day's difference (actual − norm over the receipt's hours) is that day's share. When the last day is counted, the running total equals the receipt — to the hundredth of a kWh.", "Qəbzi seçin. Dövrün hər günü qaydanın eyni addımlarından keçir; günün fərqi (qəbzin saatları üzrə faktiki − norma) həmin günün payıdır. Son gün sayılanda yığılan cəm qəbzə bərabər olur — kVt·saatın yüzdə birinə qədər.")}</div>
    <div class="bk-chips">${F.map((x) => `<button class="bk-chip${x.id === f.id ? " on" : ""}" data-id="${x.id}"><b>${x.id}</b> ${PN[x.part] || x.part} · ${kw(x.excess)}</button>`).join("")}</div></div>
  <div class="grid bk-main" style="margin-top:16px">
    <div class="card bk-left">${jar(D[ix] ? D[ix].total : 0)}
      <div class="bk-sum"><div class="tiny">${X("Collected", "Yığılan")}</div><div class="disp num" id="bktot">${kw(D[ix] ? D[ix].total : 0, 2)}</div><div class="small muted">${X("receipt", "qəbz")} ${f.id}: ${kw(LG.excess, 2)} ${U().kwh} ≈ ${kw(LG.excess * tf)} AZN</div></div>
      <div class="bk-ctl"><button class="btn" id="bkprev">◀</button><button class="btn volt" id="bkplay">▶ ${X("Play", "Oynat")}</button><button class="btn" id="bkpause" disabled title="${X("Pause — like the campaign: switch off", "Kampaniyanın adı ilə: söndür və qazan")}">⏸ ${X("Switch off", "Söndür")}</button><button class="btn" id="bknext">▶|</button><button class="btn" id="bkstart">⟲</button></div>
      <div class="bk-proof ${Math.abs(LG.diff) < 0.005 ? "ok" : "bad"}">${X("Σ daily shares", "Σ günlük paylar")} = ${kw(LG.coins, 2)} · ${X("receipt", "qəbz")} = ${kw(LG.excess, 2)} · ${X("difference", "fərq")} = ${kw(Math.abs(LG.diff), 2)} ${Math.abs(LG.diff) < 0.005 ? "✓" : "✗"}</div>
      <div class="bk-per"><div class="tiny">${X("Period-level steps", "Dövr səviyyəsində addımlar")}</div>
        <div>⑫ ${X("Acceptance tests", "Qəbul şərtləri")}: ${chk.length ? chk.slice(0, 3).map((c) => `${fmtD(c.start)}–${fmtD(c.end)}: ${X("share", "pay")} ${ok(c.okShare)} · ≥8% ${ok(c.okRel)} · ≥2σ ${ok(c.okSigma)}`).join("<br>") : "—"}</div>
        ${LG.trim ? `<div>⑬ ${X("Trimmed", "Kəsildi")}: ${LG.trim.removedStart.length + LG.trim.removedEnd.length} ${X("edge day(s)", "kənar gün")} (${X("cut-off", "hədd")} ${kw(LG.trim.cut * 100)}% ${X("of the norm", "norma")})</div>` : ""}
        ${LG.recurring ? `<div>⑬ ${X("Recurring all year", "İl boyu təkrarlanan")}</div>` : ""}
        ${LG.components ? `<div>⑬ ${X("All-day receipt made of", "Bütün gün qəbzi bunlardan ibarətdir")}: ${LG.components.map((c) => `${PN[c.part]} ${kw(c.excess)}`).join(" + ")}</div>` : ""}
        ${LG.iters ? `<div>⑪ ${X("Self-cleaning iterations", "Təmizləmə dövrləri")}: ${LG.iters.map((v) => kw(v)).join(" → ")} ${U().kwh}</div>` : ""}</div></div>
    <div class="card" id="bkday">${dayCard(ix)}</div>
  </div>
  <div class="card" style="margin-top:16px"><h3>${X("Every day of the period", "Dövrün bütün günləri")}</h3>
    <div class="bk-tw"><table class="bk-t"><tr><th>${X("Date", "Tarix")}</th><th>${X("Status", "Vəziyyət")}</th><th>${X("Hours", "Saat")}</th><th>°C</th><th>${X("Actual", "Faktiki")}</th><th>${X("Norm", "Norma")}</th><th>CUSUM S</th><th>${X("Day's share", "Günün payı")}</th><th>${X("Running total", "Yığılan")}</th></tr>${rowsT}
    <tr class="bk-tot"><td colspan="7">${X("Total = receipt", "Cəm = qəbz")} ${f.id}</td><td>${kw(LG.coins, 2)}</td><td>${kw(LG.excess, 2)} ${Math.abs(LG.diff) < 0.005 ? "✓" : "✗"}</td></tr></table></div></div>`;
  /* ---------- hadisələr ---------- */
  const go = (j) => { BANK.i = Math.max(0, Math.min(D.length - 1, j)); const L0 = P.querySelector(".bk-left svg"); if (L0) L0.outerHTML = jar(D[BANK.i].total);
    $("#bkday").innerHTML = dayCard(BANK.i); keepFx(); $("#bktot").textContent = kw(D[BANK.i].total, 2);
    P.querySelectorAll(".bk-r").forEach((r) => r.classList.toggle("cur", +r.dataset.j === BANK.i)); const cur = P.querySelector(".bk-r.cur"), box = P.querySelector(".bk-tw");
    // səhifə yerindən tərpənmir: yalnız cədvəlin öz qutusu daxilində sürüşdürülür
    if (cur && box && BANK.timer) { const top = cur.offsetTop - box.clientHeight / 2; box.scrollTop = Math.max(0, top); } };
  P.onclick = (e) => { const b = e.target.closest && e.target.closest(".fx-i"); if (!b) return; const c = P.querySelector(`[data-card="${b.dataset.fx}"]`); if (c) { c.hidden = !c.hidden; BANK.fx = BANK.fx || {}; BANK.fx[b.dataset.fx] = !c.hidden; } };
  const keepFx = () => { for (const k of Object.keys(BANK.fx || {})) { const c = P.querySelector(`[data-card="${k}"]`); if (c) c.hidden = !BANK.fx[k]; } };
  keepFx();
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
