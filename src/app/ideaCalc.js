/* Step-by-step arithmetic behind every number on the "Əsas ideya" page.
   Each step: { t: what is done, eq: the arithmetic with this building's numbers, v: result }. */

export function calcSteps(m, I, f, lang) {
  const X = (az, en, ru) => ({ az, en, ru })[lang] || az;
  const k = (v) => `${f.nf(v)} ${f.u.kwh}`, a = (v) => `${f.nf(v)} AZN`, p = (v, d = 0) => `${f.nf(v * 100, d)}%`;
  const P = I.sim.P, tar = I.tariff, x = m.extra || {};
  const raw = m.normF ? m.before / m.normF : m.before;
  const norm = [
    { t: X("İsraf qəbzlərində artıq sayılan hissə çıxılır (iki dəfə sayılmasın)", "The part already counted in the waste receipts is removed (no double counting)", "Вычитается часть, уже учтённая в квитанциях (без двойного счёта)"),
      eq: `${f.nf(raw)} − ${f.nf(raw - m.before)}`, v: k(m.before) },
  ];
  const money = [
    { t: X("Qənaət manatla", "Saving in money", "Экономия в деньгах"), eq: `${f.nf(m.save)} × ${f.nf(tar, 3)} AZN`, v: a(m.save * tar), strong: true },
  ];
  const share = { t: X("Qənaətin bu bazaya nisbəti", "Saving as a share of this base", "Доля экономии от базы"), eq: `${f.nf(m.save)} ÷ ${f.nf(m.before)}`, v: p(m.pct, 1) };
  switch (m.id) {
    case "ahu": return [
      { t: X("AHU qrupunun illik istehlakı (avadanlıq faylı)", "Annual use of the AHU group (equipment file)", "Годовое потребление группы AHU (файл оборудования)"), v: k(raw) },
      ...norm,
      { t: X("Hər saat lazım olan hava: soyutma, isitmə və adamlar üçün təmiz havadan ən böyüyü (ASHRAE 62.1)", "Air needed each hour: the largest of cooling, heating and fresh air for people (ASHRAE 62.1)", "Воздух, нужный каждый час: максимум из охлаждения, отопления и свежего воздуха для людей (ASHRAE 62.1)"),
        v: X(`orta ${p(x.meanFlow)} hava`, `mean ${p(x.meanFlow)} airflow`, `в среднем ${p(x.meanFlow)} воздуха`) },
      { t: X("İndi damperli fan, sonra VFD-li fan: eyni hava üçün güc (EnergyPlus damper və ASHRAE 90.1 VFD əyriləri)", "Today a damper fan, after a VFD fan: power for the same air (EnergyPlus damper and ASHRAE 90.1 VFD curves)", "Сейчас вентилятор с заслонкой, после — с ЧРП: мощность при том же воздухе (кривые EnergyPlus и ASHRAE 90.1)"),
        eq: X("70% hava: 88% → 54% güc", "70% air: 88% → 54% power", "70% воздуха: 88% → 54% мощности"), v: "" },
      { t: X("Saat-saat «indiki rejim − VFD+DCV rejimi», il üzrə cəm", "Hour by hour “today − with VFD+DCV”, summed over the year", "По часам «сейчас − с ЧРП+DCV», сумма за год"), eq: `${f.nf(m.before)} − ${f.nf(m.after)}`, v: k(m.save), strong: true },
      share, ...money,
      { t: X("Aralıq (fan əyrisi və minimal hava fərziyyələri dəyişəndə)", "Range (when the fan-curve and minimum-air assumptions vary)", "Диапазон (при разных допущениях о кривой и минимуме воздуха)"), v: `${a(m.aznLo)} – ${a(m.aznHi)}` },
    ];
    case "pumps": return [
      { t: X("Çiller qrupu × nasosların payı", "Chiller group × pumps' share", "Группа чиллеров × доля насосов"), eq: `${f.nf(raw / (P.pumpShare || 0.15))} × ${p(P.pumpShare || 0.15)}`, v: k(raw) },
      ...norm,
      { t: X("Nasos sürəti soyutma yükünə bağlanır, minimum 50%; güc ≈ sürət²", "Pump speed follows the cooling load, minimum 50%; power ≈ speed²", "Скорость насоса по нагрузке, минимум 50%; мощность ≈ скорость²"), eq: X("məs. 60% sürət → 36% güc", "e.g. 60% speed → 36% power", "напр. 60% скорости → 36% мощности"), v: "" },
      { t: X("Saat-saat fərqin cəmi", "Sum of the hourly differences", "Сумма почасовых разниц"), eq: `${f.nf(m.before)} − ${f.nf(m.after)}`, v: k(m.save), strong: true },
      share, ...money,
    ];
    case "free": return [
      { t: X("Çiller/VRF qrupunun illik istehlakı", "Annual use of the chiller/VRF group", "Годовое потребление группы чиллеров/VRF"), v: k(raw) },
      ...norm,
      { t: X("İl ərzində soyutma işləyən iş saatları", "Operating hours with cooling in the year", "Рабочие часы с охлаждением за год"), v: `${f.nf(x.hCool)} ${X("saat", "h", "ч")}` },
      { t: X("Onlardan çöldə ≤16 °C / ≤18 °C olan saatlar", "Of these, hours with ≤16 °C / ≤18 °C outside", "Из них часов при ≤16 °C / ≤18 °C снаружи"), v: `${f.nf(x.hLo)} / ${f.nf(x.hHi)} ${X("saat", "h", "ч")}` },
      { t: X("Bu saatların soyutma enerjisi (dərəcə-saat payına görə) = çiller dayananda qənaət", "Cooling energy of these hours (by degree-hour share) = saving when the chiller stops", "Энергия охлаждения этих часов (по доле градусо-часов) = экономия при остановке чиллера"), v: `${k(m.lo)} / ${k(m.hi)}` },
      { t: X("Kartda orta götürülür", "The card uses the middle", "В карточке — середина"), eq: `(${f.nf(m.lo)} + ${f.nf(m.hi)}) ÷ 2`, v: k(m.save), strong: true },
      share, ...money,
    ];
    case "recup": return [
      { t: X("Hər iş saatı içəri verilən xarici hava (ASHRAE 62.1)", "Outdoor air supplied each operating hour (ASHRAE 62.1)", "Наружный воздух в каждый рабочий час (ASHRAE 62.1)"), eq: `${f.nf(P.Rp, 1)} L/s × ${X("adam", "people", "люди")} + ${f.nf(P.Ra, 1)} L/s × ${f.nf(I.before.area)} m²`, v: "" },
      { t: X("Onu 21 °C-yə qədər qızdırmaq üçün istilik, il üzrə", "Heat to warm it to 21 °C, over the year", "Тепло на нагрев до 21 °C за год"), eq: "Σ 1,2 × 1,006 × V × (21 − T)", v: k(m.heatTh) },
      { t: X("Qazanın FİƏ-nə bölünür = yanan qaz", "Divided by boiler efficiency = gas burned", "Делится на КПД котла = сжигаемый газ"), eq: `${f.nf(m.heatTh)} ÷ ${f.nf(I.eff || 0.9, 2)}`, v: k(m.before) },
      { t: X("Rekuperator bunun 70% / 80%-ni geri qaytarır", "Heat recovery returns 70% / 80% of it", "Рекуператор возвращает 70% / 80%"), v: `${k(m.lo)} / ${k(m.hi)}` },
      { t: X("kVt·saat → m³ qaz (9,3 kVt·saat/m³)", "kWh → m³ gas (9.3 kWh/m³)", "кВт·ч → м³ газа (9,3 кВт·ч/м³)"), v: `${f.nf(m.m3Lo)} / ${f.nf(m.m3Hi)} m³` },
      { t: X("Qənaət manatla (0,285 AZN/m³ — fərziyyə)", "Saving in money (0.285 AZN/m³ — assumption)", "Экономия в деньгах (0,285 AZN/м³ — допущение)"), eq: `${f.nf(m.m3)} × 0,285`, v: `${a(m.aznLo)} – ${a(m.aznHi)}`, strong: true },
    ];
    case "rooms": return [
      { t: X("İşıq qrupunun idarə olunan hissəsi (otaqlar)", "Controllable part of the lighting group (rooms)", "Управляемая часть группы освещения (комнаты)"), eq: `${f.nf(raw / (P.lightFrac || 0.6))} × ${p(P.lightFrac || 0.6)}`, v: k(raw) },
      ...norm,
      { t: X("Hər saat otağın boş olma ehtimalı: (1 − adam/ştat)^(adam/otaq)", "Chance a room is empty each hour: (1 − people/staff)^(people per room)", "Вероятность пустой комнаты: (1 − люди/штат)^(людей на комнату)"), eq: `${f.nf(I.sim.Nd)} ${X("ştat", "staff", "штат")} ÷ ${f.nf(P.rooms)} ${X("otaq", "rooms", "комнат")}`, v: "" },
      { t: X("Boş saatlarda işıq sönür; 15% həmişə yanır", "Lights are off in empty hours; 15% always stays on", "В пустые часы свет гаснет; 15% горит всегда"), eq: `${f.nf(m.before)} − ${f.nf(m.after)}`, v: k(m.save), strong: true },
      share, ...money,
    ];
    case "corr": return [
      { t: X("Dəhliz işığı = işıqlandırmanın «həmişə yanan» 15%-i, 24 saat", "Corridor light = the 15% “always on” share, 24 h", "Свет коридора = «всегда горящие» 15%, 24 ч"), v: k(raw) },
      ...norm,
      { t: X("Dəhlizin boş olduğu vaxt (adam sayından)", "Time the corridor is empty (from the people count)", "Время, когда коридор пуст (по числу людей)"), v: p(x.emptyPct) },
      { t: X("Boşda adi LED 50%-ə enir", "When empty, plain LED drops to 50%", "В пустом обычный LED — 50%"), eq: `Σ ${X("güc × boş × 50%", "power × empty × 50%", "мощность × пусто × 50%")}`, v: k(x.led), strong: true },
      { t: X("Dimming ilə 20% / 15%-ə enərsə", "With dimming to 20% / 15%", "С диммированием до 20% / 15%"), v: `${k(x.dimLo)} / ${k(x.dimHi)}` },
      ...money,
    ];
    case "setback": return [
      { t: X("Çillerin iş saatlarındakı soyutma enerjisi (free cooling saatları çıxılıb)", "Chiller cooling energy in operating hours (free-cooling hours removed)", "Энергия охлаждения чиллера в рабочие часы (без часов фрикулинга)"), v: "" },
      { t: X("× otağın boş olma ehtimalı (iş saatlarının orta hesabla)", "× chance the room is empty (average over operating hours)", "× вероятность пустой комнаты (в среднем)"), eq: p(x.emptyPct), v: k(raw) },
      ...norm,
      { t: X("Boş otaq Setback-a keçir: sənədə görə 30% / 40% qənaət", "The empty room goes to setback: 30% / 40% saving per the document", "Пустая комната в setback: 30% / 40% по документу"), eq: `${f.nf(m.before)} × 30% / 40%`, v: `${k(m.lo)} / ${k(m.hi)}` },
      { t: X("Kartda orta götürülür", "The card uses the middle", "В карточке — середина"), v: k(m.save), strong: true },
      ...money,
    ];
    case "plugs": return [
      { t: X("Rozetka/qızdırıcı qrupunun illik istehlakı (avadanlıq faylı)", "Annual use of the sockets/heaters group (equipment file)", "Годовое потребление группы розеток/обогревателей"), v: k(x.plugK + (I.before.groups.filter((g) => g.role === "heat").reduce((a, g) => a + g.waste, 0))) },
      { t: X("İsraf qəbzlərindən bu qrupa düşən hissə çıxılır (gecə rozetkaları, gizli qızdırıcılar)", "The part of the waste receipts that falls on this group is removed (night sockets, hidden heaters)", "Вычитается доля квитанций этой группы (ночные розетки, скрытые обогреватели)"), v: k(x.plugK) },
      { t: X("× binanın iş saatlarından kənar payı", "× the building's out-of-hours share", "× внерабочая доля здания"), eq: `${f.nf(x.plugK)} × ${p(x.offShare, 1)}`, v: k(m.before) },
      { t: X("× Şit Blokunun kəsə bildiyi hissə (50–70%, orta 60%)", "× the part the panel unit can cut (50–70%, middle 60%)", "× отключаемая часть (50–70%, середина 60%)"), eq: `${f.nf(m.before)} × ${p(x.cut)}`, v: k(m.save), strong: true },
      ...money,
    ];
    case "waste": case "wastework": {
      const T = I.typeName || ((t) => t);
      return [
        { t: m.id === "waste" ? X("İş saatlarından kənar bütün saatların cəmi (sayğac)", "Sum of all hours outside operating hours (meter)", "Сумма всех часов вне рабочего времени (счётчик)") : X("İş saatlarının cəmi (sayğac)", "Sum of operating hours (meter)", "Сумма рабочих часов (счётчик)"),
          eq: `${p(x.share, 1)} × ${f.nf(I.before.total)}`, v: k(m.before) },
        { t: X("Hər saat üçün norma: eyni gün tipi, saat, temperatur və adam sayında «əkiz» saatların medianı", "Norm for every hour: median of “twin” hours with the same day type, hour, temperature and people", "Норма каждого часа: медиана «близнецов» с тем же типом дня, часом, температурой и людьми"), v: "" },
        ...(x.list || []).slice(0, 8).map((q) => ({ t: `${q.id} · ${T(q.type)}`, eq: q.recurring ? `${f.nf(q.days)} ${X("gün", "days", "дн.")}` : `${f.dfmt(q.start)} – ${f.dfmt(q.end)}`, v: k(q.excess) })),
        ...((x.list || []).length > 8 ? [{ t: X(`+ daha ${x.list.length - 8} qəbz`, `+ ${x.list.length - 8} more receipts`, `+ ещё ${x.list.length - 8}`), v: "" }] : []),
        { t: X("Qəbzlərin cəmi = dayanan israf", "Sum of the receipts = waste that stops", "Сумма квитанций = прекращаемые потери"), v: k(m.save), strong: true },
        { t: X("«Sonra»", "“After”", "«После»"), eq: `${f.nf(m.before)} − ${f.nf(m.save)}`, v: k(m.after) },
        share, ...money,
      ];
    }
    default: return [{ t: X("Faylda bu avadanlıq yoxdur — hesablanmır", "This equipment is not in the file — not computed", "Этого оборудования нет в файле — не считается"), v: "0 AZN" }];
  }
}

/* the whole chain from "before" to "after" for the hero numbers */
export function chainSteps(I, f, lang, measureTitle) {
  const X = (az, en, ru) => ({ az, en, ru })[lang] || az;
  const A = I.after, B = I.before, k = (v) => f.nf(v);
  const el = I.measures.filter((m) => m.fuel !== "gas" && m.basis !== "nodata");
  return {
    rows: [
      { t: X("Əvvəl: sayğacın illik cəmi", "Before: the meter's annual sum", "До: годовая сумма счётчика"), v: B.total, kind: "base" },
      ...el.map((m) => ({ t: measureTitle(m), v: -m.save, kind: m.basis, id: m.id })),
      { t: X(`Sistemin öz sərfi: ${k(A.self.rooms)} otaq × 0,75–1,25 Vt + Edge Server 80–175 Vt = ${k(A.self.w[0])}–${k(A.self.w[1])} Vt, il boyu (orta)`, `The system's own use: ${k(A.self.rooms)} rooms × 0.75–1.25 W + Edge Server 80–175 W = ${k(A.self.w[0])}–${k(A.self.w[1])} W, all year (middle)`, `Собственное потребление: ${k(A.self.rooms)} комнат × 0,75–1,25 Вт + Edge-сервер 80–175 Вт = ${k(A.self.w[0])}–${k(A.self.w[1])} Вт, круглый год (середина)`), v: (A.self.kwh[0] + A.self.kwh[1]) / 2, kind: "self" },
      { t: X("Sonra", "After", "После"), v: A.total, kind: "total" },
    ],
    notes: [
      X(`Xalis qənaət = ${k(A.gross)} − ${k((A.self.kwh[0] + A.self.kwh[1]) / 2)} = ${k(A.net)} ${f.u.kwh}`, `Net saving = ${k(A.gross)} − ${k((A.self.kwh[0] + A.self.kwh[1]) / 2)} = ${k(A.net)} ${f.u.kwh}`, `Чистая экономия = ${k(A.gross)} − ${k((A.self.kwh[0] + A.self.kwh[1]) / 2)} = ${k(A.net)} ${f.u.kwh}`),
      X(`Faizlə: ${k(A.net)} ÷ ${k(B.total)} = ${f.pct(A.pct)}`, `As a share: ${k(A.net)} ÷ ${k(B.total)} = ${f.pct(A.pct)}`, `В процентах: ${k(A.net)} ÷ ${k(B.total)} = ${f.pct(A.pct)}`),
      X(`Manatla: ${k(A.net)} × ${f.nf(I.tariff, 3)} = ${k(A.netAzn)} AZN; qaz (rekuperator) ${k(A.gasAzn)} AZN əlavə olunanda ${k(A.allAzn)} AZN`, `In money: ${k(A.net)} × ${f.nf(I.tariff, 3)} = ${k(A.netAzn)} AZN; with gas (heat recovery) ${k(A.gasAzn)} AZN it is ${k(A.allAzn)} AZN`, `В деньгах: ${k(A.net)} × ${f.nf(I.tariff, 3)} = ${k(A.netAzn)} AZN; с газом (рекуператор) ${k(A.gasAzn)} AZN — ${k(A.allAzn)} AZN`),
      X(`Aralıq (hər tədbirin minimum və maksimumu): ${k(A.netAznLo)} – ${k(A.netAznHi)} AZN`, `Range (each measure's minimum and maximum): ${k(A.netAznLo)} – ${k(A.netAznHi)} AZN`, `Диапазон (минимум и максимум каждой меры): ${k(A.netAznLo)} – ${k(A.netAznHi)} AZN`),
    ],
  };
}
