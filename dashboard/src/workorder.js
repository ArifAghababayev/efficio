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
function workOrder(f) {
  const R = S.R, t = L(), X = (en, az) => (S.lang === "az" ? az : en), L2 = (p) => (S.lang === "az" ? p[1] : p[0]), tf = S.cfg.tariff || 0.125, T = t.T[f.type] || { t: f.type, a: "", o: "" };
  const sc = typeof dxScore === "function" ? dxScore(dxFeat(f, R)) : null, m = sc ? sc.top[0].m : null, LG = Ledger.build(R, f), r = relOf(f);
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
      ${m ? row(X("Check first", "Əvvəl yoxlayın"), `<ol>${(m.chk || []).map((c) => `<li>${L2(c)}</li>`).join("")}</ol>`) : ""}
      ${m ? row(X("Confirm with", "Təsdiq üçün ölçün"), `${L2(m.ind)}${m.proof ? `<div class="muted">${L2(m.proof)}</div>` : ""}`) : ""}
      ${row(X("Fix", "Həll"), m ? L2(m.fix) : T.a)}
      ${row(X("Saving if fixed", "Düzəldilsə qənaət"), `${X("about", "təxminən")} ${nf(perDay)} ${U().kwh} ${X("per affected day", "hər təsirli gündə")}; ${X("in this file", "bu faylda")} ${nf(f.avoidable)} ${U().kwh} ≈ ${nf(f.avoidable * tf)} AZN ${X("could have been avoided (caught on day 2)", "qarşısı alına bilərdi (2-ci gündə tutulsaydı)")}`)}
      ${row(X("Closing", "Bağlanma"), X("Vatora closes the receipt automatically after 3 consecutive normal days. If it stays open after the fix, the cause was different — check the alternatives.", "Vatora qəbzi 3 ardıcıl normal gündən sonra avtomatik bağlayır. Düzəlişdən sonra da açıq qalırsa, səbəb başqadır — alternativləri yoxlayın."))}
      ${row(X("Evidence", "Sübut"), `${X("Day-by-day proof: sum", "Gün-gün sübut: cəm")} ${nf(LG.coins, 2)} = ${X("receipt", "qəbz")} ${nf(LG.excess, 2)} ✓ · ${X("reliability", "etibarlılıq")} ${r.score}/${r.max}`)}
    </table>
    <div class="wo-sig"><div>${X("Accepted by", "Qəbul etdi")}: ____________________</div><div>${X("Done on", "İcra tarixi")}: ____________</div><div>${X("Finding on site", "Yerində tapılan")}: ____________________________</div></div>
    <div class="wo-btn"><button class="btn volt" id="woprint">${X("Print", "Çap et")}</button><button class="btn" id="woclose">${X("Close", "Bağla")}</button></div>
    <div class="small muted">${X("Generated by Vatora's rules — no AI service and no internet needed.", "Vatora-nın qaydalarından yaranıb — süni intellekt xidməti və internet lazım deyil.")}</div></div></div>`;
  document.body.insertAdjacentHTML("beforeend", html);
  const el = document.getElementById("wo");
  el.querySelector("#woclose").onclick = () => el.remove();
  el.onclick = (e) => { if (e.target === el) el.remove(); };
  el.querySelector("#woprint").onclick = () => { document.body.classList.add("wo-printing"); window.print(); setTimeout(() => document.body.classList.remove("wo-printing"), 500); };
}
