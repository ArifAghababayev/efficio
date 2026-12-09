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
        "<b>Təhlükəsizlik:</b> minimal 30% hava həmişə qalır, CO₂ normadan yuxarı qalxmır — gigiyena normaları pozulmur.",
        "<b>Açarı söndürsəniz:</b> bu tədbir ümumi qənaətdən çıxarılır.",
      ],
      en: [
        "<b>Today:</b> the AHU is the large fan unit that supplies fresh air. Its fan runs at fixed speed and a damper throttles extra air — the energy is lost at the damper.",
        "<b>The change:</b> a VFD on the fan and CO₂ sensors in rooms. DCV (demand-controlled ventilation) lowers airflow when few people are in and raises it when many are.",
        "<b>Why it saves:</b> at 70% airflow a damper-throttled fan still draws ~88% power, a VFD fan ~54% (ASHRAE 90.1 VFD curve; EnergyPlus damper curve). Less outdoor air also means less heating and cooling.",
        "<b>Safety:</b> at least 30% airflow always stays and CO₂ stays within limits.",
        "<b>Switch off:</b> this measure is removed from the total.",
      ],
      ru: [
        "<b>Сейчас:</b> AHU — большая вентиляционная установка, подающая свежий воздух. Вентилятор крутится с постоянной скоростью, лишний воздух зажимает заслонка — энергия теряется на ней.",
        "<b>Что меняем:</b> ЧРП на вентилятор и датчики CO₂ в помещениях. DCV (вентиляция по потребности) уменьшает воздух, когда людей мало, и увеличивает, когда много.",
        "<b>Почему экономия:</b> при 70% воздуха вентилятор с заслонкой всё ещё берёт ~88% мощности, с ЧРП — ~54% (кривая ЧРП ASHRAE 90.1; кривая заслонки EnergyPlus). Меньше наружного воздуха — меньше нагрева и охлаждения.",
        "<b>Безопасность:</b> минимум 30% воздуха остаётся всегда, CO₂ не выходит за нормы.",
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
