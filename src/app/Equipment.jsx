import { useState } from "react";
import LegacyPage from "../legacy/LegacyPage.jsx";
import { useApp } from "../store.jsx";
import { Panel, Legend, Modal, TypeIcon } from "../ui.jsx";
import { EquipChart, Fingerprint } from "../charts.jsx";
import { TYPE_COLOR } from "../core/solutions.js";
import { MaxBtn } from "./Overview.jsx";
import Kpis from "./Kpis.jsx";

/* Qrafiklər (tab 3) is the teammate's page; the other two tabs are ours */
export default function Equipment({ sub }) {
  const { data, lang } = useApp();
  /* no equipment table among the uploaded files: show N/A instead of group data from elsewhere
     (the fingerprints tab comes from the hourly meter itself, so it stays) */
  if (sub !== 1 && !hasEquipment(data)) return <NoEquipment lang={lang} />;
  return sub === 2 ? <LegacyPage page="schedule" /> : <EquipmentTabs sub={sub} />;
}

export const hasEquipment = (data) => { const e = data && data.det && data.det.eq; return !!(e && (Array.isArray(e) ? e.length : e.body && e.body.length)); };

const NA = {
  az: ["N/A — avadanlıq faylı yüklənməyib", "Yüklənən fayllar arasında avadanlıq üzrə illik istehlak cədvəli yoxdur, ona görə bu bölmədə rəqəm göstərilmir. «Data» bölməsində saatlıq faylla birlikdə avadanlıq faylını da seçin.", "«Barmaq izləri» tabı saatlıq sayğac datasından qurulur və işləyir."],
  en: ["N/A — no equipment file uploaded", "None of the uploaded files is an annual equipment table, so this section shows no figures. On the Data page, select the equipment file together with the hourly file.", "The Fingerprints tab is built from the hourly meter data and still works."],
  ru: ["N/A — файл оборудования не загружен", "Среди загруженных файлов нет годовой таблицы оборудования, поэтому здесь нет цифр. На странице «Данные» выберите файл оборудования вместе с почасовым.", "Вкладка «Отпечатки» строится по почасовым данным счётчика и работает."],
};
export function NoEquipment({ lang, compact = false }) {
  const x = NA[lang] || NA.az;
  return (
    <Panel>
      <div className="flex items-start gap-4">
        <span className="display shrink-0 rounded-md border border-line px-3 py-1.5 text-[22px] text-muted">N/A</span>
        <div><h3 className="text-[16px] font-semibold">{x[0]}</h3><p className="mt-1 max-w-3xl text-[13.5px] text-muted">{x[1]}</p>{!compact && <p className="mt-2 text-[13px] text-muted">{x[2]}</p>}</div>
      </div>
    </Panel>
  );
}

function EquipmentTabs({ sub }) {
  const { t, s, fmt, R, cfg } = useApp();
  const [max, setMax] = useState(false);

  if (sub === 1) return (
    <div className="space-y-5">
      <Panel title={t.fp_title} sub={t.method[4][1]} />
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {R.findings.filter((f) => f.profile).map((f) => (
          <Panel key={f.id}>
            <div className="flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-md border border-line" style={{ color: TYPE_COLOR[f.type] }}><TypeIcon type={f.type} size={16} /></span>
              <div className="min-w-0"><div className="truncate text-[14px] font-medium"><span className="font-mono text-[12px]">{f.id}</span> · {t.T[f.type].t}</div>
                <div className="font-mono text-[11.5px] text-muted">{fmt.dshort(f.start)} – {fmt.dshort(f.end)} · {fmt.nf(f.tMean, 1)} °C</div></div>
            </div>
            <div className="mt-4"><Fingerprint f={f} workHours={R.workHours} color={TYPE_COLOR[f.type]} height={110} /></div>
            <p className="mt-3 text-[12.5px] leading-relaxed text-muted">{t.T[f.type].c(f)}</p>
          </Panel>
        ))}
      </div>
    </div>
  );

  const legend = [[t.normal, { background: "#C9D3DB", height: 10 }], [t.waste, { background: "#3A86C8", height: 10 }], [t.eq_dashed, { background: "repeating-linear-gradient(90deg,#14212C 0 4px,transparent 4px 7px)" }], [t.eq_solid, { background: "#14212C" }]];
  return (
    <div className="space-y-5">
      <Kpis />
      <Panel title={t.eq_title} right={<MaxBtn onClick={() => setMax(true)} />}>
        <Legend className="mb-3" items={legend} />
        <EquipChart R={R} />
        <p className="mt-3 text-[12.5px] text-muted">{t.eq_note}</p>
      </Panel>
      <Panel pad={false}>
        <div className="overflow-x-auto thin-scroll">
          <table className="tbl min-w-[640px] text-[13.5px]">
            <thead><tr><th>{s.where_equip}</th><th className="!text-right">{t.k_total}</th><th className="!text-right">{t.normal}</th><th className="!text-right">{t.waste}</th><th className="!text-right">%</th><th className="!text-right">AZN</th></tr></thead>
            <tbody>{R.groups.map((g) => (
              <tr key={g.name}><td className="font-medium">{g.name}</td><td className="num text-right">{fmt.nf(g.kwh)}</td><td className="num text-right">{fmt.nf(g.normal)}</td>
                <td className={`num text-right ${g.waste ? "text-waste" : ""}`}>{fmt.nf(g.waste)}</td><td className="num text-right">{g.waste ? "+" + fmt.pct(g.pct) : "—"}</td><td className="num text-right font-medium">{fmt.nf(g.waste * cfg.tariff)}</td></tr>
            ))}</tbody>
          </table>
        </div>
      </Panel>
      <Modal open={max} onClose={() => setMax(false)} title={t.eq_title}><Legend className="mb-3" items={legend} /><EquipChart R={R} height={Math.min(620, innerHeight - 220)} /></Modal>
    </div>
  );
}
