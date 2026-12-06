/* Zonalar → Qaydalar: təklif olunan idarəetmə qaydaları, hər biri statusu, bağlı nasazlığı və mənbəyi ilə.
   st: "on" — Vatora-da tətbiq olunub; "part" — qismən / tövsiyə kimi; "design" — yalnız dizayn (real BMS və ya Vatora Düyünü üçün). */
const ZR = [
  { st: "part", n: ["Pre-conditioning from the schedule", "Qrafikdən əvvəlcədən hazırlıq"],
    d: ["The schedule knows who comes tomorrow. A zone switches to comfort 1 hour before arrival.", "İş qrafiki sabah kimin gələcəyini bilir. Zona gəlişdən 1 saat əvvəl komfort rejiminə keçir."],
    w: ["Used in the Open-space map simulation (1 hour). PNNL: 30 minutes with optimal start, 1–2 hours without.", "Open space xəritəsinin simulyasiyasında işləyir (1 saat). PNNL: optimal başlama ilə 30 dəqiqə, onsuz 1–2 saat."],
    f: ["sched_off", "setback"], s: ["pnnlCk"] },
  { st: "on", n: ["Season lock", "Mövsüm kilidi"],
    d: ["Within the changeover range of outdoor temperature, heating and cooling cannot run in the same zone at the same time.", "Xarici temperatur keçid aralığındadırsa, isitmə ilə soyutma eyni zonada eyni anda işləyə bilməz."],
    w: ["The fix Vatora recommends for the heating–cooling clash (2025: W-04 + W-05, 22 381 kWh).", "Vatora-nın isitmə–soyutma toqquşması üçün tövsiyə etdiyi həlldir (2025: W-04 + W-05, 22 381 kVt·saat)."],
    f: ["clash"], s: ["pnnlMeta"] },
  { st: "on", n: ["Whitelist", "Ağ siyahı"],
    d: ["On non-work days all sockets are off; only the fridge, servers and the security system run.", "Qeyri-iş günü bütün rozetkalar sönür; yalnız soyuducu, server və təhlükəsizlik sistemi işləyir."],
    w: ["The fix Vatora recommends for office equipment and heaters (2025: W-07, W-06).", "Vatora-nın ofis avadanlığı və qızdırıcılar üçün tövsiyə etdiyi həlldir (2025: W-07, W-06)."],
    f: ["plugs", "heaters"], s: ["plug", "plug2"] },
  { st: "design", n: ["Schedule vs. turnstile mismatch", "Qrafik ilə turniket uyğunsuzluğu"],
    d: ["If the schedule says 40 people and the building has 5, a separate alert is raised.", "Qrafikdə 40, binada 5 nəfər varsa, ayrıca siqnal yaranır."],
    w: ["Not applied: the dataset has an occupancy count but no turnstile log or schedule per person.", "Tətbiq olunmur: datada adam sayı var, amma turniket jurnalı və şəxsi qrafik yoxdur."],
    f: ["holiday", "ahu_empty"], s: ["pnnlCk", "pnnlTrend"] },
  { st: "design", n: ["15-minute hysteresis", "Histerezis 15 dəqiqə"],
    d: ["A zone changes mode only after 15 minutes at zero people. A coffee break does not switch off the AC.", "Zonada adam sayı 15 dəqiqə ardıcıl sıfır olmasa rejim dəyişmir. Çaya çıxan işçiyə görə kondisioner sönmür."],
    w: ["Not applied: the data is hourly, minutes are not visible.", "Tətbiq olunmur: data saatlıqdır, dəqiqələr görünmür."],
    f: [], s: [] },
  { st: "design", n: ["Personal delay margin", "Fərdi gecikmə payı"],
    d: ["The 90th percentile of each person's leaving time over 2 months is learned; the zone stays ready until then.", "Hər işçinin son 2 ayda çıxış vaxtlarının 90%-i öyrənilir. Zona o vaxta qədər hazır saxlanılır."],
    w: ["Not applied: there is no per-person data.", "Tətbiq olunmur: işçi səviyyəsində data yoxdur."],
    f: [], s: [] },
  { st: "design", n: ["Fail-safe on lost connection", "Əlaqə itəndə"],
    d: ["If a smart socket loses connection, a heater switches off and a fridge stays on.", "Ağıllı rozetka əlaqəni itirsə: qızdırıcı sönür, soyuducu yanılı qalır."],
    w: ["Safety rule for the Vatora Node device; nothing to apply in the data.", "Vatora Düyünü cihazı üçün təhlükəsizlik qaydasıdır; datada tətbiq ediləcək bir şey yoxdur."],
    f: [], s: [] },
  { st: "design", n: ["Anonymous count", "Anonim say"],
    d: ["The camera processes the image on site; no picture or face is stored — only a number goes to the system.", "Kamera görüntünü yerində emal edir; nə şəkil, nə üz saxlanılır — sistemə yalnız rəqəm gedir."],
    w: ["Privacy principle for a future people counter.", "Gələcək adam sayğacı üçün məxfilik prinsipidir."],
    f: [], s: [] },
];
function pRules(P) {
  const X = (en, az) => (S.lang === "az" ? az : en), L2 = (p) => (S.lang === "az" ? p[1] : p[0]);
  const ST = { on: [X("In Vatora", "Vatora-da var"), "ok"], part: [X("Partly", "Qismən"), "part"], design: [X("Design only", "Yalnız dizayn"), "des"] };
  const fName = (id) => { const m = DX_LIB.find((x) => x.id === id); return m ? L2(m.n) : id; };
  const cnt = (k) => ZR.filter((r) => r.st === k).length;
  P.innerHTML = `<div class="card"><h3>${X("Proposed control rules — for a real BMS", "Təklif olunan idarəetmə qaydaları — real BMS-də tətbiq üçün")}</h3>
    <div class="sub">${X("How a BMS should behave to prevent the waste Vatora finds. These rules do not change any number in Vatora: they are the next step after diagnosis.", "Vatora-nın tapdığı israfın qarşısını almaq üçün BMS necə işləməlidir. Bu qaydalar Vatora-nın heç bir rəqəmini dəyişmir — diaqnozdan sonrakı addımdır.")}</div>
    <div class="zr-sum"><span class="zr-b ok">${ST.on[0]}: ${cnt("on")}</span><span class="zr-b part">${ST.part[0]}: ${cnt("part")}</span><span class="zr-b des">${ST.design[0]}: ${cnt("design")}</span></div>
    ${ZR.map((r) => `<div class="zr"><div class="zr-h"><b>${L2(r.n)}</b><span class="zr-b ${ST[r.st][1]}">${ST[r.st][0]}</span></div>
      <div class="muted">${L2(r.d)}</div>
      <div class="small zr-w">${L2(r.w)}</div>
      ${r.f.length ? `<div class="small">${X("Linked fault", "Bağlı nasazlıq")}: ${r.f.map((id) => `<a href="#" class="zr-l" onclick="document.querySelector('.navb[data-p=diag]').click();return false">${fName(id)}</a>`).join(", ")}</div>` : ""}
      <div class="small">${X("Source", "Mənbə")}: ${r.s.length ? r.s.map((k) => `<a href="${SRC[k].u}" target="_blank" rel="noopener">${SRC[k].t.split(" — ")[0].split(",")[0]}</a>`).join("; ") : `<span class="muted">${X("none — team design rule", "yoxdur — komandanın dizayn qaydası")}</span>`}</div></div>`).join("")}</div>`;
}
