/* On "Əvvəl və sonra": what the rooms and zones added on the "Otaqlar və zonalar" tab do to the result —
   every zone's own before → after, and how the building's net saving moved because of them. */
import { ArrowRight, Plus, LayoutGrid } from "lucide-react";
import { Rv } from "./IdeaVisual.jsx";

const TX = {
  az: { h: "Sizin otaqlar və zonalar", s: "«Otaqlar və zonalar» tabında əlavə etdiyiniz hər zona bu nəticəyə daxildir.", empty: "Hələ zona əlavə edilməyib. Server otağı, akt zalı və ya fərqli iş saatlı otaq əlavə etsəniz, burada əvvəl → sonra və binanın qənaətinə təsiri görünəcək.", add: "Otaq / zona əlavə et", edit: "Zonaları dəyiş",
    name: "Zona", rooms: "Otaq × sahə", before: "Əvvəl", after: "Sonra", save: "Qənaət", eff: "Binaya təsiri", total: "Cəmi", otaq: "otaq",
    base: "Zonasız xalis qənaət", now: "Zonalarla xalis qənaət", bldg: (r, a) => `Bina: ${r} otaq · ${a} m²`, types: { office: "İş otağı", corridor: "Dəhliz", sanitary: "Sanitar qovşaq", hall: "Akt zalı", server: "Server / Mühafizə (24/7)" },
    effNote: "«Binaya təsiri» — zonanın qənaəti ilə binanın orta qənaət faizinin eyni sahədə verəcəyi qənaət arasındakı fərq. 24/7 zona qənaəti azaldır, tədbir zalı artırır." },
  en: { h: "Your rooms and zones", s: "Every zone you add on the “Rooms and zones” tab is included in this result.", empty: "No zones yet. Add a server room, an assembly hall or a room with different hours and its before → after and effect on the building's saving will show here.", add: "Add room / zone", edit: "Edit zones",
    name: "Zone", rooms: "Rooms × area", before: "Before", after: "After", save: "Saving", eff: "Effect on building", total: "Total", otaq: "rooms",
    base: "Net saving without zones", now: "Net saving with zones", bldg: (r, a) => `Building: ${r} rooms · ${a} m²`, types: { office: "Office", corridor: "Corridor", sanitary: "Restroom", hall: "Assembly hall", server: "Server / Security (24/7)" },
    effNote: "“Effect on building” — the zone's saving minus what the building's average saving rate would give on the same area. A 24/7 zone lowers the saving, an event hall raises it." },
  ru: { h: "Ваши комнаты и зоны", s: "Каждая зона, добавленная на вкладке «Комнаты и зоны», входит в этот результат.", empty: "Зон пока нет. Добавьте серверную, актовый зал или комнату с другими часами — здесь появятся её «до → после» и влияние на экономию здания.", add: "Добавить комнату / зону", edit: "Изменить зоны",
    name: "Зона", rooms: "Комнат × площадь", before: "До", after: "После", save: "Экономия", eff: "Влияние на здание", total: "Итого", otaq: "комн.",
    base: "Чистая экономия без зон", now: "Чистая экономия с зонами", bldg: (r, a) => `Здание: ${r} комн. · ${a} м²`, types: { office: "Кабинет", corridor: "Коридор", sanitary: "Санузел", hall: "Актовый зал", server: "Сервер / охрана (24/7)" },
    effNote: "«Влияние на здание» — экономия зоны минус то, что дала бы средняя доля экономии здания на той же площади. Зона 24/7 снижает экономию, зал мероприятий повышает." },
};

export default function ZoneImpact({ I, f, lang }) {
  const T = TX[lang] || TX.az;
  const Z = I.zones || { list: [], delta: 0 };
  const L = Z.list;
  const sgn = (v) => (v > 0 ? "+" : "") + f.nf(v);
  if (!L.length) {
    return (
      <Rv className="flex flex-wrap items-center gap-4 rounded-[22px] border border-dashed border-line bg-surface p-5">
        <LayoutGrid size={22} className="text-petrol" />
        <div className="min-w-0 flex-1"><div className="text-[15px] font-semibold">{T.h}</div><p className="mt-0.5 text-[13px] text-muted">{T.empty}</p></div>
        <a href="#/app/idea/4" className="inline-flex h-10 items-center gap-2 rounded-xl bg-petrol px-4 text-[13.5px] font-medium text-white hover:bg-ink"><Plus size={15} />{T.add}</a>
      </Rv>
    );
  }
  const tot = L.reduce((a, { d }) => ({ kwh: a.kwh + d.kwh, net: a.net + d.net, delta: a.delta + d.delta }), { kwh: 0, net: 0, delta: 0 });
  const tar = I.tariff;
  return (
    <Rv className="rounded-[22px] border border-line bg-surface p-5 sm:p-7">
      <div className="flex flex-wrap items-end gap-4">
        <div className="min-w-0 flex-1">
          <h3 className="display text-[clamp(24px,2.6vw,32px)] leading-tight">{T.h}</h3>
          <p className="mt-1 text-[13.5px] text-muted">{T.s} {T.bldg(f.nf(I.before.rooms), f.nf(I.before.area))}</p>
        </div>
        <a href="#/app/idea/4" className="inline-flex h-10 items-center gap-2 rounded-xl border border-line px-4 text-[13.5px] font-medium text-petrol hover:bg-petrol hover:text-white">{T.edit}<ArrowRight size={14} /></a>
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl bg-paper p-4"><div className="text-[11.5px] font-semibold uppercase tracking-wide text-muted">{T.base}</div><div className="display mt-1 text-[28px] leading-none">{f.nf(I.base.net * tar)} <small className="text-[13px]">AZN</small></div><div className="mt-1 font-mono text-[12px] text-muted">{f.nf(I.base.net)} {f.u.kwh}</div></div>
        <div className="flex items-center justify-center text-muted"><span className={`rounded-full px-3 py-1.5 font-mono text-[14px] font-semibold ${Z.delta < 0 ? "bg-waste/10 text-waste" : "bg-ok/10 text-ok"}`}>{sgn(Z.delta * tar)} AZN · {sgn(Z.delta)} {f.u.kwh}</span></div>
        <div className="rounded-2xl bg-ok/10 p-4"><div className="text-[11.5px] font-semibold uppercase tracking-wide text-ok">{T.now}</div><div className="display mt-1 text-[28px] leading-none text-ok">{f.nf(I.after.netAzn)} <small className="text-[13px]">AZN</small></div><div className="mt-1 font-mono text-[12px] text-muted">{f.nf(I.after.net)} {f.u.kwh} · {f.pct(I.after.pct, 1)}</div></div>
      </div>
      <div className="mt-5 overflow-x-auto">
        <table className="w-full min-w-[720px] text-[13px]">
          <thead><tr className="text-left text-[11px] uppercase tracking-wide text-muted">
            <th className="py-2 pr-3">{T.name}</th><th className="py-2 pr-3 text-right">{T.rooms}</th><th className="py-2 pr-3 text-right">{T.before}, {f.u.kwh}</th><th className="py-2 pr-3 text-right">{T.after}, {f.u.kwh}</th><th className="py-2 pr-3 text-right">{T.save}</th><th className="py-2 text-right">{T.eff}</th>
          </tr></thead>
          <tbody>
            {L.map(({ z, d }) => (
              <tr key={z.id} className="border-t border-line/70">
                <td className="py-2.5 pr-3"><div className="font-medium">{z.name}</div><div className="text-[11.5px] text-muted">{T.types[z.type]}</div></td>
                <td className="py-2.5 pr-3 text-right font-mono">{f.nf(d.count)} × {f.nf(d.area1)} m²</td>
                <td className="py-2.5 pr-3 text-right font-mono">{f.nf(d.kwh)}</td>
                <td className="py-2.5 pr-3 text-right font-mono">
                  <div className="flex items-center justify-end gap-2"><span className="hidden h-1.5 w-20 overflow-hidden rounded-full bg-line sm:block"><span className="block h-full rounded-full bg-ok" style={{ width: `${d.kwh ? Math.max(2, ((d.kwh - d.net) / d.kwh) * 100) : 0}%` }} /></span>{f.nf(d.kwh - d.net)}</div>
                </td>
                <td className="py-2.5 pr-3 text-right font-mono text-ok">{f.nf(d.net * tar)} AZN <span className="text-muted">({f.pct(d.kwh ? d.net / d.kwh : 0, 0)})</span></td>
                <td className={`py-2.5 text-right font-mono ${d.delta < 0 ? "text-waste" : d.delta > 0 ? "text-ok" : ""}`}>{sgn(d.delta * tar * Z.over)} AZN</td>
              </tr>
            ))}
            <tr className="border-t-2 border-line font-semibold">
              <td className="pt-2.5 pr-3">{T.total}</td><td />
              <td className="pt-2.5 pr-3 text-right font-mono">{f.nf(tot.kwh)}</td><td className="pt-2.5 pr-3 text-right font-mono">{f.nf(tot.kwh - tot.net)}</td>
              <td className="pt-2.5 pr-3 text-right font-mono text-ok">{f.nf(tot.net * tar)} AZN</td>
              <td className={`pt-2.5 text-right font-mono ${Z.delta < 0 ? "text-waste" : "text-ok"}`}>{sgn(Z.delta * tar)} AZN</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-[12px] leading-relaxed text-muted">{T.effNote}</p>
    </Rv>
  );
}
