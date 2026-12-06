/* ===================== Diaqnoz: nasazlıq kitabxanası + kök səbəb qruplaşdırması =====================
   1) Hər qəbzin (dövrün) imzası: günün hissəsi, temperatur zonası, temperatura həssaslıq, kVt ölçüsü,
      24 saatlıq profilin forması, başlanğıcın kəskinliyi, müddət, təkrarlanma.
   2) İmza kitabxanadakı hər nasazlıqla tutuşdurulur → ən ehtimallı 3 səbəb (faizlə). Heç biri kifayət qədər
      uyğun deyilsə → "naməlum anomaliya" (uydurulmur), operatorun cavabı yadda saxlanır.
   3) Kök səbəb: eyni nasazlıq + oxşar kVt → bir kart (fərqli vaxtlarda təkrarlanma).
      İyerarxiya (NIST, Schein & Bushby 2006): yuxarı səviyyəli səbəb (cədvəl → istehsal → paylanma → AHU → zona)
      eyni vaxtda baş verən aşağı səviyyəli dövrü "əlamət" kimi öz altına alır. kVt·saat ikiqat sayılmır
      (hər saat yalnız bir dövrdədir); əlamət silinmir, kartın altında görünür.
   Diaqnoz FƏRZİYYƏDİR: tək əsas sayğacdan hansı avadanlığın işlədiyini sübut etmək olmaz. */
const DX_LEVEL = {
  1: ["Control & schedule (BMS)", "İdarəetmə və cədvəl (BMS)"], 2: ["Plant (chiller, boiler)", "İstehsal (çiller, qazan)"],
  3: ["Distribution (pumps)", "Paylanma (nasoslar)"], 4: ["Air handling (AHU)", "Hava hazırlama (AHU)"], 5: ["Zone & end use", "Zona və son istifadə"],
};
const DX_COST = { 0: ["no cost — a setting", "xərcsiz — ayar"], 1: ["low cost", "aşağı xərc"], 2: ["investment", "investisiya"] };
/* Nasazlıq bazası fault_db.js-dədir (DX_LIB, SRC). Tutuşdurmada yalnız əsas sayğacda görünənlər (meter:true) iştirak edir. */
/* hansı səbəb hansının "əlaməti" ola bilər (yuxarı → aşağı) */
const DX_PARENT = { sched_off: ["pumps", "ahu_empty", "lights", "plugs", "boiler_night", "ahu_fan"], holiday: ["lights", "plugs", "ahu_empty", "pumps", "sched_off"],
  setback: ["boiler_night", "pumps"], clash: ["economizer", "pumps", "heaters"], chiller_sp: ["economizer", "ahu_fan", "pumps"], chiller_degr: ["economizer", "ahu_fan", "pumps"], chiller_seq: ["pumps", "ahu_fan"], boiler_night: ["pumps"] };
const DX_UNKNOWN = 0.55;

function dxFeat(f, R) {
  const rows = R.rows, byDay = new Map();
  for (const i of f.idx) { const r = rows[i], a = byDay.get(r.day) || [0, 0, 0]; a[0] += r.res || 0; a[1] += Number.isFinite(r.temp) ? r.temp : 0; a[2]++; byDay.set(r.day, a); }
  const ds = [...byDay.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1)), ex = ds.map(([, a]) => a[0] / a[2]), tt = ds.map(([, a]) => a[1] / a[2]);
  const mean = (a) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
  const cor = (a, b) => { const ma = mean(a), mb = mean(b); let s = 0, sa = 0, sb = 0; for (let i = 0; i < a.length; i++) { s += (a[i] - ma) * (b[i] - mb); sa += (a[i] - ma) ** 2; sb += (b[i] - mb) ** 2; } return sa > 0 && sb > 0 ? s / Math.sqrt(sa * sb) : 0; };
  const tc = R.hasT && ex.length > 4 ? cor(ex, tt) : 0;
  const work = rows.filter((r) => r.part === "work").map((r) => r.kwh).sort((a, b) => a - b), base = work.length ? work[Math.floor(work.length / 2)] : 1;
  const rel = f.avgKw / Math.max(1e-9, base);
  const pos = f.profile.map((v) => Math.max(0, v)), act = pos.filter((v) => v > 0.15 * Math.max(...pos));
  const cv = act.length > 1 ? Math.sqrt(mean(act.map((v) => (v - mean(act)) ** 2))) / Math.max(1e-9, mean(act)) : 0;
  const first = mean(ex.slice(0, 3)), all = mean(ex);
  const allday = pos.filter((v) => v > 0.2 * Math.max(...pos)).length >= 18;
  const T = f.tMean, hot = R.hasT && T > R.TC, cold = R.hasT && T < R.TH;
  const off = f.part !== "work";
  const F = {
    work: !off, offhours: off, nonwork: f.part === "nonwork", allday, recurring: !!f.recurring, any: true,
    hotT: hot, coldT: cold, neutralT: R.hasT && !hot && !cold, extremeT: hot || cold, lowT: true,
    tsens: Math.abs(tc) >= 0.35, lowTsens: Math.abs(tc) < 0.3, negTsens: tc <= -0.3,
    big: rel >= 0.12, mid: rel >= 0.04 && rel < 0.2, small: rel < 0.06,
    flat: cv < 0.35, abrupt: all > 0 && first >= 0.75 * all, ramp: all > 0 && first < 0.6 * all, long: f.days >= 20 || !!f.recurring,
    workshape: f.workShare >= 0.6, lowOcc: f.occCorr < 0.1, typeClash: f.type === "clash", typeAhu: f.type === "ahu",
  };
  return { F, num: { tc, rel, cv, T, kw: f.avgKw, days: f.days, ab: all > 0 ? first / all : 0, ad: pos.filter((v) => v > 0.2 * Math.max(...pos)).length, ws: f.workShare, oc: f.occCorr, TC: R.TC, TH: R.TH, rec: !!f.recurring, part: f.part, type: f.type } };
}
function dxScore(feat) {
  const out = DX_LIB.filter((m) => m.meter).map((m) => { const W = m.c.reduce((a, [, w]) => a + w, 0), hit = m.c.reduce((a, [k, w]) => a + (feat.F[k] ? w : 0), 0); return { m, s: hit / W, hit }; })
    .sort((a, b) => b.s - a.s || b.hit - a.hit);   // bərabərlikdə daha çox sübutu olan (daha spesifik) nasazlıq öndə
  const top = out.slice(0, 5), z = top.reduce((a, x) => a + x.s ** 4, 0) || 1;
  top.forEach((x) => (x.p = x.s ** 4 / z));
  const known = top[0].s >= DX_UNKNOWN;
  return { top: top.slice(0, 3), known, best: top[0] };
}
/* operatorun öz qeydləri: imzası oxşar dövr gələndə təklif olunur */
let DX_MEMO = [];
function dxMemoMatch(feat) {
  let best = null;
  for (const m of DX_MEMO) { const keys = Object.keys(m.F); const same = keys.filter((k) => m.F[k] === feat.F[k]).length / keys.length; if (same >= 0.85 && (!best || same > best.same)) best = { m, same }; }
  return best;
}
function diagnose(R) {
  if (!R || !R.findings) return null;
  const items = R.findings.map((f) => { const feat = dxFeat(f, R), sc = dxScore(feat), memo = dxMemoMatch(feat); return { f, feat, sc, memo }; });
  // 1) eyni nasazlıq + oxşar kVt → bir kök səbəb
  const groups = [];
  for (const it of items) {
    const key = it.sc.known ? it.sc.best.m.id : "unknown:" + it.f.id;
    let g = groups.find((g) => g.key === key && it.sc.known && g.items.every((x) => { const r = x.f.avgKw / Math.max(1e-9, it.f.avgKw); return r >= 0.6 && r <= 1 / 0.6; }));
    if (!g) { g = { key, m: it.sc.known ? it.sc.best.m : null, items: [], symptoms: [] }; groups.push(g); }
    g.items.push(it);
  }
  // 2) iyerarxiya: eyni vaxtda baş verən aşağı səviyyəli qrup yuxarının əlaməti olur
  const days = (it) => { const s = new Date(it.f.start), e = new Date(it.f.end); return [s, e]; };
  const overlap = (a, b) => { const [as, ae] = days(a), [bs, be] = days(b), lo = Math.max(as, bs), hi = Math.min(ae, be); return hi < lo ? 0 : (hi - lo) / 864e5 + 1; };
  for (const child of groups) {
    if (!child.m) continue;
    for (const par of groups) {
      if (par === child || !par.m || par.m.lv >= child.m.lv || !(DX_PARENT[par.m.id] || []).includes(child.m.id) || par.parent) continue;
      // "eyni vaxtda": eyni günün hissəsi, və ya cədvəl səbəbi (cədvəl / bayram / setback) boş saatlardakı əlaməti izah edir
      const schedLike = ["sched_off", "holiday", "setback"].includes(par.m.id), parts = new Set(par.items.map((x) => x.f.part));
      if (!child.items.every((c) => parts.has(c.f.part) || (schedLike && c.f.part !== "work"))) continue;
      const ov = child.items.reduce((a, c) => a + Math.max(...par.items.map((p) => overlap(c, p))), 0), cd = child.items.reduce((a, c) => a + c.f.days, 0);
      if (cd > 0 && ov / cd >= 0.5) { child.parent = par; par.symptoms.push(child); break; }
    }
  }
  const roots = groups.filter((g) => !g.parent);
  const kwh = (g) => g.items.reduce((a, x) => a + x.f.excess, 0) + g.symptoms.reduce((a, s) => a + kwh(s), 0);
  roots.forEach((g) => { g.kwh = kwh(g); g.conf = g.m ? g.items.reduce((a, x) => a + x.sc.best.p, 0) / g.items.length : 0; });
  roots.sort((a, b) => (!!b.m - !!a.m) || b.kwh - a.kwh);
  return { items, roots, nFind: items.length, nRoot: roots.length };
}

function pDiag(P) {
  const R = S.R, X = (en, az) => (S.lang === "az" ? az : en), L2 = (p) => (S.lang === "az" ? p[1] : p[0]), tf = S.cfg.tariff || 0.125;
  const D = diagnose(R);
  if (!D) { P.innerHTML = ""; return; }
  const known = D.roots.filter((g) => g.m), unk = D.roots.filter((g) => !g.m);
  const merged = known.filter((g) => g.items.length > 1 || g.symptoms.length);
  const big = known[0];
  const fid = (it) => `<span class="dx-id">${it.f.id}</span>`;
  const hyp = (it) => it.sc.top.map((x) => `<div class="dx-h"><span>${L2(x.m.n)}</span><i style="--w:${Math.round(100 * x.p)}%"></i><b>${Math.round(100 * x.p)}%</b></div>`).join("");
  const sig = (it) => { const n = it.feat.num, F = it.feat.F; return [
    [X("Part of day", "Günün hissəsi"), t_part(it.f.part)],
    [X("Outdoor temperature", "Xarici temperatur"), R.hasT ? `${n.T.toFixed(1)} °C · ${F.hotT ? X("hot", "isti") : F.coldT ? X("cold", "soyuq") : X("neutral", "neytral")}` : "—"],
    [X("Reacts to temperature", "Temperatura həssaslıq"), `r = ${n.tc.toFixed(2)}`],
    [X("Extra power", "Əlavə güc"), `${nf(n.kw)} ${X("kW", "kVt")} · ${(100 * n.rel).toFixed(0)}% ${X("of work-hour load", "iş saatı yükünün")}`],
    [X("Shape", "Forma"), `${F.flat ? X("flat (constant load)", "düz (sabit yük)") : X("varies by hour", "saat-saat dəyişir")} · ${F.abrupt ? X("sudden start", "birdən başlayır") : F.ramp ? X("grows gradually", "yavaş artır") : "—"}`],
    [X("Duration", "Müddət"), it.f.recurring ? X("all year", "il boyu") : `${it.f.days} ${X("days", "gün")}`],
  ].map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join(""); };
  const card = (g, i) => {
    const m = g.m, occ = g.items.length, sym = g.symptoms;
    return `<div class="card dx-card" style="--lv:var(--dx${m.lv})">
      <div class="dx-top"><span class="dx-lv">${m.lv} · ${L2(DX_LEVEL[m.lv])}</span><span class="dx-conf">${X("confidence", "ehtimal")} ${Math.round(100 * g.conf)}%</span></div>
      <h3>${i + 1}. ${L2(m.n)}</h3>
      <div class="dx-kpi"><div><b>${nf(g.kwh)}</b> ${X("kWh", "kVt·saat")}</div><div><b>${nf(g.kwh * tf)}</b> AZN</div><div><b>${occ}</b> ${X(occ > 1 ? "occurrences" : "occurrence", "dəfə baş verib")}</div><div>${L2(DX_COST[m.cost])}</div></div>
      <div class="dx-ids">${X("Receipts", "Qəbzlər")}: ${g.items.map(fid).join(" ")}${sym.length ? ` · ${X("symptoms", "əlamətlər")}: ${sym.map((s) => s.items.map(fid).join(" ")).join(" ")}` : ""}</div>
      ${occ > 1 ? `<div class="dx-note">${X(`One root cause behind ${occ} receipts with the same signature and similar power — one fix removes all of them.`, `${occ} qəbzin arxasında eyni imza və oxşar güc var — bir kök səbəb, bir düzəliş hamısını aradan qaldırır.`)}</div>` : ""}
      ${sym.length ? `<div class="dx-note sym">${sym.map((s) => X(`${s.items.map((x) => x.f.id).join(", ")} (“${L2(s.m.n)}”) happens at the same time and sits below this cause in the system hierarchy → shown as a symptom, its kWh is included here once.`, `${s.items.map((x) => x.f.id).join(", ")} („${L2(s.m.n)}”) eyni vaxtda baş verir və sistem iyerarxiyasında bu səbəbdən aşağıdadır → əlamət kimi göstərilir, kVt·saatı burada bir dəfə sayılır.`)).join("<br>")}</div>` : ""}
      <div class="dx-cols"><div><div class="tiny">${X("Check first", "Əvvəl yoxlayın")}</div><ol>${m.chk.map((c) => `<li>${L2(c)}</li>`).join("")}</ol></div>
        <div><div class="tiny">${X("Fix", "Həll")}</div><p>${L2(m.fix)}</p></div></div>
      <table class="dx-db"><tr><td>${X("Equipment", "Avadanlıq")}</td><td>${L2(m.eq)}</td></tr>
        <tr><td>${X("Seen on the main meter as", "Əsas sayğacda imzası")}</td><td>${L2(m.sym)}</td></tr>
        <tr><td>${X("Limit of the main meter", "Əsas sayğacın məhdudiyyəti")}</td><td>${L2(m.lim)}</td></tr>
        <tr><td>${X("Direct measurement (sensor)", "Birbaşa ölçmə (sensor)")}</td><td><b>${L2(m.ind)}</b></td></tr>
        <tr><td>${X("Physical proof", "Fiziki sübut")}</td><td>${L2(m.proof)}</td></tr>
        <tr><td>${X("Energy impact (source)", "Enerji təsiri (mənbə)")}</td><td>${L2(m.impact)}</td></tr>
        <tr><td>${X("Sources", "Mənbələr")}</td><td>${m.src.map((k) => `<a href="${SRC[k].u}" target="_blank" rel="noopener">${SRC[k].t}</a>`).join("<br>")}</td></tr></table>
      <details class="dx-more"><summary>${X("Why this cause? Signature and alternatives", "Niyə bu səbəb? İmza və alternativlər")}</summary>
        ${g.items.map((it) => `<div class="dx-why"><div class="dx-wt">${it.f.id} · ${it.f.recurring ? X("all year", "il boyu") : it.f.start + " – " + it.f.end}</div><table class="dx-t">${sig(it)}</table><div class="tiny" style="margin-top:8px">${X("Most likely causes", "Ən ehtimallı səbəblər")}</div>${hyp(it)}</div>`).join("")}
      </details></div>`;
  };
  const unkCard = (g) => { const it = g.items[0];
    return `<div class="card dx-card unk"><div class="dx-top"><span class="dx-lv">?</span><span class="dx-conf">${X("no match in the library", "kitabxanada uyğunluq yoxdur")}</span></div>
      <h3>${X("Unknown anomaly", "Naməlum anomaliya")} · ${it.f.id}</h3>
      <div class="dx-kpi"><div><b>${nf(it.f.excess)}</b> ${X("kWh", "kVt·saat")}</div><div><b>${nf(it.f.excess * tf)}</b> AZN</div></div>
      <p class="small">${X("Vatora does not invent a cause: the signature does not fit any of the " + DX_LIB.filter((m) => m.meter).length + " meter-visible faults in the database well enough. Closest guesses are below. If you know what happened, write it — next time a period with the same signature appears, Vatora will suggest it.", "Vatora səbəb uydurmur: imza bazadakı " + DX_LIB.filter((m) => m.meter).length + " sayğacda görünən nasazlığın heç birinə kifayət qədər uyğun deyil. Ən yaxın təxminlər aşağıdadır. Nə baş verdiyini bilirsinizsə, yazın — eyni imzalı dövr növbəti dəfə gələndə Vatora onu təklif edəcək.")}</p>
      ${it.memo ? `<div class="dx-note">${X("Your earlier note for a similar period", "Oxşar dövr üçün əvvəlki qeydiniz")}: <b>${it.memo.m.text}</b></div>` : ""}
      <table class="dx-t">${sig(it)}</table>${hyp(it)}
      <div class="dx-memo"><input id="dxm-${it.f.id}" placeholder="${X("e.g. a new server rack was installed", "məs. yeni server şkafı quraşdırılıb")}"><button class="btn" data-dxm="${it.f.id}">${X("Save to library", "Kitabxanaya əlavə et")}</button></div></div>`; };
  P.innerHTML = `<div class="card lesson"><div class="tiny">${X("Diagnosis", "Diaqnoz")}</div><p>${X(
      `Each receipt's signature is compared with a sourced database of ${DX_LIB.length} faults (${DX_LIB.filter((m) => m.meter).length} visible on the main meter, ${DX_LIB.filter((m) => !m.meter).length} only with a sensor) across 5 system levels. Receipts with the same fault and similar power are one root cause; a cause higher in the system (schedule → plant → pumps → AHU → zone) absorbs a simultaneous lower-level receipt as its symptom, so nothing is counted twice (NIST hierarchical FDD, Schein & Bushby 2006). With only one main meter this is a ranked hypothesis, not proof.`,
      `Hər qəbzin imzası 5 sistem səviyyəsi üzrə mənbəli ${DX_LIB.length} nasazlıqdan ibarət baza ilə tutuşdurulur (${DX_LIB.filter((m) => m.meter).length}-i əsas sayğacda görünür, ${DX_LIB.filter((m) => !m.meter).length}-i yalnız sensorla). Eyni nasazlıq və oxşar gücə malik qəbzlər bir kök səbəbdir; sistemdə yuxarıda duran səbəb (cədvəl → istehsal → nasoslar → AHU → zona) eyni vaxtda baş verən aşağı səviyyəli qəbzi öz əlaməti kimi altına alır, heç nə iki dəfə sayılmır (NIST iyerarxik diaqnoz, Schein & Bushby 2006). Tək əsas sayğacla bu, sübut yox, sıralanmış fərziyyədir.`)}</p></div>
    <div class="grid qgrid" style="margin-top:16px">
      <div class="card"><div class="tiny">${X("Receipts", "Qəbzlər")}</div><div class="v">${D.nFind}</div></div>
      <div class="card"><div class="tiny">${X("Root causes", "Kök səbəblər")}</div><div class="v">${known.length}${unk.length ? ` <small>+ ${unk.length} ${X("unknown", "naməlum")}</small>` : ""}</div></div>
      <div class="card"><div class="tiny">${X("Largest cause", "Ən böyük səbəb")}</div><div class="v" style="font-size:17px;line-height:1.3">${big ? L2(big.m.n) : "—"}</div></div>
      <div class="card"><div class="tiny">${X("Merged by root cause", "Kök səbəbə görə birləşən")}</div><div class="v">${merged.length ? merged.reduce((a, g) => a + g.items.length + g.symptoms.reduce((b, s) => b + s.items.length, 0), 0) : 0}</div></div>
    </div>
    ${known.map(card).join("")}${unk.map(unkCard).join("")}
    <div class="card" style="margin-top:16px"><h3>${X("Faults the main meter cannot see — need a sensor or BMS trend", "Əsas sayğacın görmədiyi nasazlıqlar — sensor və ya BMS trendi lazımdır")}</h3>
      <div class="sub">${X("These are in the database but are never guessed from the meter. Vatora Node (current clamps, ΔP, vibration, temperature) would confirm them.", "Bunlar bazadadır, amma sayğacdan heç vaxt təxmin edilmir. Vatora Düyünü (cərəyan sıxacı, ΔP, vibrasiya, temperatur) onları təsdiqləyər.")}</div>
      <table class="dx-db wide"><tr><th>${X("Equipment", "Avadanlıq")}</th><th>${X("Fault", "Nasazlıq")}</th><th>${X("Direct measurement", "Birbaşa ölçmə")}</th><th>${X("Proxy and its limit", "Dolayı göstərici və məhdudiyyəti")}</th><th>${X("Source", "Mənbə")}</th></tr>
      ${DX_LIB.filter((m) => !m.meter).map((m) => `<tr><td>${L2(m.eq)}</td><td>${L2(m.n)}</td><td><b>${L2(m.ind)}</b>${m.note ? `<div class="small muted">${L2(m.note)}</div>` : ""}</td><td>${L2(m.lim)}</td><td>${m.src.map((k) => `<a href="${SRC[k].u}" target="_blank" rel="noopener">${SRC[k].t.split(" — ")[0]}</a>`).join("<br>")}</td></tr>`).join("")}</table>
      <div class="small muted" style="margin-top:10px">${X("Removed for lack of a source", "Mənbəsi tapılmadığı üçün çıxarılıb")}: ${DX_REMOVED.map((r) => (S.lang === "az" ? r[2] : r[1])).join(", ")}. ${X("Team hypotheses, not in the database until a source is found", "Komanda fərziyyələri, mənbə tapılana qədər bazada deyil")}: ${DX_HYP.map((h) => L2(h)).join("; ")}. ${X("Condition weights are the team's initial choice, not from a source — to be calibrated on real data.", "Şərt çəkiləri mənbədən deyil, komandanın ilkin seçimidir — real data ilə kalibrlənməlidir.")}</div></div>`;
  P.querySelectorAll("[data-dxm]").forEach((b) => (b.onclick = () => {
    const it = D.items.find((x) => x.f.id === b.dataset.dxm), v = (P.querySelector("#dxm-" + it.f.id).value || "").trim(); if (!v) return;
    DX_MEMO.push({ text: v, F: it.feat.F, at: new Date().toISOString().slice(0, 10) }); try { Store.set("dxmemo", DX_MEMO); } catch (e) {}
    b.textContent = X("Saved", "Yadda saxlandı"); b.disabled = true;
  }));
}
function t_part(p) { const az = { work: "iş saatları", nonwork: "qeyri-iş günü", night: "gecə", early: "səhər tezdən", evening: "axşam" }, en = { work: "work hours", nonwork: "non-work day", night: "night", early: "early morning", evening: "evening" }; return (S.lang === "az" ? az : en)[p] || p; }
