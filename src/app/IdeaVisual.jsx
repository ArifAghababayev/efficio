/* Visual layer of "Əsas ideya": hero with a living building, the system diagram, the working day
   as a step flow, and the measures as a bento grid. Numbers come from computeIdea(). */
import { useEffect, useRef, useState } from "react";
import { Wind, Droplets, ThermometerSnowflake, Recycle, Lightbulb, LampCeiling, Thermometer, Moon, ChevronsUp, Cpu, Server, MonitorDot, Radar, ArrowRight, X, Wrench, Plug } from "lucide-react";
import { CountUp } from "../ui.jsx";
import { calcSteps, chainSteps } from "./ideaCalc.js";
import "./idea.css";

/* ── helpers ── */
export function Rv({ as: Tag = "div", d = 0, className = "", style, children, ...rest }) {
  const ref = useRef(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect(); } }, { rootMargin: "0px 0px -6% 0px", threshold: 0.06 });
    io.observe(el); return () => io.disconnect();
  }, []);
  return <Tag ref={ref} className={`ix-rv ${on ? "in" : ""} ${className}`} style={{ "--d": `${d}ms`, ...style }} {...rest}>{children}</Tag>;
}

function useTilt(max = 6) {
  const ref = useRef(null);
  const onMove = (e) => {
    const el = ref.current; if (!el || matchMedia("(hover: none)").matches) return;
    const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    el.style.setProperty("--rx", `${(0.5 - y) * max}deg`); el.style.setProperty("--ry", `${(x - 0.5) * max}deg`);
    el.style.setProperty("--mx", `${x * 100}%`); el.style.setProperty("--my", `${y * 100}%`);
  };
  const onLeave = () => { const el = ref.current; if (!el) return; el.style.setProperty("--rx", "0deg"); el.style.setProperty("--ry", "0deg"); };
  return { ref, onMouseMove: onMove, onMouseLeave: onLeave };
}

const pick = (o, lang) => o[lang] || o.az;

/* ════════════ 1 · HERO: before ↔ after with a living building ════════════ */
const HERO = {
  az: { k: "Əsas ideya · bu binanın datası ilə", h: ["Mirvari:", "Kiçik kapsul,", "böyük qənaət."], s: "Tavanda Ağıllı Otaq Kapsulu adamı və havanı görür, şitdəki Ağıllı Şit Bloku elektriki ölçüb kəsir, Lokal Edge Server qərar verir.", b: "Əvvəl", a: "Sonra", use: "İllik istehlak", cost: "İllik xərc", save: "Xalis qənaət", all: "Elektrik + qaz", tip: "Açarı çevirin: bina necə dəyişir", cap: "Kapsul", panel: "Şit Bloku", edge: "Edge Server", lit: "yanan pəncərə", fan: "AHU fanı" },
  en: { k: "Main idea · on this building's data", h: ["Mirvari:", "a small capsule,", "big savings."], s: "On the ceiling the Smart Room Capsule sees people and air, in the panel the Smart Panel Unit measures and cuts power, and the Local Edge Server decides.", b: "Before", a: "After", use: "Annual use", cost: "Annual cost", save: "Net saving", all: "Electricity + gas", tip: "Flip the switch: watch the building change", cap: "Capsule", panel: "Panel Unit", edge: "Edge Server", lit: "lit windows", fan: "AHU fan" },
  ru: { k: "Основная идея · на данных этого здания", h: ["Mirvari:", "маленькая капсула —", "большая экономия."], s: "На потолке Умная капсула видит людей и воздух, в щите Умный блок измеряет и отключает питание, Локальный Edge-сервер принимает решения.", b: "До", a: "После", use: "Годовое потребление", cost: "Годовые затраты", save: "Чистая экономия", all: "Электричество + газ", tip: "Переключите: смотрите, как меняется здание", cap: "Капсула", panel: "Блок в щите", edge: "Edge-сервер", lit: "горящих окон", fan: "вентилятор AHU" },
};

export const ZONE_COL = { server: "#9fd8e8", hall: "#c4a7ff", office: "#ffb86b", corridor: "#7fe0b1", sanitary: "#7fe0b1" };
/* windows taken by the user's zones: each zone gets 1–6 windows (by room count), filled from the top floor down */
function zoneWindows(zones) {
  const m = new Map(); let i = 0;
  for (const { z, d } of zones || []) { const n = Math.max(1, Math.min(6, d.count)); for (let k = 0; k < n && i < 70; k++) m.set(i++, { z, d }); }
  return m;
}
function Building({ after, litShareBefore, litShareAfter, zones }) {
  const floors = 10, cols = 7;
  const rnd = (i) => ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1;
  const share = after ? litShareAfter : litShareBefore;
  const ZW = zoneWindows(zones);
  return (
    <svg viewBox="0 0 300 330" className="h-full w-full" role="img" aria-label="building">
      <defs>
        <linearGradient id="ixB" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#1a5d77" /><stop offset="1" stopColor="#0b3044" /></linearGradient>
        <linearGradient id="ixG" x1="0" x2="1"><stop offset="0" stopColor="rgba(255,255,255,.18)" /><stop offset="1" stopColor="rgba(255,255,255,0)" /></linearGradient>
        <filter id="ixGlow"><feGaussianBlur stdDeviation="2.2" /></filter>
      </defs>
      {/* ground glow */}
      <ellipse cx="150" cy="318" rx="130" ry="10" fill={after ? "rgba(47,191,122,.35)" : "rgba(228,87,46,.35)"} style={{ transition: "fill .9s" }} />
      {/* roof units */}
      <rect x="70" y="22" width="56" height="22" rx="4" fill="#0e3e53" stroke="rgba(255,255,255,.25)" />
      <g className="ix-fan" style={{ "--spd": after ? "3.2s" : ".7s" }}>
        <circle cx="98" cy="33" r="8" fill="none" stroke="#9fd8e8" strokeWidth="1.5" />
        <path d="M98 33 L98 26 M98 33 L104 36 M98 33 L92 36" stroke="#9fd8e8" strokeWidth="2.2" strokeLinecap="round" />
      </g>
      <rect x="180" y="28" width="40" height="16" rx="3" fill="#0e3e53" stroke="rgba(255,255,255,.25)" />
      <circle cx="200" cy="36" r="3" fill={after ? "#2fbf7a" : "#e4572e"} className="ix-pulse" />
      {/* body */}
      <rect x="40" y="44" width="220" height="272" rx="6" fill="url(#ixB)" stroke="rgba(255,255,255,.22)" />
      <rect x="40" y="44" width="110" height="272" rx="6" fill="url(#ixG)" />
      {Array.from({ length: floors }).map((_, f) =>
        Array.from({ length: cols }).map((__, c) => {
          const i = f * cols + c, zw = ZW.get(i);
          if (zw) {
            /* a zone window: before = lit like the rest; after = what the zone's own rules do */
            const t = zw.z.type, col = ZONE_COL[t] || "#f7d873";
            const onZ = !after || t === "server" || (t === "office" && zw.z.sched !== "std");
            return <rect key={i} className="ix-win" x={54 + c * 29} y={56 + f * 25} width="20" height="14" rx="2" stroke={col} strokeWidth="1.6"
              fill={onZ ? (after ? col : "#f7d873") : "rgba(255,255,255,.08)"} style={{ filter: onZ ? `drop-shadow(0 0 4px ${after ? col : "rgba(247,216,115,.8)"})` : "none" }}><title>{zw.z.name}</title></rect>;
          }
          const on = rnd(i + 1) < share;
          return <rect key={i} className="ix-win" x={54 + c * 29} y={56 + f * 25} width="20" height="14" rx="2"
            fill={on ? "#f7d873" : "rgba(255,255,255,.08)"} style={{ filter: on ? "drop-shadow(0 0 4px rgba(247,216,115,.8))" : "none" }} />;
        }))}
      {/* entrance */}
      <rect x="132" y="292" width="36" height="24" rx="2" fill="rgba(255,255,255,.12)" />
    </svg>
  );
}

const HZ = {
  az: { h: "Otaqlar və zonalar", none: "Zona əlavə edin — burada və binada görünəcək", n: (k) => `${k} zona`, d: "fərq", edit: "dəyiş", b: "Əvvəl: zonalar binanın qalanı kimi işləyir", a: "Sonra: hər zona öz qaydası ilə" },
  en: { h: "Rooms and zones", none: "Add a zone — it will show here and in the building", n: (k) => `${k} zones`, d: "difference", edit: "edit", b: "Before: zones run like the rest of the building", a: "After: each zone follows its own rule" },
  ru: { h: "Комнаты и зоны", none: "Добавьте зону — она появится здесь и в здании", n: (k) => `${k} зон`, d: "разница", edit: "изменить", b: "До: зоны работают как всё здание", a: "После: каждая зона по своему правилу" },
};
function HeroZones({ I, f, lang, after }) {
  const T = HZ[lang] || HZ.az, Z = I.zones || { list: [], delta: 0, over: 1 }, tar = I.tariff;
  const sg = (v) => (v > 0 ? "+" : "") + f.nf(v);
  return (
    <a href="#/app/idea/4" className="mt-3 block rounded-2xl border border-white/15 bg-white/[.06] p-3.5 text-white/80 transition-colors hover:bg-white/10">
      <div className="flex flex-wrap items-baseline justify-between gap-2 text-[11px] uppercase tracking-[.12em] text-white/55">
        <span>{T.h} · {f.nf(I.before.rooms)} {lang === "en" ? "rooms" : lang === "ru" ? "комн." : "otaq"} · {f.nf(I.before.area)} m²</span>
        {Z.list.length > 0 && <span className={`font-mono normal-case tracking-normal text-[12px] ${Z.delta < 0 ? "text-[#ff9b85]" : "text-[#7fe0b1]"}`}>{T.n(Z.list.length)} · {T.d} {sg(Z.delta)} {f.u.kwh} · {sg(Z.delta * tar)} AZN</span>}
      </div>
      {Z.list.length ? (
        <>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {Z.list.map(({ z, d }) => (
              <span key={z.id} className="inline-flex items-center gap-1.5 rounded-full bg-black/25 px-2.5 py-1 text-[12px]">
                <span className="h-2.5 w-2.5 rounded-sm" style={{ background: ZONE_COL[z.type] }} />{z.name}{d.count > 1 ? ` ×${d.count}` : ""}
                <span className={`font-mono ${d.delta * Z.over < 0 ? "text-[#ff9b85]" : "text-[#7fe0b1]"}`}>{sg(d.delta * Z.over * tar)}</span>
              </span>
            ))}
          </div>
          <div className="mt-1.5 text-[11.5px] text-white/50">{after ? T.a : T.b}</div>
        </>
      ) : <div className="mt-1 text-[12.5px] text-white/60">{T.none} →</div>}
    </a>
  );
}

export function Hero({ I, f, lang }) {
  const T = pick(HERO, lang), A = I.after, B = I.before;
  const [after, setAfter] = useState(false);
  const user = useRef(false);
  /* gentle auto-demo until the user touches the switch */
  useEffect(() => { const id = setInterval(() => { if (!user.current) setAfter((v) => !v); }, 4200); return () => clearInterval(id); }, []);
  const flip = (v) => { user.current = true; setAfter(v); };
  const total = after ? A.total : B.total;
  const occShare = Math.max(0.25, 1 - (I.measures.find((m) => m.id === "corr")?.extra?.emptyPct ?? 0.5));
  const litB = 0.86, litA = Math.min(0.75, occShare * 0.8);
  return (
    <section className="ix-hero p-6 sm:p-10">
      <div className="ix-blob b1" /><div className="ix-blob b2" /><div className="ix-blob b3" /><div className="ix-grid-bg" />
      <div className="grid items-center gap-8 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <Rv className="kicker !text-white/60">{T.k}</Rv>
          <h2 className="display mt-4 text-[clamp(32px,4.4vw,58px)] leading-[1.02]">
            {T.h.map((l, i) => <Rv as="span" key={i} d={120 + i * 120} className={`block ${i === 1 ? "text-[#7fe0b1]" : ""}`}>{l}</Rv>)}
          </h2>
          <Rv d={480} as="p" className="mt-5 max-w-xl text-[15px] leading-relaxed text-white/75">{T.s}</Rv>
          <Rv d={600} className="mt-7 flex flex-wrap items-center gap-4">
            <div className="ix-switch" data-after={after ? 1 : 0} role="group" aria-label={T.tip}>
              <span className="knob" aria-hidden />
              <button aria-pressed={!after} onClick={() => flip(false)}>{T.b}</button>
              <button aria-pressed={after} onClick={() => flip(true)}>{T.a}</button>
            </div>
            <span className="text-[12.5px] text-white/55">{T.tip}</span>
          </Rv>
          <Rv d={720} className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {[
              [T.use, f.nf(total), f.u.kwh],
              [T.cost, f.nf(total * I.tariff), "AZN"],
              [T.save, f.nf(A.netAzn), "AZN/" + (lang === "ru" ? "год" : lang === "en" ? "yr" : "il"), true],
            ].map(([k, v, u, g], i) => (
              <div key={i} className="ix-glass p-3.5">
                <div className="text-[10.5px] uppercase tracking-[.12em] text-white/55">{k}</div>
                <div className={`display mt-1.5 text-[22px] leading-none ${g ? "text-[#7fe0b1]" : ""}`} style={{ transition: "color .6s" }}>{v}</div>
                <div className="mt-1 font-mono text-[10.5px] text-white/50">{u}</div>
              </div>
            ))}
          </Rv>
          <HeroZones I={I} f={f} lang={lang} after={after} />
        </div>
        <Rv d={300} className="mx-auto w-full max-w-[420px]">
          <div className="relative aspect-[300/330] w-full">
            <Building after={after} litShareBefore={litB} litShareAfter={litA} zones={I.zones && I.zones.list} />
            <div className="ix-float ix-glass absolute -left-2 top-[18%] flex items-center gap-2 px-3 py-2 text-[12px] sm:-left-8"><Radar size={15} className="text-[#7fe0b1]" />{T.cap}</div>
            <div className="ix-float f2 ix-glass absolute -right-2 top-[42%] flex items-center gap-2 px-3 py-2 text-[12px] sm:-right-6"><Cpu size={15} className="text-[#f7d873]" />{T.panel}</div>
            <div className="ix-float f3 ix-glass absolute bottom-[22%] -left-2 flex items-center gap-2 px-3 py-2 text-[12px] sm:-left-10"><Server size={15} className="text-[#9fd8e8]" />{T.edge}</div>
          </div>
          {/* the meter sits under the building, never over the lit windows */}
          <div className="mt-4 rounded-2xl border border-white/15 bg-[#04161f]/85 p-3.5">
            <div className="flex items-baseline justify-between gap-3 font-mono text-[11px] text-white/70"><span>{after ? T.a : T.b} · {f.u.kwh}/{lang === "ru" ? "год" : lang === "en" ? "yr" : "il"}</span><span className="text-[14px] font-semibold text-white">{f.nf(total)}</span></div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10"><div className="ix-meter h-full rounded-full" style={{ width: `${(total / B.total) * 100}%`, background: after ? "var(--ix-ok)" : "var(--ix-waste)" }} /></div>
            <div className="mt-2 flex justify-between font-mono text-[11px] text-white/70"><span>{Math.round((after ? litA : litB) * 100)}% {T.lit}</span><span>{T.fan}: {after ? "VFD ↓" : "100%"}</span></div>
          </div>
        </Rv>
      </div>
    </section>
  );
}

/* ════════════ 2 · HOW IT WORKS: interactive system diagram ════════════ */
const NODES = {
  cap: { x: 90, y: 70, I: Radar, c: "#2fbf7a",
    t: { az: "Ağıllı Otaq Kapsulu", en: "Smart Room Capsule", ru: "Умная капсула комнаты" },
    w: { az: "Tavanda · göz və burun", en: "On the ceiling · eyes and nose", ru: "На потолке · глаза и нос" },
    d: { az: ["PIR + mmWave: mövcudluğu və tərpənmədən oturanın nəfəsini görür (sıxlıq CO₂ trendindən təxmin olunur, dəqiq say yalnız Kapsul-Pro 3D ToF-da)", "CO₂, temperatur/rütubət (termal kəsiklə), Lux", "ESP32-C6 · tavandakı daimi (açarsız) faza xəttindən və ya PoE / daxili mikro-batareya ilə qidalanır — işıq sönəndə kapsul sönmür; lisenziyalı elektrikçi quraşdırır", "Divar deşilmir · 4 tip: Standart, Lite, Mini, Pro (3D ToF) + hündür zallar üçün Divar Peyki"],
      en: ["PIR + mmWave: sees presence and the breathing of someone sitting still (density is estimated from the CO₂ trend; an exact count only in the Capsule-Pro 3D ToF)", "CO₂, temperature/humidity (thermally isolated), lux", "ESP32-C6 · powered from the ceiling's permanent (unswitched) live line or by PoE / a built-in micro-battery — the capsule stays on when the light is off; installed by a licensed electrician", "No wall drilling · 4 types: Standard, Lite, Mini, Pro (3D ToF) + a Wall Satellite for tall halls"],
      ru: ["PIR + mmWave: видит присутствие и дыхание неподвижно сидящего (плотность оценивается по тренду CO₂, точный счёт — только в Капсуле-Pro 3D ToF)", "CO₂, температура/влажность (с термоотсечкой), освещённость", "ESP32-C6 · питание от постоянной (не через выключатель) фазы на потолке или PoE / встроенной микробатареи — при выключенном свете капсула работает; монтирует лицензированный электрик", "Без сверления стен · 4 типа: Standard, Lite, Mini, Pro (3D ToF) + настенный «Спутник» для высоких залов"] } },
  panel: { x: 90, y: 230, I: Cpu, c: "#f2b705",
    t: { az: "Ağıllı Şit Bloku", en: "Smart Panel Unit", ru: "Умный блок в щите" },
    w: { az: "Elektrik şitində · ölçən və kəsən əl", en: "In the electrical panel · the hand that measures and cuts", ru: "В электрощите · рука, которая измеряет и отключает" },
    d: { az: ["CT sıxacı: naqili kəsmədən cərəyan, güc, cosφ, THD", "ADE7953 + ESP32 / Modbus → Edge Server", "16–40 A rele/kontaktor xətti fiziki açıb-bağlayır", "Texniki şitlərdə VFD/Modbus: AHU fanı, nasos, eskalator sürəti"],
      en: ["CT clamp: current, power, cosφ, THD without cutting the wire", "ADE7953 + ESP32 / Modbus → Edge Server", "16–40 A relay/contactor physically switches the line", "In plant panels VFD/Modbus: AHU fan, pump and escalator speed"],
      ru: ["Токовые клещи CT: ток, мощность, cosφ, THD без разрыва провода", "ADE7953 + ESP32 / Modbus → Edge-сервер", "Реле/контактор 16–40 А физически коммутирует линию", "В технических щитах ЧРП/Modbus: скорость вентилятора AHU, насосов, эскалатора"] } },
  edge: { x: 330, y: 150, I: Server, c: "#9fd8e8",
    t: { az: "Lokal Edge Server", en: "Local Edge Server", ru: "Локальный Edge-сервер" },
    w: { az: "Server otağında · beyin", en: "In the server room · the brain", ru: "В серверной · мозг" },
    d: { az: ["Kapsul (MQTT) + Şit Bloku (Modbus) + çöl hava stansiyası birləşir", "Sensor Fusion: açıq pəncərə, gizli qızdırıcı, nasazlıq sensorsuz tapılır", "BMS varsa: BACnet/Modbus üstündə ağıllı prioritet", "BMS yoxdursa: müstəqil Mini-BMS"],
      en: ["Capsule (MQTT) + Panel Unit (Modbus) + outdoor weather station combined", "Sensor fusion: open windows, hidden heaters and faults found with no extra sensors", "With a BMS: a smart priority layer over BACnet/Modbus", "Without a BMS: a standalone mini-BMS"],
      ru: ["Капсула (MQTT) + блок в щите (Modbus) + метеостанция", "Sensor Fusion: открытые окна, скрытые обогреватели и неисправности — без лишних датчиков", "Есть BMS: умный приоритет поверх BACnet/Modbus", "Нет BMS: автономная мини-BMS"] } },
  dash: { x: 550, y: 150, I: MonitorDot, c: "#e4572e",
    t: { az: "Energy Dashboard", en: "Energy Dashboard", ru: "Energy Dashboard" },
    w: { az: "Növbətçi otağında · monitor", en: "In the duty room · the monitor", ru: "В дежурке · монитор" },
    d: { az: ["Canlı vəziyyət WebSocket ilə", "Xəbərdarlıqlar işçinin telefonuna yox, növbətçi ekranına", "Hər gün 19:00: brüt qənaət − sistemin öz sərfi = xalis qənaət"],
      en: ["Live state over WebSocket", "Alerts go to the duty screen, not to staff phones", "Every day at 19:00: gross saving − own use = net saving"],
      ru: ["Живое состояние по WebSocket", "Оповещения на экран дежурного, а не на телефоны сотрудников", "Каждый день в 19:00: валовая экономия − собственное потребление = чистая"] } },
};
const LINKS = [["cap", "edge", "M130 70 C 230 70, 230 150, 290 150"], ["panel", "edge", "M130 230 C 230 230, 230 150, 290 150"], ["edge", "dash", "M370 150 L 510 150"], ["edge", "panel", "M290 165 C 220 190, 200 230, 130 236", true]];
const HOW = { az: ["Necə işləyir", "Qovşağa toxunun — hər hissənin nə etdiyini görün.", "Sensor Fusion", "Otaqdakı insan/iqlim məlumatı + şitdəki elektrik dalğası bir yerdə: pəncərəyə sensor vurmadan açıq pəncərə, rozetkaya əlavə cihaz taxmadan gizli qızdırıcı tapılır."],
  en: ["How it works", "Tap a node to see what each part does.", "Sensor fusion", "People/climate data from the room + the electrical waveform from the panel in one place: an open window is found with no window sensor, a hidden heater with no extra device in the socket."],
  ru: ["Как это работает", "Нажмите на узел, чтобы увидеть, что делает каждая часть.", "Sensor Fusion", "Данные о людях/климате из комнаты + форма тока из щита вместе: открытое окно — без датчика на окне, скрытый обогреватель — без дополнительного устройства в розетке."] };

export function HowItWorks({ lang }) {
  const T = pick(HOW, lang);
  const [sel, setSel] = useState("edge");
  const user = useRef(false);
  useEffect(() => { const keys = Object.keys(NODES); const id = setInterval(() => { if (!user.current) setSel((s) => keys[(keys.indexOf(s) + 1) % keys.length]); }, 4500); return () => clearInterval(id); }, []);
  const choose = (k) => { user.current = true; setSel(k); };
  const N = NODES[sel];
  return (
    <section className="ix-mesh p-6 sm:p-9">
      <Rv className="flex flex-wrap items-end gap-3"><h3 className="display text-[clamp(26px,3vw,38px)] leading-tight">{T[0]}</h3><p className="pb-1.5 text-[13.5px] text-muted">{T[1]}</p></Rv>
      <div className="mt-6 grid items-center gap-6 lg:grid-cols-[1.35fr_1fr]">
        <Rv d={120} className="ix-glass-l overflow-hidden p-2 sm:p-4">
          <svg viewBox="0 0 640 300" className="w-full" role="group" aria-label={T[0]}>
            {LINKS.map(([a, b, d, back], i) => (
              <g key={i}>
                <path d={d} fill="none" stroke="#c9d4da" strokeWidth="2" />
                <path d={d} fill="none" stroke={back ? NODES.edge.c : NODES[a].c} strokeWidth="2.4" className={`ix-flow ${back ? "slow" : ""}`} opacity={sel === a || sel === b ? 1 : 0.45} />
                {[0, 1].map((k) => <circle key={k} r="4" fill={back ? "#0b3b4f" : NODES[a].c} className="ix-packet" style={{ offsetPath: `path("${d}")`, "--dl": `${-k * 1.3 - i * 0.4}s`, "--t": back ? "3.4s" : "2.6s" }} />)}
              </g>
            ))}
            {Object.entries(NODES).map(([k, n]) => {
              const Ic = n.I, on = sel === k;
              return (
                <g key={k} className="ix-node" data-on={on ? 1 : 0} tabIndex={0} role="button" aria-pressed={on} aria-label={pick(n.t, lang)}
                  onClick={() => choose(k)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), choose(k))}>
                  <circle className="ring" cx={n.x} cy={n.y} r="42" fill="none" stroke={n.c} />
                  <circle cx={n.x} cy={n.y} r="38" fill={on ? "#0b3b4f" : "#fff"} stroke={n.c} strokeWidth="2.5" style={{ transition: "fill .4s" }} />
                  <foreignObject x={n.x - 14} y={n.y - 14} width="28" height="28"><Ic size={28} color={on ? "#fff" : "#0b3b4f"} strokeWidth={1.6} /></foreignObject>
                  <text x={n.x} y={n.y + 60} textAnchor="middle" fontSize="13" fontWeight="600" fill="#14212c">{pick(n.t, lang)}</text>
                </g>
              );
            })}
          </svg>
        </Rv>
        <div key={sel} className="ix-fade ix-glass-l p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-xl text-white" style={{ background: N.c === "#9fd8e8" ? "#145a73" : N.c }}><N.I size={21} /></span>
            <div><div className="text-[17px] font-semibold leading-tight">{pick(N.t, lang)}</div><div className="text-[12.5px] text-muted">{pick(N.w, lang)}</div></div>
          </div>
          <ul className="mt-4 space-y-2.5">
            {pick(N.d, lang).map((x, i) => <li key={i} className="ix-fade flex gap-2.5 text-[13.5px] leading-snug" style={{ animationDelay: `${i * 70}ms`, animationFillMode: "both" }}><ArrowRight size={14} className="mt-0.5 shrink-0" style={{ color: N.c === "#9fd8e8" ? "#145a73" : N.c }} />{x}</li>)}
          </ul>
          <div className="mt-5 rounded-xl border border-dashed border-petrol/30 p-3 text-[12.5px] leading-relaxed text-muted"><b className="text-ink">{T[2]}: </b>{T[3]}</div>
        </div>
      </div>
    </section>
  );
}

/* ════════════ 4 · MEASURES: bento grid ════════════ */
const ICON = { ahu: Wind, pumps: Droplets, free: ThermometerSnowflake, recup: Recycle, rooms: Lightbulb, corr: LampCeiling, setback: Thermometer, waste: Moon, wastework: Wrench, plugs: Plug, escal: ChevronsUp };
const TINT = { measured: ["#1e7a4f", "rgba(47,191,122,.14)"], model: ["#0b3b4f", "rgba(31,138,168,.13)"], assumption: ["#8a6400", "rgba(242,183,5,.18)"], nodata: ["#56636e", "rgba(86,99,110,.10)"] };

function BentoCard({ m, x, f, t, span, onOpen, d }) {
  const tilt = useTilt(5), Ic = ICON[m.id] || Lightbulb, [c, bg] = TINT[m.basis], gas = m.fuel === "gas", big = span.includes("row-span-2");
  return (
    <Rv d={d} className={span}>
      <button {...tilt} onClick={onOpen} className={`ix-tilt group flex h-full w-full flex-col rounded-[20px] border border-line bg-surface p-5 text-left ${m.basis === "nodata" ? "opacity-75" : ""}`}>
        <span className="ix-sheen" />
        <div className="flex items-start justify-between gap-3">
          <span className="ix-icon grid h-12 w-12 place-items-center rounded-2xl" style={{ background: bg, color: c, animationDelay: `${(d % 900) / -300}s` }}><Ic size={22} strokeWidth={1.7} /></span>
          <span className="rounded-full px-2 py-0.5 font-mono text-[10.5px] uppercase tracking-wide" style={{ background: bg, color: c }}>{t.basis[m.basis]}</span>
        </div>
        <h4 className={`mt-4 font-semibold leading-snug ${big ? "text-[20px]" : "text-[15px]"}`}>{x.title}</h4>
        {big && <p className="mt-2 text-[13.5px] leading-relaxed text-muted">{x.after}</p>}
        {big && m.basis !== "nodata" && (
          <div className="mt-4 grid grid-cols-2 gap-2">
            <div className="rounded-xl bg-paper/80 p-3"><div className="text-[10.5px] uppercase tracking-wide text-muted">{t.before}</div><div className="display mt-1 text-[18px]">{f.nf(m.before)}</div><div className="font-mono text-[10.5px] text-muted">{f.u.kwh}</div></div>
            <div className="rounded-xl bg-ok/10 p-3"><div className="text-[10.5px] uppercase tracking-wide text-ok">{t.after}</div><div className="display mt-1 text-[18px] text-ok">{f.nf(m.after)}</div><div className="font-mono text-[10.5px] text-muted">{f.u.kwh} · −{f.pct(m.pct, 0)}</div></div>
          </div>
        )}
        <div className="mt-auto pt-4">
          <div className="flex items-baseline gap-1.5">
            <span className={`display leading-none text-ok ${big ? "text-[44px]" : "text-[30px]"}`}><CountUp value={m.azn || 0} format={(v) => f.nf(v)} /></span>
            <span className="text-[12px] font-semibold text-ok">AZN/{t.year}</span>
          </div>
          <div className="mt-1 font-mono text-[11.5px] text-muted">{gas ? `${f.nf(m.m3)} m³ ${t.gasw}` : `${f.nf(m.save)} ${f.u.kwh}`}{m.basis !== "nodata" && m.pct > 0 && ` · −${f.pct(m.pct, 0)}`}</div>
          {m.basis !== "nodata" && m.before > 0 && (
            <div className="mt-3 space-y-1">
              <div className="h-1.5 rounded-full bg-[#8A96A0]/35" />
              <div className="ix-bar h-1.5 rounded-full bg-ok" style={{ width: `${(m.after / m.before) * 100}%`, "--d": `${d + 300}ms` }} />
            </div>
          )}
          <div className="mt-3 inline-flex items-center gap-1 text-[12.5px] font-medium text-petrol opacity-70 transition group-hover:gap-2 group-hover:opacity-100">{t.more} <ArrowRight size={13} /></div>
        </div>
      </button>
    </Rv>
  );
}

export function Bento({ I, f, t, lang, D, measureText }) {
  const [open, setOpen] = useState(null);
  /* biggest saving gets the large tile */
  const order = [...I.measures].sort((a, b) => (b.azn || 0) - (a.azn || 0));
  const spans = ["sm:col-span-2 lg:row-span-2", "lg:col-span-2", "", "", "", "", "", "", "", "", "lg:col-span-2"];
  const m = open && I.measures.find((x) => x.id === open), mx = m && measureText(m, lang, f, D);
  useEffect(() => {
    if (!open) return;
    const k = (e) => e.key === "Escape" && setOpen(null);
    addEventListener("keydown", k); return () => removeEventListener("keydown", k);
  }, [open]);
  return (
    <section>
      <Rv className="flex flex-wrap items-end gap-3"><h3 className="display text-[clamp(26px,3vw,38px)] leading-tight">{t.m_t}</h3><p className="max-w-2xl pb-1.5 text-[13.5px] text-muted">{t.m_s}</p></Rv>
      <div className="mt-6 grid grid-flow-dense auto-rows-[minmax(230px,auto)] grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {order.map((mm, i) => <BentoCard key={mm.id} m={mm} x={measureText(mm, lang, f, D)} f={f} t={t} span={spans[i] || ""} d={i * 70} onOpen={() => setOpen(mm.id)} />)}
      </div>
      {m && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-0 backdrop-blur-[6px] sm:items-center sm:p-6" onClick={(e) => e.target === e.currentTarget && setOpen(null)} role="dialog" aria-modal="true" aria-label={mx.title}>
          <div className="ix-fade ix max-h-[92vh] w-full max-w-2xl overflow-auto rounded-t-[22px] border border-line bg-surface p-6 shadow-[0_30px_80px_-30px_rgba(11,59,79,.5)] sm:rounded-[22px] sm:p-8">
            <div className="flex items-start gap-3">
              {(() => { const Ic = ICON[m.id]; const [c, bg] = TINT[m.basis]; return <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl" style={{ background: bg, color: c }}><Ic size={22} /></span>; })()}
              <div className="min-w-0 flex-1"><h3 className="display text-[24px] leading-tight">{mx.title}</h3><div className="mt-1 font-mono text-[11.5px] text-muted">{t.basis[m.basis]} · {m.step}{m.pdf.length ? " · " + m.pdf.join(" · ") : ""}</div></div>
              <button onClick={() => setOpen(null)} className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line hover:bg-raised" aria-label="Close"><X size={16} /></button>
            </div>
            <p className="mt-5 rounded-xl bg-ink/[0.04] px-4 py-3 text-[13px] italic text-muted"><b className="not-italic text-ink">{t.pdf}:</b> {mx.pdf}</p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-line p-4"><div className="text-[11px] font-semibold uppercase tracking-wide text-[#8A96A0]">{t.now}</div><p className="mt-1.5 text-[13.5px] leading-relaxed">{mx.before}</p></div>
              <div className="rounded-2xl border border-ok/30 bg-ok/[0.05] p-4"><div className="text-[11px] font-semibold uppercase tracking-wide text-ok">{t.then}</div><p className="mt-1.5 text-[13.5px] leading-relaxed">{mx.after}</p></div>
            </div>
            {m.basis !== "nodata" && (
              <div className="mt-5 grid grid-cols-3 gap-3 text-center">
                <div className="rounded-2xl bg-paper p-3"><div className="text-[11px] uppercase text-muted">{t.before}</div><div className="display mt-1 text-[18px]">{f.nf(m.before)}</div><div className="font-mono text-[10.5px] text-muted">{f.u.kwh}</div></div>
                <div className="rounded-2xl bg-paper p-3"><div className="text-[11px] uppercase text-muted">{t.after}</div><div className="display mt-1 text-[18px]">{f.nf(m.after)}</div><div className="font-mono text-[10.5px] text-muted">{f.u.kwh}</div></div>
                <div className="rounded-2xl bg-ok/10 p-3"><div className="text-[11px] uppercase text-ok">{t.save_k}</div><div className="display mt-1 text-[18px] text-ok">{f.nf(m.azn)} AZN</div><div className="font-mono text-[10.5px] text-muted">{m.lo !== m.hi ? `${f.nf(m.aznLo)}–${f.nf(m.aznHi)}` : f.pct(m.pct)}</div></div>
              </div>
            )}
            <Steps rows={calcSteps(m, I, f, lang)} title={t.calc_t} />
            <div className="mt-5"><div className="text-[11px] font-semibold uppercase tracking-wide text-muted">{t.how}</div><p className="mt-1.5 text-[13px] leading-relaxed text-muted"><b className="text-ink">{t.basis[m.basis]}:</b> {mx.basis.replace(/^(Fərziyyə|Ölçülüb|Model|Faylda yoxdur|Assumption|Measured|Not in the file|Допущение|Измерено|Модель|Нет в файле)\s*[:—-]\s*/i, "")}</p><p className="mt-1 text-[12px] text-muted">{t.basis_s[m.basis]}.</p></div>
          </div>
        </div>
      )}
    </section>
  );
}

/* ════════════ 5 · equipment groups, bars grow on scroll ════════════ */
export function Groups({ A, f, t }) {
  const gmax = Math.max(...A.groups.map((g) => g.kwh));
  return (
    <section className="rounded-[22px] border border-line bg-surface p-6 sm:p-8">
      <Rv><h3 className="display text-[clamp(24px,2.6vw,32px)] leading-tight">{t.groups_t}</h3><p className="mt-1 max-w-3xl text-[13.5px] text-muted">{t.groups_s}</p></Rv>
      <div className="mt-4 flex gap-5 text-[12.5px] text-muted"><span className="inline-flex items-center gap-2"><i className="h-2 w-5 rounded-full bg-[#8A96A0]" />{t.before}</span><span className="inline-flex items-center gap-2"><i className="h-2 w-5 rounded-full bg-ok" />{t.after}</span></div>
      <div className="mt-5 space-y-4">
        {A.groups.map((g, i) => (
          <Rv key={g.name} d={i * 80} className="grid items-center gap-x-5 gap-y-1.5 sm:grid-cols-[minmax(0,230px)_1fr_70px]">
            <div className="text-[13.5px] font-medium">{g.name}</div>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2"><div className="ix-bar h-2.5 rounded-full bg-[#8A96A0]" style={{ width: `${(g.kwh / gmax) * 100}%`, "--d": `${i * 80}ms` }} /><span className="whitespace-nowrap font-mono text-[11px] text-muted">{f.nf(g.kwh)}</span></div>
              <div className="flex items-center gap-2"><div className="ix-bar h-2.5 rounded-full bg-gradient-to-r from-[#1e7a4f] to-[#2fbf7a]" style={{ width: `${Math.max(0.5, (g.after / gmax) * 100)}%`, "--d": `${i * 80 + 250}ms` }} /><span className="whitespace-nowrap font-mono text-[11px]">{f.nf(g.after)} {f.u.kwh}</span></div>
            </div>
            <div className="font-mono text-[13px] font-semibold text-ok sm:text-right">{g.kwh ? "−" + f.pct(g.save / g.kwh, 0) : "—"}</div>
          </Rv>
        ))}
      </div>
    </section>
  );
}

/* ════════════ step-by-step arithmetic ════════════ */
export function Steps({ rows, title }) {
  return (
    <div className="mt-6">
      <div className="text-[11px] font-semibold uppercase tracking-wide text-petrol">{title}</div>
      <ol className="mt-2 divide-y divide-line/70 rounded-2xl border border-line bg-white/70">
        {rows.map((r, i) => (
          <li key={i} className={`grid grid-cols-[22px_minmax(0,1fr)_auto] items-baseline gap-x-2.5 px-3.5 py-2.5 ${r.strong ? "bg-ok/[0.07]" : ""}`}>
            <span className="font-mono text-[11px] text-muted">{i + 1}</span>
            <div className="min-w-0">
              <div className="text-[13px] leading-snug">{r.t}</div>
              {r.eq && <div className="mt-0.5 font-mono text-[11.5px] text-muted">{r.eq}</div>}
            </div>
            <span className={`whitespace-nowrap text-right font-mono text-[12.5px] ${r.strong ? "font-semibold text-ok" : "text-ink"}`}>{r.v}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/* ════════════ the chain from "before" to "after" (waterfall) ════════════ */
const BASIS_C = { measured: "#1e7a4f", model: "#1f6f8b", assumption: "#c99700", self: "#8A96A0" };
export function Chain({ I, f, t, lang, measureText, D }) {
  const C = chainSteps(I, f, lang, (m) => measureText(m, lang, f, D).title);
  const top = I.before.total;
  /* bar positions: each saving starts where the previous one ended */
  const bars = [];
  {
    let run = top;
    for (const r of C.rows) {
      if (r.kind === "base" || r.kind === "total") bars.push({ left: 0, width: r.v / top, color: r.kind === "base" ? "#8A96A0" : "var(--color-ok)", label: `${f.nf(r.v)} ${f.u.kwh}` });
      else if (r.kind === "self") { bars.push({ left: run / top, width: r.v / top, color: BASIS_C.self, label: `+${f.nf(r.v)}` }); run += r.v; }
      else { run += r.v; bars.push({ left: run / top, width: -r.v / top, color: BASIS_C[r.kind] || "#1f6f8b", label: `−${f.nf(-r.v)}` }); }
    }
  }
  return (
    <section className="rounded-[22px] border border-line bg-surface p-6 sm:p-8">
      <Rv><h3 className="display text-[clamp(24px,2.6vw,32px)] leading-tight">{t.chain_t}</h3><p className="mt-1 max-w-3xl text-[13.5px] text-muted">{t.chain_s}</p></Rv>
      <div className="mt-6 space-y-1.5">
        {C.rows.map((r, i) => {
          const b = bars[i];
          return (
            <Rv key={i} d={i * 45} className="grid items-center gap-x-4 gap-y-1 sm:grid-cols-[minmax(0,300px)_1fr_150px]">
              <div className={`text-[13px] leading-snug ${r.kind === "base" || r.kind === "total" ? "font-semibold" : ""}`}>{r.t}</div>
              <div className="relative h-5 rounded bg-ink/[0.03]">
                <div className="ix-bar absolute top-0 h-full rounded" style={{ left: `${b.left * 100}%`, width: `${Math.max(0.25, b.width * 100)}%`, background: b.color, "--d": `${i * 45 + 150}ms` }} />
              </div>
              <div className="whitespace-nowrap font-mono text-[12px] sm:text-right" style={{ color: r.kind === "total" ? "var(--color-ok)" : undefined }}>{b.label}</div>
            </Rv>
          );
        })}
      </div>
      <div className="mt-4 flex flex-wrap gap-4 text-[12px] text-muted">
        {["measured", "model", "assumption"].map((b) => <span key={b} className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm" style={{ background: BASIS_C[b] }} />{t.basis[b]}</span>)}
      </div>
      <ul className="mt-5 space-y-1.5 rounded-2xl bg-paper/70 p-4 font-mono text-[12.5px] leading-relaxed">{C.notes.map((n, i) => <li key={i}>{n}</li>)}</ul>
    </section>
  );
}
