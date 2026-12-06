# -*- coding: utf-8 -*-
"""İsraf necə tapıldı → "Gün-gün sübut": hər qəbz gün-gün (engine/js/ledger.js + src/bank_page.js)."""
import os, sys
d = os.path.dirname(os.path.abspath(__file__))
JS = open(os.path.join(d, "../../engine/js/ledger.js"), encoding="utf-8").read() + "\n" + open(os.path.join(d, "../src/bank_page.js"), encoding="utf-8").read()
CSS = """
.bk-chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}.bk-chip{border:1px solid var(--line);background:#fff;border-radius:999px;padding:6px 12px;font:12.5px var(--ui);cursor:pointer}.bk-chip b{font-family:var(--mono)}.bk-chip.on{background:var(--petrol);color:#fff;border-color:var(--petrol)}
.bk-main{grid-template-columns:minmax(260px,330px) minmax(0,1fr);align-items:start}
.bk-jar{width:190px;display:block;margin:0 auto}.bk-glass{fill:rgba(230,240,244,.35);stroke:#9AB3BE;stroke-width:3}.bk-lid{fill:#9AB3BE}.bk-fill{fill:rgba(210,69,46,.22);transition:y .4s}.bk-coin{fill:#E3B341;stroke:#B98A1E;stroke-width:1}.bk-pct{font:700 15px var(--ui);fill:#22313A}
.bk-sum{text-align:center;margin-top:6px}.bk-sum .disp{font-size:30px}.bk-ctl{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:12px 0}.bk-ctl .btn:disabled{opacity:.45;cursor:default}
.bk-proof{font-size:12.5px;padding:8px 10px;border-radius:10px;text-align:center}.bk-proof.ok{background:#E3F2EA;color:#1C7A4E}.bk-proof.bad{background:#FBE4DF;color:#B33A23}
.bk-per{font-size:12.5px;line-height:1.6;margin-top:12px;border-top:1px solid var(--line);padding-top:10px;color:var(--ink2)}
.bk-dh{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;margin-bottom:10px;font-size:15px}.bk-tag{color:#fff;font:600 11.5px var(--ui);padding:3px 10px;border-radius:999px;margin-left:auto}
.bk-st{display:grid;grid-template-columns:30px 1fr;gap:8px;padding:8px 0;border-top:1px solid var(--line);font-size:13px;line-height:1.5}.bk-st b{font-size:13px}.bk-n{font:700 17px var(--ui);color:var(--petrol2)}
.bk-bar{position:relative;height:8px;border-radius:4px;background:var(--line);margin-top:6px;overflow:visible}.bk-bar i{display:block;height:100%;border-radius:4px;background:var(--waste)}.bk-bar em{position:absolute;top:-3px;width:2px;height:14px;background:var(--ink)}
.bk-tw{max-height:420px;overflow:auto}.bk-t{width:100%;border-collapse:collapse;font-size:12.5px}.bk-t th{position:sticky;top:0;background:#fff;text-align:right;font:600 11px var(--ui);text-transform:uppercase;color:var(--ink3);padding:6px 8px;border-bottom:1px solid var(--line)}
.bk-t th:nth-child(-n+2),.bk-t td:nth-child(-n+2){text-align:left}.bk-t td{padding:5px 8px;text-align:right;border-bottom:1px solid #F1EEE8;font-variant-numeric:tabular-nums}.bk-r{cursor:pointer}.bk-r.dim{color:var(--ink3)}.bk-r.cur{background:#FDF3D6}.bk-t td.neg{color:var(--ok)}
.bk-tot td{font-weight:700;border-top:2px solid var(--ink);background:#FBFAF7}.bk-dot{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:6px}
.fx-i{display:inline-grid;place-items:center;width:20px;height:20px;border-radius:50%;border:1.5px solid var(--petrol2);color:var(--petrol2);background:#fff;font:700 12px Georgia,serif;font-style:italic;cursor:pointer;margin-left:6px;vertical-align:1px;padding:0}.fx-i:hover{background:var(--petrol2);color:#fff}
.fx-card{margin-top:10px;border:1px solid var(--line);border-radius:14px;padding:12px 14px;background:#FCFBF8}.fx-t{font:700 13px var(--ui);margin-bottom:8px}
.fx-c{display:grid;grid-template-columns:auto 1fr;gap:10px;align-items:start;padding:7px 0;border-top:1px dashed var(--line);font-size:12.5px;line-height:1.5}.fx-c:first-of-type{border-top:0}
.fx-s{display:inline-grid;place-items:center;min-width:34px;height:34px;padding:0 6px;border-radius:999px;background:var(--c);color:#fff;font:700 14px Georgia,serif;font-style:italic;box-shadow:0 2px 6px rgba(0,0,0,.12)}
.fx-eq{font:15px Georgia,serif;margin:6px 0 4px;display:flex;flex-wrap:wrap;align-items:center;gap:6px}.fx-eq .fx-s{min-width:28px;height:28px;font-size:13px}.fx-eq.num{font:600 13px var(--mono);color:var(--ink2)}
.fx-p{margin:0 0 8px;font-size:13.5px;line-height:1.55}.fx-st{padding:8px 0;border-top:1px dashed var(--line);font-size:13px;line-height:1.55}
.fx-m{font:600 15px var(--mono);margin:6px 0 2px;padding:6px 10px;background:#fff;border:1px solid var(--line);border-radius:8px;display:inline-block}
.fx-tb{width:100%;border-collapse:collapse;margin-top:6px;font-size:12.5px}.fx-tb th{text-align:left;font:600 11px var(--ui);color:var(--ink3);padding:5px 6px;border-bottom:1px solid var(--line)}.fx-tb td{padding:5px 6px;border-bottom:1px solid #F1EEE8}.fx-tb tr.fx-now{background:#FDF3D6}
.fx-end{font-size:14px}
@media (max-width:1000px){.bk-main{grid-template-columns:1fr}}
"""
def rep(s, a, b):
    assert s.count(a) == 1, a[:70]; return s.replace(a, b)
for p in sys.argv[1:]:
    s = open(p, encoding="utf-8").read()
    if "function pBank(" in s: continue
    s = rep(s, '  ["flow", []],', '  ["flow", ["s_flowmap", "s_bank"]],')
    s = rep(s, 'p_flow: "İsraf necə tapıldı",', 'p_flow: "İsraf necə tapıldı", s_flowmap: "16 addım", s_bank: "Gün-gün sübut",')
    s = rep(s, 'p_flow: "How the waste was found",', 'p_flow: "How the waste was found", s_flowmap: "16 steps", s_bank: "Day-by-day proof",')
    i = s.index('p_flow: "', s.index('p_flow: "How the waste was found"') + 10)
    s = s[:i] + 's_flowmap: "16 шагов", s_bank: "Доказательство по дням", ' + s[i:]
    s = rep(s, "function pFlow(P) {", JS + "\nfunction pFlow(P) {\n  if (S.sub === 1) return pBank(P);")
    # silinmiş səhifə (məs. yadda qalan "sim") açılmasın — naməlum səhifə → İcmal
    s = rep(s, "  ({ overview: pOverview,", "  (({ overview: pOverview,")
    s = rep(s, "})[S.page](P);", "})[S.page] || ((S.page = \"overview\"), pOverview))(P);")
    s = rep(s, "function render() {", "function render() {\n  if (S.page !== \"settings\" && !PAGES.some(([k]) => k === S.page)) { S.page = \"overview\"; S.sub = 0; }")
    k = s.index("</style>"); s = s[:k] + CSS + s[k:]
    open(p, "w", encoding="utf-8").write(s)
print("ok")
