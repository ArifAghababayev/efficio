# -*- coding: utf-8 -*-
"""Yüngül vizual cilalama: arxa fonda zəif enerji şəbəkəsi və axan cərəyan impulsları,
kartlarda hover, aktiv düymədə parıltı, axın xəritəsinin mərkəzində canlı 'israf' nüvəsi.
Hesablamaya toxunmur."""
import sys
path = sys.argv[1]
html = open(path, encoding="utf-8").read()


def rep(old, new, cnt=1):
    global html
    n = html.count(old)
    assert n == cnt, (n, old[:80])
    html = html.replace(old, new)


# ---------- 1. axın xəritəsinin mərkəzi ----------
rep('''  const svg = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block">${lines}${FL_STEPS.map((_, k) => node(k)).join("")}
    <g class="fl-n" data-k="0" style="cursor:pointer"><circle cx="${cx}" cy="${cy}" r="96" fill="${onC ? "var(--waste)" : "#fff"}" stroke="var(--waste)" stroke-width="4"/>
    <text x="${cx}" y="${cy - 26}" text-anchor="middle" font-size="15" font-weight="700" fill="${onC ? "#fff" : "var(--waste)"}">${X("WASTE", "İSRAF")}</text>
    <text x="${cx}" y="${cy + 8}" text-anchor="middle" font-size="26" font-weight="800" fill="${onC ? "#fff" : "var(--ink)"}">${nf(R.waste)}</text>
    <text x="${cx}" y="${cy + 30}" text-anchor="middle" font-size="12" fill="${onC ? "#fff" : "var(--ink3)"}">${U().kwh} · ${F.length} ${X("periods", "dövr")}</text></g></svg>`;''',
'''  // mərkəz: hər dövr öz payı qədər qövs; xarici halqa yavaş fırlanır, nüvə nəfəs alır
  const tot = F.reduce((a, f) => a + f.excess, 0) || 1, RA = 112, gap = F.length > 1 ? 0.035 : 0;
  let a0 = -Math.PI / 2;
  const arcs = F.map((f, i) => { const da = (f.excess / tot) * 2 * Math.PI, s = a0 + gap / 2, e = a0 + Math.max(da - gap / 2, gap / 2 + 0.001); a0 += da;
    const p = (a) => `${(cx + RA * Math.cos(a)).toFixed(1)} ${(cy + RA * Math.sin(a)).toFixed(1)}`, hue = F.length > 1 ? i / (F.length - 1) : 0;
    const col = `color-mix(in srgb, var(--waste) ${Math.round(100 - hue * 60)}%, var(--volt))`;
    return `<path class="fl-arc" style="animation-delay:${i * 0.08}s" d="M${p(s)} A${RA} ${RA} 0 ${e - s > Math.PI ? 1 : 0} 1 ${p(e)}" stroke="${col}"><title>${f.id} · ${nf(f.excess)} ${U().kwh} · ${pct(f.excess / tot)}</title></path>`; }).join("");
  const core = `<defs><radialGradient id="flCore" cx="50%" cy="40%" r="65%"><stop offset="0" stop-color="${onC ? "#F26B43" : "#fff"}"/><stop offset="1" stop-color="${onC ? "#B8401F" : "#FBF2EC"}"/></radialGradient>
      <radialGradient id="flHalo"><stop offset=".55" stop-color="rgba(228,87,46,.22)"/><stop offset="1" stop-color="rgba(228,87,46,0)"/></radialGradient></defs>
    <circle class="fl-halo" cx="${cx}" cy="${cy}" r="150" fill="url(#flHalo)"/>
    <circle class="fl-ring" cx="${cx}" cy="${cy}" r="128" fill="none" stroke="var(--petrol)" stroke-opacity=".35" stroke-width="1.5" stroke-dasharray="2 7"/>
    <circle cx="${cx}" cy="${cy}" r="${RA}" fill="none" stroke="var(--line)" stroke-width="12"/>${arcs}
    <circle cx="${cx}" cy="${cy}" r="96" fill="url(#flCore)" stroke="var(--waste)" stroke-width="2"/>
    <circle class="fl-pulse" cx="${cx}" cy="${cy}" r="96" fill="none" stroke="var(--waste)" stroke-width="2"/>
    <path d="M${cx + 3} ${cy - 62} l-9 17 h7 l-4 13 l12 -19 h-7 z" fill="${onC ? "var(--volt2)" : "var(--volt)"}"/>`;
  const svg = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block">${lines}${FL_STEPS.map((_, k) => node(k)).join("")}
    <g class="fl-n fl-core" data-k="0" style="cursor:pointer">${core}
    <text x="${cx}" y="${cy - 20}" text-anchor="middle" font-size="13" letter-spacing="3" font-weight="700" fill="${onC ? "#fff" : "var(--waste)"}">${X("WASTE", "İSRAF")}</text>
    <text x="${cx}" y="${cy + 12}" text-anchor="middle" font-size="28" font-weight="800" font-family="var(--disp)" fill="${onC ? "#fff" : "var(--ink)"}">${nf(R.waste)}</text>
    <text x="${cx}" y="${cy + 34}" text-anchor="middle" font-size="12" fill="${onC ? "rgba(255,255,255,.85)" : "var(--ink3)"}">${U().kwh} · ${F.length} ${X("periods", "dövr")}</text>
    <text x="${cx}" y="${cy + 52}" text-anchor="middle" font-size="11" font-weight="600" fill="${onC ? "var(--volt2)" : "var(--petrol2)"}">≈ ${nf(R.waste * S.cfg.tariff)} AZN</text></g></svg>`;''')

# xətlər boyunca zəif "cərəyan" axını
rep('''stroke-width="${S.flowStep === k + 1 ? 2.5 : 1.5}"/>`).join("");''',
    '''stroke-width="${S.flowStep === k + 1 ? 2.5 : 1.5}"/><line class="fl-cur${S.flowStep === k + 1 ? " on" : ""}" style="animation-delay:${(k % 8) * 0.3}s" x1="${x}" y1="${y}" x2="${cx}" y2="${cy}"/>`).join("");''')

# ---------- 2. arxa fon: enerji şəbəkəsi + impulslar ----------
BG = r'''
/* arxa fon: zəif enerji şəbəkəsi, xətlər boyunca arabir cərəyan impulsu */
(function () {
  const T = [
    "M-20 120 H260 L300 160 H620 L660 120 H980",
    "M1460 210 H1180 L1140 250 H860 L820 290 H560",
    "M-20 520 H180 L220 480 H520 L560 520 H760",
    "M1460 640 H1240 L1200 600 H940 L900 640 H700",
    "M340 -20 V90 L380 130 V330 L340 370 V560",
    "M1080 920 V780 L1040 740 V500 L1080 460 V330",
    "M-20 800 H400 L440 760 H700",
    "M760 -20 V60 L800 100 V200",
  ];
  const nodes = [[260, 120], [620, 160], [980, 120], [1180, 210], [860, 250], [560, 290], [180, 520], [520, 480], [760, 520], [1240, 640], [940, 600], [700, 640], [340, 90], [380, 330], [340, 560], [1040, 740], [1080, 460], [1080, 330], [400, 800], [700, 760], [800, 200]];
  const svg = `<svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
    ${T.map((d) => `<path d="${d}" class="bgt"/>`).join("")}
    ${nodes.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.5" class="bgn"/>`).join("")}
    ${T.map((d, i) => `<path d="${d}" class="bgp" pathLength="1000" style="animation-delay:${(i * 1.7) % 11}s;animation-duration:${9 + (i % 4) * 2}s"/>`).join("")}</svg>`;
  const el = document.createElement("div"); el.className = "bgnet"; el.innerHTML = svg;
  document.body.insertBefore(el, document.body.firstChild);
})();
'''
rep('''/* ---------- KPI row ---------- */''', BG + '''
/* ---------- KPI row ---------- */''')

CSS = '''
.bgnet{position:fixed;inset:0;z-index:0;pointer-events:none;background:radial-gradient(rgba(11,59,79,.07) 1px,transparent 1.3px) 0 0/22px 22px}
.bgnet svg{width:100%;height:100%;display:block}
.bgt{fill:none;stroke:rgba(11,59,79,.075);stroke-width:2}
.bgn{fill:var(--bg);stroke:rgba(11,59,79,.16);stroke-width:1.5}
.bgp{fill:none;stroke:var(--volt);stroke-width:2.2;stroke-linecap:round;stroke-dasharray:60 940;stroke-dashoffset:1000;opacity:.55;animation:bgp 10s linear infinite}
@keyframes bgp{to{stroke-dashoffset:0}}
.card.kpi{transition:transform .25s ease,box-shadow .25s ease}
.card.kpi:hover{transform:translateY(-3px);box-shadow:var(--sh2)}
.navb{transition:box-shadow .25s ease,background .2s}
.navb.on{box-shadow:0 0 0 4px rgba(242,183,5,.22),0 10px 22px -8px rgba(11,59,79,.6)}
.btn.pri:hover{box-shadow:0 8px 22px -8px rgba(11,59,79,.65);transform:translateY(-1px)}
.btn.volt:hover{box-shadow:0 8px 22px -8px rgba(242,183,5,.8);transform:translateY(-1px)}
.fl-arc{fill:none;stroke-width:12;stroke-linecap:butt;animation:flarc .9s ease-out both}
@keyframes flarc{from{opacity:0}to{opacity:1}}
.fl-ring{transform-origin:550px 280px;animation:thspin 40s linear infinite}
@keyframes thspin{to{transform:rotate(360deg)}}
.fl-pulse{transform-origin:550px 280px;animation:flpulse 2.8s ease-out infinite}
@keyframes flpulse{0%{transform:scale(1);opacity:.6}100%{transform:scale(1.3);opacity:0}}
.fl-halo{animation:flhalo 4s ease-in-out infinite}
@keyframes flhalo{50%{opacity:.55}}
.fl-core:hover .fl-arc{stroke-width:15}
.fl-cur{stroke:var(--volt);stroke-width:2;stroke-dasharray:3 14;opacity:.28;animation:flcur 1.6s linear infinite}
.fl-cur.on{opacity:.9;stroke:var(--waste)}
@keyframes flcur{to{stroke-dashoffset:-34}}
@media (prefers-reduced-motion:reduce){.bgp,.fl-ring,.fl-pulse,.fl-halo,.fl-cur{animation:none!important}.bgp{display:none}}
'''
i = html.index('</style>')
html = html[:i] + CSS + html[i:]
open(path, "w", encoding="utf-8").write(html)
print("ok")
