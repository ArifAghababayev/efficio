/* One top navigation for the whole website (no sidebar, no demo login).
   "Ümumi baxış" is the product page; its four parts (how it works, findings, safety, team) open
   from a small menu under it. All app sections follow it in the same bar. */
import { useEffect, useRef, useState } from "react";
import { Activity, Sparkles, ReceiptText, TrendingDown, Server, Filter, FileText, Database, Settings as Cog, Menu, X, Lightbulb, ChevronDown, Home } from "lucide-react";
import { useApp } from "../store.jsx";
import { LANDING } from "../content/landing.js";
import { Logo, LangSwitch, go } from "../ui.jsx";

export const NAV = [
  ["overview", Activity, ["s_pulse", "s_twin", "s_months"]],
  ["flow", Sparkles, ["s_flowmap", "s_bank", "s_ai"]],
  ["receipts", ReceiptText, ["s_open", "s_closed", "s_owners"]],
  ["optimize", TrendingDown, ["s_optsim", "s_optmeth", "s_optprev"]],
  ["idea", Lightbulb, ["s_ideaba", "s_ideapct", "s_ideahow", "s_ideacost"]],
  ["equipment", Server, ["s_groups", "s_finger", "s_sched"]],
  ["reports", FileText, ["s_files", "s_eis", "s_method"]],
  ["clean", Filter, ["s_meter", "s_self", "s_g14"]],
  ["data", Database, ["s_upload", "s_columns", "s_quality"]],
];

const HOME = { az: "Ümumi baxış", en: "Introduction", ru: "Введение" };
const ANCHORS = ["how", "findings", "safety"];

/* jump to a part of the product page, from anywhere on the site */
export function jumpTo(id) {
  const scroll = () => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  if (location.hash.replace(/^#/, "") === "/" || location.hash === "") return scroll();
  go("/");
  setTimeout(scroll, 350);
}

function MlDot() {
  const { ml } = useApp();
  if (!ml.busy && !ml.online) return null;
  return <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${ml.busy ? "animate-pulse bg-volt" : "bg-ok"}`} aria-hidden />;
}

function HomeMenu({ active, onPick, dark = false }) {
  const { lang } = useApp();
  const L = LANDING[lang];
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const close = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);
  return (
    <div ref={ref} className="relative shrink-0 whitespace-nowrap" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <div className={`flex h-9 items-center rounded-full text-[13px] transition-colors ${dark ? (active ? "bg-volt font-medium text-ink" : "text-white/75 hover:bg-white/10 hover:text-white") : active ? "bg-ink text-paper" : "text-muted hover:bg-ink/5 hover:text-ink"}`}>
        <a href="#/" onClick={onPick} className="flex h-full items-center gap-1.5 pl-3 pr-1" aria-current={active ? "page" : undefined}><Home size={14} strokeWidth={1.7} className="hidden 2xl:block" />{HOME[lang]}</a>
        <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={HOME[lang]} className="grid h-full place-items-center pl-0.5 pr-2.5"><ChevronDown size={13} className={`transition-transform ${open ? "rotate-180" : ""}`} /></button>
      </div>
      {open && (
        <div className="absolute left-0 top-full z-50 pt-2">
          <div className="fadein w-52 rounded-xl border border-line bg-surface p-1.5 text-ink shadow-[0_18px_40px_-18px_rgba(20,33,44,.45)]">
            {ANCHORS.map((id) => (
              <button key={id} onClick={() => { setOpen(false); onPick?.(); jumpTo(id); }} className="block w-full rounded-lg px-3 py-2 text-left text-[13.5px] hover:bg-ink/5">{L.nav[id]}</button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function Item({ k, I, page, label, openN, onPick, mobile }) {
  const on = page === k;
  return (
    <a href={`#/app/${k}/0`} onClick={onPick} aria-current={on ? "page" : undefined}
      className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full transition-colors duration-300 ${mobile ? "h-11 px-3 text-[15px]" : "h-9 px-2.5 text-[13px]"} ${mobile ? (on ? "bg-ink text-paper" : "text-muted hover:bg-ink/5 hover:text-ink") : on ? "bg-volt font-medium text-ink shadow-[0_6px_18px_-8px_rgba(242,183,5,.8)]" : "text-white/75 hover:bg-white/10 hover:text-white"}`}>
      <I size={mobile ? 17 : 14} strokeWidth={1.7} aria-hidden className={mobile ? "" : "hidden 2xl:block"} />
      <span>{label}</span>
      {k === "flow" && <MlDot />}
      {k === "receipts" && openN > 0 && <span className={`rounded-full px-1.5 font-mono text-[10.5px] leading-[18px] ${on ? "bg-ink text-volt" : "bg-waste text-white"}`}>{openN}</span>}
    </a>
  );
}

export default function TopNav({ page = null }) {
  const { t, R, isOpen } = useApp();
  const [menu, setMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => { const on = () => setScrolled(scrollY > 8); on(); addEventListener("scroll", on, { passive: true }); return () => removeEventListener("scroll", on); }, []);
  useEffect(() => { document.body.style.overflow = menu ? "hidden" : ""; return () => { document.body.style.overflow = ""; }; }, [menu]);
  const openN = R ? R.findings.filter(isOpen).length : 0;
  const close = () => setMenu(false);
  return (
    <>
    <header className={`sticky top-0 z-40 border-b border-white/10 text-white transition-shadow duration-500 ${scrolled || menu ? "shadow-[0_10px_30px_-18px_rgba(6,31,43,.8)]" : ""}`}
      style={{ background: "linear-gradient(90deg, #061f2b 0%, #0b3b4f 55%, #0e4a61 100%)" }}>
      <div className="mx-auto flex h-16 max-w-[1680px] items-center gap-3 px-4 sm:px-6">
        <a href="#/" className="flex shrink-0 items-center gap-2" aria-label="Efficio"><Logo light size={28} /><span className="display text-[20px] text-white">Efficio</span></a>
        <nav aria-label="Sections" className="ml-3 hidden min-w-0 flex-1 items-center gap-0.5 xl:flex">
          <HomeMenu active={!page} dark />
          <span className="mx-1 h-5 w-px shrink-0 bg-white/20" aria-hidden />
          <div className="no-scrollbar flex min-w-0 items-center gap-0.5 overflow-x-auto">
            {NAV.map(([k, I]) => <Item key={k} k={k} I={I} page={page} label={t["p_" + k]} openN={openN} />)}
          </div>
        </nav>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <a href="#/app/settings/0" aria-label={t.p_settings} title={t.p_settings} aria-current={page === "settings" ? "page" : undefined}
            className={`hidden h-9 w-9 place-items-center rounded-full sm:grid ${page === "settings" ? "bg-volt text-ink" : "text-white/75 hover:bg-white/10 hover:text-white"}`}><Cog size={16} strokeWidth={1.7} /></a>
          <LangSwitch dark className="hidden h-9 sm:inline-flex" />
          <button onClick={() => setMenu((m) => !m)} className="grid h-9 w-9 place-items-center rounded-md border border-white/25 text-white xl:hidden" aria-label="Menu" aria-expanded={menu}>{menu ? <X size={16} /> : <Menu size={16} />}</button>
        </div>
      </div>
    </header>
      {menu && (
        <div className="fadein fixed inset-x-0 bottom-0 top-16 z-40 overflow-y-auto border-t border-line bg-paper px-4 pb-8 pt-3 text-ink xl:hidden">
          <HomeMenu active={!page} onPick={close} />
          <div className="mt-2 grid gap-0.5 sm:grid-cols-2">
            {NAV.map(([k, I]) => <Item key={k} k={k} I={I} page={page} label={t["p_" + k]} openN={openN} onPick={close} mobile />)}
            <Item k="settings" I={Cog} page={page} label={t.p_settings} openN={0} onPick={close} mobile />
          </div>
          <div className="mt-5"><LangSwitch /></div>
        </div>
      )}
    </>
  );
}
