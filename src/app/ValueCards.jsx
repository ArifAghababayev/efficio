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

  /* 1 · equipment life: central HVAC load (chiller/VRF + AHU + boiler house & pumps), before → after */
  const hv = ["cool", "ahu", "boiler"].filter((r) => G[r]);
  const hvBefore = sum(hv.map((r) => G[r].kwh)), hvSave = sum(hv.map((r) => G[r].save)), hvAfter = hvBefore - hvSave;
  const hvPct = hvBefore ? hvSave / hvBefore : 0;
  /* equivalent run-time: saved kWh ÷ average HVAC power while the building operates */
  const onShare = I.before.total ? I.before.onK / I.before.total : 1, onH = I.before.onHours || 2880;
  const hvKw = (hvBefore * onShare) / Math.max(1, onH), runH = hvKw ? hvSave / hvKw : 0, runMo = runH / Math.max(1, onH / 12);
  /* early fault / clash signals = every waste receipt in the file */
  const FF = R.findings || [];
  const fK = sum(FF.map((x) => x.excess || 0)), fWork = sum(FF.filter((x) => x.part === "work").map((x) => x.excess || 0)), fOff = fK - fWork;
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

  const EQ = {
    h: X("Avadanlıq ömrü və erkən nasazlıq", "Equipment life and early faults", "Ресурс оборудования и ранние неисправности"),
    badge: X("Ölçülüb + Model", "Measured + Model", "Измерено + Модель"),
    boxes: [
      { k: X("HVAC yükü", "HVAC load", "Нагрузка HVAC"), v: "−" + f.pct(hvPct, 1),
        s: `${f.nf(hvBefore)} → ${f.nf(hvAfter)} ${f.u.kwh}`,
        w: X("Çiller/VRF + AHU + qazanxana və nasoslar, avadanlıq qrupları üzrə əvvəl → sonra.", "Chiller/VRF + AHU + boiler house and pumps, equipment groups before → after.", "Чиллер/VRF + AHU + котельная и насосы, группы оборудования до → после.") },
      { k: X("Azalan iş resursu", "Run-time saved", "Сэкономленный ресурс"), v: "~" + f.nf(Math.round(runH / 10) * 10) + " " + X("saat/il", "h/yr", "ч/год"),
        s: X(`≈ ${f.nf(runMo, 1)} ay az iş`, `≈ ${f.nf(runMo, 1)} months less running`, `≈ ${f.nf(runMo, 1)} мес. меньше работы`),
        w: X(`${f.nf(hvSave)} ${f.u.kwh} ÷ ${f.nf(hvKw)} kVt (iş saatlarında orta HVAC gücü)`, `${f.nf(hvSave)} ${f.u.kwh} ÷ ${f.nf(hvKw)} kW (average HVAC power in operating hours)`, `${f.nf(hvSave)} ${f.u.kwh} ÷ ${f.nf(hvKw)} кВт (средняя мощность HVAC в рабочие часы)`) },
      { k: X("Erkən nasazlıq siqnalı", "Early fault signals", "Сигналы ранних неисправностей"), v: `${f.nf(FF.length)} ${X("qəbz", "receipts", "квит.")}`,
        s: `${f.nf(fK)} ${f.u.kwh}`,
        w: X(`${f.nf(fWork)} iş saatında toqquşma/nasazlıq + ${f.nf(fOff)} iş saatından kənar artıq yük`, `${f.nf(fWork)} in working hours (clash/fault) + ${f.nf(fOff)} out-of-hours overload`, `${f.nf(fWork)} в рабочие часы (конфликт/неисправность) + ${f.nf(fOff)} сверхнагрузка вне рабочего времени`) },
    ],
    txt: X(`Şit Bloku (CT + ADE7953) mühərrikin çəkdiyi gücü, Kapsul (SHT40 / SCD41) isə otaqdakı real nəticəni ölçür. Mərkəzi HVAC yükünün ${f.pct(hvPct, 1)} azalması aşınmanı gecikdirir, datadakı ${f.nf(FF.length)} anomaliya qəbzi isə nasazlıq böyümədən təmir siqnalına çevrilir.`,
      `The Panel Unit (CT + ADE7953) measures the power the motor draws, and the Capsule (SHT40 / SCD41) measures the real result in the room. A ${f.pct(hvPct, 1)} lower central HVAC load delays wear, and the ${f.nf(FF.length)} anomaly receipts in the data become repair signals before a fault grows.`,
      `Блок в щите (CT + ADE7953) измеряет мощность двигателя, а Капсула (SHT40 / SCD41) — реальный результат в комнате. Снижение центральной нагрузки HVAC на ${f.pct(hvPct, 1)} замедляет износ, а ${f.nf(FF.length)} квитанций-аномалий в данных становятся сигналом ремонта до того, как неисправность вырастет.`),
  };
  const cards = [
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
      <Rv className="mt-5 rounded-[18px] border border-line bg-paper/50 p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-3">
          <span className="ix-icon grid h-11 w-11 place-items-center rounded-2xl text-white" style={{ background: "#1f6f8b" }}><Wrench size={20} /></span>
          <h4 className="text-[17px] font-semibold leading-snug">{EQ.h}</h4>
          <span className="rounded-full bg-ink/5 px-2 py-0.5 font-mono text-[10.5px] uppercase tracking-wide text-muted">{EQ.badge}</span>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {EQ.boxes.map((b) => (
            <div key={b.k} className="rounded-2xl border border-line bg-surface p-4">
              <div className="text-[11.5px] font-semibold uppercase tracking-wide text-muted">{b.k}</div>
              <div className="display mt-1 text-[32px] leading-none text-[#1f6f8b]">{b.v}</div>
              <div className="mt-1 font-mono text-[12px] text-ink/80">{b.s}</div>
              <div className="mt-2 text-[11.5px] leading-snug text-muted">{b.w}</div>
            </div>
          ))}
        </div>
        <p className="mt-4 text-[13px] leading-relaxed text-ink/85">{EQ.txt}</p>
      </Rv>
      <div className="mt-4 grid gap-4 md:grid-cols-3">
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
