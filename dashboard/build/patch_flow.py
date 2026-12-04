# -*- coding: utf-8 -*-
"""'İsraf necə tapıldı' səhifəsi (flow_page.js)."""
import os, sys
path = sys.argv[1]
html = open(path, encoding="utf-8").read()
page = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../src/flow_page.js"), encoding="utf-8").read()
def rep(old, new, cnt=1):
    global html
    n = html.count(old); assert n == cnt, (n, old[:80]); html = html.replace(old, new)
rep('p_data: "Data", p_clean: "Təmizləmə",', 'p_data: "Data", p_flow: "İsraf necə tapıldı", p_clean: "Təmizləmə",')
rep('p_data: "Data", p_clean: "Cleaning",', 'p_data: "Data", p_flow: "How the waste was found", p_clean: "Cleaning",')
rep('p_data: "Данные", p_clean: "Очистка",', 'p_data: "Данные", p_flow: "Как найдены потери", p_clean: "Очистка",')
rep('''  ["overview", ["s_pulse", "s_twin", "s_months"]],''', '''  ["overview", ["s_pulse", "s_twin", "s_months"]],
  ["flow", []],''')
rep('''  clean: '<path d="M3 5h18l-7 8v6l-4 2v-8z"/>',''', '''  clean: '<path d="M3 5h18l-7 8v6l-4 2v-8z"/>',
  flow: '<circle cx="12" cy="12" r="3"/><path d="M12 3v6M12 15v6M3 12h6M15 12h6M5.6 5.6l4.3 4.3M14.1 14.1l4.3 4.3M18.4 5.6l-4.3 4.3M9.9 14.1l-4.3 4.3"/>',''')
rep('''reports: pReports, clean: pClean,''', '''reports: pReports, flow: pFlow, clean: pClean,''')
rep('''function pData(P) {''', page + '''
function pData(P) {''')
rep('''.clgrid{grid-template-columns:repeat(3,1fr)}''', '''.clgrid{grid-template-columns:repeat(3,1fr)}
.fl-panel h3{display:flex;align-items:center;gap:10px} .fl-num{width:28px;height:28px;border-radius:50%;background:var(--petrol);color:#fff;display:inline-grid;place-items:center;font-size:13px}
.fl-ds p,.fl-body p{margin:6px 0 10px;line-height:1.6;max-width:980px} .fl-t{max-width:760px} .fl-t td:first-child{color:var(--ink2)}
details.fl-p{border:1px solid var(--line);border-radius:12px;margin:8px 0;background:#fff} details.fl-p>summary{cursor:pointer;padding:10px 14px;display:flex;gap:12px;align-items:center;list-style:none}
details.fl-p>summary::-webkit-details-marker{display:none} details.fl-p>summary::before{content:"▸";color:var(--ink3);transition:transform .15s} details.fl-p[open]>summary::before{transform:rotate(90deg)}
details.fl-p[open]>summary{border-bottom:1px solid var(--line);background:var(--paper);border-radius:12px 12px 0 0} .fl-body{padding:10px 16px 14px}
.fl-n:hover rect{stroke:var(--petrol)}''')
open(path, "w", encoding="utf-8").write(html)
print("ok", len(html))
