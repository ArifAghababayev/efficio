/* "Əsas ideya" › Otaqlar və zonalar — the user adds a room/zone with 3–4 choices (name, zone type,
   schedule, optional capacity); the system fills in everything else: devices, time rules from the
   schedule, estimated annual energy, the devices' own use and the expected net saving. */
import { useEffect, useState } from "react";
import { Plus, Trash2, X, Clock, Cpu, Zap, Sparkles, Building2, ArrowRight } from "lucide-react";
import { Rv } from "./IdeaVisual.jsx";
import { TYPES, DEF_CAP, DEF_AREA, saveZones, saveBldg, loadZones, loadBldg } from "../core/zones.js";

const SCHED = ["std", "custom", "always", "event"];

const TX = {
  az: {
    title: "Otaqlar və zonalar", add: "Otaq / Zona əlavə et", name: "Ad / nömrə", namePh: "məs. Otaq 408, Növbətçi İT otağı", type: "Zona tipi", sched: "İş qrafiki", from: "Başlayır", to: "Bitir", cap: "Adam tutumu (istəyə bağlı)", count: "Otaq sayı", area: "Bir otağın sahəsi, m²", m2: "m²", rooms: "otaq", bldg: "Bina", bRooms: "Binada otaq sayı", bArea: "Ümumi sahə, m²", bFile: (r, a) => `Fayldan / standart: ${r} otaq · ${a} m²`, bReset: "Fayldakı rəqəmlərə qaytar", apply: "Tətbiq et", effect: "«Əvvəl və sonra»-ya təsiri", effBase: "Zonasız", effNow: "Zonalarla", effDelta: "Fərq", effGo: "Əvvəl və sonra-ya bax", overW: "Zonaların sahəsi binanın sahəsindən böyükdür — təsir binanın sahəsinə görə kiçildildi.", zArea: "Zonaların sahəsi", save: "Əlavə et", cancel: "Ləğv et",
    types: { office: "İş otağı", corridor: "Dəhliz", sanitary: "Sanitar qovşaq", hall: "Akt zalı", server: "Server / Mühafizə (24/7)" },
    scheds: { std: "Standart 08:00–18:00", custom: "Fərdi saat", always: "24/7", event: "Yalnız tədbir vaxtı" },
    examples: "Tez misallar:", ex: [["Otaq 408", "office", "custom", "09:00", "21:00", 8, 1, 24], ["Növbətçi İT otağı", "server", "always", "", "", 2, 1, 20], ["Kiçik akt zalı", "hall", "event", "", "", 60, 1, 150]],
    auto: "Sistem avtomatik yazdı", dev: "Avadanlıq", rules: "Zaman qaydaları", energy: "Enerji", kwh: "Təxmini illik istehlak", own: "Qurğuların öz sərfi", saving: "Gözlənilən xalis qənaət",
    devs: { capStd: "Kapsul-Standart", capLite: "Kapsul-Lite", capMini: "Kapsul-Mini", capPro: "Kapsul-Pro (3D ToF)", sat: "Divar Peyki", panel: "Şit Bloku (xətt payı)" },
    untouch: "24/7 toxunulmaz: heç bir xətt kəsilmir, yalnız ölçülür və nasazlıqda xəbərdarlıq verilir.",
    r: { start: "Optimum Start", purge: "Pre-purge (qısa təzə hava)", stage: "Pilləli sönmə (boşalanda 0–3 / 5–7 / 10–15 / 15–20 dəq)", night: "Gecə qoruması", prep: "Tədbirdən 30–45 dəq əvvəl hazırlıq", deep: "Tədbir yoxdursa Deep Sleep", occ: "Yalnız adam olanda: işıq və VAV mövcudluğa görə" },
    total: "Cəmi", empty: "Hələ zona yoxdur. «Otaq / Zona əlavə et» düyməsini basın və ya misallardan birini seçin.", del: "Sil",
    note: (k) => `Hesab bu binanın datasından: orta hesabla ${k} kVt·saat/m² ildə. Zona tipi, sahəsi, otaq sayı və iş saatları bu rəqəmi böyüdüb-kiçildir. Qənaət faizi «Əvvəl və sonra» tabındakı uyğun tədbirlərdən gəlir; zonanın fərqi isə «Əvvəl və sonra»-dakı xalis qənaətə əlavə olunur.`,
    hrs: "saat/həftə", pers: "nəfər",
  },
  en: {
    title: "Rooms and zones", add: "Add room / zone", name: "Name / number", namePh: "e.g. Room 408, IT duty room", type: "Zone type", sched: "Schedule", from: "From", to: "To", cap: "Capacity (optional)", count: "Number of rooms", area: "Area of one room, m²", m2: "m²", rooms: "rooms", bldg: "Building", bRooms: "Rooms in the building", bArea: "Total floor area, m²", bFile: (r, a) => `From the file / default: ${r} rooms · ${a} m²`, bReset: "Back to the file figures", apply: "Apply", effect: "Effect on “Before and after”", effBase: "Without zones", effNow: "With zones", effDelta: "Difference", effGo: "Open Before and after", overW: "The zones are larger than the building — the effect was scaled down to the building area.", zArea: "Zone area", save: "Add", cancel: "Cancel",
    types: { office: "Office", corridor: "Corridor", sanitary: "Washroom", hall: "Assembly hall", server: "Server / security (24/7)" },
    scheds: { std: "Standard 08:00–18:00", custom: "Custom hours", always: "24/7", event: "Events only" },
    examples: "Quick examples:", ex: [["Room 408", "office", "custom", "09:00", "21:00", 8, 1, 24], ["IT duty room", "server", "always", "", "", 2, 1, 20], ["Small assembly hall", "hall", "event", "", "", 60, 1, 150]],
    auto: "Filled in automatically", dev: "Devices", rules: "Time rules", energy: "Energy", kwh: "Estimated annual use", own: "Devices' own use", saving: "Expected net saving",
    devs: { capStd: "Capsule-Standard", capLite: "Capsule-Lite", capMini: "Capsule-Mini", capPro: "Capsule-Pro (3D ToF)", sat: "Wall Satellite", panel: "Panel Unit (line share)" },
    untouch: "24/7 untouchable: no line is ever cut; it is only metered and faults raise an alert.",
    r: { start: "Optimum Start", purge: "Pre-purge (short fresh-air flush)", stage: "Staged switch-off (when empty 0–3 / 5–7 / 10–15 / 15–20 min)", night: "Night protection", prep: "Preparation 30–45 min before an event", deep: "Deep Sleep when no event", occ: "Only when occupied: light and VAV by presence" },
    total: "Total", empty: "No zones yet. Press “Add room / zone” or pick an example.", del: "Delete",
    note: (k) => `Computed from this building's data: on average ${k} kWh per m² a year. The zone type, area, room count and hours scale this. The saving share comes from the matching measures on the “Before and after” tab; each zone's difference is added to the net saving there.`,
    hrs: "h/week", pers: "people",
  },
  ru: {
    title: "Комнаты и зоны", add: "Добавить комнату / зону", name: "Название / номер", namePh: "напр. Комната 408, дежурная IT", type: "Тип зоны", sched: "График", from: "С", to: "До", cap: "Вместимость (необязательно)", count: "Количество комнат", area: "Площадь одной комнаты, м²", m2: "м²", rooms: "комн.", bldg: "Здание", bRooms: "Комнат в здании", bArea: "Общая площадь, м²", bFile: (r, a) => `Из файла / по умолчанию: ${r} комн. · ${a} м²`, bReset: "Вернуть цифры из файла", apply: "Применить", effect: "Влияние на «До и после»", effBase: "Без зон", effNow: "С зонами", effDelta: "Разница", effGo: "Открыть «До и после»", overW: "Зоны больше здания — влияние уменьшено до площади здания.", zArea: "Площадь зон", save: "Добавить", cancel: "Отмена",
    types: { office: "Кабинет", corridor: "Коридор", sanitary: "Санузел", hall: "Актовый зал", server: "Сервер / охрана (24/7)" },
    scheds: { std: "Стандарт 08:00–18:00", custom: "Свои часы", always: "24/7", event: "Только мероприятия" },
    examples: "Быстрые примеры:", ex: [["Комната 408", "office", "custom", "09:00", "21:00", 8, 1, 24], ["Дежурная IT", "server", "always", "", "", 2, 1, 20], ["Малый актовый зал", "hall", "event", "", "", 60, 1, 150]],
    auto: "Заполнено автоматически", dev: "Оборудование", rules: "Правила по времени", energy: "Энергия", kwh: "Оценка годового потребления", own: "Собственное потребление", saving: "Ожидаемая чистая экономия",
    devs: { capStd: "Капсула-Standard", capLite: "Капсула-Lite", capMini: "Капсула-Mini", capPro: "Капсула-Pro (3D ToF)", sat: "Настенный «Спутник»", panel: "Блок в щите (доля линии)" },
    untouch: "24/7 неприкосновенно: линии не отключаются, только измеряются, при неисправности — оповещение.",
    r: { start: "Optimum Start", purge: "Pre-purge (короткая продувка)", stage: "Ступенчатое отключение (пусто 0–3 / 5–7 / 10–15 / 15–20 мин)", night: "Ночная защита", prep: "Подготовка за 30–45 мин до события", deep: "Deep Sleep без событий", occ: "Только при людях: свет и VAV по присутствию" },
    total: "Итого", empty: "Зон пока нет. Нажмите «Добавить комнату / зону» или выберите пример.", del: "Удалить",
    note: (k) => `Расчёт по данным здания: в среднем ${k} кВт·ч на м² в год. Тип зоны, площадь, число комнат и часы масштабируют это число. Доля экономии — из соответствующих мер на вкладке «До и после»; разница каждой зоны добавляется к чистой экономии там.`,
    hrs: "ч/нед.", pers: "чел.",
  },
};

export default function Zones({ I, f, lang }) {
  const T = TX[lang] || TX.az;
  const zones = loadZones();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", type: "office", sched: "std", from: "09:00", to: "21:00", cap: "", count: "1", area: "" });
  const persist = (z) => saveZones(z);
  const add = (z) => persist([...zones, { id: Date.now() + Math.random(), ...z }]);
  const ZZ = I.zones || { list: [], delta: 0, area: 0, rooms: 0, over: 1 };
  const D = ZZ.list;
  const tot = D.reduce((a, { d }) => ({ kwh: a.kwh + d.kwh, own: a.own + d.own, net: a.net + d.net, area: a.area + d.area, count: a.count + d.count }), { kwh: 0, own: 0, net: 0, area: 0, count: 0 });
  /* building totals: edited locally, applied on blur / Enter / button */
  const bl = loadBldg();
  const [bf, setBf] = useState({ rooms: String(bl.rooms || I.before.rooms || 660), area: String(bl.area || I.before.area) });
  useEffect(() => { setBf({ rooms: String(I.before.rooms || 660), area: String(Math.round(I.before.area)) }); }, [I.before.rooms, I.before.area]);
  const applyB = () => { const r = Math.round(+bf.rooms), a = Math.round(+bf.area); saveBldg({ rooms: r > 0 && r <= 20000 ? r : undefined, area: a > 0 && a <= 2000000 ? a : undefined }); };
  const changedB = Math.round(+bf.rooms) !== (I.before.rooms || 660) || Math.round(+bf.area) !== Math.round(I.before.area);
  const fileRooms = 660, fileArea = I.before.areaFile || I.before.area;
  const setF = (k) => (e) => setForm((o) => ({ ...o, [k]: e.target.value }));
  const field = "mt-1 w-full rounded-md border border-line bg-white px-2.5 py-2 text-[14px]";
  return (
    <div className="ix space-y-6">
      <Rv className="flex flex-wrap items-end justify-between gap-4">
        <h3 className="display text-[clamp(26px,3vw,38px)] leading-tight">{T.title}</h3>
        {!open && <button onClick={() => setOpen(true)} className="inline-flex h-11 items-center gap-2 rounded-xl bg-petrol px-5 text-[14px] font-medium text-white shadow-[0_12px_30px_-14px_rgba(11,59,79,.8)] hover:bg-ink"><Plus size={17} />{T.add}</button>}
      </Rv>

      <div className="grid gap-4 lg:grid-cols-[1fr_1.2fr]">
        <div className="rounded-[20px] border border-line bg-surface p-5">
          <div className="flex items-center gap-2 text-[13px] font-semibold"><Building2 size={16} className="text-petrol" />{T.bldg}</div>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <label className="text-[12.5px] text-muted">{T.bRooms}<input type="number" min="1" value={bf.rooms} onChange={(e) => setBf((o) => ({ ...o, rooms: e.target.value }))} onBlur={applyB} onKeyDown={(e) => e.key === "Enter" && applyB()} className={field + " font-mono text-ink"} /></label>
            <label className="text-[12.5px] text-muted">{T.bArea}<input type="number" min="1" value={bf.area} onChange={(e) => setBf((o) => ({ ...o, area: e.target.value }))} onBlur={applyB} onKeyDown={(e) => e.key === "Enter" && applyB()} className={field + " font-mono text-ink"} /></label>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-muted">
            <span>{T.bFile(f.nf(fileRooms), f.nf(fileArea))}</span>
            {changedB && <button onClick={applyB} className="font-medium text-petrol underline">{T.apply}</button>}
            {(bl.rooms || bl.area) && <button onClick={() => saveBldg(null)} className="underline">{T.bReset}</button>}
          </div>
        </div>
        <div className="rounded-[20px] border border-line bg-surface p-5">
          <div className="text-[13px] font-semibold">{T.effect}</div>
          <div className="mt-3 grid grid-cols-3 gap-3">
            <div className="rounded-xl bg-paper/70 p-3"><div className="text-[11.5px] text-muted">{T.effBase}</div><div className="mt-1 font-mono text-[15px] font-semibold">{f.nf(I.base.net)}</div><div className="text-[11.5px] text-muted">{f.u.kwh} · {f.pct(I.base.pct, 1)}</div></div>
            <div className="rounded-xl bg-ok/10 p-3"><div className="text-[11.5px] text-ok">{T.effNow}</div><div className="mt-1 font-mono text-[15px] font-semibold text-ok">{f.nf(I.after.net)}</div><div className="text-[11.5px] text-muted">{f.u.kwh} · {f.pct(I.after.pct, 1)} · {f.nf(I.after.netAzn)} AZN</div></div>
            <div className="rounded-xl bg-paper/70 p-3"><div className="text-[11.5px] text-muted">{T.effDelta}</div><div className={`mt-1 font-mono text-[15px] font-semibold ${ZZ.delta < 0 ? "text-waste" : ZZ.delta > 0 ? "text-ok" : ""}`}>{ZZ.delta > 0 ? "+" : ""}{f.nf(ZZ.delta)}</div><div className="text-[11.5px] text-muted">{f.u.kwh} · {ZZ.delta > 0 ? "+" : ""}{f.nf(ZZ.delta * I.tariff)} AZN</div></div>
          </div>
          {ZZ.over < 1 && <p className="mt-2 text-[12px] text-waste">{T.overW}</p>}
          <a href="#/app/idea/0" className="mt-3 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-petrol hover:underline">{T.effGo}<ArrowRight size={13} /></a>
        </div>
      </div>

      {open && (
        <div className="ix-fade rounded-[20px] border-2 border-petrol/40 bg-surface p-5 shadow-[0_20px_50px_-28px_rgba(11,59,79,.55)] sm:p-6">
          <div className="grid gap-4 md:grid-cols-3">
            <label className="text-[13px] font-medium">{T.name}<input autoFocus value={form.name} onChange={setF("name")} placeholder={T.namePh} className={field} /></label>
            <label className="text-[13px] font-medium">{T.type}<select value={form.type} onChange={setF("type")} className={field}>{TYPES.map((k) => <option key={k} value={k}>{T.types[k]}</option>)}</select></label>
            <div className="text-[13px] font-medium">{T.sched}
              <select value={form.type === "server" ? "always" : form.sched} disabled={form.type === "server"} onChange={setF("sched")} className={field}>{SCHED.map((k) => <option key={k} value={k}>{T.scheds[k]}</option>)}</select>
              {form.sched === "custom" && form.type !== "server" && (
                <div className="mt-2 flex items-center gap-2"><input type="time" value={form.from} onChange={setF("from")} aria-label={T.from} className="w-full rounded-md border border-line bg-white px-2 py-1.5 font-mono text-[13px]" /><span>–</span><input type="time" value={form.to} onChange={setF("to")} aria-label={T.to} className="w-full rounded-md border border-line bg-white px-2 py-1.5 font-mono text-[13px]" /></div>
              )}
            </div>
            <label className="text-[13px] font-medium">{T.cap}<input type="number" min="0" max="2000" value={form.cap} onChange={setF("cap")} placeholder={String(DEF_CAP[form.type] || "")} className={field} /></label>
            <label className="text-[13px] font-medium">{T.count}<input type="number" min="1" max="5000" value={form.count} onChange={setF("count")} className={field} /></label>
            <label className="text-[13px] font-medium">{T.area}<input type="number" min="1" max="20000" value={form.area} onChange={setF("area")} placeholder={String(DEF_AREA[form.type])} className={field} /></label>
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            <button onClick={() => { add({ ...form, name: form.name.trim() || T.types[form.type], sched: form.type === "server" ? "always" : form.sched }); setOpen(false); setForm((o) => ({ ...o, name: "", cap: "", count: "1", area: "" })); }} className="inline-flex h-10 items-center gap-2 rounded-lg bg-petrol px-5 text-[14px] font-medium text-white hover:bg-ink"><Plus size={15} />{T.save}</button>
            <button onClick={() => setOpen(false)} className="inline-flex h-10 items-center gap-2 rounded-lg border border-line px-4 text-[14px] hover:bg-ink/5"><X size={15} />{T.cancel}</button>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 text-[13px]">
        <span className="text-muted">{T.examples}</span>
        {T.ex.map(([name, type, sched, from, to, cap, count, area]) => (
          <button key={name} onClick={() => add({ name, type, sched, from, to, cap, count, area })} className="inline-flex h-8 items-center gap-1.5 rounded-full border border-line bg-surface px-3 hover:bg-petrol hover:text-white"><Sparkles size={13} />{name} · {T.scheds[sched]}{sched === "custom" ? ` ${from}–${to}` : ""}</button>
        ))}
      </div>

      {!D.length ? <div className="rounded-[20px] border border-dashed border-line p-8 text-center text-[14px] text-muted">{T.empty}</div> : (
        <div className="grid gap-4 lg:grid-cols-2">
          {D.map(({ z, d }) => (
            <article key={z.id} className="ix-fade rounded-[20px] border border-line bg-surface p-5">
              <header className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  <h4 className="text-[17px] font-semibold leading-tight">{z.name}{d.count > 1 ? ` ×${d.count}` : ""}</h4>
                  <div className="mt-1 text-[12.5px] text-muted">{T.types[z.type]} · {z.sched === "custom" ? `${z.from}–${z.to}` : T.scheds[z.sched]}{d.cap ? ` · ${d.cap} ${T.pers}` : ""} · {f.nf(d.weekH)} {T.hrs}</div><div className="mt-0.5 font-mono text-[12px] text-ink/80">{f.nf(d.count)} {T.rooms} × {f.nf(d.area1)} {T.m2} = {f.nf(d.area)} {T.m2}</div>
                </div>
                <button onClick={() => persist(zones.filter((x) => x.id !== z.id))} aria-label={T.del} className="grid h-8 w-8 place-items-center rounded-md text-muted hover:bg-waste-tint hover:text-waste"><Trash2 size={15} /></button>
              </header>
              <div className="mt-3 text-[11px] font-semibold uppercase tracking-wide text-petrol">{T.auto}</div>
              <div className="mt-2 grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl bg-paper/70 p-3"><div className="flex items-center gap-1.5 text-[11.5px] text-muted"><Cpu size={13} />{T.dev}</div><ul className="mt-1 space-y-0.5 text-[13px]">{d.devs.map(([k]) => <li key={k}>{T.devs[k]}</li>)}</ul></div>
                <div className="rounded-xl bg-paper/70 p-3"><div className="flex items-center gap-1.5 text-[11.5px] text-muted"><Clock size={13} />{T.rules}</div>
                  <ul className="mt-1 space-y-1 text-[12.5px] leading-snug">{d.rules.map(([k, v]) => <li key={k}>{v && <b className="font-mono">{v.split(" → ")[0]} </b>}{T.r[k] || T[k]}{v && v.includes("→") ? ` ${v.split(" → ")[1]}` : ""}</li>)}</ul></div>
                <div className="rounded-xl bg-paper/70 p-3"><div className="flex items-center gap-1.5 text-[11.5px] text-muted"><Zap size={13} />{T.energy}</div>
                  <div className="mt-1 text-[12.5px]">{T.kwh}: <b className="font-mono">{f.nf(d.kwh)}</b> {f.u.kwh}</div>
                  <div className="text-[12.5px]">{T.own}: <b className="font-mono">{f.nf(d.own, 1)}</b> {f.u.kwh} ({f.nf(d.ownW, 2)} W)</div>
                  <div className="text-[12.5px] text-ok">{T.saving}: <b className="font-mono">{f.pct(d.kwh ? d.net / d.kwh : 0, 1)}</b> · {f.nf(d.net)} {f.u.kwh} · {f.nf(d.net * I.tariff)} AZN</div></div>
              </div>
            </article>
          ))}
        </div>
      )}
      {D.length > 0 && (
        <div className="overflow-x-auto rounded-[20px] border border-line bg-surface p-5">
          <table className="tbl tbl-wide text-[13px]">
            <thead><tr><th>{T.name}</th><th>{T.type}</th><th className="text-right">{T.zArea}</th><th className="text-right">{T.kwh}</th><th className="text-right">{T.own}</th><th className="text-right">{T.saving}</th><th className="text-right">AZN</th></tr></thead>
            <tbody>{D.map(({ z, d }) => <tr key={z.id}><td>{z.name}</td><td className="text-muted">{T.types[z.type]}</td><td className="text-right font-mono">{f.nf(d.count)} × {f.nf(d.area1)} = {f.nf(d.area)}</td><td className="text-right font-mono">{f.nf(d.kwh)}</td><td className="text-right font-mono">{f.nf(d.own, 1)}</td><td className="text-right font-mono">{f.nf(d.net)} ({f.pct(d.kwh ? d.net / d.kwh : 0, 1)})</td><td className="text-right font-mono text-ok">{f.nf(d.net * I.tariff)}</td></tr>)}</tbody>
            <tfoot><tr><td className="pt-2 font-semibold">{T.total}</td><td /><td className="pt-2 text-right font-mono">{f.nf(tot.count)} {T.rooms} · {f.nf(tot.area)} {T.m2}</td><td className="pt-2 text-right font-mono font-semibold">{f.nf(tot.kwh)}</td><td className="pt-2 text-right font-mono">{f.nf(tot.own, 1)}</td><td className="pt-2 text-right font-mono font-semibold">{f.nf(tot.net)} ({f.pct(tot.kwh ? tot.net / tot.kwh : 0, 1)})</td><td className="pt-2 text-right font-mono font-semibold text-ok">{f.nf(tot.net * I.tariff)}</td></tr></tfoot>
          </table>
          <p className="mt-3 text-[12.5px] text-muted">{T.note(f.nf(I.base.perM2, 1))}</p>
        </div>
      )}
    </div>
  );
}
