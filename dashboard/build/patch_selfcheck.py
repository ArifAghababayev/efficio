# -*- coding: utf-8 -*-
"""Özünü yoxlama dashboardda: səhifənin başında zolaq (ok → kiçik yaşıl nişan, warn/err → sarı/qırmızı
xəbərdarlıq və səbəblər), Data → Sütunlar səhifəsində bütün yoxlamaların siyahısı. Check modulu selfcheck.js-dən gəlir."""
import os, sys
path = sys.argv[1]
SRC = os.path.join(os.path.dirname(os.path.abspath(__file__)), os.environ.get("SC_SRC", "selfcheck.js"))
html = open(path, encoding="utf-8").read()
CHECK = open(SRC, encoding="utf-8").read()


def rep(old, new, cnt=1):
    global html
    n = html.count(old)
    assert n == cnt, (n, old[:80])
    html = html.replace(old, new)


UI = r'''
/* ---------- özünü yoxlama: zolaq və siyahı ---------- */
let SC_CACHE = { R: null, lang: null, v: null };
function selfCheck() {
  if (!S.R) return null;
  if (SC_CACHE.R !== S.R || SC_CACHE.lang !== S.lang) SC_CACHE = { R: S.R, lang: S.lang, v: Check.run(S.R, S.R.checkInfo || {}, S.lang === "az" ? "az" : "en") };
  return SC_CACHE.v;
}
const SC_T = {
  az: { ok: "Özünü yoxlama: sütun seçimi və nəticə ağlabatandır", warn: "Özünü yoxlama: nəticəni yoxlayın", err: "Özünü yoxlama: bu nəticəyə hələ etibar etməyin", cols: "Sütunlara bax", all: "Bütün yoxlamalar", title: "Özünü yoxlama", sub: "Nəticə göstərilməzdən əvvəl Vatora öz sütun seçimini və nəticənin ağlabatanlığını yoxlayır. Səhv olanda bu səssiz qalmır." },
  en: { ok: "Self-check: column choice and result look plausible", warn: "Self-check: please verify the result", err: "Self-check: do not trust this result yet", cols: "Check columns", all: "All checks", title: "Self-check", sub: "Before showing a result Vatora checks its own column choice and whether the result is plausible, so a mistake is never silent." },
};
const scT = () => SC_T[S.lang === "az" ? "az" : "en"];
const SC_IC = { ok: "✓", info: "i", warn: "!", err: "×" };
function scBanner() {
  const v = selfCheck(); if (!v) return "";
  const t = scT();
  if (v.level === "ok") return `<div class="scb ok"><i>${SC_IC.ok}</i><span>${t.ok}</span><button class="scl" data-sc="all">${t.all}</button></div>`;
  const bad = v.checks.filter((c) => c.lv === "err" || c.lv === "warn");
  return `<div class="scb ${v.level}"><i>${SC_IC[v.level]}</i><div><b>${t[v.level]}</b><ul>${bad.map((c) => `<li class="${c.lv}">${c.t}</li>`).join("")}</ul></div><button class="btn" data-sc="cols">${t.cols}</button></div>`;
}
function scList() {
  const v = selfCheck(); if (!v) return "";
  const t = scT();
  return `<div class="card" style="margin-top:16px"><h3>${t.title}</h3><div class="sub">${t.sub}</div><ul class="scall">${v.checks.map((c) => `<li class="${c.lv}"><i>${SC_IC[c.lv]}</i>${c.t}</li>`).join("")}</ul></div>`;
}
document.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest("[data-sc]"); if (!b) return; S.page = "data"; S.sub = 1; render(); setTimeout(() => { const el = document.querySelector(".scall"); if (el) el.scrollIntoView({ behavior: "smooth", block: "center" }); }, 60); });
'''

rep("function ingest(sheets, mapOverride) {", CHECK + "\n" + UI + "\nfunction ingest(sheets, mapOverride) {")
rep("  S.R.notes = rows.notes || [];\n", "  S.R.notes = rows.notes || [];\n  S.R.checkInfo = rows.checkInfo || {};\n  S.simBack = null;\n")
rep('''<div id="page" class="fade"></div></main>`;''', '''${scBanner()}<div id="page" class="fade"></div></main>`;''')
# Data → Sütunlar: siyahı
rep('''    $("#recalc").onclick = () => {''', '''    P.insertAdjacentHTML("beforeend", scList());
    $("#recalc").onclick = () => {''')
# qeydlərin tərcüməsi
rep('''notes: { notime: () => "Tarix sütunu yoxdur''', '''notes: { unitWh: () => "Enerji Vt·saat ilə verilib → kVt·saata çevrildi", unitMWh: () => "Enerji MVt·saat ilə verilib → kVt·saata çevrildi", notime: () => "Tarix sütunu yoxdur''')
rep('''notes: { notime: () => "No date column''', '''notes: { unitWh: () => "Energy given in Wh → converted to kWh", unitMWh: () => "Energy given in MWh → converted to kWh", notime: () => "No date column''')
rep('''notes: { notime: () => "Нет столбца даты''', '''notes: { unitWh: () => "Энергия в Вт·ч → переведена в кВт·ч", unitMWh: () => "Энергия в МВт·ч → переведена в кВт·ч", notime: () => "Нет столбца даты''')

CSS = '''
.scb{display:flex;align-items:flex-start;gap:12px;margin:0 0 14px;padding:12px 16px;border-radius:var(--r2);border:1px solid var(--line);background:#fff;font-size:13px}
.scb>i{flex:0 0 26px;height:26px;border-radius:50%;display:grid;place-items:center;font:800 14px var(--ui);font-style:normal;color:#fff}
.scb.ok{padding:6px 12px;align-items:center;width:max-content;max-width:100%;background:rgba(46,158,107,.08);border-color:rgba(46,158,107,.3);color:var(--ink2)}
.scb.ok>i{flex-basis:20px;height:20px;font-size:12px;background:var(--ok)}
.scb.warn{background:rgba(242,183,5,.12);border-color:rgba(242,183,5,.55)}.scb.warn>i{background:#C98F00}
.scb.err{background:rgba(228,87,46,.1);border-color:rgba(228,87,46,.55)}.scb.err>i{background:var(--waste)}
.scb>div{flex:1;min-width:0}.scb b{display:block;margin-bottom:4px;font-size:14px}
.scb ul{margin:0;padding-left:18px;color:var(--ink2);line-height:1.5}.scb li.err{color:#B8401F;font-weight:600}
.scb .btn{flex:0 0 auto}
.scl{border:0;background:none;color:var(--petrol2);font:600 12px var(--ui);cursor:pointer;text-decoration:underline;padding:0 0 0 6px}
.simc{display:flex;gap:18px;align-items:center;border:1.5px dashed var(--line)}.simc.on{border-color:var(--volt);background:rgba(242,183,5,.08)}.simc>div{flex:1}.simc p{margin:4px 0 0;font-size:13px;color:var(--ink2)}
.scall{list-style:none;margin:10px 0 0;padding:0}
.scall li{display:flex;gap:10px;align-items:flex-start;padding:8px 0;border-top:1px solid var(--line);font-size:13px;line-height:1.5}
.scall li i{flex:0 0 20px;height:20px;border-radius:50%;display:grid;place-items:center;font:800 11px var(--ui);font-style:normal;color:#fff;background:var(--ink3);margin-top:1px}
.scall li.ok i{background:var(--ok)}.scall li.warn i{background:#C98F00}.scall li.err i{background:var(--waste)}.scall li.info i{background:var(--petrol2)}
'''
i = html.index("</style>")
html = html[:i] + CSS + html[i:]
open(path, "w", encoding="utf-8").write(html)
print("ok")
