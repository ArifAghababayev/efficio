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
  ["flow", Sparkles, ["s_flowmap", "s_bank"]],
  ["receipts", ReceiptText, ["s_open", "s_closed", "s_owners"]],
  ["optimize", TrendingDown, ["s_optsim", "s_optmeth", "s_optprev"]],
  ["idea", Lightbulb, ["s_ideaba", "s_ideapct", "s_ideahow", "s_ideacost", "s_ideazones"]],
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

function HomeMenu({ active, onPick }) {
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
      <div className={`relative flex h-10 items-center rounded-xl text-[13px] transition-[background,color] duration-300 ${active ? "font-semibold text-ink after:absolute after:inset-x-3 after:-bottom-[3px] after:h-[3px] after:rounded-full after:bg-volt" : "text-muted"} hover:bg-petrol hover:text-white`}>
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
  /* transparent by default; the colour shows on hover. Long labels (e.g. Russian) wrap to two lines
     like "wrap text" in Excel instead of making the bar scroll. */
  const cls = mobile
    ? `h-11 px-3 text-[15px] ${on ? "bg-ink text-paper" : "text-muted hover:bg-petrol hover:text-white"}`
    : `min-h-10 px-2.5 py-1 text-[13px] ${on ? "font-semibold text-ink after:absolute after:inset-x-2.5 after:-bottom-[3px] after:h-[3px] after:rounded-full after:bg-volt" : "text-muted"} hover:bg-petrol hover:text-white hover:shadow-[0_8px_20px_-10px_rgba(11,59,79,.7)]`;
  return (
    <a href={`#/app/${k}/0`} onClick={onPick} aria-current={on ? "page" : undefined}
      className={`relative flex shrink items-center gap-1.5 rounded-xl transition-[background,color,box-shadow] duration-300 ${cls}`}>
      <I size={mobile ? 17 : 14} strokeWidth={1.7} aria-hidden className={mobile ? "shrink-0" : "hidden shrink-0 2xl:block"} />
      <span className={mobile ? "" : "max-w-[8.5rem] text-center leading-[1.15] [text-wrap:balance]"}>{label}</span>
      {k === "receipts" && openN > 0 && <span className="shrink-0 rounded-full bg-waste px-1.5 font-mono text-[10.5px] leading-[18px] text-white">{openN}</span>}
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
    <header className={`sticky top-0 z-40 border-b transition-[background,border-color] duration-500 ${scrolled || menu ? "border-line bg-paper/80 backdrop-blur-md" : "border-transparent bg-transparent"}`}>
      <div className="mx-auto flex h-16 max-w-[1680px] items-center gap-3 px-4 sm:px-6">
        <a href="#/" className="flex shrink-0 items-center gap-2" aria-label="Efficio"><Logo size={28} /><span className="display text-[20px]">Efficio</span></a>
        <nav aria-label="Sections" className="ml-3 hidden min-w-0 flex-1 items-center gap-0.5 xl:flex">
          <HomeMenu active={!page} />
          <span className="mx-1 h-5 w-px shrink-0 bg-line" aria-hidden />
          <div className="flex min-w-0 items-center gap-0.5">
            {NAV.map(([k, I]) => <Item key={k} k={k} I={I} page={page} label={t["p_" + k]} openN={openN} />)}
          </div>
        </nav>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <a href="#/app/settings/0" aria-label={t.p_settings} title={t.p_settings} aria-current={page === "settings" ? "page" : undefined}
            className={`hidden h-9 w-9 place-items-center rounded-full transition-colors sm:grid ${page === "settings" ? "bg-ink/5 text-ink" : "text-muted"} hover:bg-petrol hover:text-white`}><Cog size={16} strokeWidth={1.7} /></a>
          <LangSwitch className="hidden h-9 sm:inline-flex" />
          <button onClick={() => setMenu((m) => !m)} className="grid h-9 w-9 place-items-center rounded-md border border-line xl:hidden" aria-label="Menu" aria-expanded={menu}>{menu ? <X size={16} /> : <Menu size={16} />}</button>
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
