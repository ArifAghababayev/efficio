# -*- coding: utf-8 -*-
"""Etibarlılıq nişanı (engine/js/reliability.js) və İş tapşırığı (src/workorder.js): qəbz kartlarında, Gün-gün sübutda, Diaqnozda."""
import os, sys
d = os.path.dirname(os.path.abspath(__file__))
JS = open(os.path.join(d, "../../engine/js/reliability.js"), encoding="utf-8").read() + "\n" + open(os.path.join(d, "../src/workorder.js"), encoding="utf-8").read()
CSS = """
.rel-b{display:inline-block;font:600 11px var(--ui);padding:2px 9px;border-radius:999px;margin-top:5px;cursor:help;white-space:nowrap}.rel-b.big{font-size:12.5px;padding:4px 12px;margin-top:8px}
.wo-bg{position:fixed;inset:0;background:rgba(19,33,46,.45);z-index:100;display:grid;place-items:start center;overflow:auto;padding:30px 12px}
.wo{background:#fff;border-radius:16px;max-width:860px;width:100%;padding:26px 30px;box-shadow:0 20px 60px rgba(0,0,0,.25);font-size:13.5px;line-height:1.55}
.wo-h{display:flex;justify-content:space-between;gap:16px;border-bottom:2px solid var(--ink);padding-bottom:12px;margin-bottom:8px}.wo-h h2{margin:4px 0;font-family:var(--disp);font-size:22px}
.wo-k{font:700 12px var(--mono);letter-spacing:.08em;color:var(--waste)}.wo-p{text-align:right;font-size:12px;color:var(--ink3)}.wo-p b{display:block;font-size:20px;color:var(--ink)}
.wo-t{width:100%;border-collapse:collapse}.wo-t td{padding:8px 10px 8px 0;border-bottom:1px solid var(--line);vertical-align:top}.wo-t td:first-child{width:180px;color:var(--ink3);font-weight:600}.wo-t ol{margin:0;padding-left:18px}
.wo-sig{display:grid;grid-template-columns:1fr 1fr;gap:14px 24px;margin:18px 0 6px;font-size:13px}.wo-btn{display:flex;gap:10px;margin:16px 0 8px}
.wo-d{margin-top:10px;border:1px solid var(--line);border-radius:12px;padding:8px 12px;background:#FCFBF8}.wo-d>summary{cursor:pointer;font-weight:600;color:var(--petrol2);font-size:13px}.wo-d[open]>summary{margin-bottom:8px}
.wo-cc{margin:8px 0 14px}.wo-cn{margin-bottom:4px}.wo-cond th{text-align:left;font:600 11px var(--ui);color:var(--ink3);padding:4px 14px 4px 0}.wo-ct td{border-top:1px solid var(--line);padding-top:6px}
@media print{body.wo-printing .wo-d{border:0;padding:0}body.wo-printing .wo-d>summary{color:#000}body.wo-printing>*:not(#wo){display:none!important}body.wo-printing #wo{position:static;background:none;padding:0}body.wo-printing .wo{box-shadow:none;max-width:none}body.wo-printing .wo-btn{display:none}}
"""
def rep(s, a, b, c=1):
    assert s.count(a) == c, (s.count(a), a[:70]); return s.replace(a, b)
for p in sys.argv[1:]:
    s = open(p, encoding="utf-8").read()
    if "function relBadge(" in s: continue
    s = rep(s, '<div class="rid">${t.r_receipt.toUpperCase()} · ${f.id}</div><div class="rt">${T.t}</div></div>', '<div class="rid">${t.r_receipt.toUpperCase()} · ${f.id}</div><div class="rt">${T.t}</div>${relBadge(f)}</div>')
    s = rep(s, '<button class="btn ghost sm" style="margin-left:auto" data-pdf="${f.id}">${t.r_print}</button>',
            '<button class="btn ghost sm" style="margin-left:auto" data-wo="${f.id}">${S.lang === "az" ? "İş tapşırığı" : S.lang === "ru" ? "Наряд" : "Work order"}</button><button class="btn ghost sm" data-pdf="${f.id}">${t.r_print}</button>')
    s = rep(s, '  P.querySelectorAll("[data-pdf]").forEach((b) => (b.onclick = () => Export.receipts([R.findings.find((x) => x.id === b.dataset.pdf)])));',
            '  P.querySelectorAll("[data-pdf]").forEach((b) => (b.onclick = () => Export.receipts([R.findings.find((x) => x.id === b.dataset.pdf)])));\n  P.querySelectorAll("[data-wo]").forEach((b) => (b.onclick = () => workOrder(R.findings.find((x) => x.id === b.dataset.wo))));')
    # Gün-gün sübut: etibarlılıq cədvəli və iş tapşırığı düyməsi
    s = rep(s, '<div class="bk-per"><div class="tiny">${X("Period-level steps", "Dövr səviyyəsində addımlar")}</div>',
            '<div style="text-align:center">${relBadge(f, true)}</div><details class="dx-more"><summary>${X("Why this reliability?", "Etibarlılıq niyə belədir?")}</summary>${relTable(f)}</details><div style="text-align:center;margin-top:8px"><button class="btn" id="bkwo">${X("Work order", "İş tapşırığı")}</button></div><div class="bk-per"><div class="tiny">${X("Period-level steps", "Dövr səviyyəsində addımlar")}</div>')
    s = rep(s, '  $("#bkpause").onclick = stop;', '  $("#bkpause").onclick = stop;\n  $("#bkwo").onclick = () => workOrder(f);')
    s = rep(s, "function pData(P) {", JS + "\nfunction pData(P) {")
    # Diaqnoz səhifəsi menyudan çıxarılır — onun məzmunu iş tapşırığındadır (kök səbəb, imza, alternativlər, baza, mənbələr)
    s = rep(s, '  ["diag", []],\n', "")
    k = s.index("</style>"); s = s[:k] + CSS + s[k:]
    open(p, "w", encoding="utf-8").write(s)
print("ok")
