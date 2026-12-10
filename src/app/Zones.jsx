/* "Əsas ideya" › Otaqlar və zonalar — the user adds a room/zone with 3–4 choices (name, zone type,
   schedule, optional capacity); the system fills in everything else: devices, time rules from the
   schedule, estimated annual energy, the devices' own use and the expected net saving. */
import { useState } from "react";
import { Plus, Trash2, X, Clock, Cpu, Zap, Sparkles } from "lucide-react";
import { Rv } from "./IdeaVisual.jsx";
import { loadSP } from "../core/setpoints.js";

const TYPES = ["office", "corridor", "sanitary", "hall", "server"];
const SCHED = ["std", "custom", "always", "event"];

/* devices per zone type, with their own year-round use (W) */
const DEVICES = {
  office: [["capStd", 0.7], ["panel", 0.27]],
  corridor: [["capLite", 0.45], ["panel", 0.07]],
  sanitary: [["capMini", 0.4], ["panel", 0.07]],
  hall: [["capPro", 2.5], ["sat", 0.9], ["panel", 0.27]],
  server: [["panel", 0.27]],
};
/* how much energy a zone of this type uses compared with an average room of the building */
const LOAD = { office: 1, corridor: 0.5, sanitary: 0.35, hall: 0.3, server: 3 };
const DEF_CAP = { office: 8, corridor: 0, sanitary: 4, hall: 85, server: 2 };

const TX = {
  az: {
    title: "Otaqlar və zonalar", sub: "Siz yalnız 3–4 şey seçirsiniz — avadanlığı, zaman qaydalarını, enerjini və qənaəti sistem özü yazır.",
    add: "Otaq / Zona əlavə et", name: "Ad / nömrə", namePh: "məs. Otaq 408, Növbətçi İT otağı", type: "Zona tipi", sched: "İş qrafiki", from: "Başlayır", to: "Bitir", cap: "Adam tutumu (istəyə bağlı)", save: "Əlavə et", cancel: "Ləğv et",
    types: { office: "İş otağı", corridor: "Dəhliz", sanitary: "Sanitar qovşaq", hall: "Akt zalı", server: "Server / Mühafizə (24/7)" },
    scheds: { std: "Standart 08:00–18:00", custom: "Fərdi saat", always: "24/7", event: "Yalnız tədbir vaxtı" },
    examples: "Tez misallar:", ex: [["Otaq 408", "office", "custom", "09:00", "21:00", 8], ["Növbətçi İT otağı", "server", "always", "", "", 2], ["Kiçik akt zalı", "hall", "event", "", "", 60]],
    auto: "Sistem avtomatik yazdı", dev: "Avadanlıq", rules: "Zaman qaydaları", energy: "Enerji", kwh: "Təxmini illik istehlak", own: "Qurğuların öz sərfi", saving: "Gözlənilən xalis qənaət",
    devs: { capStd: "Kapsul-Standart", capLite: "Kapsul-Lite", capMini: "Kapsul-Mini", capPro: "Kapsul-Pro (3D ToF)", sat: "Divar Peyki", panel: "Şit Bloku (xətt payı)" },
    untouch: "24/7 toxunulmaz: heç bir xətt kəsilmir, yalnız ölçülür və nasazlıqda xəbərdarlıq verilir.",
    r: { start: "Optimum Start", purge: "Pre-purge (qısa təzə hava)", stage: "Pilləli sönmə (boşalanda 0–3 / 5–7 / 10–15 / 15–20 dəq)", night: "Gecə qoruması", prep: "Tədbirdən 30–45 dəq əvvəl hazırlıq", deep: "Tədbir yoxdursa Deep Sleep", occ: "Yalnız adam olanda: işıq və VAV mövcudluğa görə" },
    total: "Cəmi", empty: "Hələ zona yoxdur. «Otaq / Zona əlavə et» düyməsini basın və ya misallardan birini seçin.", del: "Sil",
    note: (r, k) => `Hesab bu binanın datasından: orta otaq ${k} kVt·saat/il (bina ${r} otaq fərz edilir). Zona tipi və iş saatları bu rəqəmi böyüdüb-kiçildir. Qənaət faizi «Əvvəl və sonra» tabındakı uyğun tədbirlərdən gəlir.`,
    hrs: "saat/həftə", pers: "nəfər",
  },
  en: {
    title: "Rooms and zones", sub: "You choose only 3–4 things — the system fills in the devices, time rules, energy and saving by itself.",
    add: "Add room / zone", name: "Name / number", namePh: "e.g. Room 408, IT duty room", type: "Zone type", sched: "Schedule", from: "From", to: "To", cap: "Capacity (optional)", save: "Add", cancel: "Cancel",
    types: { office: "Office", corridor: "Corridor", sanitary: "Washroom", hall: "Assembly hall", server: "Server / security (24/7)" },
    scheds: { std: "Standard 08:00–18:00", custom: "Custom hours", always: "24/7", event: "Events only" },
    examples: "Quick examples:", ex: [["Room 408", "office", "custom", "09:00", "21:00", 8], ["IT duty room", "server", "always", "", "", 2], ["Small assembly hall", "hall", "event", "", "", 60]],
    auto: "Filled in automatically", dev: "Devices", rules: "Time rules", energy: "Energy", kwh: "Estimated annual use", own: "Devices' own use", saving: "Expected net saving",
    devs: { capStd: "Capsule-Standard", capLite: "Capsule-Lite", capMini: "Capsule-Mini", capPro: "Capsule-Pro (3D ToF)", sat: "Wall Satellite", panel: "Panel Unit (line share)" },
    untouch: "24/7 untouchable: no line is ever cut; it is only metered and faults raise an alert.",
    r: { start: "Optimum Start", purge: "Pre-purge (short fresh-air flush)", stage: "Staged switch-off (when empty 0–3 / 5–7 / 10–15 / 15–20 min)", night: "Night protection", prep: "Preparation 30–45 min before an event", deep: "Deep Sleep when no event", occ: "Only when occupied: light and VAV by presence" },
    total: "Total", empty: "No zones yet. Press “Add room / zone” or pick an example.", del: "Delete",
    note: (r, k) => `Computed from this building's data: an average room uses ${k} kWh/yr (the building is assumed to have ${r} rooms). The zone type and hours scale this. The saving percentage comes from the matching measures on the “Before and after” tab.`,
    hrs: "h/week", pers: "people",
  },
  ru: {
    title: "Комнаты и зоны", sub: "Вы выбираете только 3–4 вещи — оборудование, правила по времени, энергию и экономию система заполняет сама.",
    add: "Добавить комнату / зону", name: "Название / номер", namePh: "напр. Комната 408, дежурная IT", type: "Тип зоны", sched: "График", from: "С", to: "До", cap: "Вместимость (необязательно)", save: "Добавить", cancel: "Отмена",
    types: { office: "Кабинет", corridor: "Коридор", sanitary: "Санузел", hall: "Актовый зал", server: "Сервер / охрана (24/7)" },
    scheds: { std: "Стандарт 08:00–18:00", custom: "Свои часы", always: "24/7", event: "Только мероприятия" },
    examples: "Быстрые примеры:", ex: [["Комната 408", "office", "custom", "09:00", "21:00", 8], ["Дежурная IT", "server", "always", "", "", 2], ["Малый актовый зал", "hall", "event", "", "", 60]],
    auto: "Заполнено автоматически", dev: "Оборудование", rules: "Правила по времени", energy: "Энергия", kwh: "Оценка годового потребления", own: "Собственное потребление", saving: "Ожидаемая чистая экономия",
    devs: { capStd: "Капсула-Standard", capLite: "Капсула-Lite", capMini: "Капсула-Mini", capPro: "Капсула-Pro (3D ToF)", sat: "Настенный «Спутник»", panel: "Блок в щите (доля линии)" },
    untouch: "24/7 неприкосновенно: линии не отключаются, только измеряются, при неисправности — оповещение.",
    r: { start: "Optimum Start", purge: "Pre-purge (короткая продувка)", stage: "Ступенчатое отключение (пусто 0–3 / 5–7 / 10–15 / 15–20 мин)", night: "Ночная защита", prep: "Подготовка за 30–45 мин до события", deep: "Deep Sleep без событий", occ: "Только при людях: свет и VAV по присутствию" },
    total: "Итого", empty: "Зон пока нет. Нажмите «Добавить комнату / зону» или выберите пример.", del: "Удалить",
    note: (r, k) => `Расчёт по данным здания: средняя комната — ${k} кВт·ч/год (в здании принято ${r} комнат). Тип зоны и часы масштабируют это число. Процент экономии — из соответствующих мер на вкладке «До и после».`,
    hrs: "ч/нед.", pers: "чел.",
  },
};

const toMin = (t) => { const [h, m] = String(t || "0:0").split(":").map(Number); return (h || 0) * 60 + (m || 0); };
const fmtT = (m) => { m = ((m % 1440) + 1440) % 1440; return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; };
const load = () => { try { const v = JSON.parse(localStorage.getItem("efficio.zones")); return Array.isArray(v) ? v : []; } catch { return []; } };

/* everything the system fills in for one zone */
function derive(z, I) {
  const sp = loadSP(), M = Object.fromEntries(I.measures.map((m) => [m.id, m]));
  const rooms = I.sim.P.rooms || 660, perRoom = I.before.total / rooms;
  const open = z.sched === "std" ? 480 : toMin(z.from), close = z.sched === "std" ? 1080 : toMin(z.to);
  const dayH = z.sched === "always" ? 24 : z.sched === "event" ? 0 : Math.max(1, ((close - open + 1440) % 1440 || 1440) / 60);
  const weekH = z.sched === "always" ? 168 : z.sched === "event" ? 8 : dayH * 5;
  const cap = +z.cap || DEF_CAP[z.type];
  let f = LOAD[z.type];
  if (z.type === "office") f *= cap / DEF_CAP.office;
  if (z.type === "hall") f *= cap / DEF_CAP.hall;
  if (z.type !== "server") f *= Math.max(0.4, Math.min(2.5, weekH / 50));
  const kwh = perRoom * f;
  const devs = DEVICES[z.type];
  const ownW = devs.reduce((a, [, w]) => a + w, 0), own = (ownW * 8760) / 1000;
  /* saving share per zone type, from the building's own measures */
  const pctOf = (id) => (M[id] && M[id].before > 0 ? M[id].save / M[id].before : 0);
  const sav = { office: I.after.pct, corridor: pctOf("corr"), sanitary: Math.max(pctOf("rooms"), 0.3), hall: Math.max(I.after.pct, 0.35), server: 0 }[z.type];
  const gross = kwh * sav, net = Math.max(0, gross - own);
  const rules = [];
  if (z.type === "server") rules.push(["untouch"]);
  else if (z.sched === "event" || z.type === "hall" && z.sched === "event") rules.push(["prep"], ["deep", `${sp.winter.deep} / ${sp.summer.deep} °C`]);
  else if (z.sched === "always") rules.push(["occ"]);
  else {
    rules.push(["start", fmtT(open - 45)], ["purge", fmtT(open - 15)], ["stage", fmtT(close + 15)], ["night", `${fmtT(close + 30)} → ${sp.winter.night} / ${sp.summer.night} °C`]);
  }
  return { devs, ownW, own, kwh, sav, gross, net, rules, weekH, cap, open, close };
}

export default function Zones({ I, f, lang }) {
  const T = TX[lang] || TX.az;
  const [zones, setZones] = useState(load);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", type: "office", sched: "std", from: "09:00", to: "21:00", cap: "" });
  const persist = (z) => { setZones(z); try { localStorage.setItem("efficio.zones", JSON.stringify(z)); } catch { /* private mode */ } };
  const add = (z) => persist([...zones, { id: Date.now() + Math.random(), ...z }]);
  const D = zones.map((z) => ({ z, d: derive(z, I) }));
  const tot = D.reduce((a, { d }) => ({ kwh: a.kwh + d.kwh, own: a.own + d.own, net: a.net + d.net }), { kwh: 0, own: 0, net: 0 });
  const setF = (k) => (e) => setForm((o) => ({ ...o, [k]: e.target.value }));
  const field = "mt-1 w-full rounded-md border border-line bg-white px-2.5 py-2 text-[14px]";
  return (
    <div className="ix space-y-6">
      <Rv className="flex flex-wrap items-end justify-between gap-4">
        <div><h3 className="display text-[clamp(26px,3vw,38px)] leading-tight">{T.title}</h3><p className="mt-1 max-w-2xl text-[13.5px] text-muted">{T.sub}</p></div>
        {!open && <button onClick={() => setOpen(true)} className="inline-flex h-11 items-center gap-2 rounded-xl bg-petrol px-5 text-[14px] font-medium text-white shadow-[0_12px_30px_-14px_rgba(11,59,79,.8)] hover:bg-ink"><Plus size={17} />{T.add}</button>}
      </Rv>

      {open && (
        <div className="ix-fade rounded-[20px] border-2 border-petrol/40 bg-surface p-5 shadow-[0_20px_50px_-28px_rgba(11,59,79,.55)] sm:p-6">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <label className="text-[13px] font-medium">{T.name}<input autoFocus value={form.name} onChange={setF("name")} placeholder={T.namePh} className={field} /></label>
            <label className="text-[13px] font-medium">{T.type}<select value={form.type} onChange={setF("type")} className={field}>{TYPES.map((k) => <option key={k} value={k}>{T.types[k]}</option>)}</select></label>
            <div className="text-[13px] font-medium">{T.sched}
              <select value={form.type === "server" ? "always" : form.sched} disabled={form.type === "server"} onChange={setF("sched")} className={field}>{SCHED.map((k) => <option key={k} value={k}>{T.scheds[k]}</option>)}</select>
              {form.sched === "custom" && form.type !== "server" && (
                <div className="mt-2 flex items-center gap-2"><input type="time" value={form.from} onChange={setF("from")} aria-label={T.from} className="w-full rounded-md border border-line bg-white px-2 py-1.5 font-mono text-[13px]" /><span>–</span><input type="time" value={form.to} onChange={setF("to")} aria-label={T.to} className="w-full rounded-md border border-line bg-white px-2 py-1.5 font-mono text-[13px]" /></div>
              )}
            </div>
            <label className="text-[13px] font-medium">{T.cap}<input type="number" min="0" max="2000" value={form.cap} onChange={setF("cap")} placeholder={String(DEF_CAP[form.type] || "")} className={field} /></label>
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            <button onClick={() => { add({ ...form, name: form.name.trim() || T.types[form.type], sched: form.type === "server" ? "always" : form.sched }); setOpen(false); setForm((o) => ({ ...o, name: "", cap: "" })); }} className="inline-flex h-10 items-center gap-2 rounded-lg bg-petrol px-5 text-[14px] font-medium text-white hover:bg-ink"><Plus size={15} />{T.save}</button>
            <button onClick={() => setOpen(false)} className="inline-flex h-10 items-center gap-2 rounded-lg border border-line px-4 text-[14px] hover:bg-ink/5"><X size={15} />{T.cancel}</button>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 text-[13px]">
        <span className="text-muted">{T.examples}</span>
        {T.ex.map(([name, type, sched, from, to, cap]) => (
          <button key={name} onClick={() => add({ name, type, sched, from, to, cap })} className="inline-flex h-8 items-center gap-1.5 rounded-full border border-line bg-surface px-3 hover:bg-petrol hover:text-white"><Sparkles size={13} />{name} · {T.scheds[sched]}{sched === "custom" ? ` ${from}–${to}` : ""}</button>
        ))}
      </div>

      {!D.length ? <div className="rounded-[20px] border border-dashed border-line p-8 text-center text-[14px] text-muted">{T.empty}</div> : (
        <div className="grid gap-4 lg:grid-cols-2">
          {D.map(({ z, d }) => (
            <article key={z.id} className="ix-fade rounded-[20px] border border-line bg-surface p-5">
              <header className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  <h4 className="text-[17px] font-semibold leading-tight">{z.name}</h4>
                  <div className="mt-1 text-[12.5px] text-muted">{T.types[z.type]} · {z.sched === "custom" ? `${z.from}–${z.to}` : T.scheds[z.sched]}{d.cap ? ` · ${d.cap} ${T.pers}` : ""} · {f.nf(d.weekH)} {T.hrs}</div>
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
            <thead><tr><th>{T.name}</th><th>{T.type}</th><th className="text-right">{T.kwh}</th><th className="text-right">{T.own}</th><th className="text-right">{T.saving}</th><th className="text-right">AZN</th></tr></thead>
            <tbody>{D.map(({ z, d }) => <tr key={z.id}><td>{z.name}</td><td className="text-muted">{T.types[z.type]}</td><td className="text-right font-mono">{f.nf(d.kwh)}</td><td className="text-right font-mono">{f.nf(d.own, 1)}</td><td className="text-right font-mono">{f.nf(d.net)} ({f.pct(d.kwh ? d.net / d.kwh : 0, 1)})</td><td className="text-right font-mono text-ok">{f.nf(d.net * I.tariff)}</td></tr>)}</tbody>
            <tfoot><tr><td className="pt-2 font-semibold">{T.total}</td><td /><td className="pt-2 text-right font-mono font-semibold">{f.nf(tot.kwh)}</td><td className="pt-2 text-right font-mono">{f.nf(tot.own, 1)}</td><td className="pt-2 text-right font-mono font-semibold">{f.nf(tot.net)} ({f.pct(tot.kwh ? tot.net / tot.kwh : 0, 1)})</td><td className="pt-2 text-right font-mono font-semibold text-ok">{f.nf(tot.net * I.tariff)}</td></tr></tfoot>
          </table>
          <p className="mt-3 text-[12.5px] text-muted">{T.note(f.nf(I.sim.P.rooms || 660), f.nf(I.before.total / (I.sim.P.rooms || 660)))}</p>
        </div>
      )}
    </div>
  );
}
