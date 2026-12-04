# -*- coding: utf-8 -*-
"""Təmizləmə səhifəsi (clean_page.js): naviqasiya, i18n, xam sətirlərin saxlanması, CSS."""
import os, sys
path = sys.argv[1]
html = open(path, encoding="utf-8").read()
page = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../src/clean_page.js"), encoding="utf-8").read()
def rep(old, new, cnt=1):
    global html
    n = html.count(old); assert n == cnt, (n, old[:80]); html = html.replace(old, new)
rep('p_data: "Data", p_settings: "Ayarlar",', 'p_data: "Data", p_clean: "Təmizləmə", s_meter: "Sayğac yoxlaması", s_self: "Qaydanın özünü təmizləməsi", s_g14: "Model keyfiyyəti (ASHRAE G14)", p_settings: "Ayarlar",')
rep('p_data: "Data", p_settings: "Settings",', 'p_data: "Data", p_clean: "Cleaning", s_meter: "Meter checks", s_self: "Rule self-cleaning", s_g14: "Model quality (ASHRAE G14)", p_settings: "Settings",')
rep('p_data: "Данные", p_settings: "Настройки",', 'p_data: "Данные", p_clean: "Очистка", s_meter: "Проверка счётчика", s_self: "Самоочистка правила", s_g14: "Качество модели (ASHRAE G14)", p_settings: "Настройки",')
rep('''  ["data", ["s_upload", "s_columns", "s_quality"]],
];''', '''  ["clean", ["s_meter", "s_self", "s_g14"]],
  ["data", ["s_upload", "s_columns", "s_quality"]],
];''')
rep('''  swap: '<path d="M4 8h13l-3-3M20 16H7l3 3"/>',
};''', '''  swap: '<path d="M4 8h13l-3-3M20 16H7l3 3"/>',
  clean: '<path d="M3 5h18l-7 8v6l-4 2v-8z"/>',
};''')
rep('''reports: pReports, data: pData, settings: pSettings })[S.page](P);''', '''reports: pReports, clean: pClean, data: pData, settings: pSettings })[S.page](P);''')
rep('''  S.R = Engine.analyze(rows, Detect.equipment(det.eq), S.cfg);
  S.R.notes = rows.notes || [];''', '''  S.raw = rows.map((r) => ({ ...r })); S.raw.dup = rows.dup || 0; S.raw.notes = rows.notes || [];
  S.cmpR = null; S.clOpen = null; S.clUnit = null;
  S.R = Engine.analyze(rows, Detect.equipment(det.eq), S.cfg);
  S.R.notes = rows.notes || [];''')
rep('''if (k === "cop" || k === "boilerEff") S.R = Engine.analyze(S.R.rows, Detect.equipment(S.det.eq), S.cfg);''', '''if (k === "cop" || k === "boilerEff") { S.R = Engine.analyze(cloneRaw(), Detect.equipment(S.det.eq), S.cfg); S.R.notes = S.raw.notes; S.cmpR = null; }''')
rep('''function pData(P) {''', page + '''
function pData(P) {''')
rep('''.qgrid{grid-template-columns:repeat(4,1fr)}''', '''.qgrid{grid-template-columns:repeat(4,1fr)}
.clgrid{grid-template-columns:repeat(3,1fr)} .clc{cursor:pointer;transition:box-shadow .15s} .clc:hover{box-shadow:var(--sh2)} .clc.open{outline:2px solid var(--petrol)}
.clc .clh{display:flex;align-items:center;gap:8px} .clc .cld{width:9px;height:9px;border-radius:50%;background:var(--ok)} .clc.bad .cld{background:var(--waste)}
.clc .tag{margin-left:auto;font-size:11px;padding:2px 8px;border-radius:10px;background:rgba(46,158,107,.12);color:var(--ok)} .clc.bad .tag{background:rgba(228,87,46,.12);color:var(--waste)}
.clc .v{font-family:var(--disp);font-size:26px;margin:6px 0 4px} .clc .v small{font-size:13px;color:var(--ink3)}
.lesson{background:var(--petrol);color:#fff} .lesson .tiny{color:var(--volt2)} .lesson p{margin:8px 0 0;line-height:1.55;font-size:14px;max-width:1000px}
i.lg{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:6px;vertical-align:-1px}
.g14 .v{font-family:var(--disp);font-size:28px;margin:6px 0} .g14 .meter{height:6px;border-radius:3px;background:var(--line);margin:4px 0 8px;overflow:hidden} .g14 .meter i{display:block;height:100%;background:var(--ok)} .g14.bad .meter i{background:var(--waste)}
.okc{color:var(--ok)} .badc{color:var(--waste)}''')
rep('''.qgrid{grid-template-columns:repeat(2,1fr)}}''', '''.qgrid{grid-template-columns:repeat(2,1fr)}.clgrid{grid-template-columns:repeat(2,1fr)}}''')
open(path, "w", encoding="utf-8").write(html)
print("ok", len(html))
