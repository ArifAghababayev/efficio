# -*- coding: utf-8 -*-
"""Vatora dashboardunda köhnə mühərriki əsas qayda (engine_core.js) ilə əvəz edir və mətnləri yeniləyir."""
import sys

src, eng, out = sys.argv[1], sys.argv[2], sys.argv[3]
html = open(src, encoding="utf-8").read()
engine = open(eng, encoding="utf-8").read().rstrip("\n") + "\n"

# 1) mühərrik bloku: başlıqdan "})();" sonuna qədər
a = html.index("/* ===================== Engine: self-learning baseline + waste detection ===================== */")
b = html.index("  return { analyze, median };\n})();\n", a) + len("  return { analyze, median };\n})();\n")
html = html[:a] + engine + html[b:]


def rep(old, new):
    global html
    n = html.count(old)
    assert n == 1, (n, old[:80])
    html = html.replace(old, new)


# 2) metodologiya kartları (3 dil)
rep('["3. Binanın əkizini qurur", "Hər saat üçün istehlakı temperatur, adam sayı və saata görə modelləşdirir. İsitmə və soyutmanın başladığı temperaturları özü öyrənir."]',
    '["3. Hər saata əkiz tapır", "Eyni insan sayı səviyyəsi (boş / yarımdolu / dolu), ±0,75 °C eyni temperatur və bina dolu olanda eyni saat. Bu təmiz əkiz saatların medianı həmin saatın normasıdır. Boş qeyri-iş günü həm də iş günü gecəsi ilə müqayisə olunur: bina o səviyyəyə enə bildiyini artıq göstərib."]')
rep('["4. İsrafı tutur", "Əkizdən sistemli şəkildə yuxarı qalan günləri tapır. Yayılma yalnız aşağı yarıdan ölçülür, ona görə çox israflı il də modeli korlamır."]',
    '["4. İsrafı vedrə qaydası ilə tutur", "Günün hər hissəsində gündəlik artıqlıq vedrəyə yığılır (CUSUM): bir təsadüfi gün vedrəni doldurmur, bir neçə gün dalbadal artıqlıq doldurur. Qəbul: orta artım normanın ≥8%-i və normal tərəddüdün ≥2 qatı. Tərəddüd yalnız aşağı tərəfdən ölçülür, ona görə israflı il normanı korlamır."]')
rep('["5. Səbəbi təxmin edir", "Artıq yükün 24 saatlıq formasına və havaya görə barmaq izi çıxarır: soyutma səmərəliliyi, ventilyasiya, qızdırıcılar, toqquşma, gecə rejimi."]',
    '["5. Səbəbi təxmin edir", "Binanın neytral temperatur zonasını (ən az enerji tələb etdiyi havanı) özü tapır. Artım soyutma yükü ilə böyüyürsə — çiller; istidə sabitdirsə — ventilyasiya; mülayim havadadırsa — isitmə ilə soyutmanın toqquşması; soyuqdadırsa — qızdırıcılar; boş binadadırsa — gecə, axşam və ya həftəsonu rejimi."]')
rep('["3. Builds the building\'s twin", "Models every hour from temperature, people and time, and learns where heating and cooling start."]',
    '["3. Finds each hour\'s twins", "The same occupancy level (empty / partial / full), the same temperature within ±0.75 °C and, when the building is full, the same hour. The median of these clean twin hours is that hour\'s norm. An empty non-work day is also compared with a work-day night: the building has already shown it can get down to that level."]')
rep('["4. Catches waste", "Finds days that sit systematically above the twin. Spread is measured from the lower half, so a wasteful year cannot spoil the model."]',
    '["4. Catches waste with a bucket rule", "For each part of the day the daily excess is poured into a bucket (CUSUM): one random day never fills it, several days in a row do. Accepted when the excess is ≥8% of the norm and ≥2× the normal spread. The spread is measured on the lower side only, so a wasteful year cannot spoil the norm."]')
rep('["5. Guesses the cause", "Derives a fingerprint from the 24-hour shape of the excess and the weather: cooling efficiency, ventilation, heaters, clash, night mode."]',
    '["5. Guesses the cause", "Learns the building\'s neutral temperature band itself. Excess growing with cooling load — chiller; flat in hot weather — ventilation; in mild weather — heating and cooling clash; in the cold — heaters; in an empty building — night, evening or weekend mode."]')
rep('["3. Строит двойника", "Моделирует каждый час по температуре, людям и времени; сам находит, где начинаются отопление и охлаждение."]',
    '["3. Находит часам двойников", "Тот же уровень заполненности (пусто / частично / полно), та же температура ±0,75 °C и, когда здание заполнено, тот же час. Медиана этих чистых часов-двойников — норма часа. Пустой нерабочий день сравнивается и с ночью рабочего дня: здание уже показало, что может опуститься до этого уровня."]')
rep('["4. Ловит потери", "Находит дни, систематически выше двойника. Разброс берётся по нижней половине, поэтому год с потерями не портит модель."]',
    '["4. Ловит потери правилом ведра", "Для каждой части дня суточный перерасход копится в «ведре» (CUSUM): один случайный день его не наполняет, несколько дней подряд — наполняют. Принимается при перерасходе ≥8% нормы и ≥2 обычных разбросов. Разброс меряется только по нижней стороне, поэтому год с потерями не портит норму."]')
rep('["5. Угадывает причину", "По 24-часовой форме перерасхода и погоде: эффективность холода, вентиляция, обогреватели, конфликт, ночной режим."]',
    '["5. Угадывает причину", "Сам находит нейтральный диапазон температур здания. Перерасход растёт с нагрузкой охлаждения — чиллер; ровный в жару — вентиляция; в мягкую погоду — конфликт отопления и охлаждения; в холод — обогреватели; в пустом здании — ночной, вечерний или выходной режим."]')

# 3) "gecikmənin qiyməti": israf 2-ci gündə tutulur
rep('delay_sub: "Vatora israfı ilk günlərdə tutur: güclü sapmanı 2-ci, zəif amma davamlı sapmanı 4-cü iş günü. Ondan sonrakı günlər qənaətdir."',
    'delay_sub: "Vatora israfı ikinci gündə tutur: dövrün ilk iki günü itkidir, qalan günlər qənaətdir. İl boyu təkrarlanan israfın isə hamısının qarşısı alına bilər."')
rep('delay_sub: "Vatora catches waste early: a strong deviation on day 2, a weak but persistent one on work day 4. Every day after that is saving."',
    'delay_sub: "Vatora catches waste on the second day: the first two days are lost, every day after that is saving. Year-round recurring waste is avoidable in full."')
rep('delay_sub: "Vatora ловит потери рано: сильное отклонение — на 2-й день, слабое, но устойчивое — на 4-й рабочий день. Дальше — экономия."',
    'delay_sub: "Vatora ловит потери на второй день: первые два дня — потери, все следующие — экономия. Круглогодичные повторяющиеся потери предотвратимы полностью."')

# 4) yeni israf növləri: axşam və səhər tezdən
rep('      nonwork: { t: "Qeyri-iş günü bina gecə rejiminə keçmir"',
    '      evening: { t: "İş günü bitəndən sonra yük azalmır", c: () => "Artıq yük iş günlərinin axşam saatlarındadır (18:00–22:00): işçilər çıxıb, amma işıq, ventilyasiya və ya ofis avadanlığı açıq qalır.", a: "BMS-də axşam qrafikini yoxlayın; mərtəbəni son çıxan işçinin turniket qeydindən sonra gecə rejiminə keçirin.", o: "BMS operatoru" },\n'
    '      early: { t: "Sistemlər çox tez işə salınır", c: () => "Artıq yük səhər tezdən (05:00–07:00), insanlar gəlməmiş yaranır: isitmə, soyutma və ya ventilyasiya lazım olandan erkən başlayır.", a: "Səhər hazırlığını iş qrafikinə bağlayın: zona ilk işçinin gəlişindən 30 dəqiqə əvvəl açılsın.", o: "BMS operatoru" },\n'
    '      nonwork: { t: "Qeyri-iş günü bina gecə rejiminə keçmir"')
rep('      nonwork: { t: "Building never enters night mode on non-work days"',
    '      evening: { t: "Load does not drop after the work day", c: () => "The excess sits in work-day evenings (18:00–22:00): staff have left, but lights, ventilation or office equipment stay on.", a: "Check the BMS evening schedule; switch a floor to night mode after the last badge-out.", o: "BMS operator" },\n'
    '      early: { t: "Systems start far too early", c: () => "The excess appears early in the morning (05:00–07:00), before people arrive: heating, cooling or ventilation start earlier than needed.", a: "Tie morning start-up to the schedule: a zone opens 30 minutes before the first arrival.", o: "BMS operator" },\n'
    '      nonwork: { t: "Building never enters night mode on non-work days"')
rep('      nonwork: { t: "В нерабочие дни здание не уходит в ночной режим"',
    '      evening: { t: "После рабочего дня нагрузка не снижается", c: () => "Перерасход приходится на вечер рабочих дней (18:00–22:00): сотрудники ушли, а свет, вентиляция или офисная техника остаются включёнными.", a: "Проверить вечерний график BMS; переводить этаж в ночной режим после последнего выхода по пропуску.", o: "Оператор BMS" },\n'
    '      early: { t: "Системы включаются слишком рано", c: () => "Перерасход появляется рано утром (05:00–07:00), до прихода людей: отопление, охлаждение или вентиляция стартуют раньше нужного.", a: "Привязать утренний запуск к графику: зона открывается за 30 минут до первого прихода.", o: "Оператор BMS" },\n'
    '      nonwork: { t: "В нерабочие дни здание не уходит в ночной режим"')
rep('const TYPE_ICON = { chiller: "snow", ahu: "fan", heaters: "flame", clash: "swap", nonwork: "moon", night: "moon" };',
    'const TYPE_ICON = { chiller: "snow", ahu: "fan", heaters: "flame", clash: "swap", nonwork: "moon", night: "moon", evening: "moon", early: "bolt" };')

# 5) keyfiyyət kartı: öyrənilmiş neytral temperatur zonası
rep('q_bal: "Öyrənilmiş balans temperaturları"', 'q_bal: "Neytral temperatur zonası (öyrənilib)"')
rep('q_bal: "Learned balance temperatures"', 'q_bal: "Neutral temperature band (learned)"')
rep('q_bal: "Выученные температуры баланса"', 'q_bal: "Нейтральный диапазон температур (выучен)"')
rep('[t.q_bal, R.hasT ? `${R.TC}° ${t.q_cool} · ${R.TH}° ${t.q_heat}` : "—"]', '[t.q_bal, R.hasT ? `${R.TH}…${R.TC} °C` : "—"]')

# 6) il boyu təkrarlanan iş günü israfı düzgün yazılsın
rep('${f.recurring ? f.days + " " + t.nonwork_days : ', '${f.recurring ? f.days + " " + (f.kind === "nonwork" ? t.nonwork_days : t.workdays) : ')

# 7) EİS hesabatında metodun adı
rep('["IPMVP Option C: whole-building baseline model (temperature × occupancy × hour)"]',
    '["IPMVP Option C: whole-building baseline — same-conditions twin hours (occupancy × temperature × hour), CUSUM persistence test"]')

# 8) "İş / qeyri-iş saatı" sütununun tanınması (təşkilatçılar: iş saatları dəqiq verilib)
rep('    day: /bayram|holiday|праздн|gün tipi|day.?type|iş günü|workday|тип дня|рабоч.*день/,\n',
    '    day: /bayram|holiday|праздн|gün tipi|day.?type|iş günü|workday|тип дня|рабоч.*день/,\n'
    '    whour: /iş saat|qeyri-iş saat|work.?hour|office.?hour|рабоч.*час|нерабоч.*час/,\n')
rep('const m = { time: -1, hour: -1, kwh: -1, temp: -1, occ: -1, day: -1 };', 'const m = { time: -1, hour: -1, kwh: -1, temp: -1, occ: -1, day: -1, whour: -1 };')
rep('    take("day", () => true);\n', '    take("day", () => true);\n    take("whour", () => true);\n')
rep('      out.push({ ts: d.getTime(), kwh, temp: isFinite(temp) ? temp : null, occ: isFinite(occ) ? occ : null, work });',
    '      let whour = null;\n'
    '      if (map.whour >= 0 && r[map.whour] != null) {\n'
    '        const s = norm(r[map.whour]);\n'
    '        if (/qeyri|non|off|вне|нерабоч|false|^0$/.test(s)) whour = false;\n'
    '        else if (/iş|work|рабоч|true|^1$/.test(s)) whour = true;\n'
    '      }\n'
    '      out.push({ ts: d.getTime(), kwh, temp: isFinite(temp) ? temp : null, occ: isFinite(occ) ? occ : null, work, whour });')
rep('keys = ["time", "hour", "kwh", "temp", "occ", "day"]', 'keys = ["time", "hour", "kwh", "temp", "occ", "day", "whour"]')
rep('c_day: "Gün tipi",', 'c_day: "Gün tipi", c_whour: "İş / qeyri-iş saatı",')
rep('c_day: "Day type",', 'c_day: "Day type", c_whour: "Work / non-work hour",')
rep('c_day: "Тип дня",', 'c_day: "Тип дня", c_whour: "Рабочий / нерабочий час",')

# 9) bina modeli: 12 mərtəbə, hər mərtəbə eyni sahədə, hər mərtəbədə 55 otaq
for s_, rm in (("0.42", 16), ("0.32", 14), ("0.08", 5), ("0.12", 14), ("0.04", 3), ("0.02", 3)):
    rep(f"share: {s_} }}", f"share: {s_}, rooms: {rm} }}")
rep('function sampleDay(work) {',
    '/* təşkilatçılar: 12 mərtəbə, hər mərtəbə eyni sahədə, hər mərtəbədə 55 otaq; sahə faylın başlığından */\n'
    'const BLD = { floors: 12, rooms: ZONES.reduce((a, z) => a + z.rooms, 0) };\n'
    'const bldArea = () => +(S.det && S.det.ts && S.det.ts.meta && S.det.ts.meta.area) || 18600;\n'
    'function sampleDay(work) {')
rep('const floors = 5, total = r.occ;', 'const floors = BLD.floors, total = r.occ;')
rep('const pre = day.work && (hour === 7 || hour === 8);', 'const pre = day.work && hour === workSpan().s - 1;')
rep('if (day.work) return hour >= 7 && hour <= 19 ? "comfort" : "eco";', 'if (day.work) { const ws = workSpan(); return hour >= ws.s - 2 && hour <= ws.e ? "comfort" : "eco"; }')
rep('!(Z.rule === "nebz" && day.work && (Z.hour === 7 || Z.hour === 8));', '!(Z.rule === "nebz" && day.work && Z.hour === workSpan().s - 1);')
rep('totalZones = 5 * ZONES.length;', 'totalZones = BLD.floors * BLD.rooms;')
rep('const fl = Array.from({ length: 5 }, (_, i) => (i === 0 ? ["lit", "eco", "eco"] : "eco"));', 'const fl = Array.from({ length: BLD.floors }, (_, i) => (i === 0 ? ["lit", "eco", "eco"] : "eco"));')
rep('${[1, 2, 3, 4, 5].map', '${Array.from({ length: BLD.floors }, (_, i) => i + 1).map')
rep('building(Array.from({ length: 5 }, (_, i) => (i + 1 === Z.floor', 'building(Array.from({ length: BLD.floors }, (_, i) => (i + 1 === Z.floor')
rep('day.work && Z.hour >= 8 && Z.hour <= 18', 'day.work && Z.hour >= workSpan().s && Z.hour < workSpan().e')
rep('<div class="sub">${S.cfg.building} · ${Z.floor}</div>',
    '<div class="sub">${S.cfg.building} · ${Z.floor} / ${BLD.floors} · ${nf(bldArea() / BLD.floors)} m² · ${BLD.rooms} ${t.z_rooms}</div>')
rep('fill="#4A5866">${n} ${t.z_people} · ${mode === "eco" ? t.z_eco : waste ? t.z_waste : t.z_comfort}</text>',
    'fill="#4A5866">${z.rooms} ${t.z_rooms} · ${n} ${t.z_people}${z.w < 200 ? "" : " · " + (mode === "eco" ? t.z_eco : waste ? t.z_waste : t.z_comfort)}</text>')
rep('function floorStates() {',
    'function floorStates() { const b = floorStates5(); return Array.from({ length: BLD.floors }, (_, i) => b[Math.floor((i * b.length) / BLD.floors)]); }\n'
    'function floorStates5() {')
rep('z_active: "Açıq qalan zona"', 'z_active: "Açıq qalan otaq"')
rep('z_active: "Zones kept on"', 'z_active: "Rooms kept on"')
rep('z_active: "Оставлено зон"', 'z_active: "Оставлено комнат"')
rep('z_note: "Mərtəbə və zona datası hakaton faylında yoxdur. Zonalar binanın turniket sayına görə simulyasiya olunur; real tətbiqdə kart sistemi, kamera sayğacları və ya Wi-Fi qoşulmaları ilə doldurulur."',
    'z_note: "Təşkilatçıların göstərişi: 12 mərtəbə, hər mərtəbə eyni sahədə, hər mərtəbədə 55 otaq. Otaqların sahəsi və bölgüsü, adamların zonalara paylanması və avadanlığın işə salınma saatları simulyasiyadır; real tətbiqdə kart sistemi, kamera sayğacları və ya Wi-Fi qoşulmaları ilə doldurulur."')
rep('z_note: "The hackathon file has no floor or zone data. Zones are simulated from the building\'s turnstile count; in production they come from badges, camera counters or Wi-Fi connections."',
    'z_note: "Organisers\' brief: 12 floors, every floor the same area, 55 rooms per floor. Room areas and layout, how people spread over zones and equipment start times are simulated; in production they come from badges, camera counters or Wi-Fi connections."')
rep('z_note: "В файле хакатона нет данных по этажам и зонам. Зоны моделируются по счётчику турникета; в реальности — по пропускам, камерам-счётчикам или Wi-Fi."',
    'z_note: "По указанию организаторов: 12 этажей одинаковой площади, на каждом 55 комнат. Площади и планировка комнат, распределение людей по зонам и время включения оборудования моделируются; в реальности — по пропускам, камерам-счётчикам или Wi-Fi."')

# 10) avadanlıq qrafikləri: faylın iş saatlarından, standart qaydalarla
I18 = {
    "az": ('s_finger: "Barmaq izləri",', '    fp_title: "İsrafın barmaq izi',
           'z_rooms: "otaq", sch_title: "Avadanlıq qrafiki: faylın iş saatlarına görə", sch_sub: (s, e) => `İş saatları fayldan oxunur: ${s}:00–${e}:00. Avadanlığın işə salınma saatları faylda yoxdur, ona görə standart qaydalarla simulyasiya olunur və tapılan israf saatları ilə müqayisə edilir.`, sch_on: "İşləyir", sch_pre: "Hazırlıq / təmizlik", sch_low: "Azaldılmış rejim", sch_off: "Sönülü", sch_work: "İş günü", sch_nonwork: "Qeyri-iş günü", sch_waste: "Tapılan israf, orta kVt", sch_src: "Qaydalar: soyutma və ventilyasiya iş başlamazdan 1 saat əvvəl işə düşür və iş bitəndə dayanır (PNNL Building Re-tuning: optimal start ilə 30 dəqiqə, onsuz 1–2 saat əvvəl); boş saatlarda fanlar və təzə hava sönür (ASHRAE 90.1); qazanxana səhər 2 saat əvvəl qızdırır, gecə azaldılmış rejimdədir; iş saatlarından kənarda işıqlandırmanın ~5%-i qəza işığıdır (ASHRAE 90.1 ofis qrafikləri); server otağı 24/7. Qırmızı zolaq bu qrafikdən kənara çıxan saatları göstərir.",',
           's_sched: "Qrafiklər",'),
    "en": ('s_finger: "Fingerprints",', '    fp_title: "Waste fingerprint',
           'z_rooms: "rooms", sch_title: "Equipment schedules from the file\'s work hours", sch_sub: (s, e) => `Work hours are read from the file: ${s}:00–${e}:00. Equipment start times are not in the file, so they are simulated with standard rules and compared with the hours where waste was found.`, sch_on: "Running", sch_pre: "Pre-start / cleaning", sch_low: "Setback", sch_off: "Off", sch_work: "Work day", sch_nonwork: "Non-work day", sch_waste: "Waste found, mean kW", sch_src: "Rules: cooling and ventilation start 1 hour before work and stop when it ends (PNNL Building Re-tuning: 30 minutes with optimal start, 1–2 hours without); fans and outdoor air are off when unoccupied (ASHRAE 90.1); the boiler warms up 2 hours ahead and runs in setback at night; outside work hours ~5% of lighting is emergency lighting (ASHRAE 90.1 office schedules); server room 24/7. The red strip shows hours that break this schedule.",',
           's_sched: "Schedules",'),
    "ru": ('s_finger: "Отпечатки",', '    fp_title: "Отпечаток потерь',
           'z_rooms: "комн.", sch_title: "Графики оборудования по рабочим часам из файла", sch_sub: (s, e) => `Рабочие часы берутся из файла: ${s}:00–${e}:00. Времени включения оборудования в файле нет, поэтому оно моделируется по стандартным правилам и сравнивается с часами найденных потерь.`, sch_on: "Работает", sch_pre: "Подготовка / уборка", sch_low: "Пониженный режим", sch_off: "Выключено", sch_work: "Рабочий день", sch_nonwork: "Нерабочий день", sch_waste: "Найденные потери, средн. кВт", sch_src: "Правила: охлаждение и вентиляция включаются за 1 час до начала работы и выключаются в конце (PNNL Building Re-tuning: 30 минут с оптимальным пуском, 1–2 часа без него); в пустом здании вентиляторы и наружный воздух выключены (ASHRAE 90.1); котельная прогревает за 2 часа, ночью — пониженный режим; вне рабочих часов ~5% освещения — аварийное (графики ASHRAE 90.1 для офисов); серверная 24/7. Красная полоса показывает часы, нарушающие этот график.",',
           's_sched: "Графики",'),
}
for lang, (fing, fp, keys, sch) in I18.items():
    rep(fing, fing + " " + sch)
    rep(fp, "    " + keys + "\n" + fp)
rep('["equipment", ["s_groups", "s_finger"]],', '["equipment", ["s_groups", "s_finger", "s_sched"]],')
rep('function pEquipment(P) {\n  const t = L(), R = S.R;\n',
    '''/* ---------- avadanlıq qrafikləri: faylın iş saatlarından simulyasiya ---------- */
function workSpan() { const h = (S.R ? S.R.workHours : []).map((v, i) => (v ? i : -1)).filter((i) => i >= 0); return h.length ? { s: h[0], e: h[h.length - 1] + 1 } : { s: 8, e: 18 }; }
const SCHED = {
  cool: (h, w, s, e) => (!w ? "off" : h >= s && h < e ? "on" : h === s - 1 ? "pre" : "off"),
  ahu: (h, w, s, e) => (!w ? "off" : h >= s && h < e ? "on" : h === s - 1 ? "pre" : "off"),
  boiler: (h, w, s, e) => (!w ? "low" : h >= s && h < e ? "on" : h === s - 1 || h === s - 2 ? "pre" : "low"),
  heat: (h, w, s, e) => (w && h >= s && h < e ? "on" : "off"),
  light: (h, w, s, e) => (!w ? "low" : h >= s && h < e ? "on" : h === e ? "pre" : "low"),
  server: () => "on",
  other: (h, w, s, e) => (w && h >= s && h < e ? "on" : "off"),
};
const SCHED_DEFAULT = {
  az: [["Soyutma (çiller / VRF)", "cool"], ["Ventilyasiya (AHU)", "ahu"], ["Qazanxana və nasoslar", "boiler"], ["Fərdi qızdırıcılar və rozetkalar", "heat"], ["İşıqlandırma, liftlər, İT", "light"], ["Server otağı", "server"]],
  en: [["Cooling (chiller / VRF)", "cool"], ["Ventilation (AHU)", "ahu"], ["Boiler and pumps", "boiler"], ["Personal heaters and sockets", "heat"], ["Lighting, lifts, IT", "light"], ["Server room", "server"]],
  ru: [["Охлаждение (чиллер / VRF)", "cool"], ["Вентиляция (AHU)", "ahu"], ["Котельная и насосы", "boiler"], ["Обогреватели и розетки", "heat"], ["Освещение, лифты, ИТ", "light"], ["Серверная", "server"]],
};
const schedGroups = () => (S.R.groups.some((g) => g.role !== "other") ? S.R.groups : SCHED_DEFAULT[S.lang].map(([name, role]) => ({ name, role })));
function pSchedule(P) {
  const t = L(), R = S.R, ws = workSpan(), col = { on: "#0B3B4F", pre: "#7FA7B8", low: "#D7E3E9", off: "#F4F1EA" };
  const strip = (fn, w) => Array.from({ length: 24 }, (_, h) => `<td style="background:${col[fn(h, w, ws.s, ws.e)]};width:3.2%;height:22px;border:1px solid #fff"></td>`).join("");
  const wasteRow = (kind) => { const fs = R.findings.filter((f) => f.kind === kind && f.profile); const days = fs.reduce((a, f) => a + f.days, 0) || 1; const p = Array.from({ length: 24 }, (_, h) => fs.reduce((a, f) => a + Math.max(0, f.profile[h]) * f.days, 0) / days); const mx = Math.max(1e-9, ...p); return p.map((v) => `<td title="${nf(v, 1)} ${U().kw}" style="background:${v > 0.02 * mx ? `rgba(228,87,46,${(0.15 + 0.85 * v / mx).toFixed(2)})` : "#F4F1EA"};height:22px;border:1px solid #fff"></td>`).join(""); };
  const head = `<tr><th style="width:24%"></th>${Array.from({ length: 24 }, (_, h) => `<th style="padding:2px;text-align:center;font-size:10px">${h % 3 === 0 ? String(h).padStart(2, "0") : ""}</th>`).join("")}</tr>`;
  const block = (w, kind) => `<tr><td colspan="25" style="padding-top:14px"><b>${w ? t.sch_work : t.sch_nonwork}</b></td></tr>` + schedGroups().map((g) => `<tr><td class="small">${g.name}</td>${strip(SCHED[g.role] || SCHED.other, w)}</tr>`).join("") + `<tr><td class="small" style="color:var(--waste)"><b>${t.sch_waste}</b></td>${wasteRow(kind)}</tr>`;
  P.innerHTML = `<div class="card"><h3>${t.sch_title}</h3><div class="sub">${t.sch_sub(String(ws.s).padStart(2, "0"), String(ws.e).padStart(2, "0"))}</div>
    <div class="legend" style="margin-bottom:8px">${["on", "pre", "low", "off"].map((k) => `<span><i style="background:${col[k]};height:10px;border:1px solid #D8D1C4"></i>${t["sch_" + k]}</span>`).join("")}<span><i style="background:var(--waste);height:10px"></i>${t.waste}</span></div>
    <table class="t" style="table-layout:fixed">${head}${block(true, "work")}${block(false, "nonwork")}</table>
    <div class="small muted" style="margin-top:12px">${t.sch_src}</div></div>`;
}
function pEquipment(P) {
  const t = L(), R = S.R;
  if (S.sub === 2) { pSchedule(P); return; }
''')

open(out, "w", encoding="utf-8").write(html)
print("ok", len(html))
