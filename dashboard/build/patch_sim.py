# -*- coding: utf-8 -*-
"""Simulyasiya səhifəsi: engine/js/simulate.js (hesablama, DOM-suz) + src/sim_page.js (göstəriş)."""
import os, sys
d = os.path.dirname(os.path.abspath(__file__))
SIM = open(os.path.join(d, "../../engine/js/simulate.js"), encoding="utf-8").read()
PAGE = open(os.path.join(d, "../src/sim_page.js"), encoding="utf-8").read()
CSS = """
.sm-kpis{grid-template-columns:repeat(4,minmax(0,1fr))}.sm-k .small{margin-top:4px}
.sm-main{grid-template-columns:minmax(0,2.2fr) minmax(300px,1fr);align-items:start}.sm-main>.card:first-child{position:sticky;top:12px}
.sm-ctl{display:flex;flex-wrap:wrap;align-items:center;gap:12px 20px;margin-top:14px}.sm-ctl input[type=range]{flex:1;min-width:260px}.sm-ctl select{border:1px solid var(--line);border-radius:8px;padding:3px 6px;font:13px var(--ui)}
.sm-bar{display:flex;flex-wrap:wrap;align-items:center;gap:10px 18px;margin-bottom:8px}.sm-bar .sp{flex:1}
.sm-sw{display:inline-flex;align-items:center;gap:8px;font-size:13px;cursor:pointer;user-select:none}.sm-sw input{display:none}
.sm-sw i{width:34px;height:19px;border-radius:999px;background:var(--line);position:relative;transition:.2s}.sm-sw i::after{content:"";position:absolute;top:2px;left:2px;width:15px;height:15px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.25);transition:.2s}
.sm-sw input:checked+i::after{left:17px}.sm-sw input:checked+i.fix{background:var(--petrol2)}.sm-sw input:checked+i.nofix{background:var(--waste)}.sm-sw input:checked+i.act{background:var(--ink)}
.sm-svg{width:100%;height:auto;display:block;margin:4px 0 6px}.sm-svg text{font:11px var(--ui)}
.sm-grid{stroke:var(--line);stroke-width:1}.sm-ax{fill:var(--ink3)}.sm-lab{fill:var(--ink3);font-weight:600;letter-spacing:.08em}
.sm-train{fill:rgba(11,59,79,.04)}.sm-split{stroke:var(--ink2);stroke-width:1.2;stroke-dasharray:4 4}
.sm-hist{fill:none;stroke:#9AA7B0;stroke-width:1.3}.sm-band{fill:rgba(46,158,107,.12);stroke:none}
.sm-fix{fill:none;stroke:var(--petrol2);stroke-width:2}.sm-nofix{fill:none;stroke:var(--waste);stroke-width:2;stroke-dasharray:6 4}.sm-act{fill:none;stroke:var(--ink);stroke-width:1.8}
.sm-wa{fill:rgba(210,69,46,.28);stroke:none}.sm-cur{stroke:var(--volt);stroke-width:2}.sm-mk line{stroke:var(--waste);stroke-width:1;stroke-dasharray:2 3;opacity:.7}.sm-mk path{fill:var(--waste)}.sm-mk text{fill:var(--waste);font-weight:700;font-size:10px}
.sm-feed{max-height:560px;overflow:auto}.sm-msg{border:1px solid var(--line);border-left:4px solid var(--waste);border-radius:10px;padding:10px 12px;margin-top:10px;font-size:13px;line-height:1.5;background:#fff}
.sm-msg.flash{animation:smfl 1.2s ease-out}@keyframes smfl{0%{background:#FDF3D6}100%{background:#fff}}
.sm-mh{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:12px;color:var(--ink3)}.sm-mh b{color:var(--ink);font-family:var(--mono)}.sm-to{margin-left:auto}.sm-msg p{margin:6px 0}
.sm-rep{font-size:12px;color:var(--ink2)}.sm-rep.new{color:var(--waste);font-weight:600}.sm-res{font-size:12px;color:var(--ink3);border-top:1px dashed var(--line);margin-top:6px;padding-top:6px}
.sm-unc{fill:rgba(154,167,176,.18)}.sm-uncl{display:inline-block;width:12px;height:10px;background:rgba(154,167,176,.35);vertical-align:middle}
.sm-rt line{stroke:var(--petrol2);stroke-width:1.5}.sm-rt text{fill:var(--petrol2);font-size:11px}
.sm-prog{height:6px;border-radius:3px;background:var(--line);margin-top:14px;overflow:hidden}.sm-prog i{display:block;height:100%;background:var(--petrol2);transition:width .3s}
@media (max-width:1100px){.sm-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.sm-main{grid-template-columns:1fr}}
"""
def rep(s, old, new):
    assert s.count(old) == 1, old[:70]; return s.replace(old, new)
for p in sys.argv[1:]:
    s = open(p, encoding="utf-8").read()
    if "function pSim(" in s:
        continue
    s = rep(s, 'p_diag: "Diaqnoz", p_equipment', 'p_diag: "Diaqnoz", p_sim: "Simulyasiya", p_equipment')
    s = rep(s, 'p_diag: "Diagnosis", p_equipment', 'p_diag: "Diagnosis", p_sim: "Simulation", p_equipment')
    s = rep(s, 'p_diag: "Диагностика", p_equipment', 'p_diag: "Диагностика", p_sim: "Симуляция", p_equipment')
    s = rep(s, '  ["diag", []],', '  ["diag", []],\n  ["sim", []],')
    s = rep(s, "  diag: '<path", "  sim: '<path d=\"M3 20h18\"/><path d=\"M5 16l4-5 3 3 4-6 3 4\"/><path d=\"M15 4h4v4\" stroke-dasharray=\"2 2\"/>',\n  diag: '<path")
    s = rep(s, "diag: pDiag,", "diag: pDiag, sim: pSim,")
    s = rep(s, "function pData(P) {", SIM + "\n" + PAGE + "\nfunction pData(P) {")
    i = s.index("</style>"); s = s[:i] + CSS + s[i:]
    open(p, "w", encoding="utf-8").write(s)
print("ok")
