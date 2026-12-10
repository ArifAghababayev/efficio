/* "Əsas ideya tətbiq olunsaydı": an animation that goes through the waste receipts of the uploaded file
   and, where the idea has a matching solution, shows which part of the idea would have stopped it. */
import { useEffect, useRef, useState } from "react";
import { Moon, Sunrise, Wrench, Wind, Plug, Thermometer, Play, RotateCcw, ShieldCheck, CircleSlash } from "lucide-react";
import { useApp } from "../store.jsx";
import { Rv } from "./IdeaVisual.jsx";

/* receipt type → the part of the idea that stops it; "live" = stopped as it happens, "early" = caught on day 1 */
const MAP = {
  nonwork: ["night", "live"], night: ["night", "live"], evening: ["night", "live"], allday: ["night", "live"], base: ["night", "live"],
  early: ["start", "live"], ahu: ["dcv", "live"], heaters: ["nilm", "live"], clash: ["dead", "live"], hvac: ["dead", "live"], chiller: ["fusion", "early"],
};
const SOL = {
  night: { I: Moon, c: "#1f6f8b", t: { az: "Gecə/bayram rejimi — Şit Bloku xətləri kəsir, AHU dayanır", en: "Night/holiday mode — panel unit cuts lines, the AHU stops", ru: "Ночной/праздничный режим — блок отключает линии, AHU стоит" } },
  start: { I: Sunrise, c: "#c99700", t: { az: "Optimum Start — bina lazım olan dəqiqədə işə düşür", en: "Optimum Start — the building starts at the minute it is needed", ru: "Optimum Start — здание запускается в нужную минуту" } },
  dcv: { I: Wind, c: "#1e7a4f", t: { az: "AHU VFD + CO₂ — hava adam sayına görə verilir", en: "AHU VFD + CO₂ — air follows the people count", ru: "ЧРП AHU + CO₂ — воздух по числу людей" } },
  nilm: { I: Plug, c: "#b83a22", t: { az: "NILM — gizli qızdırıcı cərəyandan tanınır, xətt kəsilir", en: "NILM — a hidden heater is recognised from the current, the line is cut", ru: "NILM — скрытый обогреватель распознаётся по току, линия отключается" } },
  dead: { I: Thermometer, c: "#8a6400", t: { az: "Edge Server — isitmə ilə soyutma eyni anda işləmir (ölü zona)", en: "Edge Server — heating and cooling never run together (dead band)", ru: "Edge-сервер — отопление и охлаждение не работают одновременно (мёртвая зона)" } },
  fusion: { I: Wrench, c: "#1f6f8b", t: { az: "Sensor Fusion — səmərəlilik düşüşü 1-ci gün tutulur, iş tapşırığı gedir", en: "Sensor fusion — the efficiency drop is caught on day 1, a work order goes out", ru: "Sensor Fusion — падение эффективности ловится в 1-й день, уходит наряд" } },
};
const TX = {
  az: { h: "Əsas ideya tətbiq olunsaydı: hansı israf qəbzlərinin qarşısı alınardı?", s: "Yüklədiyiniz fayldakı hər qəbz ideyanın həll yolları ilə tutuşdurulur. Uyğun həll varsa, qəbz möhürlənir.", play: "Oynat", again: "Yenidən", stamp: "Qarşısı alınardı", early: "1-ci gün tutulardı", none: "Uyğun həll tapılmadı", total: "Qarşısı alınan", of: "qəbzdən", live: "anında dayanır", earlyNote: "1-ci gündən sonrakı hissə", share: "Bütün israfın payı", count: "Möhürlənən qəbzlər" },
  en: { h: "Had the main idea been in place: which waste receipts would have been prevented?", s: "Every receipt in your file is matched against the idea's solutions. Where there is a match, the receipt is stamped.", play: "Play", again: "Replay", stamp: "Would be prevented", early: "Caught on day 1", none: "No matching solution", total: "Prevented", of: "of receipts", live: "stopped at once", earlyNote: "the part after day 1", share: "Share of all waste", count: "Stamped receipts" },
  ru: { h: "Если бы основная идея была внедрена: какие квитанции потерь удалось бы предотвратить?", s: "Каждая квитанция вашего файла сопоставляется с решениями идеи. Если есть совпадение — квитанция получает штамп.", play: "Запустить", again: "Повторить", stamp: "Предотвращено", early: "Поймано в 1-й день", none: "Подходящего решения нет", total: "Предотвращено", of: "квитанций", live: "прекращается сразу", earlyNote: "часть после 1-го дня", share: "Доля всех потерь", count: "Квитанции со штампом" },
};

export default function IdeaPrevent({ R, f, lang, tariff }) {
  const { t } = useApp();
  const T = TX[lang] || TX.az;
  const F = (R.findings || []).slice().sort((a, b) => b.excess - a.excess);
  const items = F.map((x) => {
    const m = MAP[x.type];
    const saved = !m ? 0 : m[1] === "live" ? x.excess : (x.avoidable ?? x.excess);
    return { f: x, sol: m && SOL[m[0]], mode: m && m[1], saved };
  });
  const [step, setStep] = useState(-1);          // how many receipts have been checked
  const [run, setRun] = useState(0);
  const ref = useRef(null), started = useRef(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting && !started.current) { started.current = true; setRun((r) => r + 1); } }, { threshold: 0.25 });
    io.observe(el); return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!run) return;
    setStep(-1);
    let i = -1;
    const id = setInterval(() => { i += 1; setStep(i); if (i >= items.length - 1) clearInterval(id); }, 650);
    return () => clearInterval(id);
  }, [run, items.length]);
  const done = items.slice(0, step + 1);
  const saved = done.reduce((a, x) => a + x.saved, 0), total = items.reduce((a, x) => a + x.f.excess, 0);
  const nOk = done.filter((x) => x.sol).length;
  return (
    <section ref={ref} className="rounded-[22px] border border-line bg-surface p-6 sm:p-8">
      <Rv className="flex flex-wrap items-end gap-4">
        <div className="min-w-0 flex-1"><h3 className="display text-[clamp(24px,2.6vw,32px)] leading-tight">{T.h}</h3><p className="mt-1 max-w-3xl text-[13.5px] text-muted">{T.s}</p></div>
        <button onClick={() => setRun((r) => r + 1)} className="inline-flex h-10 items-center gap-2 rounded-xl bg-petrol px-4 text-[13.5px] font-medium text-white hover:bg-ink">{run ? <RotateCcw size={15} /> : <Play size={15} />}{run ? T.again : T.play}</button>
      </Rv>
      {/* running total */}
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl bg-ok/10 p-4"><div className="text-[11px] font-semibold uppercase tracking-wide text-ok">{T.total}</div><div className="display mt-1 text-[30px] leading-none text-ok">{f.nf(saved * tariff)} <small className="text-[13px]">AZN</small></div><div className="mt-1 font-mono text-[12px] text-muted">{f.nf(saved)} {f.u.kwh}</div></div>
        <div className="rounded-2xl bg-paper p-4"><div className="text-[11px] font-semibold uppercase tracking-wide text-muted">{T.count}</div><div className="display mt-1 text-[30px] leading-none">{nOk} <small className="text-[13px] text-muted">/ {items.length} {T.of}</small></div></div>
        <div className="rounded-2xl bg-paper p-4"><div className="text-[11px] font-semibold uppercase tracking-wide text-muted">{T.share}</div><div className="display mt-1 text-[30px] leading-none">{f.pct(total ? saved / total : 0, 0)}</div><div className="mt-2 h-2 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-ok transition-[width] duration-500" style={{ width: `${total ? (saved / total) * 100 : 0}%` }} /></div></div>
      </div>
      <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {items.map((x, i) => {
          const on = i <= step, S = x.sol;
          return (
            <div key={x.f.id} className={`relative overflow-hidden rounded-2xl border p-4 transition-all duration-500 ${on ? (S ? "border-ok/40 bg-ok/[0.04]" : "border-line bg-paper/40") : "border-line bg-surface"} ${i === step ? "scale-[1.02] shadow-[0_16px_40px_-22px_rgba(11,59,79,.6)]" : ""}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-mono text-[11.5px] text-muted">{x.f.id}</div>
                  <div className="text-[14px] font-semibold leading-snug">{(t.T[x.f.type] && t.T[x.f.type].t) || x.f.type}</div>
                </div>
                <div className={`shrink-0 text-right font-mono text-[13px] ${on && S ? "text-muted line-through decoration-waste decoration-2" : ""}`}>{f.nf(x.f.excess * tariff)} AZN</div>
              </div>
              <div className={`mt-3 flex items-center gap-2 rounded-xl px-3 py-2 text-[12.5px] transition-all duration-500 ${on ? "translate-x-0 opacity-100" : "-translate-x-4 opacity-0"}`} style={{ background: S ? `${S.c}14` : "rgba(86,99,110,.08)", color: S ? S.c : "#56636e" }}>
                {S ? <S.I size={15} className="shrink-0" /> : <CircleSlash size={15} className="shrink-0" />}
                <span className="leading-snug">{S ? (S.t[lang] || S.t.az) : T.none}</span>
              </div>
              {on && S && (
                <div className="ix-stamp pointer-events-none absolute bottom-3 right-3 flex items-center gap-1 rounded-md border-2 border-ok px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-ok">
                  <ShieldCheck size={12} />{x.mode === "early" ? T.early : T.stamp}
                </div>
              )}
              {on && S && <div className="mt-2 pr-40 font-mono text-[11.5px] text-ok">−{f.nf(x.saved)} {f.u.kwh} · {x.mode === "early" ? T.earlyNote : T.live}</div>}
            </div>
          );
        })}
      </div>
    </section>
  );
}
