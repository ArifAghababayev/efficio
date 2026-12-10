import { useState } from "react";
import { ArrowRight, Maximize2, ArrowLeft, RotateCcw } from "lucide-react";
import { useApp } from "../store.jsx";
import { Button, Panel, Legend, Seg, Modal, TypeIcon, go } from "../ui.jsx";
import { TwinChart, Signature, MonthsChart, Building, floorStates } from "../charts.jsx";
import { TYPE_COLOR } from "../core/solutions.js";
import Kpis from "./Kpis.jsx";

export default function Overview({ sub }) {
  const { t, fmt, R, cfg, isOpen, lang } = useApp();
  const [range, setRange] = useState(null);   // [from, to] ms — a part of the year
  const [tab, setTab] = useState("twin");
  const [zoom, setZoom] = useState(null);
  const [max, setMax] = useState(false);
  const top = R.findings.slice(0, 4);

  if (sub === 2) return (
    <div className="space-y-5">
      <Kpis />
      <Panel title={t.m_title} right={<MaxBtn onClick={() => setMax(true)} />}>
        <Legend className="mb-3" items={[[t.expected, { background: "#C9D3DB", height: 10 }], [t.actual, { background: "#0B3B4F", height: 10 }], [t.waste, { background: "#E4572E", height: 10 }]]} />
        <MonthsChart R={R} />
      </Panel>
      <Modal open={max} onClose={() => setMax(false)} title={t.m_title}><MonthsChart R={R} height={Math.min(620, innerHeight - 200)} /></Modal>
    </div>
  );

  const RL = RANGE_T[lang] || RANGE_T.az;
  /* months present in the file, for the from–to pickers */
  const months = [];
  { const a = new Date(R.period.from), b = new Date(R.period.to); for (let d = new Date(Date.UTC(a.getUTCFullYear(), a.getUTCMonth(), 1)); d <= b; d = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1))) months.push(d.getTime()); }
  const mEnd = (ms) => { const d = new Date(ms); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0); };
  const fromM = range ? months.filter((x) => x <= range[0]).pop() ?? months[0] : months[0];
  const toM = range ? months.filter((x) => x <= range[1]).pop() ?? months[months.length - 1] : months[months.length - 1];
  const setMonths = (a, b) => { if (a > b) [a, b] = [b, a]; setZoom(null); setRange(a === months[0] && b === months[months.length - 1] ? null : [a, mEnd(b)]); };
  const mLabel = (ms) => { const d = new Date(ms); return `${t.months[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
  const chart = (h) => (tab === "sig"
    ? <Signature R={R} height={h} />
    : <TwinChart R={R} zoom={zoom} onZoom={(id) => { setZoom(id); setMax(false); }} dayRange={range} onRange={(r) => { setZoom(null); setRange(r); }} height={h} />);
  const chartPanel = (
    <Panel pad={false}>
      <div className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-3 sm:px-6">
        <Seg value={tab} onChange={(k) => { setTab(k); setZoom(null); }} items={[["twin", t.tab_twin], ["sig", RL.sig]]} />
        {zoom && <Button size="sm" variant="ghost" onClick={() => setZoom(null)}><ArrowLeft size={13} />{t.back_year.replace("← ", "")}</Button>}
        {tab === "twin" && !zoom && (
          <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
            <select aria-label={RL.from} className="field !h-8 !w-auto !py-0 !text-[12.5px]" value={fromM} onChange={(e) => setMonths(+e.target.value, toM)}>{months.map((x) => <option key={x} value={x}>{mLabel(x)}</option>)}</select>
            <span className="text-muted">–</span>
            <select aria-label={RL.to} className="field !h-8 !w-auto !py-0 !text-[12.5px]" value={toM} onChange={(e) => setMonths(fromM, +e.target.value)}>{months.map((x) => <option key={x} value={x}>{mLabel(x)}</option>)}</select>
            {range && <Button size="sm" variant="primary" onClick={() => setRange(null)}><RotateCcw size={13} />{RL.all}</Button>}
          </div>
        )}
        {tab === "twin" && <Legend className="ml-1" items={[[t.actual, { background: "#0B3B4F" }], [t.expected, { background: "repeating-linear-gradient(90deg,#8A96A1 0 4px,transparent 4px 7px)" }], [t.waste, { background: "#E4572E" }]]} />}
        <MaxBtn className="ml-auto" onClick={() => setMax(true)} />
      </div>
      <div className="px-3 pb-3 pt-4 sm:px-5">
        {chart(360)}
        <p className="mt-2 px-2 text-[12.5px] text-muted">{tab === "sig" ? RL.sigNote : zoom ? "" : RL.hint}</p>
      </div>
    </Panel>
  );

  return (
    <div className="space-y-5">
      {sub === 0 && <Statement />}
      <Kpis />
      {chartPanel}
      {sub === 0 && (
        <div className="grid gap-5 xl:grid-cols-[1.15fr_1fr]">
          <Panel>
            {/* both panels share the same header height, so their titles and lists line up */}
            <PHead title={t.top_receipts} sub={(TOP_SUB[lang] || TOP_SUB.az)} right={<Button size="sm" variant="ghost" onClick={() => go("/app/receipts/0")}>{t.see_all}<ArrowRight size={13} /></Button>} />
            <ul className="-mx-1">
              {top.map((f) => (
                <li key={f.id}>
                  <button onClick={() => go("/app/receipts/" + (isOpen(f) ? 0 : 1))} className="grid w-full grid-cols-[40px_minmax(0,1fr)_auto] items-center gap-4 border-t border-line-soft px-1 py-3.5 text-left transition-colors hover:bg-paper/70">
                    <span className="grid h-10 w-10 place-items-center rounded-md border border-line" style={{ color: TYPE_COLOR[f.type] }}><TypeIcon type={f.type} /></span>
                    <span className="min-w-0"><span className="block truncate text-[14.5px] font-medium">{t.T[f.type].t}</span>
                      <span className="block truncate font-mono text-[11.5px] text-muted">{f.id} · {f.recurring ? `${f.days} ${f.kind === "nonwork" ? t.nonwork_days : t.workdays}` : `${fmt.dshort(f.start)} – ${fmt.dshort(f.end)}`} · {t.T[f.type].o}</span></span>
                    <span className="text-right"><span className="display num block text-[22px] leading-none">{fmt.nf(f.excess * cfg.tariff)}</span><span className="font-mono text-[10.5px] text-muted">AZN</span></span>
                  </button>
                </li>
              ))}
            </ul>
          </Panel>
          <Panel>
            <PHead title={t.delay_title} sub={t.delay_sub} />
            <div className="space-y-5">
              {top.map((f) => (
                <div key={f.id}>
                  <div className="flex items-baseline gap-2 text-[13px]"><b className="shrink-0 whitespace-nowrap font-mono text-[12px]">{f.id}</b><span className="min-w-0 truncate">{t.T[f.type].t}</span><span className="ml-auto shrink-0 font-mono text-[11.5px] text-muted">{fmt.kwh(f.excess)}</span></div>
                  <div className="mt-2 flex h-2.5 w-full overflow-hidden bg-sunk">
                    <i className="block h-full bg-waste-fill" style={{ width: `${(f.caughtLoss / f.excess) * 100}%` }} />
                    <i className="block h-full bg-ok/80" style={{ width: `${(f.avoidable / f.excess) * 100}%` }} />
                  </div>
                  <div className="mt-1.5 text-[12px] text-muted">{t.caught}: {fmt.kwh(f.caughtLoss)} · <span className="text-ok">{t.avoided}: {fmt.azn(f.avoidable * cfg.tariff)}</span></div>
                </div>
              ))}
            </div>
          </Panel>
        </div>
      )}
      <Modal open={max} onClose={() => setMax(false)} title={tab === "sig" ? RL.sig : t.tab_twin}>{chart(Math.min(640, innerHeight - 200))}</Modal>
    </div>
  );
}

function MaxBtn({ onClick, className = "" }) {
  const { t } = useApp();
  return <button onClick={onClick} title={t.maximize} aria-label={t.maximize} className={`grid h-8 w-8 place-items-center rounded-md border border-line text-muted transition-colors hover:bg-raised hover:text-ink ${className}`}><Maximize2 size={14} /></button>;
}

/* Editorial opening statement with the building illustration */
function Statement() {
  const { t, fmt, R, isOpen } = useApp();
  const html = t.hero_line(fmt.kwh(R.waste), fmt.pct(R.waste / R.total), fmt.pct(R.avoid / Math.max(1, R.waste), 0)).replace(/<b>/g, '<b class="mark font-medium">');
  return (
    <section className="relative grid overflow-hidden rounded-lg border border-line bg-surface md:grid-cols-[1.5fr_1fr]">
      <div className="relative z-[1] flex flex-col p-6 sm:p-8">
        <div className="kicker">{t.tagline}</div>
        <p className="display mt-4 max-w-[680px] text-[clamp(22px,2.4vw,32px)] leading-[1.3]" dangerouslySetInnerHTML={{ __html: html }} />
        <div className="mt-7 flex flex-wrap gap-2.5">
          <Button size="sm" onClick={() => go("/app/receipts/0")}>{t.p_receipts}<ArrowRight size={13} /></Button>
          <Button size="sm" variant="ghost" onClick={() => go("/app/idea/0")}>{t.p_idea}</Button>
          <Button size="sm" variant="ghost" onClick={() => go("/app/reports/0")}>{t.p_reports}</Button>
        </div>
      </div>
      <div className="graph-paper relative hidden min-h-[230px] border-l border-line md:block">
        <Building className="absolute inset-4" states={floorStates(R, isOpen)} />
      </div>
    </section>
  );
}

export { MaxBtn };

const RANGE_T = {
  az: { sig: "Enerji imzası", from: "Başlanğıc ay", to: "Son ay", all: "Bütün il", hint: "Aralığı seçmək üçün ayları seçin və ya qrafikdə siçanla sürüşdürərək bir hissəni işarələyin. Qəbz zolağına klikləsəniz, həmin dövr saat-saat açılır.",
    sigNote: "Hər nöqtə bir gündür: soldan sağa xarici temperatur, aşağıdan yuxarı binanın istehlakı. Yaşıl xətt enerji əkizidir, yəni binanın eyni temperaturda normal işlətdiyi miqdar. İsti və soyuq günlərdə xətt yuxarı qalxır, bu kondisioner və isitmədir. Xəttin xeyli üstündə olan qırmızı nöqtələr israf qəbzlərinə düşən günlərdir: həmin gün bina eyni havada normaldan çox işlədib." },
  en: { sig: "Energy signature", from: "From month", to: "To month", all: "Whole year", hint: "To pick a period, choose the months or drag across the chart with the mouse. Click a receipt band to open that period hour by hour.",
    sigNote: "Each dot is one day: outdoor temperature left to right, the building's use bottom to top. The green line is the energy twin, i.e. what the building normally uses at that temperature. The line rises on hot and cold days because of cooling and heating. Red dots well above the line are days inside waste receipts: on those days the building used more than normal for the same weather." },
  ru: { sig: "Энергетическая подпись", from: "С месяца", to: "По месяц", all: "Весь год", hint: "Чтобы выбрать период, выберите месяцы или выделите часть графика мышью. Клик по полосе квитанции открывает этот период по часам.",
    sigNote: "Каждая точка — один день: слева направо наружная температура, снизу вверх потребление здания. Зелёная линия — энергодвойник, то есть нормальное потребление при этой температуре. В жару и холод линия растёт — это охлаждение и отопление. Красные точки намного выше линии — дни внутри квитанций потерь: в эти дни здание потребляло больше нормы при той же погоде." },
};

const TOP_SUB = { az: "İlin ən çox pul aparan dörd israf qəbzi — məbləğ AZN ilə.", en: "The four waste receipts that cost the most this year — amount in AZN.", ru: "Четыре квитанции потерь, стоившие больше всего за год, — сумма в AZN." };

function PHead({ title, sub, right }) {
  return (
    <header className="mb-4 flex min-h-[92px] items-start gap-x-4">
      <div className="min-w-0 flex-1">
        <h3 className="display text-[22px] leading-tight">{title}</h3>
        {sub && <p className="mt-1 max-w-3xl text-[13.5px] text-muted">{sub}</p>}
      </div>
      {right && <div className="shrink-0">{right}</div>}
    </header>
  );
}
