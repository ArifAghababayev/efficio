# -*- coding: utf-8 -*-
"""Diaqnoz səhifəsi (diag_page.js): nasazlıq kitabxanası, ən ehtimallı səbəblər, kök səbəb qruplaşdırması
(NIST iyerarxiyası), naməlum anomaliya və operator qeydləri."""
import os, sys
path = sys.argv[1]
html = open(path, encoding="utf-8").read()
_d = os.path.dirname(os.path.abspath(__file__))
page = open(os.path.join(_d, "../src/fault_db.js"), encoding="utf-8").read() + "\n" + open(os.path.join(_d, "../src/diag_page.js"), encoding="utf-8").read()
def rep(old, new, cnt=1):
    global html
    n = html.count(old); assert n == cnt, (n, old[:80]); html = html.replace(old, new)
rep('p_overview: "İcmal", p_receipts: "İsraf qəbzləri", p_equipment', 'p_overview: "İcmal", p_receipts: "İsraf qəbzləri", p_diag: "Diaqnoz", p_equipment')
rep('p_overview: "Overview", p_receipts: "Waste receipts", p_equipment', 'p_overview: "Overview", p_receipts: "Waste receipts", p_diag: "Diagnosis", p_equipment')
rep('p_overview: "Обзор", p_receipts: "Квитанции потерь", p_equipment', 'p_overview: "Обзор", p_receipts: "Квитанции потерь", p_diag: "Диагностика", p_equipment')
rep('''  ["receipts", ["s_open", "s_closed", "s_owners"]],''', '''  ["receipts", ["s_open", "s_closed", "s_owners"]],
  ["diag", []],''')
rep('''  receipts: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',''', '''  receipts: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
  diag: '<path d="M6 3v6a4 4 0 0 0 8 0V3"/><path d="M10 13v3a4 4 0 0 0 8 0v-2"/><circle cx="18" cy="12" r="2"/>',''')
rep('''receipts: pReceipts,''', '''receipts: pReceipts, diag: pDiag,''')
rep('''function pData(P) {''', page + '''
try { Store.get("dxmemo").then((v) => { if (Array.isArray(v)) DX_MEMO = v; }); } catch (e) {}
function pData(P) {''')
CSS = '''
:root{--dx1:#6B5BD2;--dx2:#0B3B4F;--dx3:#145A73;--dx4:#C08A00;--dx5:#2E9E6B}
.dx-card{margin-top:16px;border-left:5px solid var(--lv,var(--ink3))}.dx-card.unk{border-left-color:var(--waste);border-style:dashed}
.dx-top{display:flex;justify-content:space-between;gap:10px;font:600 11px var(--ui);letter-spacing:.06em;text-transform:uppercase}
.dx-lv{color:var(--lv,var(--ink3))}.dx-conf{color:var(--ink3)}
.dx-card h3{margin:6px 0 10px;font-family:var(--disp);font-size:20px}
.dx-kpi{display:flex;flex-wrap:wrap;gap:8px 22px;font-size:13px;color:var(--ink2);margin-bottom:8px}.dx-kpi b{font-size:18px;color:var(--ink)}
.dx-ids{font-size:12.5px;color:var(--ink2);margin-bottom:8px}.dx-id{display:inline-block;padding:2px 8px;border-radius:999px;background:var(--paper);border:1px solid var(--line);font:600 11.5px var(--mono);margin:0 2px}
.dx-note{font-size:13px;background:rgba(242,183,5,.12);border-left:3px solid var(--volt);padding:8px 12px;border-radius:0 10px 10px 0;margin:8px 0}.dx-note.sym{background:rgba(107,91,210,.08);border-left-color:var(--dx1)}
.dx-cols{display:grid;grid-template-columns:1.2fr 1fr;gap:18px;margin-top:10px}.dx-cols ol{margin:6px 0 0;padding-left:18px;font-size:13px;line-height:1.55}.dx-cols p{margin:6px 0 0;font-size:13px;line-height:1.55}
.dx-more{margin-top:12px}.dx-more>summary{cursor:pointer;font-size:13px;color:var(--petrol2);font-weight:600}
.dx-why{border-top:1px solid var(--line);padding:10px 0}.dx-wt{font:600 12px var(--mono);margin-bottom:6px}
.dx-t{font-size:12.5px;border-collapse:collapse}.dx-t td{padding:3px 14px 3px 0}.dx-t td:first-child{color:var(--ink3)}
.dx-h{display:grid;grid-template-columns:minmax(0,1fr) 120px 40px;gap:10px;align-items:center;font-size:12.5px;padding:3px 0}
.dx-h i{display:block;height:8px;border-radius:4px;background:linear-gradient(90deg,var(--petrol2) var(--w),var(--line) var(--w))}.dx-h b{text-align:right;font-size:12px}
.dx-db{font-size:12.5px;border-collapse:collapse;margin-top:12px;width:100%}.dx-db td,.dx-db th{padding:5px 10px 5px 0;vertical-align:top;border-top:1px solid var(--line);text-align:left}.dx-db td:first-child{color:var(--ink3);width:210px}.dx-db.wide td:first-child{width:auto;color:var(--ink)}.dx-db th{font:600 11px var(--ui);text-transform:uppercase;letter-spacing:.05em;color:var(--ink3)}.dx-db a{color:var(--petrol2)}
.dx-memo{display:flex;gap:8px;margin-top:12px}.dx-memo input{flex:1;border:1px solid var(--line);border-radius:10px;padding:8px 10px;font:13px var(--ui)}
@media (max-width:800px){.dx-cols{grid-template-columns:1fr}}
'''
i = html.index("</style>"); html = html[:i] + CSS + html[i:]
open(path, "w", encoding="utf-8").write(html)
print("ok")
