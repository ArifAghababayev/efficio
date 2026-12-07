# -*- coding: utf-8 -*-
"""Optimallaşdırma səhifəsi: engine/js/optimize.js (hesablama, DOM-suz) + src/opt_page.js (göstəriş).
Mentorun 2-ci mərhələ tapşırığı: tapılan israfın qarşısını almaq, çiller/VRF və AHU/VAV üzrə simulyasiya prototipi."""
import os, sys
d = os.path.dirname(os.path.abspath(__file__))
JS = open(os.path.join(d, "../../engine/js/optimize.js"), encoding="utf-8").read() + "\n" + open(os.path.join(d, "../src/opt_page.js"), encoding="utf-8").read()
CSS = """
.op-hero{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);gap:18px;align-items:center}.op-big{font-family:var(--disp);font-size:36px;line-height:1.1;margin:8px 0 6px;letter-spacing:-.02em}.op-big small{font:14px var(--ui);color:var(--ink3)}
.op-note{color:var(--ink2);line-height:1.55;border-left:3px solid var(--line);padding-left:12px}
.op-ms{grid-template-columns:repeat(4,minmax(0,1fr))}.op-m{border-top:4px solid var(--c);transition:opacity .2s}.op-m.off{opacity:.5}.op-mh{display:flex;gap:10px;align-items:flex-start}
.op-mv{font-family:var(--disp);font-size:24px;margin:10px 0 4px}.op-mv small{font:12px var(--ui);color:var(--ink3)}
.op-sw{flex:none;cursor:pointer;margin-top:2px}.op-sw input{display:none}.op-sw i{display:block;width:34px;height:19px;border-radius:999px;background:var(--line);position:relative;transition:.2s}.op-sw i::after{content:"";position:absolute;top:2px;left:2px;width:15px;height:15px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.25);transition:.2s}.op-sw input:checked+i{background:var(--c)}.op-sw input:checked+i::after{left:17px}
.op-adv{margin-top:10px;font-size:12.5px}.op-adv summary{cursor:pointer;color:var(--petrol2);font-weight:600}.op-sl{display:grid;grid-template-columns:1fr;gap:2px;margin-top:8px}.op-sl span{color:var(--ink2)}.op-sl input{width:100%}.op-sl b{font-family:var(--mono);font-size:12px}.op-sl select{border:1px solid var(--line);border-radius:8px;padding:3px 6px;font:12.5px var(--ui)}
.op-dh{display:flex;flex-wrap:wrap;align-items:center;gap:10px 16px;margin-bottom:10px}.op-dh h3{margin:0}.op-day{flex:1;min-width:220px}
.op-tabs{display:flex;gap:4px}.op-tabs button{border:1px solid var(--line);background:#fff;border-radius:8px;padding:3px 12px;font:700 12px var(--ui);cursor:pointer}.op-tabs button.on{background:var(--c);color:#fff;border-color:var(--c)}
.op-svg{width:100%;height:auto;display:block}.op-svg .op-ax{font:10.5px var(--ui);fill:var(--ink3)}.op-g{stroke:var(--line);stroke-width:1}
.op-act{fill:none;stroke:var(--ink);stroke-width:1.8}.op-opt{fill:none;stroke:var(--petrol2);stroke-width:2.2}.op-drv{fill:none;stroke:#9AA7B0;stroke-width:1.4;stroke-dasharray:4 3}.op-dl{display:inline-block;width:14px;border-top:2px dashed #9AA7B0;vertical-align:middle;height:0!important}
.op-t td:first-child{white-space:normal}.op-dot{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:6px;vertical-align:0}.op-tot td{font-weight:700;border-top:2px solid var(--ink)}
.op-steps{margin:12px 0 0;padding-left:20px;line-height:1.7;font-size:13.5px}.op-sec{margin-top:12px}.op-sec summary{cursor:pointer;font-size:14.5px}.op-sb{margin-top:10px;font-size:13.5px;line-height:1.6}
.op-fx{font:14px Georgia,serif;background:#fff;border:1px solid var(--line);border-radius:8px;padding:7px 12px;margin:6px 0;display:inline-block;width:fit-content;max-width:100%}
.op-mt{margin-top:10px}.op-mt td{vertical-align:top}.op-ul{line-height:1.7;padding-left:20px;margin:0}
.op-loop{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:10px;margin-top:14px}.op-ls{border:1px solid var(--line);border-radius:12px;padding:10px 12px;background:#FCFBF8;line-height:1.45;position:relative}.op-ls b{display:block;margin:4px 0}
.op-ln{display:inline-grid;place-items:center;width:24px;height:24px;border-radius:50%;background:var(--petrol2);color:#fff;font:700 12px var(--ui)}
@media (max-width:1100px){.op-ms{grid-template-columns:repeat(2,minmax(0,1fr))}.op-hero{grid-template-columns:1fr}.op-loop{grid-template-columns:repeat(3,minmax(0,1fr))}}
"""
def rep(s, a, b):
    assert s.count(a) == 1, a[:70]; return s.replace(a, b)
for p in sys.argv[1:]:
    s = open(p, encoding="utf-8").read()
    if "function pOptimize(" in s: continue
    s = rep(s, '  ["receipts", ["s_open", "s_closed", "s_owners"]],', '  ["receipts", ["s_open", "s_closed", "s_owners"]],\n  ["optimize", ["s_optsim", "s_optmeth", "s_optprev"]],')
    s = rep(s, 'p_receipts: "İsraf qəbzləri", p_diag', 'p_receipts: "İsraf qəbzləri", p_optimize: "Optimallaşdırma", s_optsim: "Simulyator", s_optmeth: "Metodika", s_optprev: "Təkrarlanmanın qarşısı", p_diag')
    s = rep(s, 'p_receipts: "Waste receipts", p_diag', 'p_receipts: "Waste receipts", p_optimize: "Optimization", s_optsim: "Simulator", s_optmeth: "Method", s_optprev: "Preventing repeats", p_diag')
    s = rep(s, 'p_receipts: "Квитанции потерь", p_diag', 'p_receipts: "Квитанции потерь", p_optimize: "Оптимизация", s_optsim: "Симулятор", s_optmeth: "Методика", s_optprev: "Предотвращение", p_diag')
    s = rep(s, "const ICON = {", "const ICON = {\n  optimize: '<path d=\"M4 19h16\"/><path d=\"M6 16V9M11 16V5M16 16v-4\"/><path d=\"M14 7l3-3 3 3\"/><path d=\"M17 4v8\"/>',")
    s = rep(s, "flow: pFlow,", "flow: pFlow, optimize: pOptimize,")
    s = rep(s, "function pData(P) {", JS + "\nfunction pData(P) {")
    k = s.index("</style>"); s = s[:k] + CSS + s[k:]
    open(p, "w", encoding="utf-8").write(s)
print("ok")
