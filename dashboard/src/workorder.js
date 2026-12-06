/* ===================== Etibarlılıq nişanı və İş tapşırığı =====================
   Etibarlılıq: engine/js/reliability.js. İş tapşırığı qaydadan yaranır (LLM lazım deyil, oflayn işləyir):
   qəbz + diaqnoz (ən ehtimallı səbəb, yoxlama, birbaşa ölçmə, həll) + gün-gün sübut (gündəlik itki) + etibarlılıq. */
const REL_L = { high: ["High", "Yüksək", "#1C7A4E", "#E3F2EA"], mid: ["Medium", "Orta", "#8A6400", "#FDF3D6"], low: ["Low", "Aşağı", "#B33A23", "#FBE4DF"] };
const REL_EV = { z: ["Signal vs normal noise", "Siqnal / normal tərəddüd (σ)"], rel: ["Size vs norm", "Normaya nisbətən böyüklük"], days: ["Wasteful days", "İsraflı gün sayı"],
  stab: ["Stable across self-cleaning", "Təmizləmə dövrlərində sabitlik"], twins: ["Enough twin hours (no extrapolation)", "Kifayət qədər əkiz saat (ekstrapolyasiya yox)"], share: ["Share of annual use", "İllik istehlakdakı payı"] };
function relOf(f) { if (!f._rel || f._relR !== S.R) { f._rel = Reliability.rate(S.R, f); f._relR = S.R; } return f._rel; }
function relBadge(f, big) {
  const r = relOf(f), l = REL_L[r.level], X = (en, az) => (S.lang === "az" ? az : en);
  const tip = r.ev.map((e) => `${e.p}/${e.m} · ${X(...REL_EV[e.k])}`).join("\n") + (r.flag ? "\n" + X("Extrapolated norm and unstable result", "Norma ekstrapolyasiyadır və nəticə sabit deyil") : "");
  return `<span class="rel-b${big ? " big" : ""}" style="color:${l[2]};background:${l[3]}" title="${tip}">${X("Reliability", "Etibarlılıq")}: ${X(l[0], l[1])} · ${r.score}/${r.max}</span>`;
}
function relTable(f) {
  const r = relOf(f), X = (en, az) => (S.lang === "az" ? az : en);
  const val = (e) => (e.v === null || e.v === undefined ? "—" : e.k === "rel" || e.k === "share" || e.k === "stab" ? nf(e.v * 100, 1) + "%" : e.k === "z" ? nf(e.v, 1) + "σ" : nf(e.v));
  return `<table class="dx-t">${r.ev.map((e) => `<tr><td>${X(...REL_EV[e.k])}</td><td>${val(e)}</td><td><b>${e.p}/${e.m}</b></td></tr>`).join("")}</table>`;
}
/* Diaqnoz şərtləri: hər nasazlıq bazada bir neçə şərtdən (çəki ilə) ibarətdir; qəbzin dəyəri şərti ödəyirsə ✓ */
function dxCond(k, n) {
  const X = (en, az) => (S.lang === "az" ? az : en), f1 = (v) => nf(v, 1), f2 = (v) => (Number.isFinite(v) ? v.toFixed(2) : "—"), pc = (v) => nf(100 * v, 0) + "%";
  const PN = { work: X("work hours", "iş saatları"), night: X("night", "gecə"), early: X("early morning", "səhər tezdən"), evening: X("evening", "axşam"), nonwork: X("non-work day", "qeyri-iş günü"), all: X("all day", "bütün gün") };
  const C = {
    work: [X("During work hours", "İş saatlarındadır"), PN[n.part] || n.part],
    offhours: [X("Outside work hours", "İş saatından kənardadır"), PN[n.part] || n.part],
    nonwork: [X("On non-work days", "Qeyri-iş günlərindədir"), PN[n.part] || n.part],
    allday: [X("Excess in ≥ 18 of 24 hours", "24 saatın ən az 18-ində artım var"), `${n.ad} ${X("hours", "saat")}`],
    recurring: [X("Repeats all year", "İl boyu təkrarlanır"), n.rec ? X("yes", "bəli") : X("no", "xeyr")],
    hotT: [X(`Hot weather (> ${f1(n.TC)} °C)`, `İsti hava (> ${f1(n.TC)} °C)`), `${f1(n.T)} °C`],
    coldT: [X(`Cold weather (< ${f1(n.TH)} °C)`, `Soyuq hava (< ${f1(n.TH)} °C)`), `${f1(n.T)} °C`],
    neutralT: [X(`Mild weather (${f1(n.TH)}…${f1(n.TC)} °C)`, `Mülayim hava (${f1(n.TH)}…${f1(n.TC)} °C)`), `${f1(n.T)} °C`],
    extremeT: [X("Very hot or very cold", "Çox isti və ya çox soyuq"), `${f1(n.T)} °C`],
    tsens: [X("Follows temperature (|r| ≥ 0.35)", "Temperaturu izləyir (|r| ≥ 0,35)"), `r = ${f2(n.tc)}`],
    lowTsens: [X("Does not follow temperature (|r| < 0.30)", "Temperaturdan asılı deyil (|r| < 0,30)"), `r = ${f2(n.tc)}`],
    negTsens: [X("Grows as it gets colder (r ≤ −0.30)", "Soyuduqca artır (r ≤ −0,30)"), `r = ${f2(n.tc)}`],
    big: [X("Large: ≥ 12% of work-hour load", "Böyük: iş saatı yükünün ≥ 12%-i"), pc(n.rel)],
    mid: [X("Medium: 4–20% of work-hour load", "Orta: iş saatı yükünün 4–20%-i"), pc(n.rel)],
    small: [X("Small: < 6% of work-hour load", "Kiçik: iş saatı yükünün < 6%-i"), pc(n.rel)],
    flat: [X("Flat: hour-to-hour variation < 0.35", "Düz yük: saatlar arası dəyişkənlik < 0,35"), f2(n.cv)],
    abrupt: [X("Starts suddenly: first 3 days ≥ 75% of the mean", "Birdən başlayır: ilk 3 gün ortanın ≥ 75%-i"), pc(n.ab)],
    ramp: [X("Grows gradually: first 3 days < 60% of the mean", "Yavaş artır: ilk 3 gün ortanın < 60%-i"), pc(n.ab)],
    long: [X("Long: ≥ 20 days or all year", "Uzun: ≥ 20 gün və ya il boyu"), n.rec ? X("all year", "il boyu") : `${n.days} ${X("days", "gün")}`],
    workshape: [X("≥ 60% of the excess falls in work hours", "Artımın ≥ 60%-i iş saatlarındadır"), pc(n.ws || 0)],
    lowOcc: [X("Does not follow occupancy (corr. < 0.1)", "Adam sayını izləmir (korrelyasiya < 0,1)"), f2(n.oc)],
    typeClash: [X("Rule's own type: heating–cooling clash", "Qaydanın öz tipi: isitmə–soyutma toqquşması"), n.type],
    typeAhu: [X("Rule's own type: ventilation", "Qaydanın öz tipi: ventilyasiya"), n.type],
  };
  return C[k] || [k, ""];
}
function dxCondTable(m, feat) {
  const X = (en, az) => (S.lang === "az" ? az : en), W = m.c.reduce((a, [, w]) => a + w, 0), hit = m.c.reduce((a, [k, w]) => a + (feat.F[k] ? w : 0), 0);
  return `<table class="dx-t wo-cond"><tr><th>${X("Condition of this fault", "Bu nasazlığın şərti")}</th><th>${X("Weight", "Çəki")}</th><th>${X("This receipt", "Bu qəbzdə")}</th><th></th></tr>
    ${m.c.map(([k, w]) => { const [lab, val] = dxCond(k, feat.num); return `<tr><td>${lab}</td><td>${w}</td><td>${val}</td><td><b style="color:${feat.F[k] ? "var(--ok)" : "var(--waste)"}">${feat.F[k] ? "✓" : "✗"}</b></td></tr>`; }).join("")}
    <tr class="wo-ct"><td>${X("Score = matched weight ÷ total weight", "Bal = uyğun çəki ÷ ümumi çəki")}</td><td colspan="3"><b>${hit} ÷ ${W} = ${(hit / W).toFixed(2)}</b></td></tr></table>`;
}
function workOrder(f) {
  const R = S.R, t = L(), X = (en, az) => (S.lang === "az" ? az : en), L2 = (p) => (S.lang === "az" ? p[1] : p[0]), tf = S.cfg.tariff || 0.125, T = t.T[f.type] || { t: f.type, a: "", o: "" };
  const feat = typeof dxFeat === "function" ? dxFeat(f, R) : null, sc = feat ? dxScore(feat) : null, m = sc ? sc.top[0].m : null, LG = Ledger.build(R, f), r = relOf(f);
  // kök səbəb: eyni nasazlıqdan gələn və ya bu qəbzi "əlamət" kimi altına alan qəbzlər (NIST iyerarxiyası)
  const DG = typeof diagnose === "function" ? diagnose(R) : null;
  const root = DG ? DG.roots.find((g) => g.items.some((x) => x.f === f) || g.symptoms.some((sg) => sg.items.some((x) => x.f === f))) : null;
  const asSym = root && !root.items.some((x) => x.f === f), mates = root ? root.items.map((x) => x.f).filter((x) => x !== f) : [], syms = root ? root.symptoms.flatMap((sg) => sg.items.map((x) => x.f)).filter((x) => x !== f) : [];
  const inDays = LG.days.filter((d) => d.hours), perDay = inDays.length ? LG.excess / inDays.length : 0;
  const PN = { work: X("work hours", "iş saatları"), night: X("night", "gecə"), early: X("early morning", "səhər tezdən"), evening: X("evening", "axşam"), nonwork: X("non-work days", "qeyri-iş günləri"), all: X("all day", "bütün gün") };
  const hrs = [...new Set(inDays.flatMap((d) => d.hoursList))].sort((a, b) => a - b);
  const prio = perDay * tf >= 100 || (r.level === "high" && LG.excess >= 5000) ? X("High", "Yüksək") : perDay * tf >= 25 ? X("Medium", "Orta") : X("Low", "Aşağı");
  const fmtD = (d) => d.slice(8, 10) + "." + d.slice(5, 7) + "." + d.slice(0, 4), today = new Date().toISOString().slice(0, 10);
  const row = (a, b) => `<tr><td>${a}</td><td>${b}</td></tr>`;
  const html = `<div class="wo-bg" id="wo"><div class="wo">
    <div class="wo-h"><div><div class="wo-k">${X("WORK ORDER", "İŞ TAPŞIRIĞI")} № WO-${f.id}</div><h2>${T.t}</h2><div class="muted">${S.det && S.det.name ? S.det.name + " · " : ""}${X("issued", "verilib")} ${fmtD(today)} · Vatora</div></div><div class="wo-p">${X("Priority", "Prioritet")}<b>${prio}</b>${relBadge(f, true)}</div></div>
    <table class="wo-t">
      ${row(X("To", "Kimə"), `<b>${T.o}</b>`)}
      ${row(X("Where / when", "Harada / nə vaxt"), `${PN[f.part] || f.part}${hrs.length ? ` (${String(hrs[0]).padStart(2, "0")}:00–${String(hrs[hrs.length - 1]).padStart(2, "0")}:59)` : ""} · ${fmtD(f.start)} – ${fmtD(f.end)} · ${inDays.length} ${X("days", "gün")}`)}
      ${row(X("What the meter shows", "Sayğac nə göstərir"), `${T.c ? T.c(f) : ""} ${X("Total", "Cəmi")} <b>${nf(f.excess)} ${U().kwh}</b> ≈ <b>${nf(f.excess * tf)} AZN</b>; ${X("on average", "orta hesabla")} ${nf(perDay)} ${U().kwh} ≈ ${nf(perDay * tf)} AZN ${X("per day", "gündə")}.`)}
      ${m ? row(X("Most likely cause", "Ən ehtimallı səbəb"), `<b>${L2(m.n)}</b> (${Math.round(100 * sc.top[0].p)}%)${sc.top.length > 1 ? `; ${X("alternatives", "alternativlər")}: ${sc.top.slice(1).map((x) => `${L2(x.m.n)} (${Math.round(100 * x.p)}%)`).join(", ")}` : ""}`) : ""}
      ${root && root.m && (mates.length || syms.length || asSym) ? row(X("Root cause", "Kök səbəb"), asSym ? X(`This receipt is a symptom of <b>${root.items.map((x) => x.f.id).join(" + ")}</b> (${L2(root.m.n)}); fixing that also removes this one. The kWh is counted once.`, `Bu qəbz <b>${root.items.map((x) => x.f.id).join(" + ")}</b> qəbzinin əlamətidir (${L2(root.m.n)}); onu düzəltmək bunu da aradan qaldırır. kVt·saat bir dəfə sayılır.`)
        : X(`Same fault as <b>${[...mates, ...syms].map((x) => x.id).join(", ")}</b> — one fix removes all of them (total ${nf(root.kwh)} ${U().kwh}).`, `<b>${[...mates, ...syms].map((x) => x.id).join(", ")}</b> ilə eyni nasazlıqdır — bir düzəliş hamısını aradan qaldırır (cəmi ${nf(root.kwh)} ${U().kwh}).`)) : ""}
      ${m ? row(X("Check first", "Əvvəl yoxlayın"), `<ol>${(m.chk || []).map((c) => `<li>${L2(c)}</li>`).join("")}</ol>`) : ""}
      ${m ? row(X("Confirm with", "Təsdiq üçün ölçün"), `${L2(m.ind)}${m.proof ? `<div class="muted">${L2(m.proof)}</div>` : ""}`) : ""}
      ${row(X("Fix", "Həll"), m ? L2(m.fix) : T.a)}
      ${row(X("Saving if fixed", "Düzəldilsə qənaət"), `${X("about", "təxminən")} ${nf(perDay)} ${U().kwh} ${X("per affected day", "hər təsirli gündə")}; ${X("in this file", "bu faylda")} ${nf(f.avoidable)} ${U().kwh} ≈ ${nf(f.avoidable * tf)} AZN ${X("could have been avoided (caught on day 2)", "qarşısı alına bilərdi (2-ci gündə tutulsaydı)")}`)}
      ${row(X("Closing", "Bağlanma"), X("Vatora closes the receipt automatically after 3 consecutive normal days. If it stays open after the fix, the cause was different — check the alternatives.", "Vatora qəbzi 3 ardıcıl normal gündən sonra avtomatik bağlayır. Düzəlişdən sonra da açıq qalırsa, səbəb başqadır — alternativləri yoxlayın."))}
      ${row(X("Evidence", "Sübut"), `${X("Day-by-day proof: sum", "Gün-gün sübut: cəm")} ${nf(LG.coins, 2)} = ${X("receipt", "qəbz")} ${nf(LG.excess, 2)} ✓ · ${X("reliability", "etibarlılıq")} ${r.score}/${r.max}`)}
    </table>
    ${feat && sc ? `<details class="wo-d"><summary>${X("Why this cause? Signature and alternatives", "Niyə bu səbəb? İmza və alternativlər")}</summary>
      <table class="dx-t">${[
        [X("Part of day", "Günün hissəsi"), PN[f.part] || f.part],
        [X("Outdoor temperature", "Xarici temperatur"), R.hasT ? `${feat.num.T.toFixed(1)} °C · ${feat.F.hotT ? X("hot", "isti") : feat.F.coldT ? X("cold", "soyuq") : X("neutral", "neytral")}` : "—"],
        [X("Reacts to temperature", "Temperatura həssaslıq"), `r = ${feat.num.tc.toFixed(2)}`],
        [X("Extra power", "Əlavə güc"), `${nf(feat.num.kw)} kVt · ${(100 * feat.num.rel).toFixed(0)}% ${X("of work-hour load", "iş saatı yükünün")}`],
        [X("Shape", "Forma"), `${feat.F.flat ? X("flat (constant load)", "düz (sabit yük)") : X("varies by hour", "saat-saat dəyişir")}${feat.F.abrupt ? " · " + X("sudden start", "birdən başlayır") : feat.F.ramp ? " · " + X("grows gradually", "yavaş artır") : ""}`],
        [X("Duration", "Müddət"), f.recurring ? X("all year", "il boyu") : `${f.days} ${X("days", "gün")}`]].map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join("")}</table>
      <div style="margin-top:8px">${sc.top.map((x) => `<div class="dx-h"><span>${L2(x.m.n)}</span><i style="--w:${Math.round(100 * x.p)}%"></i><b>${Math.round(100 * x.p)}%</b></div>`).join("")}</div>
      <div class="small muted">${X("The receipt's signature is compared with each fault in the database; the share of matching evidence gives the probability.", "Qəbzin imzası bazadakı hər nasazlıqla tutuşdurulur; uyğun gələn sübutların payı ehtimalı verir.")}</div></details>
    <details class="wo-d"><summary>${X("What each cause depends on — conditions and this receipt's values", "Hər səbəb hansı dəyərlərdən asılıdır — şərtlər və bu qəbzin dəyərləri")}</summary>
      ${sc.top.map((x, i) => `<div class="wo-cc"><div class="wo-cn">${i + 1}. <b>${L2(x.m.n)}</b> · ${X("probability", "ehtimal")} ${Math.round(100 * x.p)}%</div>${dxCondTable(x.m, feat)}</div>`).join("")}
      <div class="small muted">${X("Probability: each of the 5 best scores is raised to the 4th power and divided by their sum — so the clearly better match gets most of the weight. Below 0.55 the receipt is shown as “unknown”.", "Ehtimal: ən yaxşı 5 nasazlığın balı 4-cü dərəcəyə yüksəldilib onların cəminə bölünür — aydın şəkildə daha yaxşı uyğun gələn çəkinin çoxunu alır. Ən yaxşı bal 0,55-dən azdırsa, qəbz “naməlum” sayılır.")}</div>
      <details class="wo-d"><summary>${X("All faults in the database — score for this receipt", "Bazadakı bütün nasazlıqlar — bu qəbz üçün bal")}</summary>
        <table class="dx-t">${DX_LIB.filter((q) => q.meter).map((q) => { const W = q.c.reduce((a, [, w]) => a + w, 0), h = q.c.reduce((a, [k, w]) => a + (feat.F[k] ? w : 0), 0); return [q, h, W]; }).sort((a, b) => b[1] / b[2] - a[1] / a[2]).map(([q, h, W]) => `<tr><td>${L2(q.n)}</td><td>${h} ÷ ${W}</td><td><b>${(h / W).toFixed(2)}</b></td><td class="muted">${q.c.map(([k]) => (feat.F[k] ? "✓" : "✗")).join(" ")}</td></tr>`).join("")}</table></details></details>` : ""}
    ${m ? `<details class="wo-d"><summary>${X("Fault database entry and sources", "Nasazlıq bazası və mənbələr")}</summary>
      <table class="dx-db">${[[X("Equipment", "Avadanlıq"), L2(m.eq)], [X("Seen on the main meter as", "Əsas sayğacda imzası"), m.sym ? L2(m.sym) : "—"], [X("Limit of the main meter", "Əsas sayğacın məhdudiyyəti"), m.lim ? L2(m.lim) : "—"],
        [X("Direct measurement (sensor)", "Birbaşa ölçmə (sensor)"), `<b>${L2(m.ind)}</b>`], [X("Physical proof", "Fiziki sübut"), m.proof ? L2(m.proof) : "—"], [X("Energy impact (source)", "Enerji təsiri (mənbə)"), m.impact ? L2(m.impact) : "—"],
        [X("Sources", "Mənbələr"), (m.src || []).map((k) => SRC[k] ? `<a href="${SRC[k].u}" target="_blank" rel="noopener">${SRC[k].t}</a>` : k).join("<br>")]].map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join("")}</table></details>` : ""}
    <details class="wo-d"><summary>${X("Why this reliability?", "Etibarlılıq niyə belədir?")}</summary>${relTable(f)}</details>
    ${typeof DX_LIB !== "undefined" ? `<details class="wo-d"><summary>${X("Faults the main meter cannot see — Vatora Node", "Sayğacın görmədiyi nasazlıqlar — Vatora Düyünü")}</summary>
      <table class="dx-db wide"><tr><th>${X("Equipment", "Avadanlıq")}</th><th>${X("Fault", "Nasazlıq")}</th><th>${X("Measure with", "Nə ilə ölçülür")}</th></tr>${DX_LIB.filter((q) => !q.meter).map((q) => `<tr><td>${L2(q.eq)}</td><td>${L2(q.n)}</td><td>${L2(q.ind)}</td></tr>`).join("")}</table></details>` : ""}
    <div class="wo-sig"><div>${X("Accepted by", "Qəbul etdi")}: ____________________</div><div>${X("Done on", "İcra tarixi")}: ____________</div><div>${X("Finding on site", "Yerində tapılan")}: ____________________________</div></div>
    <div class="wo-btn"><button class="btn volt" id="woprint">${X("Print", "Çap et")}</button><button class="btn" id="woclose">${X("Close", "Bağla")}</button></div>
    <div class="small muted">${X("Generated by Vatora's rules — no AI service and no internet needed.", "Vatora-nın qaydalarından yaranıb — süni intellekt xidməti və internet lazım deyil.")}</div></div></div>`;
  document.body.insertAdjacentHTML("beforeend", html);
  const el = document.getElementById("wo");
  el.querySelector("#woclose").onclick = () => el.remove();
  el.onclick = (e) => { if (e.target === el) el.remove(); };
  el.querySelector("#woprint").onclick = () => { document.body.classList.add("wo-printing"); window.print(); setTimeout(() => document.body.classList.remove("wo-printing"), 500); };
}
