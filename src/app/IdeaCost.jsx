/* "Əsas ideya" › Xərc və geri ödəmə — answers to the mentor's three questions:
   1) Do VFD/VAV have to be installed? → measures split into a core package (no VFD/VAV) and an
      equipment add-on, each with its own saving and cost.
   2) What baseline are the percentages based on? → base → saving → % for every measure.
   3) Up-front cost and payback for a building with N rooms → calculator with editable unit prices. */
import { useState } from "react";
import { Rv } from "./IdeaVisual.jsx";

const USD = 1.7; // AZN per USD (Central Bank of Azerbaijan peg)

/* unit prices, AZN. Components: Farnell (SCD40), LCSC (LD2410, ESP32-C6), DigiKey (ADE7953), Danfoss FC-102 list price.
   Assembly, enclosure and labour are team estimates and can be edited on the page. */
export const PRICE = {
  capsule: 120,      // ESP32-C6 + LD2410 mmWave + PIR + SCD40 CO₂ + T/RH + lux + PSU (permanent live line or PoE) + case (BOM ≈ $45) + assembly
  capsuleLite: 55,   // corridor version: ESP32-C6 + PIR/mmWave + lux, no CO₂
  capsuleInst: 15,   // licensed electrician, on the ceiling's permanent (unswitched) live line
  panel: 260,        // DIN unit: ESP32 + 2 × ADE7953 + 4 CT clamps + 4 relays/contactors 16–40 A
  panelInst: 60,     // electrician, ~1 h per unit in the floor panel
  edge: 1500,        // local edge server (industrial mini-PC) + UPS
  commission: 3000,  // set-up, BMS integration, rules, training — per building
  perRoomSw: 10,     // configuration per room
  ahuVfd: 5000,      // VFD 7.5–15 kW for an AHU fan, installed
  pumpVfd: 3000,     // VFD 4–7.5 kW for a chilled-water pump, installed
  vav: 1300,         // VAV box with actuator per room (only if the building has none)
  recup: 12000,      // plate heat-recovery section for one AHU
};
export const CORE = ["waste", "wastework", "plugs", "rooms", "corr", "setback", "free"];
const ADDON = ["ahu", "pumps"];

const TX = {
  az: {
    q1: "1. Binada VFD, VAV yoxdursa, onları da quraşdırmaq lazımdırmı?",
    a1: "Xeyr, əsas sistem onlarsız işləyir. Tədbirlər iki paketə bölünüb. Əsas paket yalnız Kapsul + Şit Bloku + Edge Server tələb edir: işığı, rozetka xətlərini, Setback-ı və iş saatından kənar israfı idarə edir. VFD olmadan da AHU-nu açıb-söndürmək olur. AHU və nasosların sürətini azaltmaq (VFD) və rekuperator ayrıca avadanlıq paketidir: bina sahibi istəsə, ikinci mərhələdə əlavə edilir. VFD artıq varsa, yalnız Modbus ilə qoşulur və xərci yoxdur.",
    core: "Əsas paket — VFD/VAV tələb etmir", addon: "Avadanlıq paketi — VFD (və istəsəniz rekuperator)",
    meas: "Tədbir", need: "Nə lazımdır", save: "Qənaət, AZN/il",
    q2: "2. Qənaət faizləri hansı baza və hesablama ilə tapılıb?",
    a2: (p, t) => `Baza yüklədiyiniz faylın özüdür: ${p} dövründə sayğacın illik cəmi ${t} kVt·saat. Hər tədbirin bazası bu cəmin həmin tədbirin təsir etdiyi hissəsidir: avadanlıq qrupunun normal istehlakı (israf qəbzləri çıxılıb) və ya ölçülmüş saatlar. Faiz = qənaət ÷ həmin baza. Hər sətrin addım-addım hesabı «Əvvəl və sonra» tabında kartlara klikləyəndə açılır.`,
    base: "Baza, kVt·saat", from: "Bazanın mənbəyi", pct: "Faiz",
    q3: "3. N otaqlı bina üçün ilkin xərc nə qədərdir və neçə ilə özünü ödəyir?",
    a3: "Kalkulyator bu binanın datasından hər otağa düşən qənaəti götürür və onu seçdiyiniz otaq sayına vurur. Vahid qiymətlər redaktə olunur. Komponent qiymətləri distribyutorlardandır, yığım və işçi qüvvəsi komandanın təxminidir.",
    rooms: "Otaq sayı", ahus: "AHU sayı", pumps: "Nasos sayı (VFD üçün)", withVfd: "Avadanlıq paketini daxil et (VFD)", withVav: "VAV qutuları da al (bina VAV-sızdırsa)", withRec: "Rekuperator da al",
    cost: "İlkin xərc", annual: "İllik qənaət", payback: "Geri ödəmə", years: "il", tenY: "10 ildə xalis gəlir", total: "Cəmi",
    unit: "Vahid qiymətləri (AZN) — dəyişə bilərsiniz", perRoom: "Hər otağa düşən qənaət bu binada", refRooms: "otaq (bu binada, fərziyyə: 12 mərtəbə × 55)",
    pdfCmp: (a, b) => `Sənəddə geri ödəmə 1,5–2,5 il yazılıb. Bu hesabla əsas paket ${a} ildə, avadanlıq paketi ${b} ildə özünü ödəyir. Fərqin səbəbi: sənəd yalnız ölçülmüş israfı götürür, burada isə avadanlığın tam qiyməti də hesablanır.`,
    lines: { capsule: "Ağıllı Otaq Kapsulu", capsuleLite: "Kapsul-Lite (dəhliz, 4 otağa 1)", panel: "Ağıllı Şit Bloku (6 otağa 1)", install: "Quraşdırma", edge: "Edge Server + UPS", commission: "Qurulma, inteqrasiya, təlim", sw: "Otaq konfiqurasiyası", ahuVfd: "AHU VFD", pumpVfd: "Nasos VFD", vav: "VAV qutusu", recup: "Rekuperator" },
    needs: { plugs: "Şit Bloku (rozetka xətləri)", waste: "Şit Bloku + Dashboard", wastework: "Kapsul + Şit Bloku (Sensor Fusion)", rooms: "Kapsul + Şit Bloku", corr: "Kapsul-Lite + Şit Bloku", setback: "Kapsul + termostat/fan-koyl idarəsi", free: "AHU xarici hava klapanı (çoxunda var)", ahu: "AHU-ya VFD + Kapsulun CO₂ sensoru", pumps: "Nasoslara VFD" },
    src: "Komponent qiymətləri (topdan, 100 ədəd):",
  },
  en: {
    q1: "1. If the building has no VFD or VAV, do they have to be installed?",
    a1: "No, the core system works without them. The measures are split into two packages. The core package needs only the Capsule + Panel Unit + Edge Server: it controls lights, socket lines, setback and the out-of-hours waste. Without a VFD the AHU can still be switched on and off. Slowing the AHU and pumps (VFD) and heat recovery form a separate equipment package that the owner can add as a second stage. Where a VFD already exists it is only connected over Modbus, at no cost.",
    core: "Core package — no VFD/VAV needed", addon: "Equipment package — VFD (and heat recovery if wanted)",
    meas: "Measure", need: "What it needs", save: "Saving, AZN/yr",
    q2: "2. What baseline and calculation are the saving percentages based on?",
    a2: (p, t) => `The baseline is your uploaded file itself: the meter's annual sum for ${p} is ${t} kWh. Each measure's base is the part of that sum the measure acts on: the equipment group's normal use (waste receipts removed) or the measured hours. Percent = saving ÷ that base. Each row's step-by-step arithmetic opens when you click a card on the “Before and after” tab.`,
    base: "Base, kWh", from: "Where the base comes from", pct: "Percent",
    q3: "3. What is the up-front cost for an N-room building and how many years until it pays back?",
    a3: "The calculator takes the saving per room from this building's data and multiplies it by the number of rooms you choose. Unit prices can be edited. Component prices are from distributors; assembly and labour are team estimates.",
    rooms: "Rooms", ahus: "AHUs", pumps: "Pumps (for VFD)", withVfd: "Include the equipment package (VFD)", withVav: "Also buy VAV boxes (building has none)", withRec: "Also buy heat recovery",
    cost: "Up-front cost", annual: "Annual saving", payback: "Payback", years: "yr", tenY: "Net over 10 years", total: "Total",
    unit: "Unit prices (AZN) — editable", perRoom: "Saving per room in this building", refRooms: "rooms (this building, assumption: 12 floors × 55)",
    pdfCmp: (a, b) => `The document states a 1.5–2.5 year payback. With this calculation the core package pays back in ${a} years and the equipment package in ${b}. The difference: the document counts only the measured waste, while here the full equipment price is included.`,
    lines: { capsule: "Smart Room Capsule", capsuleLite: "Capsule-Lite (corridor, 1 per 4 rooms)", panel: "Smart Panel Unit (1 per 6 rooms)", install: "Installation", edge: "Edge Server + UPS", commission: "Set-up, integration, training", sw: "Room configuration", ahuVfd: "AHU VFD", pumpVfd: "Pump VFD", vav: "VAV box", recup: "Heat recovery" },
    needs: { plugs: "Panel Unit (socket lines)", waste: "Panel Unit + dashboard", wastework: "Capsule + Panel Unit (sensor fusion)", rooms: "Capsule + Panel Unit", corr: "Capsule-Lite + Panel Unit", setback: "Capsule + thermostat/fan-coil control", free: "AHU outdoor-air damper (most have one)", ahu: "VFD on the AHU + the Capsule's CO₂ sensor", pumps: "VFD on the pumps" },
    src: "Component prices (100-piece):",
  },
  ru: {
    q1: "1. Если в здании нет ЧРП и VAV, нужно ли их устанавливать?",
    a1: "Нет, основная система работает без них. Меры разделены на два пакета. Основному пакету нужны только Капсула + Блок в щите + Edge-сервер: он управляет светом, розеточными линиями, setback и потерями вне рабочего времени. Без ЧРП AHU всё равно можно включать и выключать. Снижение скорости AHU и насосов (ЧРП) и рекуператор — отдельный пакет оборудования, его владелец может добавить вторым этапом. Если ЧРП уже есть, он лишь подключается по Modbus, без затрат.",
    core: "Основной пакет — без ЧРП/VAV", addon: "Пакет оборудования — ЧРП (и рекуператор по желанию)",
    meas: "Мера", need: "Что нужно", save: "Экономия, AZN/год",
    q2: "2. На какой базе и каким расчётом получены проценты экономии?",
    a2: (p, t) => `База — сам загруженный файл: годовая сумма счётчика за ${p} — ${t} кВт·ч. База каждой меры — та часть суммы, на которую мера действует: нормальное потребление группы оборудования (без квитанций потерь) или измеренные часы. Процент = экономия ÷ эта база. Пошаговый расчёт каждой строки открывается по клику на карточку во вкладке «До и после».`,
    base: "База, кВт·ч", from: "Откуда база", pct: "Процент",
    q3: "3. Какие первоначальные затраты для здания из N комнат и за сколько лет окупится?",
    a3: "Калькулятор берёт экономию на комнату из данных этого здания и умножает на выбранное число комнат. Цены за единицу можно менять. Цены компонентов — от дистрибьюторов, сборка и работа — оценка команды.",
    rooms: "Комнат", ahus: "AHU", pumps: "Насосов (для ЧРП)", withVfd: "Включить пакет оборудования (ЧРП)", withVav: "Купить и VAV-боксы (если их нет)", withRec: "Купить и рекуператор",
    cost: "Первоначальные затраты", annual: "Годовая экономия", payback: "Окупаемость", years: "лет", tenY: "Чистый доход за 10 лет", total: "Итого",
    unit: "Цены за единицу (AZN) — можно менять", perRoom: "Экономия на комнату в этом здании", refRooms: "комнат (это здание, допущение: 12 этажей × 55)",
    pdfCmp: (a, b) => `В документе окупаемость 1,5–2,5 года. По этому расчёту основной пакет окупается за ${a} лет, пакет оборудования — за ${b}. Разница: документ учитывает только измеренные потери, а здесь включена полная цена оборудования.`,
    lines: { capsule: "Умная капсула", capsuleLite: "Капсула-Lite (коридор, 1 на 4 комнаты)", panel: "Умный блок в щите (1 на 6 комнат)", install: "Монтаж", edge: "Edge-сервер + ИБП", commission: "Настройка, интеграция, обучение", sw: "Конфигурация комнат", ahuVfd: "ЧРП для AHU", pumpVfd: "ЧРП для насоса", vav: "VAV-бокс", recup: "Рекуператор" },
    needs: { plugs: "Блок в щите (розетки)", waste: "Блок в щите + панель", wastework: "Капсула + блок (Sensor Fusion)", rooms: "Капсула + блок в щите", corr: "Капсула-Lite + блок", setback: "Капсула + управление термостатом/фанкойлом", free: "Клапан наружного воздуха AHU (есть почти везде)", ahu: "ЧРП на AHU + датчик CO₂ капсулы", pumps: "ЧРП на насосы" },
    src: "Цены компонентов (партия 100 шт.):",
  },
};
const SOURCES = [
  ["Sensirion SCD40 — Farnell", "https://il.farnell.com/sensirion/scd40-d-r1/gas-detection-sensor-co2-40000ppm/dp/3677905", "≈ $16.6"],
  ["HLK-LD2410B mmWave — LCSC", "https://www.lcsc.com/product-detail/C5183132.html", "≈ $3.7"],
  ["ESP32-C6-WROOM-1 — LCSC", "https://www.lcsc.com/product-detail/C5366877.html", "≈ $3.3"],
  ["ADE7953 — DigiKey", "https://www.digikey.com.au/en/products/detail/analog-devices-inc/ADE7953ACPZ/2700176", "≈ $4.7"],
  ["Danfoss FC-102 HVAC VFD (4 kW list price) — Pacific Automation", "https://pacificautomation.com.au/danfoss-fc-102-hvac-variable-speed-drive-11kw-15hp-380-480v-ac-3-phase-ip21-no-brake-graphical-display/", "AU$2 032"],
  ["AHU VFD retrofit, ≈ $5 000 installed — ACHR News", "https://www.achrnews.com/articles/90959-contractor-helps-confirm-vfd-savings", "≈ $5 000"],
];

function Card({ q, children, d = 0 }) {
  return (
    <Rv d={d} className="rounded-[22px] border border-line bg-surface p-6 sm:p-8">
      <h3 className="display text-[clamp(22px,2.4vw,30px)] leading-tight">{q}</h3>
      <div className="mt-3">{children}</div>
    </Rv>
  );
}

function Num({ label, value, onChange, min = 0, max = 100000, step = 1, w = "w-28" }) {
  return (
    <label className="flex items-center justify-between gap-3 text-[13px]">
      <span className="min-w-0">{label}</span>
      <input type="number" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Math.max(min, Math.min(max, +e.target.value || 0)))}
        className={`${w} rounded-md border border-line bg-white px-2 py-1 text-right font-mono text-[13px]`} />
    </label>
  );
}

export default function IdeaCost({ I, f, t, lang, measureText, D }) {
  const T = TX[lang] || TX.az;
  const M = Object.fromEntries(I.measures.map((m) => [m.id, m]));
  const refRooms = I.sim.P.rooms || 660;
  const coreAzn = CORE.reduce((s, k) => s + (M[k]?.azn || 0), 0);
  const addonAzn = ADDON.reduce((s, k) => s + (M[k]?.azn || 0), 0);
  const recAzn = M.recup?.azn || 0;

  const [rooms, setRooms] = useState(100);
  const [ahus, setAhus] = useState(2);
  const [pumps, setPumps] = useState(2);
  const [vfd, setVfd] = useState(true);
  const [vav, setVav] = useState(false);
  const [rec, setRec] = useState(false);
  const [P, setP] = useState(PRICE);
  const setPrice = (k) => (v) => setP((o) => ({ ...o, [k]: v }));

  const c = (() => {
    const nLite = Math.ceil(rooms / 4), nPanel = Math.ceil(rooms / 6);
    const core = [
      [T.lines.capsule, rooms, P.capsule], [T.lines.capsuleLite, nLite, P.capsuleLite], [T.lines.panel, nPanel, P.panel],
      [T.lines.install, 1, rooms * P.capsuleInst + nLite * P.capsuleInst + nPanel * P.panelInst],
      [T.lines.edge, 1, P.edge], [T.lines.commission, 1, P.commission], [T.lines.sw, rooms, P.perRoomSw],
    ];
    const addon = [
      ...(vfd ? [[T.lines.ahuVfd, ahus, P.ahuVfd], [T.lines.pumpVfd, pumps, P.pumpVfd]] : []),
      ...(vav ? [[T.lines.vav, rooms, P.vav]] : []),
      ...(rec ? [[T.lines.recup, ahus, P.recup]] : []),
    ];
    const sum = (a) => a.reduce((s, [, n, p]) => s + n * p, 0);
    const k = rooms / refRooms;
    const sCore = coreAzn * k, sAdd = (vfd ? addonAzn * k : 0) + (rec ? recAzn * k : 0);
    const cCore = sum(core), cAdd = sum(addon);
    return { core, addon, cCore, cAdd, sCore, sAdd, pbCore: cCore / Math.max(1, sCore), pbAdd: cAdd ? cAdd / Math.max(1, sAdd) : 0, pbAll: (cCore + cAdd) / Math.max(1, sCore + sAdd) };
  })();

  const per = I.before.period && I.before.period.from ? `${f.dfmt(I.before.period.from)} – ${f.dfmt(I.before.period.to)}` : "";
  const title = (m) => measureText(m, lang, f, D).title;
  const pkgRows = (ids) => ids.filter((k) => M[k]).map((k) => (
    <tr key={k} className="border-b border-line/60"><td className="py-2 pr-4">{title(M[k])}</td><td className="py-2 pr-4 text-muted">{T.needs[k]}</td><td className="whitespace-nowrap py-2 text-right font-mono text-ok">{f.nf(M[k].azn)}</td></tr>
  ));
  const bar = (v, max, col) => <div className="h-2 rounded-full" style={{ width: `${Math.max(1, (v / max) * 100)}%`, background: col }} />;
  const yrs = (v) => (isFinite(v) && v > 0 ? f.nf(v, 1) : "—");

  return (
    <div className="ix space-y-6">
      <Card q={T.q1}>
        <p className="max-w-4xl text-[14.5px] leading-relaxed text-ink/85">{T.a1}</p>
        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          {[[T.core, CORE, coreAzn, "bg-ok/10 text-ok"], [T.addon, ADDON, addonAzn, "bg-petrol/10 text-petrol"]].map(([h, ids, tot, tone]) => (
            <div key={h} className="rounded-2xl border border-line p-4">
              <div className={`inline-flex rounded-full px-3 py-1 text-[12.5px] font-semibold ${tone}`}>{h}</div>
              <table className="tbl tbl-wide mt-3 text-[13px]">
                <thead><tr><th>{T.meas}</th><th>{T.need}</th><th className="text-right">{T.save}</th></tr></thead>
                <tbody>{pkgRows(ids)}</tbody>
                <tfoot><tr><td className="pt-2 font-semibold">{T.total}</td><td /><td className="whitespace-nowrap pt-2 text-right font-mono font-semibold text-ok">{f.nf(tot)}</td></tr></tfoot>
              </table>
              {ids === ADDON && M.recup && <p className="mt-2 text-[12.5px] text-muted">+ {title(M.recup)}: {f.nf(recAzn)} AZN/{T.years} ({t.gasw})</p>}
            </div>
          ))}
        </div>
      </Card>

      <Card q={T.q2} d={80}>
        <p className="max-w-4xl text-[14.5px] leading-relaxed text-ink/85">{T.a2(per, f.nf(I.before.total))}</p>
        <div className="mt-4 overflow-x-auto">
          <table className="tbl tbl-wide text-[13px]">
            <thead><tr><th>{T.meas}</th><th className="text-right">{T.base}</th><th>{T.from}</th><th className="text-right">{t.save_k}, {f.u.kwh}</th><th className="text-right">{T.pct}</th><th className="text-right">AZN</th></tr></thead>
            <tbody>
              {I.measures.filter((m) => m.basis !== "nodata").map((m) => (
                <tr key={m.id}>
                  <td className="pr-3">{title(m)}</td>
                  <td className="whitespace-nowrap text-right font-mono">{f.nf(m.before)}</td>
                  <td className="text-muted">{t.basis[m.basis]}</td>
                  <td className="whitespace-nowrap text-right font-mono">{m.fuel === "gas" ? `${f.nf(m.m3)} m³` : f.nf(m.save)}</td>
                  <td className="whitespace-nowrap text-right font-mono">{f.pct(m.pct, 1)}</td>
                  <td className="whitespace-nowrap text-right font-mono text-ok">{f.nf(m.azn)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card q={T.q3} d={160}>
        <p className="max-w-4xl text-[14.5px] leading-relaxed text-ink/85">{T.a3}</p>
        <p className="mt-2 font-mono text-[12.5px] text-muted">{T.perRoom}: {f.nf((coreAzn + addonAzn) / refRooms, 1)} AZN/{T.years} = {f.nf(coreAzn + addonAzn)} AZN ÷ {f.nf(refRooms)} {T.refRooms}</p>
        <div className="mt-5 grid gap-6 lg:grid-cols-[320px_1fr]">
          <div className="space-y-3 rounded-2xl border border-line bg-paper/60 p-4">
            <label className="block text-[13px]">
              <div className="flex justify-between"><span>{T.rooms}</span><b className="font-mono">{rooms}</b></div>
              <input type="range" min={10} max={1000} step={10} value={rooms} onChange={(e) => { const n = +e.target.value; setRooms(n); setAhus(Math.max(1, Math.ceil(n / 50))); setPumps(Math.max(1, Math.ceil(n / 100))); }} className="mt-1 w-full accent-[#0b3b4f]" />
            </label>
            <Num label={T.ahus} value={ahus} onChange={setAhus} min={1} max={50} w="w-20" />
            <Num label={T.pumps} value={pumps} onChange={setPumps} min={0} max={50} w="w-20" />
            {[[T.withVfd, vfd, setVfd], [T.withVav, vav, setVav], [T.withRec, rec, setRec]].map(([l, v, s]) => (
              <label key={l} className="flex items-center gap-2 text-[13px]"><input type="checkbox" checked={v} onChange={(e) => s(e.target.checked)} className="h-4 w-4 accent-[#0b3b4f]" />{l}</label>
            ))}
            <details className="pt-1">
              <summary className="cursor-pointer text-[12.5px] font-medium text-petrol">{T.unit}</summary>
              <div className="mt-2 space-y-1.5">
                {Object.keys(PRICE).map((k) => <Num key={k} label={T.lines[k] || ({ capsuleInst: `${T.lines.install} · ${T.lines.capsule}`, panelInst: `${T.lines.install} · ${T.lines.panel}`, perRoomSw: T.lines.sw })[k]} value={P[k]} onChange={setPrice(k)} w="w-24" />)}
              </div>
            </details>
          </div>
          <div>
            <div className="grid gap-3 sm:grid-cols-3">
              {[[T.core, c.cCore, c.sCore, c.pbCore], [T.addon.split(" — ")[0], c.cAdd, c.sAdd, c.pbAdd], [T.total, c.cCore + c.cAdd, c.sCore + c.sAdd, c.pbAll]].map(([h, cost, s, pb], i) => (
                <div key={i} className={`rounded-2xl border p-4 ${i === 2 ? "border-ok/40 bg-ok/[0.06]" : "border-line"}`}>
                  <div className="text-[12px] font-semibold text-muted">{h.split(" — ")[0]}</div>
                  <div className="mt-2 text-[11px] uppercase tracking-wide text-muted">{T.cost}</div><div className="display text-[22px]">{f.nf(cost)} <small className="text-[12px]">AZN</small></div>
                  <div className="mt-1.5 text-[11px] uppercase tracking-wide text-muted">{T.annual}</div><div className="font-mono text-[14px] text-ok">{f.nf(s)} AZN</div>
                  <div className="mt-1.5 text-[11px] uppercase tracking-wide text-muted">{T.payback}</div><div className="display text-[26px] text-petrol">{yrs(pb)} <small className="text-[12px]">{T.years}</small></div>
                  <div className="mt-1 font-mono text-[11.5px] text-muted">{T.tenY}: {f.nf(s * 10 - cost)} AZN</div>
                </div>
              ))}
            </div>
            <div className="mt-4 overflow-x-auto">
              <table className="tbl tbl-wide text-[13px]">
                <tbody>
                  {[...c.core, ...c.addon].map(([l, n, p], i) => (
                    <tr key={i}><td className="pr-3">{l}</td><td className="whitespace-nowrap text-right font-mono text-muted">{n > 1 ? `${f.nf(n)} × ${f.nf(p)}` : ""}</td><td className="w-[40%]">{bar(n * p, c.cCore + c.cAdd, i < c.core.length ? "#1e7a4f" : "#1f6f8b")}</td><td className="whitespace-nowrap text-right font-mono">{f.nf(n * p)} AZN</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-4 rounded-xl bg-paper/70 p-3 text-[13px] leading-relaxed text-muted">{T.pdfCmp(yrs(c.pbCore), yrs(c.pbAdd))}</p>
            <div className="mt-4 text-[12px] text-muted">
              <div className="font-semibold">{T.src}</div>
              <ul className="mt-1 space-y-0.5">{SOURCES.map(([n, u, p]) => <li key={u}><a href={u} target="_blank" rel="noreferrer" className="link-u">{n}</a> · {p}</li>)}</ul>
              <div className="mt-1">1 USD = {USD} AZN</div>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}

/* core-package cost for n rooms (same lines as the calculator, default prices) */
export function coreCost(n, P = PRICE) {
  const nLite = Math.ceil(n / 4), nPanel = Math.ceil(n / 6);
  return n * P.capsule + nLite * P.capsuleLite + nPanel * P.panel + (n + nLite) * P.capsuleInst + nPanel * P.panelInst + P.edge + P.commission + n * P.perRoomSw;
}
