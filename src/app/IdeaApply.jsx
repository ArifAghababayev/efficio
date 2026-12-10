/* "Tətbiq və məhdudiyyətlər": how the solution is rolled out in this building and in other state buildings,
   its risks and limits, and the next steps. Figures come from the uploaded file and the cost calculator. */
import { School, Hospital, Landmark, GraduationCap, FileSpreadsheet, ShieldCheck, Handshake, Ruler, AlertTriangle, ArrowRight, Flag } from "lucide-react";
import { Rv } from "./IdeaVisual.jsx";
import { CORE, coreCost } from "./IdeaCost.jsx";

const L3 = (lang) => (az, en, ru) => (lang === "en" ? en : lang === "ru" ? ru : az);

export default function IdeaApply({ I, f, lang, R }) {
  const X = L3(lang);
  const M = Object.fromEntries(I.measures.map((m) => [m.id, m]));
  const rooms = I.before.rooms || 660;
  const coreAzn = CORE.reduce((s, k) => s + (M[k]?.azn || 0), 0);
  const perRoom = coreAzn / Math.max(1, rooms);
  const PILOT = 55;
  const pilot = { cost: coreCost(PILOT), save: perRoom * PILOT };
  const full = { cost: coreCost(rooms), save: coreAzn };
  const pb = (c) => (c.save > 0 ? c.cost / c.save : Infinity);
  const yrs = (v) => (isFinite(v) ? f.nf(v, 1) : "—");
  const FF = R.findings || [];
  const fAzn = FF.reduce((a, x) => a + (x.excess || 0), 0) * I.tariff;
  const perM2 = I.before.total / Math.max(1, I.before.area);
  const yr = X("il", "yr", "лет");

  const phases = [
    { n: "0", h: X("Proqram, mövcud data ilə", "Software on the existing data", "ПО на имеющихся данных"), when: X("1–2 həftə · 0 AZN avadanlıq", "1–2 weeks · 0 AZN hardware", "1–2 недели · 0 AZN оборудования"),
      b: X(`Saatlıq sayğac faylı yüklənir. Bu binada ${f.nf(FF.length)} israf qəbzi çıxır (${f.nf(fAzn)} AZN). Gecə və bayram rejimi mövcud BMS cədvəli ilə, yaxud təsərrüfat xidməti ilə əl ilə tətbiq olunur.`,
        `The hourly meter file is uploaded. This building gives ${f.nf(FF.length)} waste receipts (${f.nf(fAzn)} AZN). Night and holiday mode is applied through the existing BMS schedule, or by hand by facilities staff.`,
        `Загружается почасовой файл счётчика. В этом здании ${f.nf(FF.length)} квитанций потерь (${f.nf(fAzn)} AZN). Ночной и праздничный режим вводится через расписание BMS или вручную хозслужбой.`) },
    { n: "1", h: X(`Pilot: 1 mərtəbə, ${PILOT} otaq`, `Pilot: 1 floor, ${PILOT} rooms`, `Пилот: 1 этаж, ${PILOT} комнат`), when: X("3 ay", "3 months", "3 месяца"),
      b: X(`Kapsul, Şit Bloku və Edge Server quraşdırılır: ~${f.nf(pilot.cost)} AZN. Gözlənilən qənaət ~${f.nf(pilot.save)} AZN/il. Pilot mərtəbə qonşu mərtəbə ilə eyni hava şəraitində müqayisə olunur (IPMVP Option B/C), model rəqəmləri ölçülmüş rəqəmə çevrilir.`,
        `Capsules, Panel Units and the Edge Server are installed: ~${f.nf(pilot.cost)} AZN. Expected saving ~${f.nf(pilot.save)} AZN/yr. The pilot floor is compared with a neighbouring floor under the same weather (IPMVP Option B/C), turning model figures into measured ones.`,
        `Ставятся капсулы, блоки в щитах и Edge-сервер: ~${f.nf(pilot.cost)} AZN. Ожидаемая экономия ~${f.nf(pilot.save)} AZN/год. Пилотный этаж сравнивается с соседним при той же погоде (IPMVP Option B/C) — модельные цифры становятся измеренными.`) },
    { n: "2", h: X(`Bütün bina: ${f.nf(rooms)} otaq`, `Whole building: ${f.nf(rooms)} rooms`, `Всё здание: ${f.nf(rooms)} комнат`), when: X("6–9 ay", "6–9 months", "6–9 месяцев"),
      b: X(`Əsas paket ~${f.nf(full.cost)} AZN, qənaət ~${f.nf(full.save)} AZN/il, geri ödəmə ~${yrs(pb(full))} il. AHU və nasoslar üçün VFD paketi pilotdan sonra ayrıca qərarla əlavə olunur.`,
        `Core package ~${f.nf(full.cost)} AZN, saving ~${f.nf(full.save)} AZN/yr, payback ~${yrs(pb(full))} years. The VFD package for AHUs and pumps is added by a separate decision after the pilot.`,
        `Базовый пакет ~${f.nf(full.cost)} AZN, экономия ~${f.nf(full.save)} AZN/год, окупаемость ~${yrs(pb(full))} лет. Пакет ЧРП для AHU и насосов добавляется отдельным решением после пилота.`) },
  ];

  const types = [
    { I: Landmark, h: X("Nazirlik və idarələr", "Ministries and agencies", "Министерства и ведомства"), b: X("Bu binanın modeli birbaşa keçir: iş otaqları, dəhliz, akt zalı, növbətçi otaq.", "This building's model carries over as is: offices, corridors, assembly hall, duty room.", "Модель этого здания переносится напрямую: кабинеты, коридоры, актовый зал, дежурная.") },
    { I: School, h: X("Məktəblər", "Schools", "Школы"), b: X("Zona saatları dərs cədvəlindən gəlir. Tətildə və bayramda bütün bina gecə rejimində olur, sinifdə CO₂ nəzarəti sağlamlığa da təsir edir.", "Zone hours come from the timetable. During holidays the whole building is in night mode; CO₂ control in classrooms also matters for health.", "Часы зон — из расписания уроков. В каникулы всё здание в ночном режиме; контроль CO₂ в классах важен и для здоровья.") },
    { I: Hospital, h: X("Xəstəxanalar", "Hospitals", "Больницы"), b: X("Əməliyyat, reanimasiya və laboratoriya «toxunulmaz 24/7» zonasıdır, yalnız ölçülür. Qənaət inzibati blokda, dəhlizdə və poliklinikada axşamdan sonra götürülür.", "Operating theatres, ICU and labs are “untouchable 24/7” zones: measured only. Savings come from admin blocks, corridors and outpatient areas after hours.", "Операционные, реанимация, лаборатории — зоны «24/7 неприкосновенно», только измерение. Экономия — в админблоке, коридорах и поликлинике после часов работы.") },
    { I: GraduationCap, h: X("Universitet və yataqxana", "Universities and dorms", "Вузы и общежития"), b: X("Auditoriyalar «yalnız tədbir vaxtı» zonası kimi, yataqxanada isə rozetka xətti və gecə qoruması üzrə.", "Lecture halls as “event-only” zones; in dorms the focus is socket lines and night protection.", "Аудитории — как зоны «только мероприятия»; в общежитиях — розеточные линии и ночная защита.") },
  ];

  const scale = [
    { I: FileSpreadsheet, h: X("Eyni fayl, eyni analiz", "Same file, same analysis", "Тот же файл, тот же анализ"), b: X("Saatlıq kVt·saat və illik avadanlıq cəmi olan hər bina yüklənə bilər. Analiz brauzerdə gedir, data kompüterdən çıxmır.", "Any building with hourly kWh and annual equipment totals can be uploaded. Analysis runs in the browser; data does not leave the computer.", "Можно загрузить любое здание с почасовыми кВт·ч и годовыми суммами по оборудованию. Анализ идёт в браузере, данные не покидают компьютер.") },
    { I: Ruler, h: X("Portfel: kVt·saat/m² ilə sıralama", "Portfolio: ranking by kWh/m²", "Портфель: рейтинг по кВт·ч/м²"), b: X(`Bu bina ${f.nf(perM2, 1)} kVt·saat/m² ildə. Dövlət binaları bu göstərici və qəbz sayı ilə sıralanır, ilk pilot ən çox israf edən binaya gedir.`, `This building uses ${f.nf(perM2, 1)} kWh/m² a year. State buildings are ranked by this figure and their receipt count; the first pilot goes to the most wasteful one.`, `Это здание: ${f.nf(perM2, 1)} кВт·ч/м² в год. Госздания ранжируются по этому показателю и числу квитанций; первый пилот — самому расточительному.`) },
    { I: Handshake, h: X("Qənaətdən ödəmə (ESCO)", "Pay from savings (ESCO)", "Оплата из экономии (ESCO)"), b: X("Büdcədən ilkin xərc tələb etməmək üçün enerji performans müqaviləsi: quraşdırıcı xərci ölçülmüş qənaətdən geri alır.", "An energy-performance contract avoids an up-front budget line: the installer is repaid from the measured saving.", "Энергосервисный контракт без первоначальных затрат бюджета: подрядчик возвращает затраты из измеренной экономии.") },
    { I: ShieldCheck, h: X("Lokal və standartlara uyğun", "Local and standards-based", "Локально и по стандартам"), b: X("Edge Server binada qalır, bulud tələb olunmur. Ölçmə IPMVP ilə, təzə hava ASHRAE 62.1 ilə, idarəetmə ISO 50001 dövrü ilə uyğunlaşır.", "The Edge Server stays in the building; no cloud is needed. Measurement follows IPMVP, fresh air ASHRAE 62.1, management the ISO 50001 cycle.", "Edge-сервер остаётся в здании, облако не нужно. Измерение — по IPMVP, свежий воздух — ASHRAE 62.1, управление — цикл ISO 50001.") },
  ];

  const risks = [
    [X("Data", "Data", "Данные"), X("Faylda yalnız bina sayğacı və illik avadanlıq cəmləri var. Qrupların saatlıq payı modeldir.", "The file holds only the building meter and annual equipment totals. The hourly group split is a model.", "В файле только счётчик здания и годовые суммы. Почасовая доля групп — модель."), X("Şit Blokunun CT kəlbətinləri pilotda hər qrupu ayrıca ölçür.", "The Panel Unit's CT clamps measure each group separately in the pilot.", "CT-клещи блока в пилоте измеряют каждую группу отдельно.")],
    [X("Bir il", "One year", "Один год"), X("Baza bir ilin datasıdır. İsti və ya soyuq il qənaəti başqa göstərə bilər.", "The baseline is one year of data. A hot or cold year can show a different saving.", "База — данные одного года. Жаркий или холодный год может показать другую экономию."), X("Hava ilə normallaşdırma və CUSUM ilə çox illik izləmə.", "Weather normalisation and multi-year CUSUM tracking.", "Нормализация по погоде и многолетний CUSUM.")],
    [X("Qənaət aralığı", "Saving range", "Диапазон экономии"), X(`Model qənaəti ${f.nf(I.after.netLo)}–${f.nf(I.after.netHi)} ${f.u.kwh} arasındadır, tək rəqəm deyil.`, `The model saving is ${f.nf(I.after.netLo)}–${f.nf(I.after.netHi)} ${f.u.kwh}, not a single figure.`, `Модельная экономия: ${f.nf(I.after.netLo)}–${f.nf(I.after.netHi)} ${f.u.kwh}, а не одно число.`), X("Pilotdan sonra aralıq ölçülmüş rəqəmlə daralır.", "After the pilot the range narrows to a measured figure.", "После пилота диапазон сужается до измеренного значения.")],
    [X("Sayğac xətası", "Meter errors", "Ошибки счётчика"), X("Boşluq, sıçrayış və sıfır oxunuşlar yanlış qəbz yarada bilər.", "Gaps, spikes and zero readings can create false receipts.", "Пропуски, скачки и нули могут дать ложные квитанции."), X("«Təmizləmə» bölməsi bunları qəbzdən əvvəl ayırır, hər qəbzin etibarlılıq balı var.", "The Clean section separates them before receipts; every receipt has a reliability score.", "Раздел «Очистка» отсекает их до квитанций; у каждой квитанции есть балл надёжности.")],
    [X("Adam sayı", "People count", "Число людей"), X("PIR + mmWave varlığı görür, dəqiq sayı yox.", "PIR + mmWave sees presence, not an exact count.", "PIR + mmWave видят присутствие, но не точное число."), X("Zallarda 3D ToF (Kapsul-Pro), otaqlarda CO₂ trendi.", "3D ToF (Capsule-Pro) in halls, CO₂ trend in rooms.", "3D ToF (Капсула-Pro) в залах, тренд CO₂ в комнатах.")],
    [X("Komfort və istifadəçi", "Comfort and users", "Комфорт и пользователи"), X("İşçi soyuq və ya isti olduğunu deyə bilər, sistemi söndürmək istəyə bilər.", "Staff may find it too cold or warm and want to switch it off.", "Сотрудникам может быть холодно или жарко, они захотят отключить систему."), X("Otaqda ±1–2 °C seçim, redaktə olunan set-point, düymə ilə 2 saatlıq istisna.", "±1–2 °C choice in the room, editable set-points, a 2-hour override button.", "Выбор ±1–2 °C в комнате, редактируемые уставки, кнопка исключения на 2 часа.")],
    [X("Köhnə avadanlıq", "Old equipment", "Старое оборудование"), X("VFD-siz AHU, VAV-sız bina, BMS olmaması bəzi tədbirləri məhdudlaşdırır.", "AHUs without VFDs, no VAV and no BMS limit some measures.", "AHU без ЧРП, отсутствие VAV и BMS ограничивают часть мер."), X("Bu tədbirlər ayrıca paketdir; əsas paket onsuz da işləyir.", "Those measures are a separate package; the core package works without them.", "Эти меры — отдельный пакет; базовый работает и без них.")],
    [X("Elektrik və yanğın təhlükəsizliyi", "Electrical and fire safety", "Электро- и пожарная безопасность"), X("Şitdə xətt kəsmək lisenziya və təsdiq tələb edir.", "Cutting lines in panels needs licensed work and approval.", "Отключение линий в щитах требует лицензии и согласования."), X("Lisenziyalı elektrik, yanğın/təhlükəsizlik/server xətləri heç vaxt kəsilmir, nasazlıqda rele bağlı qalır.", "Licensed electricians; fire, security and server lines are never cut; relays fail closed.", "Лицензированные электрики; линии пожарной, охранной систем и серверов не отключаются; при сбое реле остаётся замкнутым.")],
    [X("Kiber və məxfilik", "Cyber and privacy", "Кибер и приватность"), X("İdarəetmə sistemi hücum hədəfi ola bilər; işçilər izlənmək istəmir.", "A control system can be attacked; staff do not want to be watched.", "Систему управления могут атаковать; сотрудники не хотят слежки."), X("Bulud yox, ayrı OT şəbəkəsi, imzalı firmware. Kamera yoxdur, yalnız say və CO₂ saxlanılır.", "No cloud, a separate OT network, signed firmware. No cameras; only counts and CO₂ are stored.", "Без облака, отдельная OT-сеть, подписанная прошивка. Камер нет, хранятся только число людей и CO₂.")],
    [X("Satınalma", "Procurement", "Закупки"), X("Dövlət tender prosesi vaxt aparır.", "State tenders take time.", "Госзакупки занимают время."), X("Faza 0 avadanlıqsızdır; pilot kiçik məbləğdir; böyük hissə ESCO ilə.", "Phase 0 needs no hardware; the pilot is a small sum; the rest via ESCO.", "Фаза 0 без оборудования; пилот — небольшая сумма; остальное — через ESCO.")],
  ];

  const next = [
    X("Bina təsərrüfatı ilə qəbzləri yoxlamaq: hansı gecə yükü həqiqətən lazımsızdır.", "Check the receipts with facilities: which night load is truly unneeded.", "Проверить квитанции с хозслужбой: какая ночная нагрузка действительно лишняя."),
    X(`1 mərtəbədə (${PILOT} otaq) 3 aylıq pilot, qonşu mərtəbə ilə müqayisə.`, `A 3-month pilot on 1 floor (${PILOT} rooms), compared with a neighbouring floor.`, `3-месячный пилот на 1 этаже (${PILOT} комнат) в сравнении с соседним.`),
    X("CT alt-sayğaclarla «model» rəqəmlərini «ölçülüb»-ə çevirmək.", "Turn “model” figures into “measured” ones with CT sub-meters.", "Перевести «модельные» цифры в «измеренные» с помощью CT-подсчётчиков."),
    X("Mövcud BMS ilə BACnet/Modbus inteqrasiyası.", "BACnet/Modbus integration with the existing BMS.", "Интеграция с BMS по BACnet/Modbus."),
    X("2–3 başqa dövlət binasının faylı ilə modeli yoxlamaq.", "Validate the model on 2–3 other state buildings' files.", "Проверить модель на файлах 2–3 других госзданий."),
    X("Kiber-audit, elektrik təhlükəsizliyi sertifikatı, sonra ESCO modeli ilə genişlənmə.", "Cyber audit and electrical safety certification, then scale-up under an ESCO model.", "Кибераудит и сертификация электробезопасности, затем масштабирование по модели ESCO."),
  ];

  const H = ({ children, sub }) => (<Rv><h3 className="display text-[clamp(26px,3vw,38px)] leading-tight">{children}</h3>{sub && <p className="mt-1 max-w-3xl text-[13.5px] text-muted">{sub}</p>}</Rv>);

  return (
    <div className="space-y-10">
      <section className="space-y-5">
        <H sub={X("Rəqəmlər yüklənən fayldan və «Xərc və geri ödəmə» tabının standart qiymətlərindən gəlir.", "Figures come from the uploaded file and the default prices on the “Cost and payback” tab.", "Цифры — из загруженного файла и цен по умолчанию на вкладке «Затраты и окупаемость».")}>{X("Bu binada tətbiq — 3 mərhələ", "Rollout in this building — 3 phases", "Внедрение в этом здании — 3 фазы")}</H>
        <div className="grid gap-4 lg:grid-cols-3">
          {phases.map((p, i) => (
            <Rv key={p.n} d={i * 0.06} className="relative rounded-[20px] border border-line bg-surface p-5">
              <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-full bg-petrol font-mono text-[15px] text-white">{p.n}</span>
                <div><div className="text-[15.5px] font-semibold leading-tight">{p.h}</div><div className="font-mono text-[11.5px] text-muted">{p.when}</div></div></div>
              <p className="mt-3 text-[13.5px] leading-relaxed text-ink/85">{p.b}</p>
              {i < 2 && <ArrowRight size={18} className="absolute -right-3.5 top-8 hidden rounded-full bg-paper text-petrol lg:block" />}
            </Rv>
          ))}
        </div>
        <Rv className="grid gap-3 sm:grid-cols-3">
          {[[X("Pilot xərci", "Pilot cost", "Стоимость пилота"), `${f.nf(pilot.cost)} AZN`, `${PILOT} ${X("otaq", "rooms", "комн.")} · ${yrs(pb(pilot))} ${yr}`],
            [X("Bütün bina, əsas paket", "Whole building, core package", "Всё здание, базовый пакет"), `${f.nf(full.cost)} AZN`, `${f.nf(full.save)} AZN/${yr} · ${yrs(pb(full))} ${yr}`],
            [X("Otaq başına qənaət", "Saving per room", "Экономия на комнату"), `${f.nf(perRoom, 1)} AZN`, X("ildə, bu binanın datası ilə", "a year, from this building's data", "в год, по данным здания")]].map(([k, v, s]) => (
            <div key={k} className="rounded-2xl bg-paper p-4"><div className="text-[11.5px] font-semibold uppercase tracking-wide text-muted">{k}</div><div className="display mt-1 text-[28px] leading-none text-petrol">{v}</div><div className="mt-1 font-mono text-[12px] text-muted">{s}</div></div>
          ))}
        </Rv>
      </section>

      <section className="space-y-5">
        <H sub={X("Həll bir binaya bağlı deyil: fayl formatı, zona qurucusu və lokal server hər dövlət binasına uyğunlaşır.", "The solution is not tied to one building: the file format, the zone builder and the local server fit any state building.", "Решение не привязано к одному зданию: формат файла, конструктор зон и локальный сервер подходят любому госзданию.")}>{X("Digər dövlət binalarında", "In other state buildings", "В других госзданиях")}</H>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {types.map((x, i) => (
            <Rv key={x.h} d={i * 0.05} className="rounded-[20px] border border-line bg-surface p-5">
              <x.I size={22} className="text-petrol" /><div className="mt-2 text-[15px] font-semibold">{x.h}</div><p className="mt-1.5 text-[13px] leading-relaxed text-ink/80">{x.b}</p>
            </Rv>
          ))}
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {scale.map((x, i) => (
            <Rv key={x.h} d={i * 0.05} className="flex gap-4 rounded-[20px] bg-paper p-5">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-surface text-petrol"><x.I size={19} /></span>
              <div><div className="text-[15px] font-semibold">{x.h}</div><p className="mt-1 text-[13px] leading-relaxed text-ink/80">{x.b}</p></div>
            </Rv>
          ))}
        </div>
      </section>

      <section className="space-y-5">
        <H>{X("Risklər və məhdudiyyətlər", "Risks and limits", "Риски и ограничения")}</H>
        <Rv className="overflow-x-auto rounded-[20px] border border-line bg-surface p-2 sm:p-4">
          <table className="w-full min-w-[720px] text-[13px]">
            <thead><tr className="text-left text-[11.5px] uppercase tracking-wide text-muted">
              <th className="px-3 py-2">{X("Sahə", "Area", "Область")}</th><th className="px-3 py-2">{X("Məhdudiyyət / risk", "Limit / risk", "Ограничение / риск")}</th><th className="px-3 py-2">{X("Necə azaldılır", "How it is reduced", "Как снижается")}</th>
            </tr></thead>
            <tbody>{risks.map(([a, r, m]) => (
              <tr key={a} className="border-t border-line/70 align-top">
                <td className="px-3 py-2.5 font-semibold"><span className="inline-flex items-center gap-1.5"><AlertTriangle size={13} className="text-volt" />{a}</span></td>
                <td className="px-3 py-2.5 text-ink/85">{r}</td><td className="px-3 py-2.5 text-ink/85"><span className="text-ok">→</span> {m}</td>
              </tr>))}
            </tbody>
          </table>
        </Rv>
      </section>

      <section className="space-y-5">
        <H>{X("Növbəti addımlar", "Next steps", "Следующие шаги")}</H>
        <Rv className="rounded-[20px] border border-line bg-surface p-5 sm:p-6">
          <ol className="grid gap-3 md:grid-cols-2">
            {next.map((s, i) => (
              <li key={i} className="flex gap-3"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-petrol/10 font-mono text-[12.5px] text-petrol">{i + 1}</span><span className="pt-0.5 text-[13.5px] leading-relaxed">{s}</span></li>
            ))}
          </ol>
          <div className="mt-4 flex items-center gap-2 text-[12.5px] text-muted"><Flag size={14} className="text-petrol" />{X("Uğur meyarı: pilot mərtəbədə ölçülmüş qənaət model aralığının içindədir və komfort şikayəti artmır.", "Success criterion: the pilot floor's measured saving falls inside the model range and comfort complaints do not rise.", "Критерий успеха: измеренная экономия пилотного этажа попадает в модельный диапазон, жалоб на комфорт не больше.")}</div>
        </Rv>
      </section>
    </div>
  );
}
