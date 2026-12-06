# -*- coding: utf-8 -*-
"""Yeni tapıntı növü: "bütün gün" (part "all", type "allday") — iş saatları və iş saatından kənar hissələr eyni
günlərdə eyni güclə (məs. server kondisioneri 24 saat). Bütün dil xəritələrinə adlar əlavə olunur."""
import sys
T = [
 'allday: { t: "Bütün gün (24 saat) artıq yük", c: (f) => `İş saatlarında, gecə və axşam eyni günlərdə eyni güclü (~${Math.round(f.avgKw)} kVt) artıq yük var: bir avadanlıq gecə-gündüz işləyir.`, a: "24 saat işləyən avadanlığı tapın: server otağı kondisioneri, nasos, ventilyasiya; əl rejimində qalan qurğuları yoxlayın.", o: "Baş mühəndis" },',
 'allday: { t: "All-day (24 h) excess load", c: (f) => `The same extra load (~${Math.round(f.avgKw)} kW) appears in work hours, at night and in the evening on the same days: one piece of equipment runs around the clock.`, a: "Find the equipment running 24 h: server-room AC, pumps, ventilation; check units left in manual mode.", o: "Chief engineer" },',
 'allday: { t: "Круглосуточная лишняя нагрузка", c: (f) => `Одинаковая лишняя нагрузка (~${Math.round(f.avgKw)} кВт) в рабочие часы, ночью и вечером в одни и те же дни: оборудование работает круглосуточно.`, a: "Найдите оборудование, работающее 24 ч: кондиционер серверной, насосы, вентиляция; проверьте ручной режим.", o: "Главный инженер" },',
]
PARTS = [('evening: "Axşam" }', 'evening: "Axşam", all: "Bütün gün" }'), ('evening: "Evening" }', 'evening: "Evening", all: "All day" }'), ('evening: "Вечер" }', 'evening: "Вечер", all: "Весь день" }')]
for p in sys.argv[1:]:
    s = open(p, encoding="utf-8").read()
    if "allday: { t:" in s: continue
    parts = s.split("    T: {\n"); assert len(parts) == 4, len(parts)
    s = parts[0] + "".join("    T: {\n      " + T[k] + "\n" + parts[k + 1] for k in range(3))
    for a, b in PARTS:
        assert s.count(a) >= 1, a; s = s.replace(a, b)
    a = 'evening: "axşam" }, en = { work: "work hours", nonwork: "non-work day", night: "night", early: "early morning", evening: "evening" }'
    assert s.count(a) == 1; s = s.replace(a, 'evening: "axşam", all: "bütün gün" }, en = { work: "work hours", nonwork: "non-work day", night: "night", early: "early morning", evening: "evening", all: "all day" }')
    open(p, "w", encoding="utf-8").write(s)
print("ok")
