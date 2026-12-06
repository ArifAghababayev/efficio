# -*- coding: utf-8 -*-
"""Zonalar → Qaydalar: statuslu, nasazlıq bazasına və mənbələrə bağlı qaydalar (src/rules_page.js)."""
import os, re, sys
d = os.path.dirname(os.path.abspath(__file__))
JS = open(os.path.join(d, "../src/rules_page.js"), encoding="utf-8").read()
CSS = """.zr{padding:14px 0;border-top:1px solid var(--line)}.zr:first-of-type{border-top:0}.zr-h{display:flex;align-items:center;gap:10px;margin-bottom:4px}
.zr-b{font:600 11px var(--ui);padding:3px 9px;border-radius:999px;letter-spacing:.02em}.zr-b.ok{background:#E3F2EA;color:#1C7A4E}.zr-b.part{background:#FDF3D6;color:#8A6400}.zr-b.des{background:#ECEFF2;color:#56636F}
.zr-sum{display:flex;gap:8px;margin:12px 0 6px}.zr-w{margin:6px 0 3px;color:var(--ink2)}.zr a{color:var(--petrol2)}
"""
for p in sys.argv[1:]:
    s = open(p, encoding="utf-8").read()
    if "function pRules(" in s:
        continue
    m = re.search(r'  if \(S\.sub === 2\) \{ P\.innerHTML = `<div class="grid two"><div class="card">\$\{t\.z_rules_list.*?return; \}\n', s, re.S)
    assert m, "rules render not found"
    s = s[:m.start()] + "  if (S.sub === 2) { pRules(P); return; }\n" + s[m.end():]
    s = s.replace("function pZones(P) {", JS + "\nfunction pZones(P) {", 1)
    s = s.replace("</style>", CSS + "</style>", 1)
    open(p, "w", encoding="utf-8").write(s)
print("ok")
