/* "Həllər" block inside each waste receipt (and in the printed work order).
   Two sources, side by side:
   1. the teammate's fault database (DX_LIB via dxFeat/dxScore): most likely cause → its fix, plus alternatives;
   2. our measures catalogue (core/solutions.js): concrete measures with effect, saving, cost and payback,
      which can be added to the plan with one click. */
import { dxFeat, dxScore, S } from "./vatora_pages.js";
import { MEASURES, effFor, costOf, pbText } from "../core/solutions.js";
import { SOL } from "../core/i18n.js";

const TXT = {
  az: { title: "Həllər", cause: "Ən ehtimallı səbəb və həll", alt: "Alternativ səbəb", unknown: "Səbəb dəqiq deyil: əvvəlcə yerində yoxlayın", measures: "Tədbirlər", effect: "effekt", save: "qənaət", saveY: "il", savePeriod: "bu dövrdə", cost: "xərc", pb: "geri ödəmə", free: "pulsuz", more: (n) => `Daha ${n} tədbir`, add: "Plana əlavə et", inPlan: "Planda ✓", none: "Bu israf növü üçün kataloqda tədbir yoxdur.", note: "Effekt: bu israfın qarşısı alınan payı. Xərc Bakı bazarı üçün təxminidir." },
  en: { title: "Solutions", cause: "Most likely cause and fix", alt: "Alternative cause", unknown: "Cause unclear: inspect on site first", measures: "Measures", effect: "effect", save: "saving", saveY: "yr", savePeriod: "in this period", cost: "cost", pb: "payback", free: "free", more: (n) => `${n} more measures`, add: "Add to plan", inPlan: "In plan ✓", none: "No catalogue measure for this waste type.", note: "Effect: share of this waste prevented. Costs are estimates for the Baku market." },
  ru: { title: "Решения", cause: "Наиболее вероятная причина и решение", alt: "Альтернативная причина", unknown: "Причина неясна: сначала проверьте на месте", measures: "Меры", effect: "эффект", save: "экономия", saveY: "год", savePeriod: "за период", cost: "затраты", pb: "окупаемость", free: "бесплатно", more: (n) => `Ещё ${n} мер`, add: "В план", inPlan: "В плане ✓", none: "Для этого вида потерь в каталоге нет мер.", note: "Эффект: доля этих потерь, которую мера предотвращает. Затраты — оценка для рынка Баку." },
};

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const pick = (pair, lang) => (Array.isArray(pair) ? (lang === "az" ? pair[1] : pair[0]) : pair || "");

/* measures that act on this receipt's waste type, cheapest payback first */
export function measuresFor(f, { tariff, costs, periodDays }) {
  const k = periodDays >= 330 ? 1 : 365 / Math.max(1, periodDays);       // annualise short files
  return MEASURES.map((m) => {
    const e = effFor(m, f);
    const kwh = f.excess * e * k, azn = kwh * tariff, cost = costOf(m, costs);
    return { m, e, kwh, azn, cost, pb: azn > 0 ? cost / azn : Infinity };
  }).filter((x) => x.e > 0).sort((a, b) => a.pb - b.pb || b.azn - a.azn);
}

export function causeFix(f, R, lang) {
  try {
    const sc = dxScore(dxFeat(f, R));
    return { known: sc.known, top: sc.top.map((x) => ({ name: pick(x.m.n, lang), fix: pick(x.m.fix, lang), p: x.p })) };
  } catch {
    return null;
  }
}

export function solutionsHtml(f, { lang, tariff, costs, plan, nf }) {
  const t = TXT[lang] || TXT.az, R = S.R;
  const periodDays = Math.max(1, (Date.parse(R.period.to) - Date.parse(R.period.from)) / 864e5 + 1);
  const cf = causeFix(f, R, lang);
  const ms = measuresFor(f, { tariff, costs, periodDays });
  const row = (x) => {
    const inPlan = plan.includes(x.m.id);
    return `<div class="rsol-m">
      <div class="rsol-mh"><b>${esc(x.m.id)} · ${esc(x.m.n[lang] || x.m.n.az)}</b>
        <button class="btn ${inPlan ? "" : "ghost "}sm" data-plan="${x.m.id}">${inPlan ? t.inPlan : t.add}</button></div>
      <div class="rsol-mt">${esc(x.m.t[lang] || x.m.t.az)}</div>
      <div class="rsol-ms"><span>${t.effect} <b>${nf(x.e * 100, 0)}%</b></span><span>${t.save} <b>${nf(x.azn, 0)} AZN</b>/${t.saveY}</span>
        <span>${t.cost} <b>${x.cost > 0 ? nf(x.cost, 0) + " AZN" : t.free}</b></span><span>${t.pb} <b>${pbText(x.pb, lang)}</b></span></div></div>`;
  };
  const causeBlock = cf
    ? `<div class="rsol-c"><div class="rsol-k">${cf.known ? t.cause : t.unknown}</div>
        <div class="rsol-top"><b>${esc(cf.top[0].name)}</b> <span class="muted">${Math.round(100 * cf.top[0].p)}%</span><div>${esc(cf.top[0].fix)}</div></div>
        ${cf.top.slice(1).map((x) => `<div class="rsol-alt"><span class="muted">${t.alt} (${Math.round(100 * x.p)}%):</span> <b>${esc(x.name)}</b> — ${esc(x.fix)}</div>`).join("")}</div>`
    : "";
  const list = ms.length
    ? ms.slice(0, 3).map(row).join("") + (ms.length > 3 ? `<details class="rsol-more"><summary>${t.more(ms.length - 3)}</summary>${ms.slice(3).map(row).join("")}</details>` : "")
    : `<div class="small muted">${t.none}</div>`;
  return `<div class="rsol"><div class="rsol-h">${t.title}</div>${causeBlock}
    <div class="rsol-k" style="margin-top:10px">${t.measures}</div>${list}<div class="rsol-n small muted">${t.note}</div></div>`;
}

/* compact table for the printed work order */
export function workOrderMeasuresHtml(f, { lang, tariff, costs, nf }) {
  const t = TXT[lang] || TXT.az, R = S.R, s = SOL[lang] || SOL.az;
  const periodDays = Math.max(1, (Date.parse(R.period.to) - Date.parse(R.period.from)) / 864e5 + 1);
  const ms = measuresFor(f, { tariff, costs, periodDays });
  if (!ms.length) return "";
  return `<div class="wo-d rsol-wo"><b>${t.measures}</b><table class="dx-t"><tr><th>${t.measures}</th><th>${s.eff}</th><th>${s.save_y}</th><th>${s.capex}</th><th>${s.payback}</th></tr>
    ${ms.map((x) => `<tr><td>${esc(x.m.id)} · ${esc(x.m.n[lang] || x.m.n.az)}</td><td>${nf(x.e * 100, 0)}%</td><td>${nf(x.azn, 0)} AZN</td><td>${x.cost > 0 ? nf(x.cost, 0) + " AZN" : t.free}</td><td>${pbText(x.pb, lang)}</td></tr>`).join("")}</table></div>`;
}
