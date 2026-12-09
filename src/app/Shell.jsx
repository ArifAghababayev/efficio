import { Component, useState } from "react";
import { MessageSquareText, Upload } from "lucide-react";
import { useApp, lightState } from "../store.jsx";
import { Tabs, StatusLight, go } from "../ui.jsx";
import TopNav, { NAV } from "./TopNav.jsx";
import Overview from "./Overview.jsx";
import Receipts from "./Receipts.jsx";
import Equipment from "./Equipment.jsx";
import Reports from "./Reports.jsx";
import Data from "./Data.jsx";
import Settings from "./Settings.jsx";
import Assistant from "./Assistant.jsx";
import Flow from "./Flow.jsx";
import Optimize from "./Optimize.jsx";
import Clean from "./Clean.jsx";
import Idea from "./Idea.jsx";

/* one broken page must never blank the whole site: show the error in the page area instead */
class Guard extends Component {
  constructor(p) { super(p); this.state = { err: null }; }
  static getDerivedStateFromError(err) { return { err }; }
  componentDidCatch(err) { console.error(err); }
  render() {
    if (!this.state.err) return this.props.children;
    return (
      <div className="rounded-lg border border-waste/40 bg-waste-tint/40 p-5 text-[13.5px]">
        <b>Bu bölmə bu faylla göstərilə bilmədi / This section could not be shown for this file.</b>
        <div className="mt-2 font-mono text-[12px] text-muted">{String(this.state.err.message || this.state.err)}</div>
      </div>
    );
  }
}

const PAGE = { overview: Overview, flow: Flow, receipts: Receipts, optimize: Optimize, idea: Idea, equipment: Equipment, reports: Reports, clean: Clean, data: Data, settings: Settings };
/* these work without an uploaded file */
const NO_FILE_OK = new Set(["data", "settings"]);

export default function Shell({ page, sub }) {
  const { t, fmt, data, R, isOpen, cfg, lang, restoring } = useApp();
  const [chat, setChat] = useState(false);
  const nav = NAV.find((n) => n[0] === page);
  const Page = PAGE[page];
  const st = lightState(R, isOpen);
  const stLabel = t["st_" + { g: "green", y: "yellow", r: "red" }[st]];
  const ready = R || NO_FILE_OK.has(page);

  return (
    <div className="grain min-h-screen">
      <TopNav page={page} />
      <main className="mx-auto min-w-0 max-w-[1440px] px-4 pb-24 pt-6 sm:px-6 lg:px-10 lg:pt-8">
        <header className="flex flex-wrap items-end gap-x-6 gap-y-4">
          <div className="min-w-0">
            <div className="kicker">{R ? `${cfg.building} · ${fmt.dfmt(R.period.from)} – ${fmt.dfmt(R.period.to)}` : (NOFILE[lang] || NOFILE.az)[3]}</div>
            <h1 className="display mt-2 text-[clamp(34px,4.4vw,54px)] leading-none">{t["p_" + page]}</h1>
          </div>
          {R && <div className="ml-auto flex flex-wrap items-center gap-2.5"><StatusLight state={st} label={stLabel} hint={LIGHT_HINT(lang, st, R.findings.filter(isOpen).length)} href="#/app/receipts/0" /></div>}
        </header>
        {page === "idea" ? (
          <p className="display mt-3 text-[clamp(18px,1.8vw,24px)] italic text-petrol">{TAGLINE[lang] || TAGLINE.az}</p>
        ) : (
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 text-[12.5px] text-muted">
            <span className="inline-flex items-center gap-2"><span className={`h-1.5 w-1.5 rounded-full ${data ? "bg-ok" : "bg-line"}`} />{data ? t.real_note(data.srcName || "") : (NOFILE[lang] || NOFILE.az)[0]}</span>
            <span className="inline-flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-ok" />{t.offline_badge}</span>
          </div>
        )}
        {nav && <Tabs className="mt-6" items={nav[2].map((k) => t[k])} value={Math.min(sub, nav[2].length - 1)} onChange={(i) => go(`/app/${page}/${i}`)} />}
        <div className="mt-7">
          {ready
            ? <div key={page + sub} className="fadein"><Guard key={page + sub + (R ? R.total : 0)}><Page sub={Math.min(sub, (nav?.[2].length || 1) - 1)} /></Guard></div>
            : restoring ? <Skeleton /> : <NoFile />}
        </div>
      </main>

      {R && (
        <button onClick={() => setChat((c) => !c)} aria-label={t.chat_title}
          className="fixed bottom-5 right-5 z-40 inline-flex h-12 items-center gap-2 rounded-full bg-ink pl-4 pr-5 text-[14px] text-paper shadow-[0_18px_40px_-14px_rgba(20,33,44,.6)] transition-transform duration-500 ease-out-expo hover:-translate-y-0.5">
          <MessageSquareText size={18} strokeWidth={1.6} /><span className="hidden sm:inline">{t.chat_title}</span>
        </button>
      )}
      {chat && R && <Assistant onClose={() => setChat(false)} />}
    </div>
  );
}

const NOFILE = {
  az: ["Fayl yüklənməyib", "N/A — fayl yüklənməyib", "Bu bölmənin bütün rəqəmləri yüklədiyiniz fayldan hesablanır. Hələ fayl yoxdur, ona görə heç bir rəqəm göstərilmir. «Data» bölməsində saatlıq istehlak faylını (və istəsəniz avadanlıq cədvəlini) yükləyin.", "Bina · dövr: N/A", "Fayl yüklə"],
  en: ["No file uploaded", "N/A — no file uploaded", "Every figure in this section is computed from the file you upload. There is no file yet, so no figures are shown. Upload the hourly consumption file (and, if you have it, the equipment table) on the Data page.", "Building · period: N/A", "Upload a file"],
  ru: ["Файл не загружен", "N/A — файл не загружен", "Все цифры этого раздела считаются из загруженного файла. Файла пока нет, поэтому цифры не показываются. Загрузите почасовой файл потребления (и, если есть, таблицу оборудования) на странице «Данные».", "Здание · период: N/A", "Загрузить файл"],
};

function NoFile() {
  const { lang } = useApp();
  const x = NOFILE[lang] || NOFILE.az;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start gap-5 rounded-lg border border-line bg-surface p-6 sm:p-8">
        <span className="display rounded-md border border-line px-4 py-2 text-[30px] text-muted">N/A</span>
        <div className="min-w-0 flex-1">
          <h3 className="text-[18px] font-semibold">{x[1]}</h3>
          <p className="mt-1.5 max-w-2xl text-[14px] leading-relaxed text-muted">{x[2]}</p>
          <a href="#/app/data/0" className="mt-4 inline-flex h-10 items-center gap-2 rounded-md bg-ink px-4 text-[14px] text-paper hover:bg-ink/90"><Upload size={15} />{x[4]}</a>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-4" aria-hidden>
        {[0, 1, 2, 3].map((i) => <div key={i} className="grid h-28 place-items-center rounded-lg border border-dashed border-line font-mono text-[22px] text-line">N/A</div>)}
      </div>
    </div>
  );
}

function Skeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-4" aria-busy="true">
      {[0, 1, 2, 3].map((i) => <div key={i} className="h-32 animate-pulse rounded-lg border border-line bg-surface" />)}
      <div className="h-80 animate-pulse rounded-lg border border-line bg-surface sm:col-span-4" />
    </div>
  );
}

/* what the building's traffic light means (same rule as lightState in store.jsx) */
const LIGHT_HINT = (lang, st, n) => ({
  az: { g: "Normal: açıq israf qəbzi yoxdur.", y: `Şübhəli: ${n} israf qəbzi hələ açıqdır (bağlanmayıb), amma son 7 gündə iş saatlarında davam edən israf yoxdur. Klikləyin — qəbzlər açılır.`, r: `İsraf: iş saatlarında israf son 7 gün ərzində hələ davam edir (${n} açıq qəbz). Klikləyin — qəbzlər açılır.` },
  en: { g: "Normal: no open waste receipts.", y: `Suspicious: ${n} waste receipts are still open (not closed), but no work-hours waste continues in the last 7 days. Click to open the receipts.`, r: `Waste: work-hours waste is still going on in the last 7 days (${n} open receipts). Click to open the receipts.` },
  ru: { g: "Норма: открытых квитанций нет.", y: `Подозрение: ${n} квитанций ещё открыты, но в последние 7 дней потерь в рабочее время нет. Нажмите — откроются квитанции.`, r: `Потери: потери в рабочее время продолжаются в последние 7 дней (${n} открытых квитанций). Нажмите — откроются квитанции.` },
})[lang]?.[st] || "";

const TAGLINE = { az: "Mirvari: Kiçik kapsul, böyük qənaət", en: "Mirvari: a small capsule, big savings", ru: "Mirvari: маленькая капсула — большая экономия" };
