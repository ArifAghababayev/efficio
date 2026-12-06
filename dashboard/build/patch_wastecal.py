# -*- coding: utf-8 -*-
"""İcmal → "Saat × gün xəritəsi" (hər saatın küylü fərqini rəngləyirdi) əvəzinə "İsraf təqvimi":
hər qəbz bir zolaqdır, başlanğıcından sonuna qədər; hər günün rəng tündlüyü həmin günün artıq kVt·saatıdır."""
import sys, re
for p in sys.argv[1:]:
    s = open(p, encoding="utf-8").read()
    if "function wasteCal(" in s: continue
    for a, b in [('tab_heat: "Saat × gün xəritəsi"', 'tab_heat: "İsraf təqvimi"'), ('tab_heat: "Hour × day map"', 'tab_heat: "Waste calendar"'), ('tab_heat: "Карта час × день"', 'tab_heat: "Календарь потерь"')]:
        assert s.count(a) == 1, a; s = s.replace(a, b)
    s = s.replace('const draw = (el) => (S.tab === "heat" ? heatmap(el) : twinChart(el));', 'const draw = (el) => (S.tab === "heat" ? wasteCal(el) : twinChart(el));')
    assert "wasteCal(el) : twinChart" in s
    FN = r'''function wasteCal(el) {
  const t = L(), R = S.R, F = R.findings.slice().sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : b.excess - a.excess));
  const W = el.clientWidth || 900, m = { l: 170, r: 86, t: 22, b: 26 }, rh = Math.max(14, Math.min(26, ((el.clientHeight || 330) - m.t - m.b) / Math.max(1, F.length)));
  const H = Math.max(el.clientHeight || 330, m.t + m.b + rh * F.length);
  const days = R.days.map((d) => d.day).sort(), d0 = Date.parse(days[0]), span = Math.max(1, (Date.parse(days[days.length - 1]) - d0) / 864e5 + 1);
  const x = (d) => m.l + ((Date.parse(d) - d0) / 864e5 / span) * (W - m.l - m.r), dw = (W - m.l - m.r) / span;
  const COL = { work: "#145A73", night: "#2A2F45", early: "#C08A00", evening: "#E0702A", nonwork: "#6B5BD2", all: "#D2452E" };
  const PN = { az: { work: "İş saatları", night: "Gecə", early: "Səhər tezdən", evening: "Axşam", nonwork: "Qeyri-iş günü", all: "Bütün gün" },
    en: { work: "Work hours", night: "Night", early: "Early morning", evening: "Evening", nonwork: "Non-work day", all: "All day" },
    ru: { work: "Рабочие часы", night: "Ночь", early: "Раннее утро", evening: "Вечер", nonwork: "Нерабочий день", all: "Весь день" } };
  const P = (p) => (PN[S.lang] || PN.en)[p] || p;
  const lg = el.closest(".chartcard") && el.closest(".chartcard").querySelector(".legend"); if (lg) lg.style.display = "none";
  let g = "";
  for (let mo = 0; mo < 12; mo++) { const d = days.find((q) => +q.slice(5, 7) === mo + 1 && +q.slice(8) === 1); if (d) g += `<line x1="${x(d)}" x2="${x(d)}" y1="${m.t - 6}" y2="${H - m.b}" stroke="#E6E1D8"/><text x="${x(d) + 3}" y="${H - 8}" font-size="11" fill="#8A96A1">${t.months[mo]}</text>`; }
  F.forEach((f, k) => {
    const y = m.t + k * rh, day = new Map();
    for (const i of f.idx) { const r = R.rows[i]; day.set(r.day, (day.get(r.day) || 0) + r.res); }
    const mx = Math.max(1e-9, ...day.values()), col = COL[f.part] || "#145A73";
    g += `<g class="wc-row" data-id="${f.id}" style="cursor:pointer"><rect x="0" y="${y}" width="${W}" height="${rh}" fill="${k % 2 ? "#FBFAF7" : "transparent"}"/>
      <text x="8" y="${y + rh / 2 + 4}" font-size="12" font-weight="700" fill="#22313A" font-family="var(--mono)">${f.id}</text><text x="52" y="${y + rh / 2 + 4}" font-size="11.5" fill="#5B6770">${P(f.part)}</text>
      <rect x="${x(f.start)}" y="${y + rh * 0.2}" width="${Math.max(2, x(f.end) - x(f.start) + dw)}" height="${rh * 0.6}" rx="3" fill="none" stroke="${col}" stroke-opacity=".45"/>`;
    for (const [d, v] of day) if (v > 0) g += `<rect x="${x(d)}" y="${y + rh * 0.2}" width="${Math.max(1.2, dw)}" height="${rh * 0.6}" fill="${col}" fill-opacity="${(0.25 + 0.75 * v / mx).toFixed(2)}"><title>${f.id} · ${d} · ${nf(v)} ${U().kwh}</title></rect>`;
    g += `<text x="${W - 8}" y="${y + rh / 2 + 4}" font-size="11.5" text-anchor="end" fill="#22313A">${nf(f.excess)}</text></g>`;
  });
  el.style.height = H + "px";
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:${H}px;display:block">${g}</svg>
    <div class="small muted" style="margin-top:6px">${S.lang === "az" ? "Hər sətir bir israf qəbzidir. Zolaq dövrün əvvəlindən sonuna qədərdir; günün rəngi nə qədər tünddürsə, həmin gün o qədər çox artıq kVt·saat yığılıb. Sağda — dövrün cəmi. Sətrə basın — qəbz açılır." : "Each row is one waste receipt, from the first to the last day of its period; the darker a day, the more excess kWh it added. Right: the period total. Click a row to open the receipt."}</div>`;
  el.querySelectorAll(".wc-row").forEach((r) => (r.onclick = () => { S.page = "receipts"; S.sub = 0; S.zoom = r.dataset.id; render(); }));
}
function heatmap(el) {'''
    assert s.count("function heatmap(el) {") == 1
    s = s.replace("function heatmap(el) {", FN)
    open(p, "w", encoding="utf-8").write(s)
print("ok")
