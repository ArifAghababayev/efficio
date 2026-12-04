# -*- coding: utf-8 -*-
"""Dayanıqlı sütun tanıma (detect_robust.js), temperatursuz rejim etiketləri və mənbə məlumatı."""
import os, sys
path = sys.argv[1]
html = open(path, encoding="utf-8").read()
det = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../engine/js/detect_robust.js"), encoding="utf-8").read().rstrip("\n") + "\n"
a = html.index("const Detect = (() => {")
b = html.index("  return { fromSheets, build, equipment, analyseSheet, guess, norm };\n})();\n", a) + len("  return { fromSheets, build, equipment, analyseSheet, guess, norm };\n})();\n")
html = html[:a] + det + html[b:]

def rep(old, new, cnt=1):
    global html
    n = html.count(old)
    assert n == cnt, (n, old[:80])
    html = html.replace(old, new)

# yeni səbəb tipləri (temperatur sütunu olmayanda)
AZ = '''      hvac: { t: "Əsas istilik/soyuq sisteminin səmərəliliyi düşüb", c: (f) => `İş saatlarında istehlak gözləniləndən +${Math.round(f.pct * 100)}% yüksəkdir və artıq yük binanın öz yükü ilə birlikdə böyüyür. Faylda temperatur olmadığı üçün bunun soyutma, yoxsa isitmə olduğu ayrıca deyilə bilmir.`, a: "Çiller/VRF və qazanxananın rejimini, filtrləri və nasosları yoxlayın.", o: "Baş mühəndis (HVAC)" },
      base: { t: "İş saatlarında sabit əlavə yük", c: (f) => `İş saatlarında istehlak gözləniləndən +${Math.round(f.pct * 100)}% yüksəkdir, artım yükdən asılı deyil. Adətən ventilyasiyanın tam gücdə və ya əl rejimində qalması, söndürülməyən avadanlıq.`, a: "AHU rejimini və BMS cədvəlini yoxlayın, əl rejimində qalan avadanlığı tapın.", o: "Baş mühəndis (HVAC)" },
'''
EN = '''      hvac: { t: "Main heating/cooling plant lost efficiency", c: (f) => `Work-hour use is +${Math.round(f.pct * 100)}% above expected and the excess grows with the building's own load. The file has no temperature, so cooling and heating cannot be told apart.`, a: "Check chiller/VRF and boiler staging, filters and pumps.", o: "Chief engineer (HVAC)" },
      base: { t: "Flat extra load in work hours", c: (f) => `Work-hour use is +${Math.round(f.pct * 100)}% above expected and the excess does not follow the load. Usually ventilation left at full speed or in manual mode, or equipment not switched off.`, a: "Check AHU mode and the BMS schedule; find equipment left in manual mode.", o: "Chief engineer (HVAC)" },
'''
RU = '''      hvac: { t: "Основная система тепла/холода потеряла эффективность", c: (f) => `В рабочие часы потребление на +${Math.round(f.pct * 100)}% выше ожидаемого, и перерасход растёт вместе с нагрузкой здания. В файле нет температуры, поэтому охлаждение и отопление не различить.`, a: "Проверить ступени чиллера/VRF и котла, фильтры и насосы.", o: "Главный инженер (HVAC)" },
      base: { t: "Ровная добавочная нагрузка в рабочие часы", c: (f) => `В рабочие часы потребление на +${Math.round(f.pct * 100)}% выше ожидаемого, перерасход не зависит от нагрузки. Обычно вентиляция на полной мощности или в ручном режиме, невыключенное оборудование.`, a: "Проверить режим AHU и расписание BMS; найти оборудование в ручном режиме.", o: "Главный инженер (HVAC)" },
'''
rep('      heaters: { t: "Fərdi qızdırıcılar işə düşüb"', AZ + '      heaters: { t: "Fərdi qızdırıcılar işə düşüb"')
rep('      heaters: { t: "Personal heaters switched on"', EN + '      heaters: { t: "Personal heaters switched on"')
rep('      heaters: { t: "Включены личные обогреватели"', RU + '      heaters: { t: "Включены личные обогреватели"')
rep('const TYPE_ICON = { chiller: "snow",', 'const TYPE_ICON = { hvac: "snow", base: "fan", chiller: "snow",')
# temperatur yoxdursa °C göstərilmir
rep('${nf(f.peak.t, 1)}°C', '${tC(f.peak.t)}', 2)
rep('${nf(f.twin.t, 1)}°C', '${tC(f.twin.t)}', 2)
rep('${nf(f.tMean, 1)}°C', '${tC(f.tMean)}')
rep('const TYPE_ICON = {', 'const tC = (v) => (S.R && S.R.hasT ? nf(v, 1) + "°C" : "—");\nconst TYPE_ICON = {')
# sütunlar səhifəsində: avtomatik tanınma necə getdi
rep('''<button class="btn pri" style="margin-top:16px" id="recalc">${t.col_recalc}</button></div>`;''',
    '''<button class="btn pri" style="margin-top:16px" id="recalc">${t.col_recalc}</button></div>${srcCard()}`;''')
rep('''function pData(P) {''', '''function srcCard() {
  const R = S.R, t = L(), sx = SRC_TXT[S.lang] || SRC_TXT.az, why = (S.det && S.det.ts && S.det.ts.why) || {}, notes = (R && R.notes) || [];
  const wd = ["B.e", "Ç.a", "Ç", "C.a", "C", "Ş", "B"], ws = R.workHours.map((v, h) => (v ? h : -1)).filter((h) => h >= 0);
  const span = ws.length ? String(ws[0]).padStart(2, "0") + ":00–" + String(ws[ws.length - 1] + 1).padStart(2, "0") + ":00" : "—";
  const rowsT = [
    [sx.kwh, sx.by[why.kwh] || "—"],
    [sx.temp, R.hasT ? sx.by[why.temp] || sx.by.name : sx.noT],
    [sx.occ, R.hasO ? sx.by[why.occ] || sx.by.name : sx.noO],
    [sx.days, sx.wd[R.src.workdays] + (R.src.workweek ? " (" + R.src.workweek.map((i) => wd[i]).join(", ") + ")" : "")],
    [sx.hours, sx.wh[R.src.workhours] + " · " + span],
    ...notes.map((n) => [sx.note, sx.notes[n.split(":")[0]] ? sx.notes[n.split(":")[0]](n.split(":")[1]) : n]),
  ];
  return `<div class="card" style="margin-top:16px"><h3>${sx.title}</h3><div class="sub">${sx.sub}</div><table class="t"><tbody>${rowsT.map(([a, b]) => `<tr><td style="width:240px"><b>${a}</b></td><td>${b}</td></tr>`).join("")}</tbody></table></div>`;
}
const SRC_TXT = {
  az: { title: "Fayl necə oxundu", sub: "Sütun adları fərqli və ya bəzi sütunlar yoxdursa, proqram rolları məzmuna görə tanıyır, çatışmayanı datanın özündən çıxarır.", kwh: "Enerji", temp: "Temperatur", occ: "İnsan sayı", days: "İş günləri", hours: "İş saatları", note: "Qeyd",
    by: { name: "sütun adına görə", content: "məzmuna görə tanındı" }, noT: "yoxdur → mövsüm rejimi: əkiz saatlar ±10 gün yaxın tarixlərdən", noO: "yoxdur → gecə və qeyri-iş günü boş, qalan saatlar dolu sayılır",
    wd: { flag: "fayldakı gün tipi sütunundan", occ: "insan sayından", load: "enerjinin gündüz/gecə nisbətindən (bayramlar özü tapıldı)", weekday: "həftənin günündən" },
    wh: { flag: "fayldakı iş saatı sütunundan", occ: "insan sayının iş günü profilindən", load: "enerjinin iş günü profilindən", default: "standart" },
    notes: { notime: () => "Tarix sütunu yoxdur → sətirlər 2025-01-01 00:00-dan ardıcıl saatlar sayıldı", h24: () => "Saat 1–24 kimi verilib → 0–23-ə çevrildi", order: () => "Saat sütunu yoxdur → gün içində sətir sırası saat sayıldı", cumulative: () => "Enerji sayğacın yığılan göstəricisidir → saatlıq fərqə çevrildi", sub: (m) => `Data ${m} dəqiqəlikdir → saatlıq cəmə çevrildi` } },
  en: { title: "How the file was read", sub: "If column names differ or some columns are missing, roles are recognised from content and the missing parts are derived from the data itself.", kwh: "Energy", temp: "Temperature", occ: "Occupancy", days: "Work days", hours: "Work hours", note: "Note",
    by: { name: "by column name", content: "recognised from content" }, noT: "missing → season mode: twin hours from dates within ±10 days", noO: "missing → nights and non-work days empty, other hours full",
    wd: { flag: "from the day-type column", occ: "from occupancy", load: "from the day/night energy ratio (holidays found automatically)", weekday: "from the weekday" },
    wh: { flag: "from the work-hour column", occ: "from the work-day occupancy profile", load: "from the work-day energy profile", default: "default" },
    notes: { notime: () => "No date column → rows taken as consecutive hours from 2025-01-01 00:00", h24: () => "Hours given as 1–24 → shifted to 0–23", order: () => "No hour column → row order within a day used as the hour", cumulative: () => "Energy is a cumulative meter reading → converted to hourly differences", sub: (m) => `${m}-minute data → summed to hours` } },
  ru: { title: "Как прочитан файл", sub: "Если названия столбцов другие или части столбцов нет, роли распознаются по содержимому, недостающее выводится из самих данных.", kwh: "Энергия", temp: "Температура", occ: "Число людей", days: "Рабочие дни", hours: "Рабочие часы", note: "Примечание",
    by: { name: "по названию столбца", content: "распознан по содержимому" }, noT: "нет → сезонный режим: часы-двойники из дат в пределах ±10 дней", noO: "нет → ночи и нерабочие дни пустые, остальные часы заполнены",
    wd: { flag: "из столбца типа дня", occ: "по числу людей", load: "по отношению день/ночь энергии (праздники найдены автоматически)", weekday: "по дню недели" },
    wh: { flag: "из столбца рабочего часа", occ: "по профилю людей в рабочий день", load: "по профилю энергии в рабочий день", default: "по умолчанию" },
    notes: { notime: () => "Нет столбца даты → строки взяты как часы подряд с 2025-01-01 00:00", h24: () => "Часы 1–24 → сдвинуты в 0–23", order: () => "Нет столбца часа → порядок строк внутри дня взят как час", cumulative: () => "Энергия — накопительные показания счётчика → переведены в почасовую разницу", sub: (m) => `Данные ${m}-минутные → суммированы по часам` } },
};
function pData(P) {''')
# ingest: qeydləri nəticəyə ötür
rep('''  S.R = Engine.analyze(rows, Detect.equipment(det.eq), S.cfg);
  S.zoom = null; render(); return true;''', '''  S.R = Engine.analyze(rows, Detect.equipment(det.eq), S.cfg);
  S.R.notes = rows.notes || [];
  S.zoom = null; render(); return true;''')
rep('''  if (rows.length < 200) { alert(L().up_err); return false; }''', '''  if (rows.length < 48) { alert(L().up_err); return false; }''')
open(path, "w", encoding="utf-8").write(html)
print("ok", len(html))
