/* Value beyond energy: equipment life, safety, management, climate — computed from the uploaded data. */
import { Wrench, ShieldCheck, ClipboardList, Leaf } from "lucide-react";
import { useApp } from "../store.jsx";
import { Rv } from "./IdeaVisual.jsx";

const sum = (a) => a.reduce((x, y) => x + y, 0);

export default function ValueCards({ I, f, lang, R }) {
  const { t, cfg } = useApp();
  const X = (az, en, ru) => ({ az, en, ru })[lang] || az;
  const M = Object.fromEntries(I.measures.map((m) => [m.id, m]));
  const G = Object.fromEntries(I.after.groups.map((g) => [g.role, g]));

  /* 1 · equipment life: central HVAC load reduction (chiller incl. pumps + AHU) */
  const hv = ["cool", "ahu"].filter((r) => G[r]);
  const hvBefore = sum(hv.map((r) => G[r].kwh)), hvSave = sum(hv.map((r) => G[r].save));
  const hvPct = hvBefore ? hvSave / hvBefore : 0;
  const ww = M.wastework || { extra: { n: 0 }, save: 0 };

  /* 2 · safety: people in the building while it is in out-of-hours mode, and the peak to evacuate */
  const rows = R.rows || [];
  /* security/duty staff are always there at night, so count only hours with clearly more people than that */
  const offAll = rows.filter((r) => r.part !== "work").map((r) => r.occ || 0).sort((a, b) => a - b);
  const duty = offAll.length ? offAll[Math.floor(offAll.length / 2)] : 0;
  const offPeople = rows.filter((r) => r.part !== "work" && (r.occ || 0) > duty + 5);
  const peak = rows.reduce((m, r) => Math.max(m, r.occ || 0), 0);
  const offPeak = offPeople.reduce((m, r) => Math.max(m, r.occ || 0), 0);

  /* 3 · management: receipts become work orders with an owner; what catching them on time saves */
  const F = R.findings || [];
  const owners = new Set(F.map((x) => (t.T[x.type] && t.T[x.type].o) || x.type));
  const avoid = sum(F.map((x) => x.avoidable || 0)), waste = sum(F.map((x) => x.excess || 0));

  /* 4 · climate */
  const co2 = (I.after.net * (cfg.co2 || 0.45)) / 1000;   // electricity only (gas is a model, kept out)

  const cards = [
    { I: Wrench, tone: "#1f6f8b", badge: X("Ölçülüb + Model", "Measured + Model", "Измерено + Модель"),
      h: X("Avadanlıq ömrü və erkən nasazlıq", "Equipment life and early faults", "Ресурс оборудования и ранние неисправности"),
      big: f.pct(hvPct, 1), sub: X(`${f.nf(ww.extra.n)} erkən nasazlıq siqnalı · ${f.nf(ww.save)} kVt·saat`, `${f.nf(ww.extra.n)} early-fault signals · ${f.nf(ww.save)} kWh`, `${f.nf(ww.extra.n)} сигналов ранних неисправностей · ${f.nf(ww.save)} кВт·ч`),
      txt: X(`Mərkəzi çiller, AHU və nasosların illik yükü ${f.pct(hvPct, 1)} azaldığı üçün kompressor və mühərrik aşınması gecikir; datada tutulan ${f.nf(ww.extra.n)} anomaliya qəbzi sıradan çıxmamış təmir tapşırığına çevrilir.`,
        `Because the annual load of the central chillers, AHUs and pumps falls by ${f.pct(hvPct, 1)}, compressor and motor wear is delayed; the ${f.nf(ww.extra.n)} anomaly receipts caught in the data become repair orders before anything breaks.`,
        `Годовая нагрузка центральных чиллеров, AHU и насосов снижается на ${f.pct(hvPct, 1)}, поэтому износ компрессоров и двигателей замедляется; ${f.nf(ww.extra.n)} пойманных аномалий становятся нарядами на ремонт до поломки.`),
      calc: `(${f.nf(hvSave)} ÷ ${f.nf(hvBefore)}) × 100` },
    { I: ShieldCheck, tone: "#1e7a4f", badge: X("Ölçülüb", "Measured", "Измерено"),
      h: X("Təhlükəsizlik", "Safety", "Безопасность"),
      big: f.nf(offPeople.length), sub: X(`saat ildə iş saatından kənar binada növbətçilərdən (${f.nf(duty)} nəfər) əlavə adam olub · maks ${f.nf(offPeak)} nəfər`, `hours a year with people beyond the duty staff (${f.nf(duty)}) after hours · max ${f.nf(offPeak)} people`, `часов в год вне рабочего времени с людьми сверх дежурных (${f.nf(duty)} чел.) · макс. ${f.nf(offPeak)} чел.`),
      txt: X(`Bu saatlarda sistem həmin otaqları gecə rejiminə keçirmir və işığı söndürmür. Yanğın və ya təxliyə zamanı FHN mərtəbə və otaq üzrə canlı adam sayını görür; datada binada eyni anda ən çox ${f.nf(peak)} nəfər olub.`,
        `In these hours the system does not put those rooms into night mode or switch their lights off. In a fire or evacuation the rescue service sees a live people count per floor and room; the data shows at most ${f.nf(peak)} people at once.`,
        `В эти часы система не переводит такие комнаты в ночной режим и не гасит свет. При пожаре или эвакуации МЧС видит живое число людей по этажам и комнатам; по данным одновременно было не более ${f.nf(peak)} человек.`),
      calc: X(`iş saatından kənar, adam > ${f.nf(duty)} + 5`, `outside operating hours, people > ${f.nf(duty)} + 5`, `вне рабочего времени, людей > ${f.nf(duty)} + 5`) },
    { I: ClipboardList, tone: "#8a6400", badge: X("Ölçülüb", "Measured", "Измерено"),
      h: X("İdarəetmə", "Management", "Управление"),
      big: f.nf(F.length), sub: X(`iş tapşırığı · ${f.nf(owners.size)} məsul sahə`, `work orders · ${f.nf(owners.size)} responsible areas`, `нарядов · ${f.nf(owners.size)} ответственных`),
      txt: X(`Hər israf qəbzi sübutu, məsulu və həll yolu ilə iş tapşırığına çevrilir. Vaxtında tutulsaydı, ${f.nf(waste)} kVt·saat israfın ${f.pct(waste ? avoid / waste : 0, 0)}-nin (${f.nf(avoid * I.tariff)} AZN) qarşısı alınardı.`,
        `Each waste receipt becomes a work order with proof, an owner and a fix. Caught on time, ${f.pct(waste ? avoid / waste : 0, 0)} of the ${f.nf(waste)} kWh waste (${f.nf(avoid * I.tariff)} AZN) would have been prevented.`,
        `Каждая квитанция становится нарядом с доказательством, ответственным и решением. При своевременном обнаружении ${f.pct(waste ? avoid / waste : 0, 0)} из ${f.nf(waste)} кВт·ч потерь (${f.nf(avoid * I.tariff)} AZN) удалось бы предотвратить.`),
      calc: `${f.nf(avoid)} ÷ ${f.nf(waste)}` },
    { I: Leaf, tone: "#2f8a5f", badge: X("Ölçülüb + Model", "Measured + Model", "Измерено + Модель"),
      h: X("İqlim", "Climate", "Климат"),
      big: `${f.nf(co2, 1)} t`, sub: X("CO₂ ildə az atılır", "less CO₂ a year", "CO₂ в год меньше"),
      txt: X("Xalis elektrik qənaəti × şəbəkənin emissiya əmsalı (Ayarlar). Qaz qənaəti modeldir, ona görə bura daxil edilməyib. Rəqəm hər gün 19:00 hesabatında yenilənir.",
        "Net electricity saving × the grid emission factor (Settings). The gas saving is a model, so it is not included here. Updated in the daily 19:00 report.",
        "Чистая экономия электроэнергии × коэффициент выбросов сети (Настройки). Экономия газа — модель, сюда не включена. Обновляется в ежедневном отчёте 19:00."),
      calc: `${f.nf(I.after.net)} ${f.u.kwh} × ${f.nf(cfg.co2 || 0.45, 2)} ${X("kq", "kg", "кг")}/${f.u.kwh}` },
  ];
  return (
    <section className="rounded-[22px] border border-line bg-surface p-6 sm:p-8">
      <Rv><h3 className="display text-[clamp(24px,2.6vw,32px)] leading-tight">{X("Enerjidən əlavə dəyər: təhlükəsizlik, avadanlıq ömrü və idarəetmə", "Value beyond energy: safety, equipment life and management", "Ценность сверх энергии: безопасность, ресурс оборудования и управление")}</h3>
        <p className="mt-1 text-[13.5px] text-muted">{X("Yüklənən datasetdən avtomatik hesablanır — əlavə fərziyyə yoxdur.", "Computed automatically from the uploaded dataset — no extra assumptions.", "Считается автоматически из загруженного набора данных — без дополнительных допущений.")}</p></Rv>
      <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((c, i) => (
          <Rv key={i} d={i * 80} className="flex flex-col rounded-[18px] border border-line bg-paper/50 p-5">
            <div className="flex items-start justify-between gap-2">
              <span className="ix-icon grid h-11 w-11 place-items-center rounded-2xl text-white" style={{ background: c.tone }}><c.I size={20} /></span>
              <span className="rounded-full bg-ink/5 px-2 py-0.5 font-mono text-[10.5px] uppercase tracking-wide text-muted">{c.badge}</span>
            </div>
            <h4 className="mt-3 text-[15px] font-semibold leading-snug">{c.h}</h4>
            <div className="display mt-2 text-[34px] leading-none" style={{ color: c.tone }}>{c.big}</div>
            <div className="mt-1 text-[12.5px] text-muted">{c.sub}</div>
            <p className="mt-3 text-[13px] leading-relaxed text-ink/85">{c.txt}</p>
            <div className="mt-auto pt-3 font-mono text-[11px] text-muted">{c.calc}</div>
          </Rv>
        ))}
      </div>
    </section>
  );
}
