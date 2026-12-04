# -*- coding: utf-8 -*-
"""Elektrik detalları: yuxarıda 3 fazalı 50 Hz osilloqraf, səhifə boyu 'şarj' zolağı,
fon xətlərində sxem simvolları (rezistor, kondensator, induktivlik, torpaqlama). Hesablamaya toxunmur."""
import sys
path = sys.argv[1]
html = open(path, encoding="utf-8").read()


def rep(old, new, cnt=1):
    global html
    n = html.count(old)
    assert n == cnt, (n, old[:80])
    html = html.replace(old, new)


# 1. osilloqraf: L1 qəhvəyi, L2 qara, L3 boz (IEC rəngləri), 120° sürüşmə
JS = r'''
/* 3 fazalı 50 Hz osilloqraf (L1/L2/L3 — IEC rəngləri) */
const SCOPE = (() => {
  const w = 84, per = 56, amp = 8, y0 = 13;
  const wave = (ph) => { let d = ""; for (let x = 0; x <= w * 2; x += 1.5) d += (x ? "L" : "M") + x.toFixed(1) + " " + (y0 - amp * Math.sin((2 * Math.PI * x) / per - ph)).toFixed(2); return d; };
  return `<span class="scope" title="3~ 50 Hz"><svg viewBox="0 0 ${w} 26"><line x1="0" y1="${y0}" x2="${w}" y2="${y0}" class="sc-ax"/>
    <g class="sc-run"><path d="${wave(0)}" stroke="#8B5A2B"/><path d="${wave((2 * Math.PI) / 3)}" stroke="#13212E"/><path d="${wave((4 * Math.PI) / 3)}" stroke="#8A96A1"/></g></svg><b>3~ 50 Hz</b></span>`;
})();
/* səhifə boyu 'şarj' zolağı */
document.addEventListener("scroll", (e) => { const m = e.target; if (!m || m.tagName !== "MAIN") return; const c = m.querySelector(".chg i"); if (!c) return;
  const f = m.scrollHeight - m.clientHeight > 4 ? m.scrollTop / (m.scrollHeight - m.clientHeight) : 0; c.style.width = (f * 100).toFixed(1) + "%"; c.parentNode.classList.toggle("full", f > 0.985); }, true);
'''
rep('''/* ---------- KPI row ---------- */''', JS + '''
/* ---------- KPI row ---------- */''')
# osilloqraf Hüseynin istəyi ilə göstərilmir
rep('''<main><div class="top">''', '''<main><div class="chg"><i></i></div><div class="top">''')

# 2. fon xətlərində sxem simvolları
SYM = r'''${[
      // rezistor (y=120 xəttində)
      `<rect x="112" y="111" width="52" height="18" class="bgc"/><path d="M110 120 h6 l4 -7 l6 14 l6 -14 l6 14 l6 -14 l6 14 l4 -7 h6" class="bgs"/>`,
      // kondensator (y=120, x≈720)
      `<rect x="712" y="108" width="16" height="24" class="bgc"/><path d="M710 120 h6 M716 110 v20 M724 110 v20 M724 120 h6" class="bgs"/>`,
      // induktivlik (y=520, x≈640)
      `<rect x="616" y="508" width="48" height="16" class="bgc"/><path d="M614 520 h4 a5 5 0 0 1 10 0 a5 5 0 0 1 10 0 a5 5 0 0 1 10 0 a5 5 0 0 1 10 0 h4" class="bgs"/>`,
      // torpaqlama (800,200)
      `<path d="M788 200 h24 M792 206 h16 M797 212 h6" class="bgs"/>`,
      // diod (y=800, x≈560)
      `<rect x="548" y="790" width="26" height="20" class="bgc"/><path d="M546 800 h6 M552 792 v16 l14 -8 z M566 792 v16 M566 800 h8" class="bgs"/>`,
      // AC mənbə (1080,330)
      `<circle cx="1080" cy="318" r="12" class="bgs" style="fill:var(--bg)"/><path d="M1072 318 q4 -7 8 0 t8 0" class="bgs"/>`,
    ].join("")}
    ${nodes.map('''
rep('''${nodes.map(''', SYM)
rep('''"M760 -20 V60 L800 100 V200",''', '''"M760 -20 V60 L800 100 V200",''')  # yalnız mövcudluq yoxlaması

CSS = '''
.scope{display:inline-flex;align-items:center;gap:8px;padding:6px 12px 6px 8px;border-radius:999px;background:#fff;box-shadow:var(--sh)}
.scope svg{width:84px;height:26px;overflow:hidden;display:block}
.scope path{fill:none;stroke-width:1.6;stroke-linejoin:round}
.scope .sc-ax{stroke:var(--line);stroke-width:1}
.sc-run{animation:scrun 1.6s linear infinite}
@keyframes scrun{to{transform:translateX(-56px)}}
.scope b{font:600 11.5px var(--mono);color:var(--petrol);white-space:nowrap}
.chg{position:sticky;top:0;z-index:6;height:3px;margin:-18px -26px 15px -22px;background:rgba(11,59,79,.06)}
.chg i{display:block;height:100%;width:0;background:linear-gradient(90deg,var(--petrol2),var(--volt));border-radius:0 3px 3px 0;position:relative;transition:width .08s linear}
.chg i::after{content:"";position:absolute;right:-3px;top:-2px;width:7px;height:7px;border-radius:50%;background:var(--volt);box-shadow:0 0 8px 2px rgba(242,183,5,.8)}
.chg.full i{background:linear-gradient(90deg,var(--ok),var(--volt))}
.bgc{fill:var(--bg)}
.bgs{fill:none;stroke:rgba(11,59,79,.2);stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
.navb:hover svg{filter:drop-shadow(0 0 3px rgba(242,183,5,.9))}
@media (max-width:900px){.scope{display:none}}
@media (prefers-reduced-motion:reduce){.sc-run{animation:none}}
'''
i = html.index('</style>')
html = html[:i] + CSS + html[i:]
open(path, "w", encoding="utf-8").write(html)
print("ok")
