/* Plain-language explanations for the Optimallaşdırma switches and Metodika sections, with an ⓘ button.
   Added on top of the teammate's page by LegacyPage.decorate(); his generated code is not edited. */

const T = {
  "0": {
    t: { az: "Ümumi girişlər — nədir?", en: "Common inputs — what is this?", ru: "Общие входные данные — что это?" },
    b: {
      az: [
        "Hesablamanın başladığı rəqəmlər buradadır: binanın sahəsi, işçi sayı (ştat), avadanlıq faylından hər sistemin illik istehlakı, binanın işlədiyi saatlar, tarif və CO₂ əmsalı.",
        "Hamısı yüklədiyiniz fayllardan götürülür. Faylda olmayan rəqəm (məsələn, ştat) varsa, onun necə təxmin edildiyi «Mənbə / niyə» sütununda yazılır.",
        "Tarifi və CO₂ əmsalını «Ayarlar» bölməsində dəyişə bilərsiniz — bütün AZN və CO₂ rəqəmləri dərhal yenidən hesablanır.",
      ],
      en: [
        "These are the numbers the calculation starts from: building area, staff, each system's annual use from the equipment file, the building's operating hours, the tariff and the CO₂ factor.",
        "All of them come from your files. If a number is missing (for example staff), the “Source / why” column says how it was estimated.",
        "You can change the tariff and CO₂ factor in Settings; every AZN and CO₂ figure is recalculated at once.",
      ],
      ru: [
        "Здесь числа, с которых начинается расчёт: площадь здания, штат, годовое потребление каждой системы из файла оборудования, часы работы здания, тариф и коэффициент CO₂.",
        "Всё берётся из ваших файлов. Если числа нет (например, штата), в столбце «Источник / почему» написано, как оно оценено.",
        "Тариф и коэффициент CO₂ меняются в «Настройках» — все суммы в AZN и CO₂ сразу пересчитываются.",
      ],
    },
  },
  A: {
    t: { az: "A · Çiller nasosları → VFD", en: "A · Chiller pumps → VFD", ru: "A · Насосы чиллера → ЧРП" },
    b: {
      az: [
        "<b>Nə var:</b> çillerdən soyuq suyu binaya vuran nasoslar. Bu gün onlar çiller işlədikcə həmişə 100% sürətlə fırlanır — hətta yazda, soyutma az lazım olanda da.",
        "<b>Nə dəyişir:</b> nasosa VFD (tezlik çeviricisi) qoyulur. Bu, mühərrikin sürətini tənzimləyən cihazdır: soyutma az lazımdırsa, nasos yavaş fırlanır.",
        "<b>Niyə qənaət edir:</b> nasosun gücü sürətlə kəskin düşür. Sürət yarıya enəndə güc təxminən dörddə birinə enir (biz konservativ olaraq «kvadrat» qanunu götürürük, fizika «kub» verir).",
        "<b>Təhlükəsizlik:</b> sürət heç vaxt 50%-dən aşağı düşmür — çillerin minimal su axını qorunur.",
        "<b>Açarı söndürsəniz:</b> bu tədbir ümumi qənaətdən çıxarılır, qalanlar dəyişmir.",
      ],
      en: [
        "<b>Today:</b> the pumps that push chilled water from the chillers run at 100% speed whenever the chillers run — even in spring, when little cooling is needed.",
        "<b>The change:</b> a VFD (variable frequency drive) is fitted. It sets the motor speed, so when little cooling is needed the pump turns slowly.",
        "<b>Why it saves:</b> pump power falls steeply with speed. At half speed power drops to about a quarter (we use the conservative “square” law; physics gives “cube”).",
        "<b>Safety:</b> speed never goes below 50%, protecting the chiller's minimum water flow.",
        "<b>Switch off:</b> this measure is removed from the total; the others stay the same.",
      ],
      ru: [
        "<b>Сейчас:</b> насосы, подающие холодную воду от чиллеров, работают на 100% скорости, пока работают чиллеры, — даже весной, когда охлаждения нужно мало.",
        "<b>Что меняем:</b> ставится ЧРП (частотный преобразователь). Он задаёт скорость двигателя: если охлаждения нужно мало, насос крутится медленно.",
        "<b>Почему экономия:</b> мощность насоса резко падает со скоростью. При половинной скорости — примерно четверть (берём консервативный «квадратичный» закон, физика даёт «кубический»).",
        "<b>Безопасность:</b> скорость не опускается ниже 50% — минимальный расход воды через чиллер сохраняется.",
        "<b>Если выключить:</b> мера убирается из итога, остальные не меняются.",
      ],
    },
  },
  B: {
    t: { az: "B · AHU ventilyatorları → VFD + CO₂ (DCV)", en: "B · AHU fans → VFD + CO₂ (DCV)", ru: "B · Вентиляторы AHU → ЧРП + CO₂ (DCV)" },
    b: {
      az: [
        "<b>Nə var:</b> AHU — binaya təmiz hava verən böyük ventilyator qurğusudur. Bu gün ventilyator sabit sürətlə işləyir, hava artıqdırsa damper (qapaq) onu sıxır — enerji qapaqda itir.",
        "<b>Nə dəyişir:</b> ventilyatora VFD, otaqlara CO₂ sensoru qoyulur. DCV («tələbə görə ventilyasiya») adam azdırsa havanı azaldır, çoxdursa artırır.",
        "<b>Niyə qənaət edir:</b> 70% hava lazım olanda damperli fan hələ ~88% güc çəkir, VFD-li fan isə ~54% (ASHRAE 90.1 VFD əyrisi; EnergyPlus damper əyrisi). Üstəlik az xarici hava = az isitmə/soyutma.",
        "<b>Təhlükəsizlik:</b> fan heç vaxt 30%-dən aşağı düşmür — bu, ASHRAE 62.1-in minimum sahə normasından aşağı deyil (bu binada təxminən 17–18%); CO₂ normadan yuxarı qalxmır.",
        "<b>Açarı söndürsəniz:</b> bu tədbir ümumi qənaətdən çıxarılır.",
      ],
      en: [
        "<b>Today:</b> the AHU is the large fan unit that supplies fresh air. Its fan runs at fixed speed and a damper throttles extra air — the energy is lost at the damper.",
        "<b>The change:</b> a VFD on the fan and CO₂ sensors in rooms. DCV (demand-controlled ventilation) lowers airflow when few people are in and raises it when many are.",
        "<b>Why it saves:</b> at 70% airflow a damper-throttled fan still draws ~88% power, a VFD fan ~54% (ASHRAE 90.1 VFD curve; EnergyPlus damper curve). Less outdoor air also means less heating and cooling.",
        "<b>Safety:</b> the fan never drops below 30% — not below ASHRAE 62.1's minimum area rate (about 17–18% in this building); CO₂ stays within limits.",
        "<b>Switch off:</b> this measure is removed from the total.",
      ],
      ru: [
        "<b>Сейчас:</b> AHU — большая вентиляционная установка, подающая свежий воздух. Вентилятор крутится с постоянной скоростью, лишний воздух зажимает заслонка — энергия теряется на ней.",
        "<b>Что меняем:</b> ЧРП на вентилятор и датчики CO₂ в помещениях. DCV (вентиляция по потребности) уменьшает воздух, когда людей мало, и увеличивает, когда много.",
        "<b>Почему экономия:</b> при 70% воздуха вентилятор с заслонкой всё ещё берёт ~88% мощности, с ЧРП — ~54% (кривая ЧРП ASHRAE 90.1; кривая заслонки EnergyPlus). Меньше наружного воздуха — меньше нагрева и охлаждения.",
        "<b>Безопасность:</b> вентилятор не опускается ниже 30% — не ниже минимальной нормы площади ASHRAE 62.1 (в этом здании около 17–18%); CO₂ в норме.",
        "<b>Если выключить:</b> мера убирается из итога.",
      ],
    },
  },
  C: {
    t: { az: "C · İşıqlandırma → mövcudluq sensorları", en: "C · Lighting → occupancy sensors", ru: "C · Освещение → датчики присутствия" },
    b: {
      az: [
        "<b>Nə var:</b> işıqlar otaqda adam olub-olmamasından asılı olmayaraq bütün iş günü yanır.",
        "<b>Nə dəyişir:</b> otaqlara mövcudluq sensoru qoyulur. Otaq boşalanda bir neçə dəqiqə sonra işıq sönür, adam girəndə yanır.",
        "<b>Necə hesablanır:</b> işığın 60%-i sensorla idarə olunan otaqlardadır; 15%-i (dəhliz, təhlükəsizlik işığı) həmişə yanır. Qalan hissə saat-saat adam sayının ştata nisbətinə görə yanır.",
        "<b>Açarı söndürsəniz:</b> bu tədbir ümumi qənaətdən çıxarılır.",
      ],
      en: [
        "<b>Today:</b> lights stay on all work day whether or not anyone is in the room.",
        "<b>The change:</b> occupancy sensors in rooms. When a room empties the light turns off after a few minutes and comes back when someone enters.",
        "<b>How it is computed:</b> 60% of lighting is in sensor-controlled rooms; 15% (corridors, safety lighting) always stays on. The rest follows the hourly people count relative to staff.",
        "<b>Switch off:</b> this measure is removed from the total.",
      ],
      ru: [
        "<b>Сейчас:</b> свет горит весь рабочий день, есть ли в комнате люди или нет.",
        "<b>Что меняем:</b> датчики присутствия в комнатах. Когда комната пустеет, через несколько минут свет гаснет, при входе включается.",
        "<b>Как считается:</b> 60% освещения — в комнатах с датчиками; 15% (коридоры, аварийный свет) горит всегда. Остальное следует почасовому числу людей относительно штата.",
        "<b>Если выключить:</b> мера убирается из итога.",
      ],
    },
  },
  D: {
    t: { az: "D · Efficio paneli → tapılan israfı dayandır", en: "D · Efficio dashboard → stop the found waste", ru: "D · Панель Efficio → остановить найденные потери" },
    b: {
      az: [
        "<b>Bu simulyasiya deyil.</b> Bu, sayğacda artıq ölçülmüş israfdır: iş saatından sonra, həftəsonu, gecə işləyən avadanlıq və s. — «İsraf qəbzləri» bölməsindəki qəbzlərin cəmi.",
        "<b>Nə etmək lazımdır:</b> çox vaxt yeni avadanlıq almaq lazım deyil — iş qrafikini düzəltmək, unudulmuş rejimi söndürmək kifayətdir.",
        "<b>Açarı söndürsəniz:</b> yalnız avadanlıq tədbirləri (A, B, C) qalır.",
      ],
      en: [
        "<b>This is not a simulation.</b> It is waste already measured on the meter: equipment running after hours, at weekends, at night, etc. — the sum of the receipts in “Waste receipts”.",
        "<b>What to do:</b> usually no new equipment is needed — fixing the schedule or switching off a forgotten mode is enough.",
        "<b>Switch off:</b> only the equipment measures (A, B, C) remain.",
      ],
      ru: [
        "<b>Это не симуляция.</b> Это потери, уже измеренные счётчиком: оборудование работает после рабочего дня, в выходные, ночью и т.д. — сумма квитанций в «Квитанциях потерь».",
        "<b>Что делать:</b> обычно новое оборудование не нужно — достаточно исправить график или выключить забытый режим.",
        "<b>Если выключить:</b> остаются только меры с оборудованием (A, B, C).",
      ],
    },
  },
  L: {
    t: { az: "Simulyasiyanın bilmədikləri — niyə vacibdir?", en: "What the simulation does not know — why it matters", ru: "Чего не знает симуляция — почему это важно" },
    b: {
      az: [
        "Binada bir əsas sayğac var; hər sistemin saatlıq ayrıca sayğacı yoxdur. Ona görə A, B, C rəqəmləri ölçü yox, kalibrlənmiş modeldir.",
        "Bu səbəbdən hər tədbir üçün təkcə bir rəqəm yox, <b>aralıq</b> (minimum–maksimum) göstərilir.",
        "Dəqiq rəqəm pilotda alınır: tədbirdən əvvəl və sonra eyni hava şəraitində ölçülür.",
      ],
      en: [
        "The building has one main meter; there is no hourly meter per system. So A, B and C are a calibrated model, not a measurement.",
        "That is why each measure shows a <b>range</b> (min–max), not only one number.",
        "The exact figure comes from a pilot: measured before and after under the same weather.",
      ],
      ru: [
        "В здании один основной счётчик; почасовых счётчиков по системам нет. Поэтому A, B, C — откалиброванная модель, а не измерение.",
        "Поэтому для каждой меры показан <b>диапазон</b> (мин–макс), а не одно число.",
        "Точное число даёт пилот: замер до и после при одинаковой погоде.",
      ],
    },
  },
};

const BTN = { az: "Ətraflı izah", en: "Explanation", ru: "Пояснение" };

let pop = null, anchor = null;
function closePop() { if (pop) { pop.remove(); pop = null; anchor = null; } }
function place() {
  if (!pop || !anchor) return;
  if (!anchor.isConnected) return closePop();
  const r = anchor.getBoundingClientRect(), w = Math.min(420, window.innerWidth - 24);
  pop.style.width = w + "px";
  pop.style.left = Math.max(12, Math.min(r.left, window.innerWidth - w - 12)) + "px";
  const below = r.bottom + 8, h = pop.offsetHeight;
  pop.style.top = (below + h > window.innerHeight - 8 && r.top - h - 8 > 8 ? r.top - h - 8 : below) + "px";
}

function openPop(btn, key, lang) {
  const same = pop && pop.dataset.k === key && pop.dataset.from === btn.dataset.from;
  closePop();
  if (same) return;
  const d = T[key], L = d.b[lang] ? lang : "az";
  pop = document.createElement("div");
  pop.className = "vx opi-pop";
  pop.dataset.k = key; pop.dataset.from = btn.dataset.from;
  pop.setAttribute("role", "dialog");
  pop.innerHTML = `<div class="opi-h"><b>${d.t[L]}</b><button class="opi-x" aria-label="close">×</button></div>${d.b[L].map((p) => `<p>${p}</p>`).join("")}`;
  document.body.appendChild(pop);
  anchor = btn;
  place();
  pop.querySelector(".opi-x").onclick = closePop;
}

if (typeof document !== "undefined" && !window.__opiWired) {
  window.__opiWired = true;
  document.addEventListener("pointerdown", (e) => { if (pop && !pop.contains(e.target) && !e.target.closest(".opi-btn")) closePop(); }, true);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closePop(); });
  window.addEventListener("scroll", (e) => { if (!pop || pop.contains(e.target)) return; place(); }, true);
  window.addEventListener("resize", place);
  window.addEventListener("hashchange", closePop);
}

const btnHtml = (key, from, lang) =>
  `<button type="button" class="opi-btn" data-opi="${key}" data-from="${from}" title="${BTN[lang] || BTN.az}" aria-label="${BTN[lang] || BTN.az}">i</button>`;

/* adds ⓘ to the simulator switches (A–D cards) and to every Metodika section */
export function decorateOptimize(P, lang) {
  closePop();
  P.querySelectorAll(".op-m .op-mh").forEach((mh) => {
    const k = mh.querySelector("input[data-op]")?.dataset.op;
    const title = mh.querySelector("b");
    if (k && T[k] && title && !mh.querySelector(".opi-btn")) title.insertAdjacentHTML("afterend", btnHtml(k, "sim", lang));
  });
  const secs = [...P.querySelectorAll("details.op-sec")];
  secs.forEach((d, i) => {
    const s = d.querySelector("summary");
    if (!s || s.querySelector(".opi-btn")) return;
    const m = s.textContent.trim().match(/^([A-D])\s·/);
    const k = m ? m[1] : i === 0 ? "0" : i === secs.length - 1 ? "L" : null;
    if (k) s.insertAdjacentHTML("beforeend", btnHtml(k, "met" + i, lang));
  });
  P.querySelectorAll(".opi-btn").forEach((b) => {
    b.onclick = (e) => { e.preventDefault(); e.stopPropagation(); openPop(b, b.dataset.opi, lang); };
  });
}

/* ASHRAE Guideline 14 metrics on Təmizləmə › Model keyfiyyəti — plain words */
Object.assign(T, {
  g14: {
    t: { az: "ASHRAE Guideline 14 nədir?", en: "What is ASHRAE Guideline 14?", ru: "Что такое ASHRAE Guideline 14?" },
    b: {
      az: ["Bu, enerji modelinin «yaxşı» sayılması üçün beynəlxalq qaydadır (ABŞ-ın ASHRAE mühəndislər cəmiyyəti). Qənaəti hesablayan model əvvəlcə keçmişi düz təsvir etməlidir — yoxsa onun «qənaət» dediyi rəqəmə inanmaq olmaz.",
        "Burada model enerji əkizidir: hər saat üçün «bina normal olsaydı nə qədər işlədərdi». Yalnız israfsız saatlarda yoxlanılır, çünki israf saatlarında fərqin olması elə tapıntının özüdür.",
        "İki ölçü var: <b>CV(RMSE)</b> — model ayrı-ayrı saatlarda/aylarda nə qədər səhv edir; <b>NMBE</b> — model ümumilikdə çox, yoxsa az göstərməyə meyllidir. Dördü də həddən aşağıdırsa, model qəbul olunur."],
      en: ["It is an international rule (from the US engineering society ASHRAE) for when an energy model counts as “good”. A model that computes savings must first describe the past correctly — otherwise its “saving” cannot be trusted.",
        "Here the model is the energy twin: for every hour, “how much the building would use if it were normal”. It is checked only on hours without waste, because a gap in waste hours is the finding itself.",
        "There are two measures: <b>CV(RMSE)</b> — how far the model is off in single hours/months; <b>NMBE</b> — whether it tends to show too much or too little overall. If all four are under the limit, the model is accepted."],
      ru: ["Это международное правило (американское инженерное общество ASHRAE), когда энергетическую модель можно считать «хорошей». Модель, считающая экономию, сначала должна правильно описывать прошлое — иначе её «экономии» нельзя верить.",
        "Здесь модель — энергодвойник: для каждого часа «сколько здание потребляло бы, будь всё нормально». Проверяется только на часах без потерь, ведь разница в часах потерь — это и есть находка.",
        "Два показателя: <b>CV(RMSE)</b> — насколько модель ошибается в отдельные часы/месяцы; <b>NMBE</b> — склонна ли она в целом завышать или занижать. Если все четыре ниже порога — модель принята."],
    },
  },
  cvh: {
    t: { az: "Saatlıq CV(RMSE)", en: "Hourly CV(RMSE)", ru: "Почасовой CV(RMSE)" },
    b: {
      az: ["<b>Sadə dillə:</b> model bir saat üçün orta hesabla nə qədər yanılır — binanın orta saatlıq istehlakının faizi ilə.",
        "<b>Necə hesablanır:</b> hər saat «faktiki − norma» fərqi kvadrata yüksəldilir, orta götürülür, kökü alınır (RMSE) və orta istehlaka bölünür.",
        "<b>Misal:</b> 10% o deməkdir ki, bina saatda orta 140 kVt·saat işlədirsə, model hər saat təxminən ±14 kVt·saat yanılır.",
        "<b>Hədd ≤30%:</b> ayrı saatlar çox oynaqdır (adam gəlib-gedir, qapı açılır), ona görə saatlıq hədd genişdir. Kiçik = yaxşı."],
      en: ["<b>In plain words:</b> how far off the model is in a single hour on average — as a percentage of the building's average hourly use.",
        "<b>How:</b> every hour's “actual − norm” is squared, averaged, square-rooted (RMSE) and divided by the average use.",
        "<b>Example:</b> 10% means that if the building uses 140 kWh an hour on average, the model is off by about ±14 kWh each hour.",
        "<b>Limit ≤30%:</b> single hours are jumpy (people come and go, doors open), so the hourly limit is wide. Smaller = better."],
      ru: ["<b>Простыми словами:</b> насколько модель в среднем ошибается в отдельный час — в процентах от среднего часового потребления.",
        "<b>Как:</b> разница «факт − норма» каждого часа возводится в квадрат, усредняется, берётся корень (RMSE) и делится на среднее потребление.",
        "<b>Пример:</b> 10% — если здание в среднем потребляет 140 кВт·ч в час, модель ошибается примерно на ±14 кВт·ч в каждый час.",
        "<b>Порог ≤30%:</b> отдельные часы «прыгают» (люди приходят и уходят, двери открываются), поэтому порог широкий. Меньше — лучше."],
    },
  },
  nmbeh: {
    t: { az: "Saatlıq NMBE", en: "Hourly NMBE", ru: "Почасовой NMBE" },
    b: {
      az: ["<b>Sadə dillə:</b> model sistemli şəkildə çox, yoxsa az göstərir? Bu, «tərəzinin» düz olub-olmamasıdır.",
        "<b>Necə hesablanır:</b> bütün saatların «faktiki − norma» fərqləri toplanır (müsbət və mənfi bir-birini silir) və ümumi istehlaka bölünür.",
        "<b>Mənası:</b> mənfi işarə modelin bir az çox gözlədiyini, müsbət isə az gözlədiyini göstərir. 0-a yaxın olması o deməkdir ki, israf nə şişirdilir, nə gizlədilir.",
        "<b>Hədd ±10%.</b> 0-a nə qədər yaxın, o qədər yaxşı."],
      en: ["<b>In plain words:</b> does the model systematically show too much or too little? It tells whether the “scale” is level.",
        "<b>How:</b> the “actual − norm” of all hours are added up (pluses and minuses cancel) and divided by total use.",
        "<b>Meaning:</b> a minus sign means the model expects a little more, a plus that it expects a little less. Close to 0 means waste is neither inflated nor hidden.",
        "<b>Limit ±10%.</b> The closer to 0, the better."],
      ru: ["<b>Простыми словами:</b> систематически ли модель завышает или занижает? Это проверка, ровные ли «весы».",
        "<b>Как:</b> разницы «факт − норма» всех часов суммируются (плюсы и минусы гасят друг друга) и делятся на общее потребление.",
        "<b>Смысл:</b> минус — модель ожидает немного больше, плюс — немного меньше. Близко к 0 — потери не завышаются и не скрываются.",
        "<b>Порог ±10%.</b> Чем ближе к 0, тем лучше."],
    },
  },
  cvm: {
    t: { az: "Aylıq CV(RMSE)", en: "Monthly CV(RMSE)", ru: "Месячный CV(RMSE)" },
    b: {
      az: ["<b>Sadə dillə:</b> eyni yoxlama, amma saatlar aylara toplanandan sonra: model ayın cəmində nə qədər yanılır.",
        "<b>Niyə vacibdir:</b> elektrik hesabı aylıq gəlir. Model ay üzrə düz deyirsə, illik qənaət hesabı da etibarlıdır.",
        "<b>Hədd ≤15%:</b> ayda saatlıq səhvlər bir-birini qismən silir, ona görə hədd daha sərtdir. Kiçik = yaxşı."],
      en: ["<b>In plain words:</b> the same check, but after hours are added up into months: how far off the model is for a month's total.",
        "<b>Why it matters:</b> the electricity bill is monthly. If the model is right month by month, the annual saving is reliable too.",
        "<b>Limit ≤15%:</b> within a month hourly errors partly cancel, so the limit is stricter. Smaller = better."],
      ru: ["<b>Простыми словами:</b> та же проверка, но после сложения часов в месяцы: насколько модель ошибается в сумме месяца.",
        "<b>Почему важно:</b> счёт за электричество — месячный. Если модель верна по месяцам, годовая экономия тоже надёжна.",
        "<b>Порог ≤15%:</b> за месяц часовые ошибки частично гасятся, поэтому порог строже. Меньше — лучше."],
    },
  },
  nmbem: {
    t: { az: "Aylıq NMBE", en: "Monthly NMBE", ru: "Месячный NMBE" },
    b: {
      az: ["<b>Sadə dillə:</b> aylar üzrə model ümumilikdə çox, yoxsa az göstərməyə meyllidir.",
        "<b>Necə:</b> hər ayın «faktiki − norma» fərqi toplanır və ümumi istehlaka bölünür.",
        "<b>Hədd ±5%.</b> 0-a yaxın olması o deməkdir ki, illik israf rəqəmi sistemli səhvlə şişirdilməyib."],
      en: ["<b>In plain words:</b> month by month, does the model lean towards showing too much or too little overall.",
        "<b>How:</b> each month's “actual − norm” is added up and divided by total use.",
        "<b>Limit ±5%.</b> Close to 0 means the annual waste figure is not inflated by a systematic error."],
      ru: ["<b>Простыми словами:</b> по месяцам — склонна ли модель в целом завышать или занижать.",
        "<b>Как:</b> разницы «факт − норма» каждого месяца суммируются и делятся на общее потребление.",
        "<b>Порог ±5%.</b> Близко к 0 — годовая цифра потерь не раздута систематической ошибкой."],
    },
  },
});

/* adds ⓘ to the four ASHRAE Guideline 14 cards and to the section title */
export function decorateClean(P, lang) {
  closePop();
  const keys = ["cvh", "nmbeh", "cvm", "nmbem"];
  P.querySelectorAll(".card.g14").forEach((c, i) => {
    const lab = c.querySelector(".tiny");
    if (lab && keys[i] && !lab.querySelector(".opi-btn")) { lab.style.display = "flex"; lab.style.alignItems = "center"; lab.insertAdjacentHTML("beforeend", btnHtml(keys[i], "g14" + i, lang)); }
  });
  const h = [...P.querySelectorAll("h3")].find((x) => /Guideline 14/.test(x.textContent));
  if (h && !h.querySelector(".opi-btn")) h.insertAdjacentHTML("beforeend", btnHtml("g14", "g14h", lang));
  P.querySelectorAll(".opi-btn").forEach((b) => { b.onclick = (e) => { e.preventDefault(); e.stopPropagation(); openPop(b, b.dataset.opi, lang); }; });
}
