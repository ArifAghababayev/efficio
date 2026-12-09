/* Visual layer of "Əsas ideya": hero with a living building, the system diagram, the working day
   as a step flow, and the measures as a bento grid. Numbers come from computeIdea(). */
import { useEffect, useRef, useState } from "react";
import { Wind, Droplets, ThermometerSnowflake, Recycle, Lightbulb, LampCeiling, Thermometer, Moon, ChevronsUp, Cpu, Server, MonitorDot, Radar, Sunrise, DoorOpen, Users, Building2, ArrowRight, X, Wrench } from "lucide-react";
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
  az: { k: "Əsas ideya · bu binanın datası ilə", h: ["2 qurğu ailəsi.", "Bir beyin.", "Divar dağıtmadan."], s: "Tavanda Ağıllı Otaq Kapsulu adamı və havanı görür, şitdəki Ağıllı Şit Bloku elektriki ölçüb kəsir, Lokal Edge Server qərar verir.", b: "Əvvəl", a: "Sonra", use: "İllik istehlak", cost: "İllik xərc", save: "Xalis qənaət", all: "Elektrik + qaz", tip: "Açarı çevirin: bina necə dəyişir", cap: "Capsule", panel: "Şit Bloku", edge: "Edge Server", lit: "yanan pəncərə", fan: "AHU fanı" },
  en: { k: "Main idea · on this building's data", h: ["2 device families.", "One brain.", "No walls torn down."], s: "On the ceiling the Smart Room Capsule sees people and air, in the panel the Smart Panel Unit measures and cuts power, and the Local Edge Server decides.", b: "Before", a: "After", use: "Annual use", cost: "Annual cost", save: "Net saving", all: "Electricity + gas", tip: "Flip the switch: watch the building change", cap: "Capsule", panel: "Panel Unit", edge: "Edge Server", lit: "lit windows", fan: "AHU fan" },
  ru: { k: "Основная идея · на данных этого здания", h: ["2 семейства устройств.", "Один мозг.", "Без ломки стен."], s: "На потолке Умная капсула видит людей и воздух, в щите Умный блок измеряет и отключает питание, Локальный Edge-сервер принимает решения.", b: "До", a: "После", use: "Годовое потребление", cost: "Годовые затраты", save: "Чистая экономия", all: "Электричество + газ", tip: "Переключите: смотрите, как меняется здание", cap: "Капсула", panel: "Блок в щите", edge: "Edge-сервер", lit: "горящих окон", fan: "вентилятор AHU" },
};

function Building({ after, litShareBefore, litShareAfter }) {
  const floors = 10, cols = 7;
  const rnd = (i) => ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1;
  const share = after ? litShareAfter : litShareBefore;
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
          const i = f * cols + c, on = rnd(i + 1) < share;
          return <rect key={i} className="ix-win" x={54 + c * 29} y={56 + f * 25} width="20" height="14" rx="2"
            fill={on ? "#f7d873" : "rgba(255,255,255,.08)"} style={{ filter: on ? "drop-shadow(0 0 4px rgba(247,216,115,.8))" : "none" }} />;
        }))}
      {/* entrance */}
      <rect x="132" y="292" width="36" height="24" rx="2" fill="rgba(255,255,255,.12)" />
    </svg>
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
          <Rv d={720} className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              [T.use, f.nf(total), f.u.kwh],
              [T.cost, f.nf(total * I.tariff), "AZN"],
              [T.save, f.nf(A.netAzn), "AZN/" + (lang === "ru" ? "год" : lang === "en" ? "yr" : "il"), true],
              [T.all, f.nf(A.allAzn), "AZN", true],
            ].map(([k, v, u, g], i) => (
              <div key={i} className="ix-glass p-3.5">
                <div className="text-[10.5px] uppercase tracking-[.12em] text-white/55">{k}</div>
                <div className={`display mt-1.5 text-[22px] leading-none ${g ? "text-[#7fe0b1]" : ""}`} style={{ transition: "color .6s" }}>{v}</div>
                <div className="mt-1 font-mono text-[10.5px] text-white/50">{u}</div>
              </div>
            ))}
          </Rv>
        </div>
        <Rv d={300} className="relative mx-auto aspect-[300/330] w-full max-w-[420px]">
          <Building after={after} litShareBefore={litB} litShareAfter={litA} />
          <div className="ix-float ix-glass absolute -left-2 top-[18%] flex items-center gap-2 px-3 py-2 text-[12px] sm:-left-8"><Radar size={15} className="text-[#7fe0b1]" />{T.cap}</div>
          <div className="ix-float f2 ix-glass absolute -right-2 top-[42%] flex items-center gap-2 px-3 py-2 text-[12px] sm:-right-6"><Cpu size={15} className="text-[#f7d873]" />{T.panel}</div>
          <div className="ix-float f3 ix-glass absolute bottom-[22%] -left-2 sm:-left-10 flex items-center gap-2 px-3 py-2 text-[12px]"><Server size={15} className="text-[#9fd8e8]" />{T.edge}</div>
          <div className="ix-glass absolute -bottom-3 right-[-4px] w-[52%] p-3 sm:-right-6">
            <div className="flex justify-between font-mono text-[10.5px] text-white/60"><span>kWh</span><span>{f.nf(total)}</span></div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/10"><div className="ix-meter h-full rounded-full" style={{ width: `${(total / B.total) * 100}%`, background: after ? "var(--ix-ok)" : "var(--ix-waste)" }} /></div>
            <div className="mt-1.5 font-mono text-[10.5px] text-white/50">{Math.round((after ? litA : litB) * 100)}% {T.lit} · {T.fan} {after ? "↓" : "100%"}</div>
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
    d: { az: ["PIR + mmWave: adam sayı, yeri, tərpənmədən oturanın nəfəsi", "CO₂, temperatur/rütubət (termal kəsiklə), Lux", "ESP32-C6 · lampanın 220 V naqilindən qidalanır", "10 dəqiqəyə quraşdırılır, divar deşilmir · 4 tip: Standart, Lite, Mini, Pro (3D ToF)"],
      en: ["PIR + mmWave: people count, position, even the breathing of someone sitting still", "CO₂, temperature/humidity (thermally isolated), lux", "ESP32-C6 · powered from the lamp's 220 V wire", "Installed in 10 minutes, no wall drilling · 4 types: Standard, Lite, Mini, Pro (3D ToF)"],
      ru: ["PIR + mmWave: число людей, положение, даже дыхание неподвижно сидящего", "CO₂, температура/влажность (с термоотсечкой), освещённость", "ESP32-C6 · питание от провода лампы 220 В", "Установка за 10 минут, без сверления · 4 типа: Standard, Lite, Mini, Pro (3D ToF)"] } },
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
    d: { az: ["Canlı vəziyyət WebSocket ilə", "Xəbərdarlıqlar işçinin telefonuna yox, növbətçi ekranına", "Hər gün 19:00: brüt qənaət − sistemin öz sərfi = xalis qənaət", "Yanğında FHN üçün mərtəbə/otaq üzrə canlı adam sayı"],
      en: ["Live state over WebSocket", "Alerts go to the duty screen, not to staff phones", "Every day at 19:00: gross saving − own use = net saving", "In a fire: live people count per floor/room for rescuers"],
      ru: ["Живое состояние по WebSocket", "Оповещения на экран дежурного, а не на телефоны сотрудников", "Каждый день в 19:00: валовая экономия − собственное потребление = чистая", "При пожаре: число людей по этажам/комнатам для МЧС"] } },
};
const LINKS = [["cap", "edge", "M130 70 C 230 70, 230 150, 290 150"], ["panel", "edge", "M130 230 C 230 230, 230 150, 290 150"], ["edge", "dash", "M370 150 L 510 150"], ["edge", "panel", "M290 165 C 220 190, 200 230, 130 236", true]];
const HOW = { az: ["Necə işləyir", "Qovşağa toxunun — hər hissənin nə etdiyini görün.", "Sensor Fusion", "Otaqdakı insan/iqlim məlumatı + şitdəki elektrik dalğası bir yerdə: pəncərəyə sensor vurmadan açıq pəncərə, rozetkaya vilka taxmadan gizli qızdırıcı tapılır."],
  en: ["How it works", "Tap a node to see what each part does.", "Sensor fusion", "People/climate data from the room + the electrical waveform from the panel in one place: an open window is found with no window sensor, a hidden heater with no smart plug."],
  ru: ["Как это работает", "Нажмите на узел, чтобы увидеть, что делает каждая часть.", "Sensor Fusion", "Данные о людях/климате из комнаты + форма тока из щита вместе: открытое окно — без датчика на окне, скрытый обогреватель — без умной розетки."] };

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

/* ════════════ 3 · A WORKING DAY: step-by-step visual flow ════════════ */
const DAY = [
  { t: "07:15", I: Sunrise, sc: [{ p: 0, l: 0, fan: 0, temp: "→ 22°", ahu: "0%" }],
    h: { az: "Optimum Start", en: "Optimum Start", ru: "Optimum Start" },
    d: { az: "Çöl stansiyası şaxtanı və ya istini görür. Damaltı və şüşəli mərtəbələr 15–20 dəq tez işə salınır. Boş binada AHU 0% bağlı qalır, yalnız otaqların isitmə/soyutması açılır — 08:00-da otaq 21–22 °C (qış) / 23–24 °C (yay). İşıq sönülüdür.",
      en: "The outdoor station sees frost or heat. Top and glazed floors start 15–20 min earlier. In the empty building the AHU stays at 0%; only room heating/cooling runs — by 08:00 rooms are 21–22 °C (winter) / 23–24 °C (summer). Lights stay off.",
      ru: "Метеостанция видит мороз или жару. Верхний и остеклённый этажи стартуют на 15–20 мин раньше. В пустом здании AHU на 0%, работает только отопление/охлаждение комнат — к 08:00 21–22 °C (зима) / 23–24 °C (лето). Свет выключен." } },
  { t: "08:00", I: DoorOpen, sc: [{ p: 2, l: 1, fan: 0.2, temp: "22°", ahu: "10–20%" }, { p: 0, l: 0.5, fan: 0.15, temp: "22°", ahu: "10%" }],
    h: { az: "Giriş və dəhliz", en: "Entrance and corridor", ru: "Вход и коридор" },
    d: { az: "Qapı açılanda hava pərdəsi işə düşür. Dəhlizdə hər 10–12 m-dən bir Kapsul-Lite: adam keçəndə işıq 100%, boşda adi LED-də 50%, dimming-də 15–20%. AHU minimal 10–20%, kütlə çıxanda 50–80%.",
      en: "An air curtain starts when the door opens. A Capsule-Lite every 10–12 m of corridor: light 100% when someone passes, 50% with plain LED or 15–20% with dimming when empty. AHU at a minimum 10–20%, 50–80% when crowds leave.",
      ru: "При открытии двери включается воздушная завеса. Капсула-Lite каждые 10–12 м коридора: при проходе свет 100%, в пустом 50% (обычный LED) или 15–20% (диммирование). AHU минимум 10–20%, при выходе толпы 50–80%." } },
  { t: "10:30", I: Users, sc: [{ p: 10, l: 1, fan: 1, temp: "22°", ahu: "100%", s: "" }, { p: 5, l: 1, fan: 0.5, temp: "22°", ahu: "50%", s: "5/10" }, { p: 0, l: 1, fan: 0.5, temp: "22°", ahu: "50%", s: "0–3′" }, { p: 0, l: 0, fan: 0.5, temp: "22°", ahu: "50%", s: "5–7′" }, { p: 0, l: 0, fan: 0, temp: "26°", ahu: "0%", s: "15–20′" }],
    h: { az: "İş otağı: pilləli söndürmə", en: "Office: staged switch-off", ru: "Кабинет: ступенчатое отключение" },
    d: { az: "CO₂ 600–800 ppm. 10 nəfərdən 5-i çıxanda VAV dərhal 50%. Otaq boşalanda: 0–3 dəq heç nə sönmür, 5–7 dəq işıq, 10–15 dəq TV/printer, 15–20 dəq Setback 18–19 / 26 °C və VAV 0%. Komfort pozulmur, yenə 30–40% qənaət qalır.",
      en: "CO₂ 600–800 ppm. When 5 of 10 leave, VAV drops to 50% at once. When the room empties: 0–3 min nothing turns off, 5–7 min lights, 10–15 min TV/printer, 15–20 min setback 18–19 / 26 °C and VAV 0%. Comfort is kept, and 30–40% saving remains.",
      ru: "CO₂ 600–800 ppm. Ушли 5 из 10 — VAV сразу 50%. Комната опустела: 0–3 мин ничего, 5–7 мин свет, 10–15 мин ТВ/принтер, 15–20 мин setback 18–19 / 26 °C и VAV 0%. Комфорт сохранён, остаётся 30–40% экономии." } },
  { t: "14:00", I: Building2, sc: [{ p: 0, l: 0, fan: 0, temp: "30°", ahu: "0%", s: "Deep Sleep" }, { p: 12, l: 1, fan: 1, temp: "23°", ahu: "100%", s: "85 👤" }],
    h: { az: "Zal, sanitar qovşaq, lift", en: "Halls, washrooms, lifts", ru: "Залы, санузлы, лифты" },
    d: { az: "Akt zalı boşda Deep Sleep 12–14 / 30–32 °C, iclasdan 30–45 dəq əvvəl hazırlanır; 85 nəfəri 3D ToF sayır. Sanitar qovşaqda işıq 1 saniyədə yanır, çıxandan 2–5 dəq sonra sönür. Eskalator boşda 20–30% Eco-Creep, lift 10–15 dəq boşda işığı söndürür.",
      en: "An empty hall sleeps at 12–14 / 30–32 °C and wakes 30–45 min before a meeting; 3D ToF counts the 85 people. Washroom light comes on in 1 s and goes off 2–5 min after leaving. Escalators creep at 20–30% when empty; an idle lift turns its cabin light off after 10–15 min.",
      ru: "Пустой зал в Deep Sleep 12–14 / 30–32 °C, готовится за 30–45 мин до собрания; 3D ToF считает 85 человек. Свет в санузле за 1 с, гаснет через 2–5 мин. Эскалатор в пустом — 20–30% Eco-Creep, лифт гасит свет кабины через 10–15 мин простоя." } },
  { t: "19:00", I: Moon, sc: [{ p: 3, l: 0.3, fan: 0.2, temp: "22°", ahu: "0%", s: "3–4 🚪" }, { p: 0, l: 0, fan: 0, temp: "16°", ahu: "0%", s: "15–16 / 28°" }],
    h: { az: "Axşam, gecə, bayram", en: "Evening, night, holidays", ru: "Вечер, ночь, праздники" },
    d: { az: "3–4 otaqda adam qalıbsa böyük AHU dayanır, yalnız həmin otaqların fan-koylu işləyir. Gecə və bayramda bina 15–16 / 28 °C qorumasındadır, çaynik/printer xətləri 0 Vt. 22:00–07:00 su axını görülsə klapan bağlanır. Server və nəzarətçi otağı 24/7 toxunulmazdır.",
      en: "If people remain in 3–4 rooms, the big AHU stops and only those rooms' fan coils run. At night and on holidays the building is held at 15–16 / 28 °C, kettle/printer lines at 0 W. Water flow between 22:00 and 07:00 closes the leak valve. Server and security rooms are untouched 24/7.",
      ru: "Если люди остались в 3–4 комнатах, большой AHU стоит, работают только их фанкойлы. Ночью и в праздники 15–16 / 28 °C, линии чайников/принтеров 0 Вт. Поток воды 22:00–07:00 закрывает клапан. Серверная и пост охраны 24/7 не трогаются." } },
];
const DAYT = { az: ["Bir iş günü", "Saatı seçin — otaq canlı dəyişir."], en: ["One working day", "Pick a time — the room changes live."], ru: ["Один рабочий день", "Выберите время — комната меняется вживую."] };

function Room({ s }) {
  const ppl = Array.from({ length: 10 });
  return (
    <svg viewBox="0 0 320 200" className="w-full" role="img" aria-label="room">
      <rect x="10" y="10" width="300" height="180" rx="14" fill="#fff" stroke="#dfe5e8" />
      {/* ceiling light + capsule */}
      <rect x="110" y="18" width="100" height="8" rx="4" fill="#e8edf0" />
      <ellipse className="ix-light" cx="160" cy="80" rx="120" ry="70" fill="url(#ixL)" opacity={s.l} />
      <defs><radialGradient id="ixL" cx=".5" cy="0" r="1"><stop offset="0" stopColor="#f7d873" stopOpacity=".75" /><stop offset="1" stopColor="#f7d873" stopOpacity="0" /></radialGradient></defs>
      <circle cx="160" cy="22" r="6" fill="#0b3b4f" /><circle cx="160" cy="22" r="2.5" fill="#2fbf7a" className="ix-pulse" />
      {/* desks */}
      {[40, 130, 220].map((x) => <rect key={x} x={x} y="140" width="62" height="8" rx="3" fill="#cfd8dd" />)}
      {ppl.map((_, i) => {
        const x = 52 + (i % 5) * 52, y = i < 5 ? 116 : 162, on = i < s.p;
        return <g key={i} className="ix-person" style={{ opacity: on ? 1 : 0, transform: on ? "none" : "translateY(6px)" }}><circle cx={x} cy={y - 14} r="6" fill="#0b3b4f" /><rect x={x - 7} y={y - 7} width="14" height="14" rx="6" fill="#145a73" /></g>;
      })}
      {/* AHU vent */}
      <g transform="translate(262 40)"><rect x="-22" y="-14" width="44" height="28" rx="6" fill="#eef2f4" stroke="#dfe5e8" />
        <g className="ix-fan" style={{ "--spd": s.fan ? `${0.6 / s.fan}s` : "0s", animationPlayState: s.fan ? "running" : "paused" }}><path d="M0 0 L0 -9 M0 0 L8 5 M0 0 L-8 5" stroke="#0b3b4f" strokeWidth="2.4" strokeLinecap="round" /></g></g>
      {/* thermometer */}
      <g transform="translate(36 38)"><rect x="-4" y="-16" width="8" height="30" rx="4" fill="#eef2f4" stroke="#dfe5e8" /><circle cy="16" r="7" fill={parseFloat(s.temp.replace(/[^\d.]/g, "")) >= 25 || parseFloat(s.temp.replace(/[^\d.]/g, "")) <= 17 ? "#2fbf7a" : "#e4572e"} /></g>
    </svg>
  );
}

export function DayFlow({ lang }) {
  const T = pick(DAYT, lang);
  const [i, setI] = useState(2);
  const [k, setK] = useState(0);
  const st = DAY[i];
  /* each moment plays its own small sequence (e.g. the staged switch-off) */
  useEffect(() => { if (st.sc.length < 2) return; const id = setInterval(() => setK((x) => (x + 1) % st.sc.length), 1700); return () => clearInterval(id); }, [i, st.sc.length]);
  const s = st.sc[k] || st.sc[0];
  return (
    <section>
      <Rv className="flex flex-wrap items-end gap-3"><h3 className="display text-[clamp(26px,3vw,38px)] leading-tight">{T[0]}</h3><p className="pb-1.5 text-[13.5px] text-muted">{T[1]}</p></Rv>
      <Rv d={100} className="relative mt-6">
        <div className="absolute left-0 right-0 top-[22px] hidden h-[3px] rounded-full bg-line sm:block" />
        <div className="ix-prog absolute left-0 top-[22px] hidden h-[3px] rounded-full bg-gradient-to-r from-[#2fbf7a] to-[#0b3b4f] sm:block" style={{ width: `${(i / (DAY.length - 1)) * 100}%` }} />
        <div role="tablist" className="relative flex gap-2 overflow-x-auto pb-2 sm:grid sm:grid-cols-5 sm:overflow-visible">
          {DAY.map((d, j) => (
            <button key={j} role="tab" aria-selected={i === j} onClick={() => { setI(j); setK(0); }}
              className="ix-step flex min-w-[140px] shrink-0 flex-col items-center gap-1.5 rounded-2xl border border-line bg-surface px-3 py-2.5 text-center hover:-translate-y-0.5 sm:min-w-0">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-paper/80 text-petrol"><d.I size={16} /></span>
              <span className="font-mono text-[12px] opacity-80">{d.t}</span>
              <span className="text-[12.5px] font-medium leading-tight">{pick(d.h, lang)}</span>
            </button>
          ))}
        </div>
      </Rv>
      <div key={i} className="ix-fade mt-5 grid gap-5 lg:grid-cols-[1fr_1.1fr]">
        <div className="ix-glass-l relative p-3 sm:p-4">
          <Room s={s} />
          <div className="mt-2 grid grid-cols-3 gap-2 text-center font-mono text-[11.5px]">
            <div className="rounded-lg bg-paper/70 py-1.5">👤 {s.p}</div>
            <div className="rounded-lg bg-paper/70 py-1.5">🌡 {s.temp}</div>
            <div className="rounded-lg bg-paper/70 py-1.5">AHU {s.ahu}</div>
          </div>
          {s.s && <div className="absolute right-5 top-5 rounded-full bg-petrol px-2.5 py-1 font-mono text-[11px] text-white">{s.s}</div>}
        </div>
        <div className="flex flex-col justify-center">
          <div className="font-mono text-[13px] text-muted">{st.t}</div>
          <h4 className="display mt-1 text-[28px] leading-tight">{pick(st.h, lang)}</h4>
          <p className="mt-3 text-[14.5px] leading-relaxed text-ink/85">{pick(st.d, lang)}</p>
          {st.sc.length > 1 && <div className="mt-4 flex gap-1.5">{st.sc.map((_, j) => <span key={j} className="h-1.5 flex-1 rounded-full transition-colors duration-500" style={{ background: j <= k ? "#2fbf7a" : "var(--color-line)" }} />)}</div>}
        </div>
      </div>
    </section>
  );
}

/* ════════════ 4 · MEASURES: bento grid ════════════ */
const ICON = { ahu: Wind, pumps: Droplets, free: ThermometerSnowflake, recup: Recycle, rooms: Lightbulb, corr: LampCeiling, setback: Thermometer, waste: Moon, wastework: Wrench, escal: ChevronsUp };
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
  const spans = ["sm:col-span-2 lg:row-span-2", "lg:col-span-2", "", "", "", "", "", "", "lg:col-span-2", "lg:col-span-2"];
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
            <div className="mt-5"><div className="text-[11px] font-semibold uppercase tracking-wide text-muted">{t.how}</div><p className="mt-1.5 text-[13px] leading-relaxed text-muted">{mx.basis}</p></div>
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
