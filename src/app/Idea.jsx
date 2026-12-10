/* "Əsas ideya": the idea document as before → after for the loaded building.
   Every percentage stated in the document is shown as exact kWh and AZN, with its basis. */
import { useMemo } from "react";
import { useApp } from "../store.jsx";
import { Panel } from "../ui.jsx";
import { computeIdea, IDEA_DEF } from "../core/idea.js";
import { hasEquipment, NoEquipment } from "./Equipment.jsx";
import { Hero, HowItWorks, Bento, Groups, Chain, Rv } from "./IdeaVisual.jsx";
import DayLogic from "./DayLogic.jsx";
import IdeaCost from "./IdeaCost.jsx";
import IdeaApply from "./IdeaApply.jsx";
import Zones from "./Zones.jsx";
import ValueCards from "./ValueCards.jsx";
import IdeaPrevent from "./IdeaPrevent.jsx";
import { useZones, applyZones } from "../core/zones.js";
import { loadSP } from "../core/setpoints.js";


/* ── text, AZ / EN / RU ── */
const L = {
  az: {
    hero_t: "Sistem tətbiq olunmazdan əvvəl və sonra",
    hero_s: (p) => `Bu binanın ${p} dövrü üzrə sayğac faylı və avadanlıq cədvəli əsasında. «Əsas ideya» sənədindəki hər tədbir eyni datanın üzərində hesablanıb.`,
    before: "Əvvəl", after: "Sonra", gasw: "qaz", calc_t: "Rəqəm necə alındı — addım-addım", chain_t: "Əvvəldən sonraya: hesablama zənciri", chain_s: "Sayğacın illik cəmindən hər tədbirin qənaəti bir-bir çıxılır, sistemin öz sərfi əlavə olunur. Rəng rəqəmin haradan gəldiyini göstərir. Kartlara klikləyin — hər rəqəmin hesabı açılır.", more: "Ətraflı: əvvəl → sonra", noeq: "Tədbirlərdə sistem payları (çiller, AHU, işıq) faylda olmadığı üçün təşkilatçıların orta paylarından götürülüb — bu rəqəmlər təxminidir.", saving: "Qənaət", year: "il", elec: "Elektrik", gas: "Qaz (rekuperator)", co2: "CO₂", total_all: "Cəmi qənaət (elektrik + qaz)",
    range: "aralıq", net_note: (s) => `Xalis: brüt qənaətdən sistemin öz sərfi (${s}) çıxılıb.`,
    groups_t: "Avadanlıq qrupları: əvvəl və sonra", groups_s: "Hər tədbir öz avadanlıq qrupunun istehlakını azaldır; ölçülmüş israf qrupların öz payına görə çıxılır.",
    m_t: "Tədbirlər: nə var, nə dəyişir, nə qədər qənaət", m_s: "Sənədin axını ilə: səhər açılışı → iş otaqları → dəhliz → gecə və bayram. Hər kartda sənəddəki faiz bu bina üçün dəqiq rəqəmə çevrilib.",
    now: "İndi (əvvəl)", then: "Tətbiqdən sonra", how: "Nəyə əsaslanır", pdf: "Sənəddə", save_k: "Qənaət",
    basis: { measured: "Ölçülüb", model: "Model", assumption: "Fərziyyə", nodata: "Faylda yoxdur" },
    basis_s: { measured: "sayğac faylından birbaşa", model: "kalibrlənmiş saatlıq model (enerji simulyatoru)", assumption: "sənəddəki faiz və ya göstərilən fərziyyə", nodata: "bu binanın datasında belə avadanlıq yoxdur" },
    self_t: "Sistemin öz sərfi", pdf_t: "Sənədin ümumi iddiası və bu bina",
    pct_t: "Sənəddəki faizlər → bu bina üçün dəqiq rəqəmlər", pct_s: "Sənəddə faizlə yazılan hər qənaət burada bu binanın datasına tətbiq olunub.",
    th: ["Sənəddə", "Faiz", "Nəyə tətbiq olunur", "Dəqiq qənaət", "AZN / il", "Əsas"],
    how_t: "Necə hesablandı", lim_t: "Datanın bilmədikləri (dürüst məhdudiyyətlər)", asm_t: "İstifadə olunan fərziyyələr",
    nodata: "Data yüklənməyib. «Data» bölməsində saatlıq faylı və avadanlıq cədvəlini yükləyin.",
    payback: (inv, y) => `Sənədin 1,5–2,5 il geri ödəməsi ${inv} investisiyaya uyğun gəlir; bu binanın qənaəti ilə bu məbləğ ${y} ildə qayıdır.`,
  },
  en: {
    hero_t: "Before and after the system is installed",
    hero_s: (p) => `Based on this building's meter file and equipment table for ${p}. Every measure of the “Main idea” document is computed on the same data.`,
    before: "Before", after: "After", gasw: "gas", calc_t: "How the number was obtained — step by step", chain_t: "From before to after: the calculation chain", chain_s: "Each measure\u2019s saving is taken off the meter\u2019s annual sum one by one, and the system\u2019s own use is added back. Colour shows where a number comes from. Click a card to open its arithmetic.", more: "Details: before → after", noeq: "Without the equipment file, the measures use the organisers' average system shares (chiller, AHU, lighting) — these figures are indicative.", saving: "Saving", year: "yr", elec: "Electricity", gas: "Gas (heat recovery)", co2: "CO₂", total_all: "Total saving (electricity + gas)",
    range: "range", net_note: (s) => `Net: the system's own use (${s}) is subtracted from the gross saving.`,
    groups_t: "Equipment groups: before and after", groups_s: "Each measure lowers its own equipment group; the measured waste is taken out in proportion to each group's share.",
    m_t: "Measures: what is there now, what changes, how much is saved", m_s: "In the document's order: morning start → offices → corridors → nights and holidays. Each card turns the document's percentage into an exact figure for this building.",
    now: "Today (before)", then: "After the change", how: "Basis", pdf: "In the document", save_k: "Saving",
    basis: { measured: "Measured", model: "Model", assumption: "Assumption", nodata: "Not in the file" },
    basis_s: { measured: "read directly from the meter file", model: "calibrated hourly model (energy simulator)", assumption: "the document's percentage or a stated assumption", nodata: "this building's data has no such equipment" },
    self_t: "The system's own use", pdf_t: "The document's overall claim and this building",
    pct_t: "Percentages in the document → exact figures for this building", pct_s: "Every saving the document states as a percentage is applied here to this building's data.",
    th: ["In the document", "Percent", "Applied to", "Exact saving", "AZN / yr", "Basis"],
    how_t: "How it was computed", lim_t: "What the data does not know (honest limits)", asm_t: "Assumptions used",
    nodata: "No data loaded. Upload the hourly file and the equipment table on the Data page.",
    payback: (inv, y) => `The document's 1.5–2.5 year payback matches an investment of ${inv}; with this building's saving that sum returns in ${y} years.`,
  },
  ru: {
    hero_t: "До и после внедрения системы",
    hero_s: (p) => `По файлу счётчика и таблице оборудования этого здания за ${p}. Каждая мера документа «Основная идея» посчитана на тех же данных.`,
    before: "До", after: "После", gasw: "газ", calc_t: "Как получено число — по шагам", chain_t: "От «до» к «после»: цепочка расчёта", chain_s: "Из годовой суммы счётчика по очереди вычитается экономия каждой меры и добавляется собственное потребление системы. Цвет показывает происхождение числа. Нажмите карточку — откроется её расчёт.", more: "Подробнее: до → после", noeq: "Без файла оборудования меры используют средние доли систем от организаторов (чиллер, AHU, свет) — цифры ориентировочные.", saving: "Экономия", year: "год", elec: "Электроэнергия", gas: "Газ (рекуператор)", co2: "CO₂", total_all: "Итого экономия (электричество + газ)",
    range: "диапазон", net_note: (s) => `Чистая: из валовой экономии вычтено собственное потребление системы (${s}).`,
    groups_t: "Группы оборудования: до и после", groups_s: "Каждая мера снижает свою группу оборудования; измеренные потери вычитаются по доле каждой группы.",
    m_t: "Меры: что сейчас, что меняется, сколько экономим", m_s: "В порядке документа: утренний пуск → кабинеты → коридоры → ночи и праздники. В каждой карточке процент документа переведён в точное число для этого здания.",
    now: "Сейчас (до)", then: "После внедрения", how: "Основание", pdf: "В документе", save_k: "Экономия",
    basis: { measured: "Измерено", model: "Модель", assumption: "Допущение", nodata: "Нет в файле" },
    basis_s: { measured: "напрямую из файла счётчика", model: "откалиброванная почасовая модель (энергосимулятор)", assumption: "процент из документа или указанное допущение", nodata: "в данных здания нет такого оборудования" },
    self_t: "Собственное потребление системы", pdf_t: "Общее заявление документа и это здание",
    pct_t: "Проценты документа → точные цифры для этого здания", pct_s: "Каждая экономия, указанная в документе в процентах, применена здесь к данным этого здания.",
    th: ["В документе", "Процент", "К чему применяется", "Точная экономия", "AZN / год", "Основание"],
    how_t: "Как посчитано", lim_t: "Чего данные не знают (честные ограничения)", asm_t: "Использованные допущения",
    nodata: "Данные не загружены. Загрузите почасовой файл и таблицу оборудования на странице «Данные».",
    payback: (inv, y) => `Окупаемость документа 1,5–2,5 года соответствует инвестиции ${inv}; при экономии этого здания она возвращается за ${y} лет.`,
  },
};

/* per-measure text: title, document statement, before, after, basis */
function measureText(m, lang, f, D) {
  const k = (v) => f.nf(v) + " " + f.u.kwh, p = (v, d = 0) => f.nf(v * 100, d) + "%", x = m.extra || {};
  const T = {
    ahu: {
      az: ["AHU ventilyasiyası: VFD + adam sayına görə VAV", "Boş otaqda hava 0%, dəhlizdə 10–20%, adam sayına görə 35–100%; 10 nəfərdən 5-i çıxanda VAV klapanı 50%-ə enir. Səhər boş binada AHU 0% qalır.",
        `AHU ventilyatoru iş saatlarında sabit sürətlə işləyir, artıq hava damperlə sıxılır — enerji damperdə itir. AHU qrupunun normal illik istehlakı: ${k(m.before)}.`,
        `Ventilyator sürəti adam sayına və yükə bağlanır: iş saatlarında orta hava sərfi ${p(x.meanFlow)}. Fan heç vaxt ${p(x.fanMin)}-dən aşağı düşmür — ASHRAE 62.1-in minimum sahə normasından (bu binada ${p(x.areaPct)}) aşağı deyil. Damper əvəzinə mühərrik yavaşlayır: 70% havada güc ~88%-dən ~54%-ə düşür, CO₂ 600–800 ppm saxlanılır.`,
        "Enerji simulyatorunun B tədbiri: ASHRAE 90.1 fan əyrisi, ASHRAE 62.1 hava normaları, avadanlıq faylındakı AHU qrupu, saatlıq adam sayı."],
      en: ["AHU ventilation: VFD + VAV by people", "Air 0% in empty rooms, 10–20% in corridors, 35–100% by people; when 5 of 10 people leave the VAV damper drops to 50%. In the empty building at morning start the AHU stays at 0%.",
        `The AHU fan runs at fixed speed during operating hours and a damper throttles the extra air — the energy is lost at the damper. Normal annual use of the AHU group: ${k(m.before)}.`,
        `Fan speed follows people and load: mean airflow in operating hours ${p(x.meanFlow)}. The fan never drops below ${p(x.fanMin)} — not below ASHRAE 62.1's minimum area rate (${p(x.areaPct)} in this building). The motor slows instead of a damper throttling: at 70% air, power drops from ~88% to ~54%; CO₂ is kept at 600–800 ppm.`,
        "Energy simulator, measure B: ASHRAE 90.1 fan curve, ASHRAE 62.1 air rates, the AHU group from the equipment file, hourly people count."],
      ru: ["Вентиляция AHU: ЧРП + VAV по числу людей", "Воздух 0% в пустой комнате, 10–20% в коридоре, 35–100% по числу людей; когда уходят 5 из 10 человек, клапан VAV опускается до 50%. Утром в пустом здании AHU на 0%.",
        `Вентилятор AHU в рабочие часы крутится с постоянной скоростью, лишний воздух зажимает заслонка — энергия теряется на ней. Нормальное годовое потребление группы AHU: ${k(m.before)}.`,
        `Скорость вентилятора следует числу людей и нагрузке: средний расход воздуха в рабочие часы ${p(x.meanFlow)}. Вентилятор не опускается ниже ${p(x.fanMin)} — не ниже минимальной нормы площади ASHRAE 62.1 (${p(x.areaPct)} в этом здании). Вместо заслонки замедляется двигатель: при 70% воздуха мощность падает с ~88% до ~54%, CO₂ 600–800 ppm.`,
        "Мера B энергосимулятора: кривая вентилятора ASHRAE 90.1, нормы воздуха ASHRAE 62.1, группа AHU из файла оборудования, почасовое число людей."],
    },
    pumps: {
      az: ["Nasoslar: sürət soyutma yükünə görə (VFD)", "Qazanxana və nasoslar: axşam və həftəsonu nasoslar VFD ilə yavaşladılır.",
        `Soyuq su nasosları çiller işlədikcə yükdən asılı olmayaraq tam sürətdə fırlanır: ${f.nf(x.kwP, 1)} kVt. Nasosların illik payı: ${k(m.before)}.`,
        "Nasos sürəti soyutma yükünə bağlanır, minimum 50% (çillerin minimal su axını). Güc sürətin kvadratı ilə düşür (konservativ; fizika kub verir).",
        "Enerji simulyatorunun A tədbiri: nasosların çiller qrupunda payı 15% (LBNL: 18%), affinitet qanunu."],
      en: ["Pumps: speed follows the cooling load (VFD)", "Boiler room and pumps: in the evening and at weekends the pumps are slowed by VFD.",
        `Chilled-water pumps run at full speed whenever the chillers run, whatever the load: ${f.nf(x.kwP, 1)} kW. Pumps' annual share: ${k(m.before)}.`,
        "Pump speed follows the cooling load, minimum 50% (the chiller's minimum water flow). Power falls with the square of speed (conservative; physics gives the cube).",
        "Energy simulator, measure A: pumps are 15% of the chiller group (LBNL: 18%), affinity law."],
      ru: ["Насосы: скорость по нагрузке охлаждения (ЧРП)", "Котельная и насосы: вечером и в выходные насосы замедляются через ЧРП.",
        `Насосы холодной воды крутятся на полной скорости, пока работают чиллеры, независимо от нагрузки: ${f.nf(x.kwP, 1)} кВт. Годовая доля насосов: ${k(m.before)}.`,
        "Скорость насоса следует нагрузке охлаждения, минимум 50% (минимальный расход через чиллер). Мощность падает как квадрат скорости (консервативно; физика даёт куб).",
        "Мера A энергосимулятора: насосы — 15% группы чиллеров (LBNL: 18%), закон подобия."],
    },
    free: {
      az: ["Free cooling: çöldə 16–18 °C olanda çiller dayanır", "Yaz/payızda çöldə 16–18 °C sərin hava olanda rekuperatorun bypass klapanı açılır, sərin hava qızdırılmadan birbaşa içəri verilir.",
        `Çiller/VRF bütün soyutma saatlarında (${f.nf(x.hCool)} iş saatı) işləyir, çöldə hava sərin olanda da. Çiller qrupunun normal illik istehlakı: ${k(m.before)}.`,
        `Çöldə ≤16 °C olan ${f.nf(x.hLo)} saatda (qənaət ${k(m.lo)}) və ya ≤18 °C olan ${f.nf(x.hHi)} saatda (qənaət ${k(m.hi)}) çiller dayanır, soyutmanı xarici hava edir.`,
        "Model: çiller qrupu iş saatlarına 10 °C-dən yuxarı dərəcə-saatlara görə paylanır (enerji simulyatoru); həmin saatların payı qənaətdir."],
      en: ["Free cooling: the chiller stops when it is 16–18 °C outside", "In spring and autumn, when outdoor air is 16–18 °C, the heat-recovery bypass opens and cool air enters without heating.",
        `The chiller/VRF runs in all cooling hours (${f.nf(x.hCool)} operating hours), even when outdoor air is cool. Normal annual use of the chiller group: ${k(m.before)}.`,
        `In the ${f.nf(x.hLo)} hours at ≤16 °C (saving ${k(m.lo)}) or the ${f.nf(x.hHi)} hours at ≤18 °C (saving ${k(m.hi)}) the chiller stops and outdoor air does the cooling.`,
        "Model: the chiller group is spread over operating hours by degree-hours above 10 °C (energy simulator); the share of those hours is the saving."],
      ru: ["Фрикулинг: чиллер стоит, когда снаружи 16–18 °C", "Весной и осенью при 16–18 °C снаружи открывается байпас рекуператора, прохладный воздух подаётся без нагрева.",
        `Чиллер/VRF работает во все часы охлаждения (${f.nf(x.hCool)} рабочих часов), даже когда снаружи прохладно. Нормальное годовое потребление группы чиллеров: ${k(m.before)}.`,
        `В ${f.nf(x.hLo)} часов при ≤16 °C (экономия ${k(m.lo)}) или ${f.nf(x.hHi)} часов при ≤18 °C (экономия ${k(m.hi)}) чиллер стоит, охлаждает наружный воздух.`,
        "Модель: группа чиллеров распределена по рабочим часам по градусо-часам выше 10 °C (энергосимулятор); доля этих часов и есть экономия."],
    },
    recup: {
      az: ["Rekuperator: atılan havanın istiliyinin 70–80%-i geri qayıdır", "Qışda çölə atılan 21 °C havanın istiliyi çöldən gələn soyuq havaya ötürülür (70–80% istilik geri qazanımı).",
        `Qışda iş saatlarında içəri verilən xarici hava ${D.Tin} °C-yə qədər qazanxanada qızdırılır: ${k(m.before)} qaz = ${f.nf(m.before / D.gasKwhPerM3)} m³.`,
        `70% geri qazanım → ${f.nf(m.m3Lo)} m³, 80% → ${f.nf(m.m3Hi)} m³ qaz az yanır (${f.nf(m.aznLo)}–${f.nf(m.aznHi)} AZN/il).`,
        `Fərziyyə: binada indi rekuperator yoxdur. Hava normaları 2,5 L/s·adam + 0,3 L/s·m² (ASHRAE 62.1), qazan FİƏ ${p(D.eff)}, qaz ${f.nf(D.gasKwhPerM3, 1)} kVt·saat/m³, qiymət ${f.nf(D.gasPrice, 3)} AZN/m³. Qaz sayğacı faylda yoxdur.`],
      en: ["Heat recovery: 70–80% of the exhaust heat comes back", "In winter the heat of the 21 °C exhaust air is passed to the cold incoming air (70–80% heat recovery).",
        `In winter operating hours the outdoor air supplied is heated by the boiler up to ${D.Tin} °C: ${k(m.before)} of gas = ${f.nf(m.before / D.gasKwhPerM3)} m³.`,
        `70% recovery → ${f.nf(m.m3Lo)} m³, 80% → ${f.nf(m.m3Hi)} m³ less gas burned (${f.nf(m.aznLo)}–${f.nf(m.aznHi)} AZN/yr).`,
        `Assumption: the building has no heat recovery today. Air rates 2.5 L/s·person + 0.3 L/s·m² (ASHRAE 62.1), boiler efficiency ${p(D.eff)}, gas ${f.nf(D.gasKwhPerM3, 1)} kWh/m³, price ${f.nf(D.gasPrice, 3)} AZN/m³. There is no gas meter in the file.`],
      ru: ["Рекуператор: 70–80% тепла вытяжки возвращается", "Зимой тепло вытяжного воздуха 21 °C передаётся холодному приточному (возврат тепла 70–80%).",
        `Зимой в рабочие часы приточный воздух греется котельной до ${D.Tin} °C: ${k(m.before)} газа = ${f.nf(m.before / D.gasKwhPerM3)} м³.`,
        `Возврат 70% → на ${f.nf(m.m3Lo)} м³, 80% → на ${f.nf(m.m3Hi)} м³ меньше газа (${f.nf(m.aznLo)}–${f.nf(m.aznHi)} AZN/год).`,
        `Допущение: рекуператора сейчас нет. Нормы воздуха 2,5 л/с·чел + 0,3 л/с·м² (ASHRAE 62.1), КПД котла ${p(D.eff)}, газ ${f.nf(D.gasKwhPerM3, 1)} кВт·ч/м³, цена ${f.nf(D.gasPrice, 3)} AZN/м³. Газового счётчика в файле нет.`],
    },
    rooms: {
      az: ["Otaq işıqları: boşalandan 5–7 dəqiqə sonra sönür", "Pilləli söndürmə: 0–3 dəq heç nə sönmür, 5–7 dəq Şit Bloku işıq xəttini söndürür; işçi girən an işıq yanır.",
        `Otaqlarda işıq iş günü boyu yanır, otaqda adam olub-olmamasından asılı olmayaraq. Otaq işıqlandırmasının normal illik istehlakı: ${k(m.before)}.`,
        "Otaq boş olanda işıq sönür. Hər saat otağın boş olma ehtimalı adam sayından hesablanır.",
        "Enerji simulyatorunun C tədbiri: işıq qrupunun 60%-i sensorla idarə olunan otaqlarda, 15%-i həmişə yanır."],
      en: ["Room lights: off 5–7 minutes after the room empties", "Staged switch-off: 0–3 min nothing turns off, at 5–7 min the panel unit cuts the lighting line; the light comes on the moment someone enters.",
        `Room lights stay on all work day whether or not anyone is in. Normal annual use of room lighting: ${k(m.before)}.`,
        "The light goes off while the room is empty. The chance that a room is empty is computed every hour from the people count.",
        "Energy simulator, measure C: 60% of the lighting group is in sensor-controlled rooms, 15% is always on."],
      ru: ["Свет в комнатах: гаснет через 5–7 минут после ухода", "Ступенчатое отключение: 0–3 мин ничего не гаснет, на 5–7 мин блок в щите отключает линию света; при входе свет сразу включается.",
        `Свет в комнатах горит весь рабочий день, есть люди или нет. Нормальное годовое потребление освещения комнат: ${k(m.before)}.`,
        "Свет гаснет, пока комната пуста. Вероятность пустой комнаты считается каждый час по числу людей.",
        "Мера C энергосимулятора: 60% группы освещения — в комнатах с датчиками, 15% горит всегда."],
    },
    corr: {
      az: ["Dəhliz işığı: boşda 50% (adi LED) və ya 15–20% (dimming)", "Adam keçəndə işıq 100% yanır, boşda şahmat üsulu ilə adi LED-də 50%, dimming varsa 15–20% qalır.",
        `Dəhliz işığı gün boyu 100% yanır: ${k(m.before)} il ərzində.`,
        `Adam keçəndə 100%, boşda (vaxtın ${p(x.emptyPct)}-i): adi LED 50% → qənaət ${k(x.led)}; dimming 20% → ${k(x.dimLo)}; dimming 15% → ${k(x.dimHi)}.`,
        "Fərziyyə: dəhliz işıqlandırmanın «həmişə yanan» 15%-lik payıdır (enerji simulyatoru). Dəhlizin boş olma ehtimalı saatlıq adam sayından. Faiz sənəddəndir."],
      en: ["Corridor lights: 50% when empty (plain LED) or 15–20% (dimming)", "When someone passes the light is 100%; when empty a chessboard pattern keeps 50% with plain LED, or 15–20% with dimming.",
        `Corridor lights are on at 100% around the clock: ${k(m.before)} a year.`,
        `100% when someone passes; when empty (${p(x.emptyPct)} of the time): plain LED 50% → saving ${k(x.led)}; dimming 20% → ${k(x.dimLo)}; dimming 15% → ${k(x.dimHi)}.`,
        "Assumption: corridors are the 15% “always on” share of lighting (energy simulator). The chance the corridor is empty comes from the hourly people count. The percentages are the document's."],
      ru: ["Свет в коридоре: 50% в пустом (обычный LED) или 15–20% (диммирование)", "Когда кто-то проходит — 100%; в пустом шахматный режим оставляет 50% для обычного LED или 15–20% с диммированием.",
        `Свет в коридоре круглые сутки на 100%: ${k(m.before)} в год.`,
        `100% при проходе; в пустом (${p(x.emptyPct)} времени): обычный LED 50% → экономия ${k(x.led)}; диммирование 20% → ${k(x.dimLo)}; 15% → ${k(x.dimHi)}.`,
        "Допущение: коридоры — «всегда горящая» доля освещения 15% (энергосимулятор). Вероятность пустого коридора — по почасовому числу людей. Проценты — из документа."],
    },
    setback: {
      az: ["Setback: boş otaq 18–19 °C / 26 °C-yə keçir", "İşçi kondisioneri 22 °C-yə salsa belə, otaq boşalan kimi Setback-a düşür və yenə 30–40% qənaət qalır. Gecə və bayramda bina 15–16 / 28 °C qorumasındadır.",
        `Boş otaqlar da iş saatlarında tam soyudulur. İş saatlarının ${p(x.emptyPct)}-də otaq boşdur; bu saatların soyutma enerjisi: ${k(m.before)}.`,
        `Boş otaq Setback rejiminə keçir: 30% qənaət → ${k(m.lo)}, 40% qənaət → ${k(m.hi)}.`,
        "Fərziyyə: 30–40% sənəddəndir. Free cooling saatları çıxılıb ki, iki dəfə sayılmasın. Qış tərəfi (qazanxana) qazdır, qaz sayğacı olmadığı üçün daxil edilməyib."],
      en: ["Setback: an empty room goes to 18–19 °C / 26 °C", "Even if a worker sets the AC to 22 °C, the room drops to setback as soon as it empties, and 30–40% saving remains. At night and on holidays the building is held at 15–16 / 28 °C.",
        `Empty rooms are fully cooled during operating hours too. In ${p(x.emptyPct)} of operating hours the room is empty; the cooling energy of those hours: ${k(m.before)}.`,
        `The empty room goes to setback: 30% saving → ${k(m.lo)}, 40% saving → ${k(m.hi)}.`,
        "Assumption: 30–40% is the document's. Free-cooling hours are taken out so nothing is counted twice. The winter side (boiler) is gas and is not included, since there is no gas meter."],
      ru: ["Setback: пустая комната уходит на 18–19 °C / 26 °C", "Даже если сотрудник поставил 22 °C, как только комната пустеет, она уходит в setback, и экономия 30–40% остаётся. Ночью и в праздники здание держится на 15–16 / 28 °C.",
        `Пустые комнаты в рабочие часы тоже полностью охлаждаются. ${p(x.emptyPct)} рабочих часов комната пуста; энергия охлаждения этих часов: ${k(m.before)}.`,
        `Пустая комната уходит в setback: экономия 30% → ${k(m.lo)}, 40% → ${k(m.hi)}.`,
        "Допущение: 30–40% — из документа. Часы фрикулинга исключены, чтобы не считать дважды. Зимняя сторона (котельная) — газ, без газового счётчика не включена."],
    },
    waste: {
      az: ["Gecə, həftəsonu, bayram: ölçülmüş israf dayandırılır", "Qeyri-iş saatında böyük AHU dayanır, çaynik/printer xətləri 0 Vt kəsilir; xəbərdarlıq Energy Dashboard-a düşür.",
        `İş saatlarından kənar (iş günlərinin axşamı və gecəsi, həftəsonu, bayram) bina ${k(m.before)} işlədir — ümuminin ${p(x.share, 1)}-i. Bunun ${k(m.save)}-i enerji əkizinin normasından artıqdır: ${f.nf(x.n)} israf qəbzi.`,
        "Şit Bloku lazımsız xətləri kəsir, böyük AHU dayanır, Dashboard qəbzi göstərir: bu saatlardakı ölçülmüş israf sıfıra enir. Normal gecə yükü (server, təhlükəsizlik, soyuducular) qalır.",
        "Ölçülüb: sayğac faylı. Yalnız iş saatlarından kənar baş verən qəbzlər (enerji əkizinin normasından artıq kVt·saat)."],
      en: ["Nights, weekends, holidays: the measured waste stops", "Out of hours the big AHU stops, kettle/printer lines are cut to 0 W; alerts go to the Energy Dashboard.",
        `Outside operating hours (work-day evenings and nights, weekends, holidays) the building uses ${k(m.before)} — ${p(x.share, 1)} of the total. Of this, ${k(m.save)} is above the energy twin's norm: ${f.nf(x.n)} waste receipts.`,
        "The panel unit cuts needless lines, the big AHU stops and the dashboard shows the receipt: the measured waste in these hours goes to zero. The normal night load (servers, security, fridges) stays.",
        "Measured: the meter file. Only receipts that happen outside operating hours (kWh above the energy twin's norm)."],
      ru: ["Ночи, выходные, праздники: измеренные потери прекращаются", "В нерабочее время большой AHU стоит, линии чайников/принтеров отключены до 0 Вт; оповещения идут на Energy Dashboard.",
        `Вне рабочих часов (вечера и ночи рабочих дней, выходные, праздники) здание потребляет ${k(m.before)} — ${p(x.share, 1)} от общего. Из них ${k(m.save)} сверх нормы энергодвойника: ${f.nf(x.n)} квитанций.`,
        "Блок в щите отключает лишние линии, большой AHU стоит, панель показывает квитанцию: измеренные потери в эти часы уходят в ноль. Обычная ночная нагрузка (серверы, охрана, холодильники) остаётся.",
        "Измерено: файл счётчика. Только квитанции вне рабочих часов (кВт·ч сверх нормы энергодвойника)."],
    },
    wastework: {
      az: ["İş saatlarında ölçülmüş israf: nasazlıq və toqquşma", "Sensor Fusion: otaqdakı insan/iqlim + şitdəki cərəyan birlikdə nasazlığı, isitmə ilə soyutmanın toqquşmasını, gizli qızdırıcını tapır; iş tapşırığı növbətçiyə düşür.",
        `İş saatlarında bina ${k(m.before)} işlədir — ümuminin ${p(x.share, 1)}-i. Bunun ${k(m.save)}-i eyni hava və eyni adam sayında normal olandan artıqdır: ${f.nf(x.n)} israf qəbzi (çiller, AHU, toqquşma, qızdırıcılar və s.).`,
        "Hər qəbz iş tapşırığına çevrilir və səbəb aradan qaldırılır (məs. çillerin təmiri, isitmə-soyutma setpoint-lərinin ayrılması): bu artıq istehlak dayanır.",
        "Ölçülüb: sayğac faylı. Yalnız iş saatlarında baş verən qəbzlər (enerji əkizinin normasından artıq kVt·saat)."],
      en: ["Measured waste in operating hours: faults and clashes", "Sensor fusion: room people/climate data + panel current together find faults, heating–cooling clashes and hidden heaters; a work order goes to the duty desk.",
        `In operating hours the building uses ${k(m.before)} — ${p(x.share, 1)} of the total. Of this, ${k(m.save)} is above what is normal for the same weather and people: ${f.nf(x.n)} waste receipts (chiller, AHU, clash, heaters, etc.).`,
        "Each receipt becomes a work order and the cause is removed (e.g. chiller repair, separating heating and cooling set-points): this excess stops.",
        "Measured: the meter file. Only receipts that happen in operating hours (kWh above the energy twin's norm)."],
      ru: ["Измеренные потери в рабочие часы: неисправности и конфликты", "Sensor Fusion: данные о людях/климате + ток в щите вместе находят неисправности, конфликт отопления и охлаждения, скрытые обогреватели; наряд уходит дежурному.",
        `В рабочие часы здание потребляет ${k(m.before)} — ${p(x.share, 1)} от общего. Из них ${k(m.save)} сверх нормы при той же погоде и числе людей: ${f.nf(x.n)} квитанций (чиллер, AHU, конфликт, обогреватели и т.д.).`,
        "Каждая квитанция становится нарядом, причина устраняется (ремонт чиллера, разведение уставок отопления и охлаждения): это превышение прекращается.",
        "Измерено: файл счётчика. Только квитанции в рабочие часы (кВт·ч сверх нормы энергодвойника)."],
    },
    plugs: {
      az: ["Rozetka xətləri: gecə 0 Vt, PC Sleep, unudulmuş qızdırıcı", "Qeyri-iş saatında çaynik, printer, TV xətləri Şit Bloku ilə 0 Vt kəsilir; kompüterlər Sleep-ə keçir; gizli qızdırıcı cərəyan dalğasından (NILM) tanınır.",
        `Fərdi qızdırıcılar və rozetkalar qrupunun normal istehlakı ${k(x.plugK)}-dır. Binanın enerjisinin ${p(x.offShare, 1)}-i iş saatlarından kənar işlənir; eyni payı rozetkalara tətbiq edəndə gecə, həftəsonu və bayramda rozetkalarda ${k(m.before)} qalır.`,
        `Şit Bloku bunun ${p(x.cut)}-ni kəsir (soyuducu, server, mühafizə xətləri qalır): qənaət ${k(m.save)}, aralıq ${k(m.lo)}–${k(m.hi)} (50–70%).`,
        "Fərziyyə: rozetkaların iş saatlarından kənar payı binanın ümumi payına bərabər götürülüb; kəsilə bilən hissə 50–70%. İsraf qəbzlərindəki gecə rozetka/qızdırıcı israfı bundan əvvəl ayrıca çıxılıb — iki dəfə sayılmır."],
      en: ["Socket lines: 0 W at night, PC sleep, forgotten heaters", "Out of hours the panel unit cuts kettle, printer and TV lines to 0 W; PCs go to sleep; hidden heaters are recognised from the current waveform (NILM).",
        `The normal use of the personal heaters and sockets group is ${k(x.plugK)}. ${p(x.offShare, 1)} of the building's energy is used outside operating hours; applying the same share to sockets leaves ${k(m.before)} on them at nights, weekends and holidays.`,
        `The panel unit cuts ${p(x.cut)} of this (fridges, servers and security lines stay): saving ${k(m.save)}, range ${k(m.lo)}–${k(m.hi)} (50–70%).`,
        "Assumption: the sockets' out-of-hours share is taken equal to the building's; the cuttable part is 50–70%. The night socket/heater waste in the receipts is removed first — nothing is counted twice."],
      ru: ["Розеточные линии: ночью 0 Вт, сон ПК, забытые обогреватели", "В нерабочее время блок в щите отключает линии чайников, принтеров, ТВ до 0 Вт; ПК уходят в сон; скрытые обогреватели распознаются по форме тока (NILM).",
        `Нормальное потребление группы обогревателей и розеток — ${k(x.plugK)}. ${p(x.offShare, 1)} энергии здания уходит вне рабочих часов; та же доля для розеток даёт ${k(m.before)} ночью, в выходные и праздники.`,
        `Блок в щите отключает ${p(x.cut)} этого (холодильники, серверы и охрана остаются): экономия ${k(m.save)}, диапазон ${k(m.lo)}–${k(m.hi)} (50–70%).`,
        "Допущение: внерабочая доля розеток принята равной доле здания; отключаемая часть 50–70%. Ночные потери розеток/обогревателей из квитанций вычтены заранее — без двойного счёта."],
    },
    escal: {
      az: ["Eskalator Eco-Creep: boşda 20–30% sürət", "Eskalator boş olanda (30–60 san) VFD ilə 20–30% sürətə düşür, adam yaxınlaşanda 1 saniyədə 100% olur, gecə 0%.",
        "Bu binanın avadanlıq faylında eskalator xətti yoxdur.", "Qənaət hesablanmır: 0 AZN. Eskalatoru olan binada: eskalatorun boş saatlarındakı istehlak × (1 − 0,20…0,30).",
        "Faylda yoxdur — rəqəm uydurulmur."],
      en: ["Escalator Eco-Creep: 20–30% speed when empty", "When empty (30–60 s) the escalator drops to 20–30% speed via VFD, returns to 100% within 1 s when someone approaches, 0% at night.",
        "This building's equipment file has no escalator line.", "No saving is computed: 0 AZN. In a building with escalators: escalator use in empty hours × (1 − 0.20…0.30).",
        "Not in the file — no number is invented."],
      ru: ["Эскалатор Eco-Creep: 20–30% скорости в пустом", "Пустой эскалатор (30–60 с) через ЧРП уходит на 20–30% скорости, при приближении человека за 1 с — 100%, ночью 0%.",
        "В файле оборудования этого здания нет линии эскалатора.", "Экономия не считается: 0 AZN. В здании с эскалаторами: потребление эскалатора в пустые часы × (1 − 0,20…0,30).",
        "Нет в файле — числа не выдумываются."],
    },
  };
  const r = (T[m.id] || {})[lang] || (T[m.id] || {}).az;
  return { title: r[0], pdf: r[1], before: r[2], after: r[3], basis: r[4] };
}

function Badge({ basis, t }) {
  const c = { measured: "bg-ok/10 text-ok", model: "bg-petrol/10 text-petrol", assumption: "bg-volt/20 text-ink", nodata: "bg-line text-muted" }[basis];
  return <span className={`inline-flex rounded-sm px-1.5 py-0.5 font-mono text-[11px] uppercase tracking-wide ${c}`} title={t.basis_s[basis]}>{t.basis[basis]}</span>;
}

function Stat({ k, v, s, tone = "" }) {
  return (
    <div className="min-w-0">
      <div className="text-[12px] uppercase tracking-wide text-muted">{k}</div>
      <div className={`display mt-1 text-[26px] leading-none ${tone}`}>{v}</div>
      {s && <div className="mt-1.5 text-[12.5px] text-muted">{s}</div>}
    </div>
  );
}

export default function Idea({ sub }) {
  const { lang, fmt: f, data, cfg, t: t0 } = useApp();
  const t = L[lang] || L.az;
  const Z = useZones();
  const I0 = useMemo(() => {
    if (!data || !data.R) return null;
    const x = computeIdea(data.R, data.det, cfg, Z.bldg);
    x.eff = cfg.boilerEff || 0.9; x.typeName = (tp) => (t0.T[tp] && t0.T[tp].t) || tp;
    return x;
  }, [data, cfg, t0, Z.bldg]);
  const I = useMemo(() => (I0 ? applyZones(I0, Z.zones, loadSP()) : null), [I0, Z.zones]);
  if (!I) return <Panel><p className="text-muted">{t.nodata}</p></Panel>;
  const { before: B, after: A } = I;
  const D = { ...IDEA_DEF, eff: cfg.boilerEff || 0.9, offPct: B.offPct };
  const per = B.period && B.period.from ? `${f.dfmt(B.period.from)} – ${f.dfmt(B.period.to)}` : "";
  const kw = (v) => f.nf(v) + " " + f.u.kwh, az = (v) => f.nf(v) + " AZN";
  if (sub === 1) return <PctTable I={I} t={t} f={f} lang={lang} D={D} />;
  if (sub === 2) return <How I={I} t={t} f={f} lang={lang} D={D} />;
  if (sub === 4) return <Zones I={I} f={f} lang={lang} />;
  if (sub === 5) return <IdeaApply I={I} f={f} lang={lang} R={data.R} />;
  if (sub === 3) return <IdeaCost I={I} f={f} t={t} lang={lang} D={D} measureText={measureText} />;

  return (
    <div className="ix space-y-10 sm:space-y-14">
      <Hero I={I} f={f} lang={lang} />
      {(I.zones.list.length > 0 || Z.bldg.rooms || Z.bldg.area) && (
        <a href="#/app/idea/4" className="ix-glass-l flex flex-wrap items-center gap-x-6 gap-y-1 p-4 text-[13px] text-muted hover:text-ink">
          <b className="text-ink">{{ az: "Otaqlar və zonalar nəzərə alınıb", en: "Rooms and zones applied", ru: "Комнаты и зоны учтены" }[lang] || "Otaqlar və zonalar nəzərə alınıb"}</b>
          <span>{f.nf(I.before.rooms)} {{ az: "otaq", en: "rooms", ru: "комн." }[lang]} · {f.nf(I.before.area)} m²</span>
          {I.zones.list.length > 0 && <span>{f.nf(I.zones.list.length)} {{ az: "zona", en: "zones", ru: "зон" }[lang]}: {I.zones.delta >= 0 ? "+" : ""}{f.nf(I.zones.delta)} {f.u.kwh} ({I.zones.delta >= 0 ? "+" : ""}{f.nf(I.zones.delta * I.tariff)} AZN)</span>}
          <span className="text-petrol">→</span>
        </a>
      )}
      <HowItWorks lang={lang} />
      <DayLogic lang={lang} />
      <Bento I={I} f={f} t={t} lang={lang} D={D} measureText={measureText} />
      <Chain I={I} f={f} t={t} lang={lang} D={D} measureText={measureText} />
      {(data.R.findings || []).length > 0 && <IdeaPrevent R={data.R} f={f} lang={lang} tariff={I.tariff} />}
      {hasEquipment(data) ? <><Groups A={A} f={f} t={t} /><ValueCards I={I} f={f} lang={lang} R={data.R} /></> : <div className="space-y-2"><NoEquipment lang={lang} compact /><p className="px-1 text-[12.5px] text-muted">{t.noeq}</p></div>}
      <Rv className="ix-glass-l flex flex-wrap items-center gap-x-8 gap-y-3 p-5 text-[13px] text-muted">
        <span><b className="text-ink">{t.saving}:</b> {kw(A.net)} = {f.pct(A.pct)} · {t.range} {f.nf(A.netAznLo)}–{f.nf(A.netAznHi)} AZN</span>
        <span>{t.gas}: <b className="text-ink">{az(A.gasAzn)}</b></span>
        <span>{t.co2}: <b className="text-ink">{f.nf(A.co2t, 1)} t</b></span>
        <span className="basis-full">{t.net_note(`${f.nf(A.self.kwh[0])}–${f.nf(A.self.kwh[1])} ${f.u.kwh}`)} {t.hero_s(per)}</span>
      </Rv>
    </div>
  );
}

function PctTable({ I, t, f, lang }) {
  const M = Object.fromEntries(I.measures.map((m) => [m.id, m])), A = I.after, B = I.before, tar = I.tariff;
  const kw = (v) => f.nf(v) + " " + f.u.kwh;
  const X = (az, en, ru) => ({ az, en, ru })[lang] || az;
  const ahu = M.ahu, fr = M.free, rc = M.recup, co = M.corr, sb = M.setback;
  const payYears = [I.pdf.invest[0] / A.allAzn, I.pdf.invest[1] / A.allAzn];
  const rows = [
    [X("AHU: boş otaq 0%, dəhliz 10–20%, adam sayına görə 35–100%; yarısı çıxanda VAV 50%", "AHU: empty room 0%, corridor 10–20%, 35–100% by people; VAV 50% when half leave", "AHU: пустая 0%, коридор 10–20%, 35–100% по людям; VAV 50% при уходе половины"), "0 / 10–20 / 35–100 / 50%", X("AHU qrupu", "AHU group", "группа AHU") + " " + kw(ahu.before), kw(ahu.save), f.nf(ahu.azn), "model"],
    [X("Free cooling — çöldə 16 °C", "Free cooling — 16 °C outside", "Фрикулинг — 16 °C снаружи"), "≤16 °C", `${f.nf(fr.extra.hLo)} ${X("saat", "h", "ч")}`, kw(fr.lo), f.nf(fr.lo * tar), "model"],
    [X("Free cooling — çöldə 18 °C", "Free cooling — 18 °C outside", "Фрикулинг — 18 °C снаружи"), "≤18 °C", `${f.nf(fr.extra.hHi)} ${X("saat", "h", "ч")}`, kw(fr.hi), f.nf(fr.hi * tar), "model"],
    [X("Rekuperator istilik geri qazanımı", "Heat recovery", "Возврат тепла рекуператором"), "70%", X("xarici havanın qızdırılması", "heating outdoor air", "нагрев приточного воздуха") + " " + kw(rc.before), `${f.nf(rc.m3Lo)} m³`, f.nf(rc.aznLo), "assumption"],
    [X("Rekuperator istilik geri qazanımı", "Heat recovery", "Возврат тепла рекуператором"), "80%", X("xarici havanın qızdırılması", "heating outdoor air", "нагрев приточного воздуха") + " " + kw(rc.before), `${f.nf(rc.m3Hi)} m³`, f.nf(rc.aznHi), "assumption"],
    [X("Dəhliz işığı boşda — adi LED", "Corridor light when empty — plain LED", "Коридор пустой — обычный LED"), "50%", X("dəhliz işığı", "corridor lighting", "освещение коридора") + " " + kw(co.before), kw(co.extra.led), f.nf(co.extra.led * tar), "assumption"],
    [X("Dəhliz işığı boşda — dimming", "Corridor light when empty — dimming", "Коридор пустой — диммирование"), "20%", X("dəhliz işığı", "corridor lighting", "освещение коридора") + " " + kw(co.before), kw(co.extra.dimLo), f.nf(co.extra.dimLo * tar), "assumption"],
    [X("Dəhliz işığı boşda — dimming", "Corridor light when empty — dimming", "Коридор пустой — диммирование"), "15%", X("dəhliz işığı", "corridor lighting", "освещение коридора") + " " + kw(co.before), kw(co.extra.dimHi), f.nf(co.extra.dimHi * tar), "assumption"],
    [X("Setback: yenə qalan qənaət", "Setback: saving that remains", "Setback: оставшаяся экономия"), "30%", X("boş otaqların soyutması", "cooling of empty rooms", "охлаждение пустых комнат") + " " + kw(sb.before), kw(sb.lo), f.nf(sb.lo * tar), "assumption"],
    [X("Setback: yenə qalan qənaət", "Setback: saving that remains", "Setback: оставшаяся экономия"), "40%", X("boş otaqların soyutması", "cooling of empty rooms", "охлаждение пустых комнат") + " " + kw(sb.before), kw(sb.hi), f.nf(sb.hi * tar), "assumption"],
    [X("Eskalator Eco-Creep", "Escalator Eco-Creep", "Эскалатор Eco-Creep"), "20–30%", X("faylda eskalator yoxdur", "no escalator in the file", "в файле нет эскалатора"), "0", "0", "nodata"],
    [X(`Sistemin öz sərfi (${f.nf(A.self.rooms)} otaq: ${f.nf(A.self.w[0])}–${f.nf(A.self.w[1])} Vt)`, `System's own use (${f.nf(A.self.rooms)} rooms: ${f.nf(A.self.w[0])}–${f.nf(A.self.w[1])} W)`, `Собственное потребление (${f.nf(A.self.rooms)} комнат: ${f.nf(A.self.w[0])}–${f.nf(A.self.w[1])} Вт)`), `${f.pct(A.self.pct[0], 2)}–${f.pct(A.self.pct[1], 2)}`, X("bu binanın illik istehlakı", "this building's annual use", "годовое потребление здания") + " " + kw(B.total), `${f.nf(A.self.kwh[0])}–${f.nf(A.self.kwh[1])} ${f.u.kwh} = ${f.pct(A.self.pct[0], 2)}–${f.pct(A.self.pct[1], 2)}`, `−${f.nf(A.self.azn[0])}…−${f.nf(A.self.azn[1])}`, "assumption"],
    [X("Nümunə: 95 000 kVt·saat elektrik israfı", "Example: 95,000 kWh electricity waste", "Пример: 95 000 кВт·ч потерь"), "—", X("ölçülmüş israf", "measured waste", "измеренные потери"), kw(B.waste), f.nf(B.wasteAzn), "measured"],
  ];
  return (
    <div className="space-y-5">
      <Panel title={t.pct_t} sub={t.pct_s}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-[13px]">
            <thead><tr className="border-b border-line text-left text-[11.5px] uppercase tracking-wide text-muted">{t.th.map((h, i) => <th key={i} className={`py-2 pr-3 font-medium ${i >= 3 && i <= 4 ? "text-right" : ""}`}>{h}</th>)}</tr></thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} className="border-b border-line/60 align-top">
                  <td className="py-2.5 pr-3">{r[0]}</td>
                  <td className="py-2.5 pr-3 font-mono whitespace-nowrap">{r[1]}</td>
                  <td className="py-2.5 pr-3 text-muted">{r[2]}</td>
                  <td className="py-2.5 pr-3 text-right font-mono whitespace-nowrap">{r[3]}</td>
                  <td className="py-2.5 pr-3 text-right font-mono whitespace-nowrap text-ok">{r[4]} AZN</td>
                  <td className="py-2.5"><Badge basis={r[5]} t={t} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
      <Panel title={t.pdf_t}>
        <div className="grid gap-6 sm:grid-cols-3">
          <Stat k={X("Sənəd: xalis qənaət (qaz və su ilə)", "Document: net saving (with gas and water)", "Документ: чистая экономия (с газом и водой)")} v={`${f.nf(I.pdf.net[0])}–${f.nf(I.pdf.net[1])} AZN`} s={X("geri ödəmə 1,5–2,5 il", "payback 1.5–2.5 years", "окупаемость 1,5–2,5 года")} />
          <Stat k={X("Bu bina: elektrik + qaz", "This building: electricity + gas", "Это здание: электричество + газ")} v={`${f.nf(A.allAznLo)}–${f.nf(A.allAznHi)} AZN`} s={X("su sayğacı faylda yoxdur — su daxil deyil", "no water meter in the file — water not included", "водомера в файле нет — вода не включена")} tone="text-ok" />
          <Stat k={X("Yalnız ölçülmüş israf", "Measured waste only", "Только измеренные потери")} v={`${f.nf(B.wasteAzn)} AZN`} s={X("ən konservativ rəqəm: model və fərziyyə yoxdur", "the most conservative figure: no model, no assumption", "самая консервативная цифра: без модели и допущений")} />
        </div>
        <p className="mt-4 text-[13px] text-muted">{t.payback(`${f.nf(I.pdf.invest[0])}–${f.nf(I.pdf.invest[1])} AZN`, `${f.nf(payYears[0], 1)}–${f.nf(payYears[1], 1)}`)}</p>
      </Panel>
    </div>
  );
}

function How({ I, t, f, lang, D }) {
  const X = (az, en, ru) => ({ az, en, ru })[lang] || az;
  const B = I.before, P = I.sim.P;
  const steps = [
    X("Sayğac faylının hər saatı oxunur: istehlak, xarici temperatur, adam sayı, iş günü.", "Every hour of the meter file is read: consumption, outdoor temperature, people, work day.", "Читается каждый час файла счётчика: потребление, наружная температура, люди, рабочий день."),
    X(`Binanın istismar saatları adam sayından tapılır: ${String(B.window[0]).padStart(2, "0")}:00–${String(B.window[B.window.length - 1]).padStart(2, "0")}:59, ildə ${f.nf(B.onHours)} saat.`, `Operating hours are found from the people count: ${String(B.window[0]).padStart(2, "0")}:00–${String(B.window[B.window.length - 1]).padStart(2, "0")}:59, ${f.nf(B.onHours)} h a year.`, `Часы работы находятся по числу людей: ${String(B.window[0]).padStart(2, "0")}:00–${String(B.window[B.window.length - 1]).padStart(2, "0")}:59, ${f.nf(B.onHours)} ч в год.`),
    X("Enerji əkizi hər saat üçün normal istehlakı proqnozlaşdırır; ondan artıq hissə ölçülmüş israfdır (İsraf qəbzləri).", "The energy twin predicts normal use for every hour; the excess is the measured waste (Waste receipts).", "Энергодвойник прогнозирует нормальное потребление каждого часа; превышение — измеренные потери (Квитанции)."),
    X("Ölçülmüş israf hər avadanlıq qrupundan çıxılır; qalan «normal» enerjiyə model tədbirləri tətbiq olunur — eyni kVt·saat iki dəfə sayılmır.", "The measured waste is taken out of each equipment group; the model measures are applied to the remaining “normal” energy — no kWh is counted twice.", "Измеренные потери вычитаются из каждой группы; модельные меры применяются к оставшейся «нормальной» энергии — ни один кВт·ч не считается дважды."),
    X("Hər tədbir saat-saat iki dəfə hesablanır: bu gün necədirsə və tədbirlə. Fərq qənaətdir; tarif ilə AZN-ə çevrilir.", "Each measure is computed hour by hour twice: as today and with the measure. The difference is the saving, converted to AZN with the tariff.", "Каждая мера считается почасово дважды: как сейчас и с мерой. Разница — экономия, в AZN по тарифу."),
    X("Brüt qənaətdən sistemin öz sərfi çıxılır = xalis qənaət (sənədin 19:00 hesabatı ilə eyni düstur).", "The system's own use is subtracted from the gross saving = net saving (the same formula as the document's 19:00 report).", "Из валовой экономии вычитается собственное потребление = чистая экономия (та же формула, что в отчёте 19:00)."),
  ];
  const asm = [
    [X("Elektrik tarifi", "Electricity tariff", "Тариф электроэнергии"), `${f.nf(I.tariff, 3)} AZN/${f.u.kwh}`, X("Ayarlar", "Settings", "Настройки")],
    [X("Qaz qiyməti", "Gas price", "Цена газа"), `${f.nf(D.gasPrice, 3)} AZN/m³`, X("fərziyyə — qaz hesabı faylda yoxdur", "assumption — no gas bill in the file", "допущение — счёта за газ нет")],
    [X("Qazan FİƏ", "Boiler efficiency", "КПД котла"), f.pct(D.eff, 0), X("Ayarlar", "Settings", "Настройки")],
    [X("Ştat (layihə adam sayı)", "Staff (design people)", "Штат"), f.nf(B.staff), X("datasetin başlığı", "dataset header", "заголовок датасета")],
    [X("Bina sahəsi", "Building area", "Площадь здания"), `${f.nf(B.area)} m²`, X("datasetin başlığı", "dataset header", "заголовок датасета")],
    [X("Soyutma balans temperaturu", "Cooling balance temperature", "Балансовая температура охлаждения"), `${f.nf(P.T0)} °C`, X("enerji simulyatoru", "energy simulator", "энергосимулятор")],
    [X("Otaq başına adam", "People per room", "Людей на комнату"), f.nf(I.sim.Nd / P.rooms, 1), `${f.nf(P.rooms)} ${X("otaq (12 mərtəbə × 55)", "rooms (12 floors × 55)", "комнат (12 этажей × 55)")}`],
    [X("Sistemin öz sərfi", "System's own use", "Собственное потребление"), `${f.nf(I.after.self.w[0])}–${f.nf(I.after.self.w[1])} W`, X(`hər otaq 0,75–1,25 Vt (Kapsul + Şit Bloku və Kapsul-Lite payı) × ${f.nf(I.after.self.rooms)} otaq + Edge Server və şəbəkə 80–175 Vt, il boyu`, `0.75–1.25 W per room (Capsule + share of Panel Unit and Capsule-Lite) × ${f.nf(I.after.self.rooms)} rooms + Edge Server and network 80–175 W, all year`, `0,75–1,25 Вт на комнату (капсула + доля блока и капсулы-Lite) × ${f.nf(I.after.self.rooms)} комнат + Edge-сервер и сеть 80–175 Вт, круглый год`)],
  ];
  const lim = [
    X("Qaz və su sayğacı faylda yoxdur: rekuperator qənaəti modeldir, su qənaəti hesablanmır.", "There is no gas or water meter in the file: the heat-recovery saving is a model and water savings are not computed.", "Газового и водяного счётчиков нет: экономия рекуператора — модель, вода не считается."),
    X("Hər sistemin saatlıq alt-sayğacı yoxdur — yalnız illik avadanlıq cəmləri. Saatlıq paylanma modeldir.", "There is no hourly sub-meter per system — only annual equipment totals. The hourly split is a model.", "Почасовых подсчётчиков по системам нет — только годовые суммы. Почасовое распределение — модель."),
    X("Otaq, dəhliz, akt zalı üzrə ayrıca data yoxdur: dəhliz payı və otağın boş olma ehtimalı fərziyyədir.", "There is no separate data for rooms, corridors or halls: the corridor share and the chance a room is empty are assumptions.", "Отдельных данных по комнатам, коридорам и залам нет: доля коридоров и вероятность пустой комнаты — допущения."),
    X("Faylda eskalator yoxdur, ona görə Eco-Creep 0 AZN göstərilir.", "There is no escalator in the file, so Eco-Creep shows 0 AZN.", "В файле нет эскалатора, поэтому Eco-Creep = 0 AZN."),
    X("Dəqiq rəqəm pilotda alınır: bir mərtəbədə tədbirdən əvvəl və sonra eyni hava şəraitində ölçülür (IPMVP Option B/C).", "The exact figure comes from a pilot: one floor measured before and after under the same weather (IPMVP Option B/C).", "Точная цифра даёт пилот: один этаж до и после при той же погоде (IPMVP Option B/C)."),
  ];
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Panel title={t.how_t}><ol className="list-decimal space-y-2 pl-5 text-[13.5px] leading-relaxed">{steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
        <div className="mt-4 flex flex-wrap gap-3 text-[12.5px] text-muted">{["measured", "model", "assumption", "nodata"].map((b) => <span key={b} className="inline-flex items-center gap-2"><Badge basis={b} t={t} />{t.basis_s[b]}</span>)}</div>
      </Panel>
      <Panel title={t.lim_t}><ul className="list-disc space-y-2 pl-5 text-[13.5px] leading-relaxed">{lim.map((s, i) => <li key={i}>{s}</li>)}</ul></Panel>
      <Panel title={t.asm_t} className="lg:col-span-2">
        <div className="overflow-x-auto">
          <table className="w-full text-[13px]"><tbody>{asm.map((r, i) => <tr key={i} className="border-b border-line/60"><td className="py-2 pr-3">{r[0]}</td><td className="py-2 pr-3 font-mono">{r[1]}</td><td className="py-2 text-muted">{r[2]}</td></tr>)}</tbody></table>
        </div>
      </Panel>
    </div>
  );
}
