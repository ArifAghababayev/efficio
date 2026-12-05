/* ---------- Təmizləmə səhifəsi: sayğac yoxlaması, qaydanın özünü təmizləməsi, ASHRAE G14 ---------- */
const CL_TXT = {
  az: {
    parts: { work: "İş saatları", nonwork: "Qeyri-iş günü", night: "Gecə", early: "Səhər tezdən", evening: "Axşam" }, cls: { full: "dolu bina", partial: "qismən dolu", empty: "boş bina" },
    lesson_t: "Niyə təmizləmə", lesson: "ASHRAE Great Energy Predictor III (Kaggle, 2019, 1400+ bina) yarışının qalib həllərinin analizi göstərdi ki, qalibləri ayıran model yox, datanın təmizlənməsi olub: aylarla sıfır göstərən sayğaclar, səhv vahidlər, qırıq dövrlər atılıb. Vatora eyni dərsi iki səviyyədə tətbiq edir: əvvəl sayğac xətaları tapılır, sonra qayda israf günlərini normanın hesabından özü çıxarır. Sayğac xətası israf deyil: onu israf saymaq da, normaya qatmaq da nəticəni korlayır.",
    k_in: "Fayldakı saatlar", k_used: "Analizə düşən saatlar", k_rem: "Çıxarılan saatlar", k_fix: "Bərpa olunan dəyərlər",
    checks: {
      gap: ["Boş saatlar", "Faylda olmayan saatlar. Analiz olan saatlarla aparılır.", "hesabat"],
      dup: ["Təkrar saatlar", "Eyni saat bir neçə dəfə yazılıb. Orta götürülür.", "birləşdirildi"],
      neg: ["Mənfi göstərici", "Enerji sərfiyyatı mənfi ola bilməz: sayğac və ya yazılış xətası.", "çıxarıldı"],
      zero: ["Sıfır göstərici", "Binanın gecə də baza yükü var, tam sıfır sayğac və ya rabitə kəsintisidir.", "çıxarıldı"],
      stuck: ["Donmuş sayğac", "Eyni dəyər ≥6 saat dalbadal: sayğac göstəricini yeniləməyib.", "çıxarıldı"],
      spike: ["Tək saatlıq sıçrayış", "Eyni saat, eyni gün tipi, ±14 günün medianından ≥3 dəfə çox. Yoxsa bir saat bütöv günü israflı göstərir.", "çıxarıldı"],
      temp: ["Temperatur xətası", "−40…55 °C-dən kənar və ya qonşu saatlardan ≥8 °C sıçrayış. Qonşu saatlardan bərpa olunur.", "bərpa"],
      occ: ["İnsan sayı xətası", "Mənfi və ya pikin 3 qatından çox. Qonşu saatlardan bərpa olunur.", "bərpa"],
      scale: ["Vahid sıçrayışı", "Günlük cəm əvvəlki 7 günün medianından ≥8 dəfə fərqli. ~1000 dəfədirsə Vt·saat / MVt·saat qarışmasıdır → o gün kVt·saata çevrilir; başqa böyük sıçrayış → gün çıxarılır.", "düzəldildi"],
    },
    clean_ok: "təmiz", hours: "saat", days: "gün", strip_t: "İlin xəritəsi", strip_s: "Hər sütun bir gün, hər sətir bir saat. Rəngli xanalar: tapılan xətalar.",
    leg_rem: "çıxarıldı", leg_fix: "bərpa olundu", leg_gap: "boş saat", items_t: "Tapılan hallar", col_from: "Başlanğıc", col_to: "Son", col_n: "Saat", col_v: "Dəyər", col_ref: "Gözlənilən",
    cmp_t: "Təmizləməsiz nə olardı?", cmp_s: "Eyni fayl sayğac yoxlaması olmadan hesablanır və nəticələr müqayisə olunur.", cmp_btn: "Müqayisə et", cmp_with: "Təmizləmə ilə", cmp_without: "Təmizləməsiz",
    cmp_f: "Tapıntılar", cmp_k: "İsraf, kVt·saat", cmp_extra: "Yalnız təmizləməsiz hesabda çıxan tapıntılar (sayğac xətasından yaranan saxta israf)", cmp_none: "Fərq yoxdur: bu faylda sayğac xətası nəticəyə təsir etmir.",
    self_t: "Təmizləmə dövrləri", self_s: "1-ci dövr normanı əkizlərin aşağı kvantilindən (q25) hesablayır. Tapılan israf günləri əkiz hovuzundan çıxarılır və norma yenidən hesablanır. Nəticə 4–5-ci dövrdə sabitləşir.",
    it: "Dövr", it_k: "İsraflı saatlardakı artıq, kVt·saat", it_h: "İsraflı sayılan saatlar",
    sig_t: "σ necə ölçülür", sig_s: "Hər vahid üçün gündəlik artıqların paylanması. Mərkəz paylanmanın zirvəsidir (KDE modası). σ yalnız zirvədən aşağı tərəfdən ölçülür (1,4826 × median məsafə), çünki israf yalnız yuxarı tərəfə düşür və tərəddüd ölçüsünü şişirtməməlidir.",
    unit: "Vahid", center: "mərkəz", flagged: "israflı günlər", normal: "normal günlər", thr: "qəbul həddi 2σ",
    g14_t: "ASHRAE Guideline 14 göstəriciləri", g14_s: "İsrafsız saatlarda normanın faktiki istehlakı nə qədər dəqiq izlədiyi. Beynəlxalq standartda enerji modeli üçün qəbul həddləri.",
    cvh: "Saatlıq CV(RMSE)", nmbeh: "Saatlıq NMBE", cvm: "Aylıq CV(RMSE)", nmbem: "Aylıq NMBE", lim: "hədd", pass: "uyğundur", fail: "uyğun deyil",
    g14_note: "Qeyd: norma hər saatın öz əkizlərindən hesablanır və o saatın özü də əkizlər arasındadır; göstəricilər nümunədaxili ölçüdür, proqnoz dəqiqliyi deyil.",
    mon_t: "Aylar üzrə: faktiki və norma (yalnız israfsız saatlar)", act: "faktiki", norm: "norma",
  },
  en: {
    parts: { work: "Work hours", nonwork: "Non-work day", night: "Night", early: "Early morning", evening: "Evening" }, cls: { full: "occupied", partial: "partly occupied", empty: "empty" },
    lesson_t: "Why cleaning", lesson: "The analysis of winning solutions of ASHRAE Great Energy Predictor III (Kaggle, 2019, 1400+ buildings) showed that what set the winners apart was not the model but data cleaning: meters reading zero for months, wrong units and broken periods were removed. Vatora applies the same lesson on two levels: meter errors are found first, then the rule removes waste days from the norm by itself. A meter error is not waste: counting it as waste or feeding it into the norm both spoil the result.",
    k_in: "Hours in file", k_used: "Hours analysed", k_rem: "Hours removed", k_fix: "Values restored",
    checks: {
      gap: ["Missing hours", "Hours absent from the file. Analysis uses the hours present.", "report"],
      dup: ["Duplicate hours", "The same hour written more than once. Averaged.", "merged"],
      neg: ["Negative reading", "Energy use cannot be negative: meter or entry error.", "removed"],
      zero: ["Zero reading", "The building has a base load even at night; an exact zero is a meter or link outage.", "removed"],
      stuck: ["Frozen meter", "Same value ≥6 hours in a row: the meter stopped updating.", "removed"],
      spike: ["One-hour spike", "≥3× the median of the same hour, same day type, ±14 days. Otherwise one hour makes the whole day look wasteful.", "removed"],
      temp: ["Temperature error", "Outside −40…55 °C or a ≥8 °C jump from neighbouring hours. Restored from neighbours.", "restored"],
      occ: ["Occupancy error", "Negative or more than 3× the peak. Restored from neighbours.", "restored"],
      scale: ["Unit jump", "Daily total ≥8× different from the median of the previous 7 days. If ~1000× it is a Wh / MWh mix-up → that day is converted to kWh; any other large jump → the day is removed.", "fixed"],
    },
    clean_ok: "clean", hours: "h", days: "days", strip_t: "Year map", strip_s: "Each column is a day, each row an hour. Coloured cells: errors found.",
    leg_rem: "removed", leg_fix: "restored", leg_gap: "missing hour", items_t: "Cases found", col_from: "Start", col_to: "End", col_n: "Hours", col_v: "Value", col_ref: "Expected",
    cmp_t: "What would happen without cleaning?", cmp_s: "The same file is computed without meter checks and the results are compared.", cmp_btn: "Compare", cmp_with: "With cleaning", cmp_without: "Without cleaning",
    cmp_f: "Findings", cmp_k: "Waste, kWh", cmp_extra: "Findings that appear only without cleaning (false waste caused by meter errors)", cmp_none: "No difference: meter errors do not affect the result in this file.",
    self_t: "Cleaning iterations", self_s: "Iteration 1 takes the norm from the lower quantile of twins (q25). Waste days found are removed from the twin pool and the norm is recomputed. The result settles by iteration 4–5.",
    it: "Iteration", it_k: "Excess in waste hours, kWh", it_h: "Hours counted as waste",
    sig_t: "How σ is measured", sig_s: "Distribution of daily excess for each unit. The centre is the peak of the distribution (KDE mode). σ is measured only from the side below the peak (1.4826 × median distance), because waste only falls on the upper side and must not inflate the noise scale.",
    unit: "Unit", center: "centre", flagged: "waste days", normal: "normal days", thr: "acceptance 2σ",
    g14_t: "ASHRAE Guideline 14 metrics", g14_s: "How closely the norm follows actual use in waste-free hours. Acceptance limits for energy models in the international standard.",
    cvh: "Hourly CV(RMSE)", nmbeh: "Hourly NMBE", cvm: "Monthly CV(RMSE)", nmbem: "Monthly NMBE", lim: "limit", pass: "pass", fail: "fail",
    g14_note: "Note: the norm is computed from each hour's twins, and the hour itself is among them; these are in-sample metrics, not forecast accuracy.",
    mon_t: "By month: actual vs norm (waste-free hours only)", act: "actual", norm: "norm",
  },
  ru: {
    parts: { work: "Рабочие часы", nonwork: "Нерабочий день", night: "Ночь", early: "Раннее утро", evening: "Вечер" }, cls: { full: "здание заполнено", partial: "частично", empty: "пустое здание" },
    lesson_t: "Зачем очистка", lesson: "Анализ решений-победителей ASHRAE Great Energy Predictor III (Kaggle, 2019, 1400+ зданий) показал: победителей отличала не модель, а очистка данных — счётчики с нулями месяцами, неверные единицы и разрывы удалялись. Vatora применяет тот же урок на двух уровнях: сначала находятся ошибки счётчика, затем правило само исключает дни потерь из расчёта нормы. Ошибка счётчика — не потеря: считать её потерей или включать в норму одинаково портит результат.",
    k_in: "Часов в файле", k_used: "Часов в анализе", k_rem: "Исключено часов", k_fix: "Восстановлено значений",
    checks: {
      gap: ["Пропущенные часы", "Часы, которых нет в файле. Анализ идёт по имеющимся.", "отчёт"],
      dup: ["Повторы часов", "Один и тот же час записан несколько раз. Берётся среднее.", "объединено"],
      neg: ["Отрицательное значение", "Потребление не может быть отрицательным: ошибка счётчика или записи.", "исключено"],
      zero: ["Нулевое значение", "У здания есть базовая нагрузка и ночью; ровный ноль — сбой счётчика или связи.", "исключено"],
      stuck: ["Зависший счётчик", "Одно и то же значение ≥6 часов подряд: счётчик не обновлялся.", "исключено"],
      spike: ["Скачок за один час", "≥3× медианы того же часа, того же типа дня, ±14 дней. Иначе один час делает весь день «потерей».", "исключено"],
      temp: ["Ошибка температуры", "Вне −40…55 °C или скачок ≥8 °C от соседних часов. Восстановлено по соседним.", "восстановлено"],
      occ: ["Ошибка числа людей", "Отрицательное или больше 3× пика. Восстановлено по соседним.", "восстановлено"],
      scale: ["Скачок единиц", "Суточная сумма отличается ≥8× от медианы 7 предыдущих дней. Если ~1000× — путаница Вт·ч / МВт·ч → день переводится в кВт·ч; иной большой скачок → день исключается.", "исправлено"],
    },
    clean_ok: "чисто", hours: "ч", days: "дн.", strip_t: "Карта года", strip_s: "Каждый столбец — день, каждая строка — час. Цветные клетки: найденные ошибки.",
    leg_rem: "исключено", leg_fix: "восстановлено", leg_gap: "пропуск", items_t: "Найденные случаи", col_from: "Начало", col_to: "Конец", col_n: "Часов", col_v: "Значение", col_ref: "Ожидалось",
    cmp_t: "Что было бы без очистки?", cmp_s: "Тот же файл считается без проверки счётчика, результаты сравниваются.", cmp_btn: "Сравнить", cmp_with: "С очисткой", cmp_without: "Без очистки",
    cmp_f: "Находки", cmp_k: "Потери, кВт·ч", cmp_extra: "Находки, которые появляются только без очистки (ложные потери из-за ошибок счётчика)", cmp_none: "Разницы нет: ошибки счётчика в этом файле не влияют на результат.",
    self_t: "Итерации очистки", self_s: "Итерация 1 берёт норму из нижнего квантиля двойников (q25). Найденные дни потерь исключаются из пула двойников, норма пересчитывается. К 4–5-й итерации результат стабилизируется.",
    it: "Итерация", it_k: "Избыток в часах потерь, кВт·ч", it_h: "Часов отнесено к потерям",
    sig_t: "Как измеряется σ", sig_s: "Распределение суточного избытка по каждой единице. Центр — пик распределения (мода KDE). σ измеряется только по стороне ниже пика (1,4826 × медианное расстояние): потери лежат только сверху и не должны раздувать шкалу шума.",
    unit: "Единица", center: "центр", flagged: "дни потерь", normal: "обычные дни", thr: "порог 2σ",
    g14_t: "Показатели ASHRAE Guideline 14", g14_s: "Насколько точно норма следует фактическому потреблению в часы без потерь. Пороги приёмки энергомодели по международному стандарту.",
    cvh: "Почасовой CV(RMSE)", nmbeh: "Почасовой NMBE", cvm: "Месячный CV(RMSE)", nmbem: "Месячный NMBE", lim: "порог", pass: "соответствует", fail: "не соответствует",
    g14_note: "Примечание: норма считается по двойникам каждого часа, и сам час входит в их число; это показатели на обучающей выборке, а не точность прогноза.",
    mon_t: "По месяцам: факт и норма (только часы без потерь)", act: "факт", norm: "норма",
  },
};
function clT() { return CL_TXT[S.lang] || CL_TXT.az; }
function cloneRaw() { const r = S.raw.map((x) => ({ ...x })); r.dup = S.raw.dup; r.notes = S.raw.notes; return r; }
/* ---- sınaq: cari dataya süni sayğac xətaları əlavə edib təmizləmənin nə etdiyini göstərmək (fayla yazılmır) ---- */
const SIM_T = {
  az: { t: "Sınaq: təmizləməni öz gözünlə gör", s: "Cari dataya 25 süni sayğac xətası əlavə olunur: 2 mənfi, 6 sıfır, 10 saat donmuş sayğac, 4 tək saatlıq sıçrayış, 2 temperatur və 1 adam sayı xətası. Yüklənmiş fayla toxunulmur.", on: "Sınaq rejimi: dataya 25 süni sayğac xətası əlavə olunub. Aşağıdakı kartlar onları tapır; “Təmizləməsiz nə olardı” düyməsi fərqi göstərir.", b1: "Xətaları əlavə et", b2: "Orijinal dataya qayıt" },
  en: { t: "Try it: see cleaning at work", s: "Adds 25 artificial meter errors to the current data: 2 negative, 6 zero, a 10-hour frozen meter, 4 one-hour spikes, 2 temperature and 1 headcount glitch. The uploaded file is not touched.", on: "Test mode: 25 artificial meter errors were added. The cards below find them; “What if we did not clean” shows the difference.", b1: "Add errors", b2: "Back to original data" },
};
function simCard() {
  const t = SIM_T[S.lang === "az" ? "az" : "en"];
  return S.simBack ? `<div class="card simc on" style="margin-top:16px"><div><b>${t.t}</b><p>${t.on}</p></div><button class="btn" id="simb">${t.b2}</button></div>`
    : `<div class="card simc" style="margin-top:16px"><div><b>${t.t}</b><p>${t.s}</p></div><button class="btn pri" id="simb">${t.b1}</button></div>`;
}
function simDirty(raw) {
  const x = raw.map((r) => ({ ...r })), n = x.length;
  const at = (f, h) => { let i = Math.floor(f * n); while (i < n - 12 && new Date(x[i].ts).getUTCHours() !== h) i++; return i; };
  const spike = (i) => { x[i].kwh = Math.max(8 * x[i].kwh, 400); };
  x[at(0.30, 14)].kwh = -30; x[at(0.31, 15)].kwh = -25;                                  // mənfi
  { const i = at(0.45, 10); for (let k = 0; k < 6; k++) x[i + k].kwh = 0; }              // sıfır
  { const i = at(0.60, 9), v = x[i].kwh; for (let k = 0; k < 10; k++) x[i + k].kwh = v; } // donmuş
  [at(0.20, 11), at(0.52, 11), at(0.72, 11), at(0.88, 11)].forEach(spike);                 // tək saatlıq sıçrayış
  { const i = at(0.40, 13); if (x[i].temp !== null) { x[i].temp = 99; x[i + 30].temp = -70; } }
  { const i = at(0.66, 11); if (x[i].occ !== null) x[i].occ = 99999; }
  x.dup = raw.dup || 0; x.notes = raw.notes || [];
  return x;
}
function simToggle() {
  if (S.simBack) { S.raw = S.simBack.raw; S.R = S.simBack.R; S.simBack = null; }
  else {
    S.simBack = { raw: S.raw, R: S.R };
    S.raw = simDirty(S.raw);
    const ci = S.R.checkInfo, nt = S.R.notes;
    S.R = Engine.analyze(cloneRaw(), Detect.equipment(S.det.eq), S.cfg); S.R.checkInfo = ci; S.R.notes = nt;
  }
  S.cmpR = null; S.clOpen = null; render();
}
function pClean(P) {
  if (S.sub === 1) return pCleanSelf(P);
  if (S.sub === 2) return pCleanG14(P);
  const R = S.R, c = clT(), C = R.cleaning || { checks: [], rowsIn: R.rows.length, rowsUsed: R.rows.length };
  const by = Object.fromEntries(C.checks.map((k) => [k.key, k]));
  const order = ["gap", "dup", "neg", "zero", "stuck", "spike", "temp", "occ", "scale"];
  const removed = ["neg", "zero", "stuck", "spike"].reduce((a, k) => a + (by[k] ? by[k].n : 0), 0), fixed = ["temp", "occ"].reduce((a, k) => a + (by[k] ? by[k].n : 0), 0);
  const kp = [[c.k_in, nf(C.rowsIn + (by.dup ? by.dup.n : 0))], [c.k_used, nf(C.rowsUsed)], [c.k_rem, nf(removed)], [c.k_fix, nf(fixed)]];
  const card = (k) => {
    const x = by[k] || { n: 0, kwh: 0, items: [] }, [nm, ds, act] = c.checks[k], bad = x.n > 0;
    return `<div class="card clc ${bad ? "bad" : ""} ${S.clOpen === k ? "open" : ""}" data-k="${k}"><div class="clh"><span class="cld"></span><b>${nm}</b><span class="tag">${bad ? act : c.clean_ok}</span></div>
      <div class="v num">${nf(x.n)}<small> ${k === "scale" ? c.days : c.hours}</small></div><div class="small muted">${ds}</div>${bad && Math.abs(x.kwh) > 0.5 ? `<div class="small" style="margin-top:6px"><b class="num">${nf(x.kwh)}</b> ${U().kwh}</div>` : ""}</div>`;
  };
  const open = S.clOpen && by[S.clOpen] && by[S.clOpen].n ? by[S.clOpen] : null;
  const tbl = open ? `<div class="card" style="margin-top:16px"><h3>${c.items_t}: ${c.checks[open.key][0]}</h3><table class="t"><thead><tr><th>${c.col_from}</th><th>${c.col_to}</th><th>${c.col_n}</th><th>${c.col_v}</th><th>${c.col_ref}</th></tr></thead><tbody>${open.items.map((i) => `<tr><td class="num">${i[0].replace("T", " ")}</td><td class="num">${i[1].replace("T", " ")}</td><td class="num">${nf(i[2])}</td><td class="num">${nf(i[3], 1)}</td><td class="num">${i[4] == null ? "—" : nf(i[4], 1)}</td></tr>`).join("")}</tbody></table></div>` : "";
  P.innerHTML = `<div class="card lesson"><div class="tiny">${c.lesson_t}</div><p>${c.lesson}</p></div>
    ${simCard()}
    <div class="grid qgrid" style="margin-top:16px">${kp.map(([a, b]) => `<div class="card"><div class="tiny">${a}</div><div class="v">${b}</div></div>`).join("")}</div>
    <div class="grid clgrid" style="margin-top:16px">${order.map(card).join("")}</div>${tbl}
    <div class="card" style="margin-top:16px"><h3>${c.strip_t}</h3><div class="sub">${c.strip_s}</div>${yearStrip(C)}</div>
    <div class="card" style="margin-top:16px"><h3>${c.cmp_t}</h3><div class="sub">${c.cmp_s}</div><div id="cmp">${S.cmpR ? cmpTable() : `<button class="btn pri" id="cmpb">${c.cmp_btn}</button>`}</div></div>`;
  P.querySelectorAll(".clc").forEach((el) => (el.onclick = () => { S.clOpen = S.clOpen === el.dataset.k ? null : el.dataset.k; render(); }));
  const sb = $("#simb"); if (sb) sb.onclick = () => simToggle();
  const b = $("#cmpb"); if (b) b.onclick = () => { S.cmpR = Engine.analyze(cloneRaw(), Detect.equipment(S.det.eq), { ...S.cfg, noClean: true }); $("#cmp").innerHTML = cmpTable(); };
}
/* yeni saxta dövr yoxdursa da, xətalar mövcud dövrlərin içinə düşüb israfı şişirdə bilər */
function cmpShift(A, B) {
  const d = B.waste - A.waste, p = d / Math.max(1, A.waste);
  return S.lang === "az" ? `Yeni saxta dövr yoxdur, amma təmizləməsiz israf ${nf(Math.abs(d))} kVt·saat (${(100 * Math.abs(p)).toFixed(1)}%) ${d > 0 ? "çox" : "az"} çıxardı: sayğac xətaları mövcud dövrlərin içinə düşür.`
    : S.lang === "ru" ? `Новых ложных периодов нет, но без очистки потери были бы на ${nf(Math.abs(d))} кВт·ч (${(100 * Math.abs(p)).toFixed(1)}%) ${d > 0 ? "больше" : "меньше"}: ошибки счётчика попадают внутрь существующих периодов.`
    : `No new false periods, but without cleaning the waste would be ${nf(Math.abs(d))} kWh (${(100 * Math.abs(p)).toFixed(1)}%) ${d > 0 ? "higher" : "lower"}: meter errors fall inside existing periods.`;
}
function cmpTable() {
  const c = clT(), A = S.R, B = S.cmpR;
  const ov = (f, g) => f.part === g.part && f.start <= g.end && f.end >= g.start;
  const extra = B.findings.filter((f) => !A.findings.some((g) => ov(f, g)));
  return `<table class="t"><thead><tr><th></th><th>${c.cmp_with}</th><th>${c.cmp_without}</th></tr></thead><tbody>
    <tr><td>${c.cmp_f}</td><td class="num">${A.findings.length}</td><td class="num">${B.findings.length}</td></tr>
    <tr><td>${c.cmp_k}</td><td class="num">${nf(A.waste)}</td><td class="num">${nf(B.waste)}</td></tr></tbody></table>
    <div class="small" style="margin-top:12px"><b>${extra.length ? c.cmp_extra : Math.abs(B.waste - A.waste) > 0.005 * Math.max(1, A.waste) ? cmpShift(A, B) : c.cmp_none}</b></div>
    ${extra.length ? `<table class="t" style="margin-top:6px"><tbody>${extra.map((f) => `<tr><td>${c.parts[f.part] || f.part}</td><td class="num">${dfmt(f.start)} – ${dfmt(f.end)}</td><td class="num">${kwh(f.excess)}</td></tr>`).join("")}</tbody></table>` : ""}`;
}
function yearStrip(C) {
  const R = S.R, c = clT(), d0 = Date.parse(R.period.from), nd = Math.round((Date.parse(R.period.to) - d0) / 864e5) + 1;
  const cw = Math.max(1.5, Math.min(4, 1100 / nd)), ch = 4, W = nd * cw, H = 24 * ch;
  const cells = [], col = { removed: "var(--waste)", interpolated: "var(--volt)", fixed: "var(--volt)", report: "var(--ink3)" };
  for (const k of C.checks) {
    if (!k.n || k.key === "dup" || k.key === "scale") continue;
    for (const it of k.items) {
      const a = Date.parse(it[0] + ":00Z"), b = k.key === "gap" ? Date.parse(it[1] + ":00Z") - 36e5 : Date.parse(it[1] + ":00Z");
      const from = k.key === "gap" ? a + 36e5 : a;
      for (let t = from; t <= b; t += 36e5) { const d = Math.floor((t - d0) / 864e5), h = new Date(t).getUTCHours(); cells.push(`<rect x="${d * cw}" y="${h * ch}" width="${Math.max(cw, 2)}" height="${ch}" fill="${col[k.action] || col.report}"/>`); }
    }
  }
  const months = []; for (let m = 0; m < 12; m++) { const t = Date.UTC(new Date(d0).getUTCFullYear(), m, 1); const d = (t - d0) / 864e5; if (d >= 0 && d < nd) months.push(`<text x="${d * cw + 2}" y="${H + 12}" font-size="9" fill="var(--ink3)">${String(m + 1).padStart(2, "0")}</text>`); }
  return `<svg viewBox="0 0 ${W} ${H + 16}" style="width:100%;height:auto;display:block"><rect width="${W}" height="${H}" fill="var(--paper)" stroke="var(--line)"/>${cells.join("")}${months.join("")}</svg>
    <div class="small muted" style="margin-top:6px;display:flex;gap:16px"><span><i class="lg" style="background:var(--waste)"></i>${c.leg_rem}</span><span><i class="lg" style="background:var(--volt)"></i>${c.leg_fix}</span><span><i class="lg" style="background:var(--ink3)"></i>${c.leg_gap}</span></div>`;
}
function pCleanSelf(P) {
  const R = S.R, c = clT(), Hs = R.history || [];
  const mx = Math.max(1, ...Hs.map((h) => h.excess)), W = 560, H = 230, bw = W / Math.max(1, Hs.length);
  const bars = Hs.map((h, i) => { const bh = (h.excess / mx) * (H - 40); return `<rect x="${i * bw + bw * 0.2}" y="${H - 20 - bh}" width="${bw * 0.6}" height="${bh}" rx="4" fill="${i === Hs.length - 1 ? "var(--petrol)" : "var(--norm)"}"/><text x="${i * bw + bw / 2}" y="${H - 26 - bh}" text-anchor="middle" font-size="11" fill="var(--ink)">${nf(h.excess)}</text><text x="${i * bw + bw / 2}" y="${H - 5}" text-anchor="middle" font-size="11" fill="var(--ink3)">${c.it} ${h.it}${i === 0 ? " · q25" : ""}</text>`; }).join("");
  const us = (R.unitStats || []).filter((u) => u.days.length >= 20);
  if (!S.clUnit || !us.some((u) => u.unit === S.clUnit)) { const big = us.slice().sort((a, b) => b.segs.reduce((x, [p, q]) => x + q - p + 1, 0) - a.segs.reduce((x, [p, q]) => x + q - p + 1, 0))[0]; S.clUnit = big ? big.unit : null; }
  const u = us.find((x) => x.unit === S.clUnit);
  const lbl = (x) => `${c.parts[x.part] || x.part} · ${c.cls[x.unit.split("|")[1]] || x.unit.split("|")[1]}`;
  P.innerHTML = `<div class="grid" style="grid-template-columns:1fr 1fr;align-items:start"><div class="card"><h3>${c.self_t}</h3><div class="sub">${c.self_s}</div><svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;max-height:260px">${bars}</svg>
      <table class="t" style="margin-top:8px"><thead><tr><th>${c.it}</th><th>${c.it_h}</th><th>${c.it_k}</th></tr></thead><tbody>${Hs.map((h) => `<tr><td>${h.it}</td><td class="num">${nf(h.badHours)} (${pct(h.badShare)})</td><td class="num">${nf(h.excess)}</td></tr>`).join("")}</tbody></table></div>
    <div class="card"><h3>${c.sig_t}</h3><div class="sub">${c.sig_s}</div><div style="margin-bottom:10px"><b class="small">${c.unit}:</b> <select id="clu">${us.map((x) => `<option value="${x.unit}" ${x.unit === S.clUnit ? "selected" : ""}>${lbl(x)}</option>`).join("")}</select></div>${u ? sigmaHist(u) : ""}</div></div>`;
  const sel = $("#clu"); if (sel) sel.onchange = (e) => { S.clUnit = e.target.value; render(); };
}
function sigmaHist(u) {
  const c = clT(), flag = new Set(); for (const [a, b] of u.segs) for (let j = a; j <= b; j++) flag.add(j);
  const ex = u.ex, lo = Math.min(...ex, u.center - 4 * u.sigma), hi = Math.max(...ex, u.center + 4 * u.sigma), nb = 36, bw = (hi - lo) / nb || 1;
  const cnt = Array.from({ length: nb }, () => [0, 0]); ex.forEach((v, j) => { const b = Math.min(nb - 1, Math.floor((v - lo) / bw)); cnt[b][flag.has(j) ? 1 : 0]++; });
  const mx = Math.max(1, ...cnt.map((x) => x[0] + x[1])), W = 560, H = 220, px = (v) => ((v - lo) / (hi - lo)) * W, top = 20, base = H - 24;
  const bars = cnt.map(([n0, n1], i) => { const h0 = (n0 / mx) * (base - top), h1 = (n1 / mx) * (base - top); return `<rect x="${i * (W / nb) + 1}" y="${base - h0}" width="${W / nb - 2}" height="${h0}" fill="var(--norm)"/><rect x="${i * (W / nb) + 1}" y="${base - h0 - h1}" width="${W / nb - 2}" height="${h1}" fill="var(--waste)"/>`; }).join("");
  const band = `<rect x="${px(u.center - u.sigma)}" y="${top}" width="${px(u.center + u.sigma) - px(u.center - u.sigma)}" height="${base - top}" fill="rgba(11,59,79,.08)"/>`;
  const vl = (v, col, t, dash) => `<line x1="${px(v)}" x2="${px(v)}" y1="${top - 6}" y2="${base}" stroke="${col}" stroke-width="1.5" ${dash ? 'stroke-dasharray="4 3"' : ""}/><text x="${px(v) + 4}" y="${top - 8}" font-size="10.5" fill="${col}">${t}</text>`;
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto">${band}${bars}${vl(u.center, "var(--petrol)", c.center)}${vl(u.center + 2 * u.sigma, "var(--waste)", c.thr, true)}
    <line x1="0" x2="${W}" y1="${base}" y2="${base}" stroke="var(--line)"/><text x="0" y="${H - 6}" font-size="10" fill="var(--ink3)">${nf(lo, 1)} kVt</text><text x="${W}" y="${H - 6}" font-size="10" text-anchor="end" fill="var(--ink3)">${nf(hi, 1)} kVt</text></svg>
    <table class="t" style="margin-top:6px"><tbody><tr><td>σ</td><td class="num">${nf(u.sigma, 2)} kVt</td><td>${c.center}</td><td class="num">${nf(u.center, 2)} kVt</td></tr>
    <tr><td><i class="lg" style="background:var(--waste)"></i>${c.flagged}</td><td class="num">${flag.size}</td><td><i class="lg" style="background:var(--norm)"></i>${c.normal}</td><td class="num">${ex.length - flag.size}</td></tr></tbody></table>`;
}
function pCleanG14(P) {
  const R = S.R, c = clT(), g = R.g14;
  if (!g) { P.innerHTML = ""; return; }
  const m = [[c.cvh, g.cvH, 0.3, false], [c.nmbeh, g.nmbeH, 0.1, true], [c.cvm, g.cvM, 0.15, false], [c.nmbem, g.nmbeM, 0.05, true]];
  const cards = m.map(([n, v, lim, sym]) => { const ok = Number.isFinite(v) && Math.abs(v) <= lim, w = Math.min(100, (Math.abs(v) / lim) * 100);
    return `<div class="card g14 ${ok ? "ok" : "bad"}"><div class="tiny">${n}</div><div class="v num">${Number.isFinite(v) ? (v * 100).toFixed(1).replace(".", S.lang === "en" ? "." : ",") + "%" : "—"}</div>
      <div class="meter"><i style="width:${w}%"></i></div><div class="small muted">${c.lim}: ${sym ? "±" : "≤"}${Math.round(lim * 100)}% · <b class="${ok ? "okc" : "badc"}">${ok ? c.pass : c.fail}</b></div></div>`; }).join("");
  const mo = g.monthly || [], mx = Math.max(1, ...mo.map((x) => Math.max(x[1], x[2]))), W = 900, H = 220, bw = W / Math.max(1, mo.length);
  const bars = mo.map(([k, y, f], i) => { const hy = (y / mx) * (H - 40), hf = (f / mx) * (H - 40); return `<rect x="${i * bw + bw * 0.14}" y="${H - 22 - hy}" width="${bw * 0.34}" height="${hy}" rx="3" fill="var(--petrol)"/><rect x="${i * bw + bw * 0.52}" y="${H - 22 - hf}" width="${bw * 0.34}" height="${hf}" rx="3" fill="var(--norm)"/><text x="${i * bw + bw / 2}" y="${H - 6}" text-anchor="middle" font-size="11" fill="var(--ink3)">${k.slice(5)}.${k.slice(2, 4)}</text>`; }).join("");
  P.innerHTML = `<div class="card"><h3>${c.g14_t}</h3><div class="sub">${c.g14_s} · ${nf(g.hours)} ${c.hours}</div><div class="grid qgrid">${cards}</div><div class="small muted" style="margin-top:12px">${c.g14_note}</div></div>
    <div class="card" style="margin-top:16px"><h3>${c.mon_t}</h3><svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto">${bars}</svg>
    <div class="small muted" style="display:flex;gap:16px"><span><i class="lg" style="background:var(--petrol)"></i>${c.act}</span><span><i class="lg" style="background:var(--norm)"></i>${c.norm}</span></div></div>`;
}
