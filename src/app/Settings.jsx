import { useApp } from "../store.jsx";
import { Panel } from "../ui.jsx";

function Row({ label, children, hint }) {
  return (
    <div className="grid gap-2 border-t border-line-soft py-4 first:border-t-0 sm:grid-cols-[300px_minmax(0,1fr)] sm:items-center sm:gap-6">
      <div className="text-[13.5px] font-medium">{label}{hint && <div className="mt-0.5 text-[12px] font-normal text-muted">{hint}</div>}</div><div>{children}</div>
    </div>
  );
}

export default function Settings() {
  const { t, lang, setLang, cfg, setCfg } = useApp();
  const num = (k, step) => <input className="field num max-w-[220px]" type="number" step={step} defaultValue={cfg[k]} onBlur={(e) => +e.target.value !== cfg[k] && setCfg({ [k]: +e.target.value })} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} />;
  return (
    <div className="max-w-4xl">
      <Panel>
        <Row label={t.set_lang}><select className="field max-w-[220px]" value={lang} onChange={(e) => setLang(e.target.value)}>{[["az", "Azərbaycanca"], ["en", "English"], ["ru", "Русский"]].map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Row>
        <Row label={t.set_building}><input className="field max-w-[360px]" defaultValue={cfg.building} onBlur={(e) => e.target.value !== cfg.building && setCfg({ building: e.target.value })} /></Row>
        <Row label={t.set_tariff}>{num("tariff", 0.001)}</Row>
        <Row label={t.set_co2}>{num("co2", 0.01)}</Row>
        <Row label={t.set_cop}>{num("cop", 0.1)}</Row>
        <Row label={t.set_boiler}>{num("boilerEff", 0.01)}</Row>
      </Panel>
    </div>
  );
}
