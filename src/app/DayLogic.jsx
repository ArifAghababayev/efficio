/* "Bir iş günü" — the control logic of the idea as live rules.
   For each moment the user sets how many people there are (and the season, minutes empty, …);
   the same rules the Edge Server would apply compute lights, air, temperature and power lines,
   and every decision shows why it is taken. */
import { useState } from "react";
import { Sunrise, DoorOpen, Users, Building2, Moon, Snowflake, Sun, Thermometer } from "lucide-react";
import { Rv } from "./IdeaVisual.jsx";

const pick = (o, lang) => o[lang] || o.az;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

import { SP_DEF, loadSP } from "../core/setpoints.js";
const RP = 2.5, RA = 0.3;          // ASHRAE 62.1 office: L/s per person, L/s per m²
const ROOM_M2 = 30, HALL_M2 = 140; // assumed room sizes for the air-rate example

const TXT = {
  az: {
    title: "Bir iş günü — canlı məntiq", sub: "Anı seçin, adam sayını və şəraiti dəyişin: sistem qaydaları hər dəyişikliyə dərhal cavab verir. Altında hər qərarın səbəbi yazılıb.",
    winter: "Qış", summer: "Yay", why: "Niyə belə?", state: "Sistemin qərarı",
    light: "İşıq", air: "Hava (VAV/AHU)", temp: "Temperatur", plugs: "Rozetka xətləri", fresh: "Təzə hava", curtain: "Hava pərdəsi",
    on: "yanır", off: "sönük", dim: "zəif", stand: "işləyir", cut: "0 Vt (kəsilib)", local: "lokal fan-koyl",
    people: "Otaqdakı adam", flow: "Dəhlizdən keçən adam, dəqiqədə", empty: "Otaq neçə dəqiqədir boşdur", next: "Növbəti tədbirə qalan vaxt, dəq", rooms: "Adam qalan otaq sayı (mərtəbədə 55 otaq)",
    dimming: "Dimming var", min: "dəq", spEdit: "Tövsiyə olunan temperatur — redaktə edin", spReset: "Sənəddəki dəyərlərə qaytar", spName: { comfort: "Komfort", setback: "Setback (boş otaq)", night: "Gecə qoruması", deep: "Deep Sleep (zal)" },
  },
  en: {
    title: "One working day — live logic", sub: "Pick a moment, change the number of people and the conditions: the system rules respond at once. Each decision's reason is written below.",
    winter: "Winter", summer: "Summer", why: "Why?", state: "System decision",
    light: "Light", air: "Air (VAV/AHU)", temp: "Temperature", plugs: "Socket lines", fresh: "Fresh air", curtain: "Air curtain",
    on: "on", off: "off", dim: "dimmed", stand: "running", cut: "0 W (cut)", local: "local fan coil",
    people: "People in the room", flow: "People passing per minute", empty: "Minutes the room has been empty", next: "Minutes to the next event", rooms: "Rooms still occupied (55 rooms per floor)",
    dimming: "Dimming installed", min: "min", spEdit: "Recommended temperature — edit", spReset: "Back to the document values", spName: { comfort: "Comfort", setback: "Setback (empty room)", night: "Night protection", deep: "Deep sleep (hall)" },
  },
  ru: {
    title: "Один рабочий день — живая логика", sub: "Выберите момент, меняйте число людей и условия: правила системы отвечают сразу. Ниже — причина каждого решения.",
    winter: "Зима", summer: "Лето", why: "Почему так?", state: "Решение системы",
    light: "Свет", air: "Воздух (VAV/AHU)", temp: "Температура", plugs: "Линии розеток", fresh: "Свежий воздух", curtain: "Воздушная завеса",
    on: "горит", off: "выкл.", dim: "приглушён", stand: "работает", cut: "0 Вт (отключено)", local: "местный фанкойл",
    people: "Людей в комнате", flow: "Проходят по коридору, в минуту", empty: "Сколько минут комната пуста", next: "До следующего события, мин", rooms: "Комнат с людьми (55 на этаже)",
    dimming: "Есть диммирование", min: "мин", spEdit: "Рекомендуемая температура — измените", spReset: "Вернуть значения документа", spName: { comfort: "Комфорт", setback: "Setback (пустая)", night: "Ночная защита", deep: "Deep Sleep (зал)" },
  },
};

/* ── the rules: input → decision + reasons ── */
function decide(id, v, season, lang, SPS) {
  const X = (az, en, ru) => ({ az, en, ru })[lang] || az;
  const T = pick(TXT, lang), sp = SPS[season];
  const oa = (n, m2) => RP * n + RA * m2;
  /* VAV follows people AND the area norm: (2.5·N + 0.3·A) ÷ (2.5·capacity + 0.3·A) */
  const vavOf = (n, cap, m2) => Math.round((oa(n, m2) / oa(cap, m2)) * 100);
  const out = { p: 0, l: 0, fan: 0, temp: "", mode: "comfort", chips: [], why: [] };
  if (id === "start") {
    const n = v.people;
    out.p = n;
    if (n === 0) {
      out.l = 0; out.fan = 0; out.temp = `→ ${sp.comfort}°`;
      out.chips = [[T.light, T.off], [T.air, "AHU 0%"], [T.fresh, "0 L/s"], [T.temp, `→ ${sp.comfort} °C (08:00)`]];
      out.why = [
        X("Bina boşdur: ASHRAE 62.1 təzə havanı adamlar üçün tələb edir, boş binada AHU 0% saxlanılır — xarici havanı qızdırmağa/soyutmağa enerji getmir (açılışdan 15 dəq əvvəl — 07:45-də qısa Pre-purge edir).", "The building is empty: ASHRAE 62.1 asks for fresh air for people, so in an empty building the AHU stays at 0% — no energy goes to heating/cooling outdoor air (15 min before opening — at 07:45 it runs a short pre-purge).", "Здание пустое: ASHRAE 62.1 требует свежий воздух для людей, поэтому в пустом здании AHU на 0% — энергия не тратится на нагрев/охлаждение наружного воздуха (за 15 мин до открытия — в 07:45 короткая продувка, pre-purge)."),
        X(`Yalnız otaq isitməsi/soyutması işləyir ki, 08:00-da otaq ${sp.comfort} °C olsun. Başlama vaxtını çöl temperaturu və otağın soyuma sürəti təyin edir (Optimum Start).`, `Only room heating/cooling runs so the room is ${sp.comfort} °C at 08:00. The start time comes from the outdoor temperature and how fast the room cools (Optimum Start).`, `Работает только отопление/охлаждение комнат, чтобы к 08:00 было ${sp.comfort} °C. Время старта задают наружная температура и скорость остывания комнаты (Optimum Start).`),
        X("İşıq sönülüdür: Kapsul (PIR + mmWave) heç kimi görmür.", "Lights are off: the Capsule (PIR + mmWave) sees no one.", "Свет выключен: капсула (PIR + mmWave) никого не видит."),
      ];
    } else {
      const q = oa(n, ROOM_M2), vav = vavOf(n, 10, ROOM_M2);
      out.l = 1; out.fan = vav / 100; out.temp = `${sp.comfort}°`;
      out.chips = [[T.light, T.on], [T.air, `VAV ${vav}%`], [T.fresh, `${q.toFixed(1)} L/s`], [T.temp, `${sp.comfort} °C`]];
      out.why = [
        X(`Erkən ${n} nəfər gəlib: Kapsul mövcudluğu görür (sıxlıq CO₂ trendindən təxmin olunur), bu otaq dərhal «dolu» rejiminə keçir, qalan otaqlar hələ hazırlıqdadır.`, `${n} people came early: the Capsule sees presence (density is estimated from the CO₂ trend); this room switches to “occupied” at once, the other rooms stay in pre-start.`, `Пришли ${n} чел. раньше: капсула видит присутствие (плотность оценивается по тренду CO₂); комната сразу в режиме «занято», остальные ещё в подготовке.`),
        X(`Adam varsa təzə hava məcburidir: ${RP} L/s × ${n} adam + ${RA} L/s × ${ROOM_M2} m² = ${q.toFixed(1)} L/s (ASHRAE 62.1). AHU bütün bina üçün yox, yalnız bu minimum üçün işə düşür.`, `With people in, fresh air is required: ${RP} L/s × ${n} + ${RA} L/s × ${ROOM_M2} m² = ${q.toFixed(1)} L/s (ASHRAE 62.1). The AHU starts only for this minimum, not for the whole building.`, `При людях свежий воздух обязателен: ${RP} л/с × ${n} + ${RA} л/с × ${ROOM_M2} м² = ${q.toFixed(1)} л/с (ASHRAE 62.1). AHU включается только на этот минимум, а не на всё здание.`),
        X(`VAV adam sayı və sahə normasına görə: (${RP} × ${n} + ${RA} × ${ROOM_M2}) ÷ (${RP} × 10 + ${RA} × ${ROOM_M2}) = ${vav}%; CO₂ 600–800 ppm.`, `VAV by people and the area norm: (${RP} × ${n} + ${RA} × ${ROOM_M2}) ÷ (${RP} × 10 + ${RA} × ${ROOM_M2}) = ${vav}%; CO₂ 600–800 ppm.`, `VAV по людям и норме площади: (${RP} × ${n} + ${RA} × ${ROOM_M2}) ÷ (${RP} × 10 + ${RA} × ${ROOM_M2}) = ${vav}%; CO₂ 600–800 ppm.`),
        X("İşıq yalnız bu otaqda yanır — dəhliz və boş otaqlar sönülü qalır.", "Light is on only in this room — corridors and empty rooms stay dark.", "Свет только в этой комнате — коридоры и пустые комнаты тёмные."),
      ];
    }
  }
  if (id === "corr") {
    const n = v.flow, crowd = n >= 10;
    const ahu = n === 0 ? 10 : crowd ? clamp(50 + (n - 10) * 3, 50, 80) : clamp(10 + n, 10, 20);
    const lit = n > 0 ? 1 : v.dimming ? 0.175 : 0.5;
    out.p = Math.min(10, n); out.l = lit; out.fan = ahu / 100; out.temp = `${sp.comfort}°`;
    out.chips = [[T.light, n > 0 ? "100%" : v.dimming ? "15–20%" : "50%"], [T.air, `AHU ${ahu}%`], [T.curtain, n > 0 ? T.stand : T.off], [T.temp, `${sp.comfort} °C`]];
    out.why = [
      n > 0 ? X("Kapsul-Lite (hər 10–12 m) hərəkət görür: həmin hissədə işıq 100%.", "A Capsule-Lite (every 10–12 m) sees motion: light 100% in that section.", "Капсула-Lite (каждые 10–12 м) видит движение: свет 100% на этом участке.")
        : v.dimming ? X("Dəhliz boşdur və dimming var: işıq 15–20%-ə enir — tam qaranlıq deyil, təhlükəsizlik qalır.", "The corridor is empty and dimming is installed: light drops to 15–20% — not dark, safety is kept.", "Коридор пуст и есть диммирование: свет 15–20% — не темно, безопасность сохраняется.")
        : X("Dəhliz boşdur, adi LED: şahmat üsulu ilə hər ikinci lampa sönür → 50%.", "The corridor is empty, plain LED: every second lamp turns off in a chessboard pattern → 50%.", "Коридор пуст, обычный LED: каждая вторая лампа гаснет в шахматном порядке → 50%."),
      crowd ? X(`Dəqiqədə ${n} nəfər — kütlə: AHU 50–80%-ə qalxır ki, CO₂ və rütubət qalxmasın.`, `${n} people a minute — a crowd: the AHU rises to 50–80% so CO₂ and humidity do not build up.`, `${n} чел. в минуту — поток: AHU поднимается до 50–80%, чтобы не росли CO₂ и влажность.`)
        : X("Dəhlizdə adam az keçir: AHU minimal 10–20% — dəhlizdə adam qalmır, təzə hava norması kiçikdir.", "Few people pass: the AHU stays at a minimum 10–20% — people do not stay in corridors, so the fresh-air need is small.", "Проходит мало людей: AHU на минимуме 10–20% — в коридоре не задерживаются, норма свежего воздуха мала."),
      n > 0 ? X("Qapı açılır: hava pərdəsi işə düşür ki, çöl havası vestibülü soyutmasın/qızdırmasın.", "The door opens: the air curtain starts so outdoor air does not chill/heat the lobby.", "Дверь открывается: включается воздушная завеса, чтобы наружный воздух не охлаждал/нагревал вестибюль.") : X("Qapı açılmır: hava pərdəsi sönülüdür.", "The door is not opening: the air curtain is off.", "Дверь не открывается: завеса выключена."),
    ];
  }
  if (id === "office") {
    const n = v.people, m = v.empty;
    out.p = n;
    if (n > 0) {
      const vav = vavOf(n, 10, ROOM_M2), q = oa(n, ROOM_M2);
      out.l = 1; out.fan = vav / 100; out.temp = `${sp.comfort}°`;
      out.chips = [[T.light, T.on], [T.air, `VAV ${vav}%`], [T.fresh, `${q.toFixed(1)} L/s`], [T.plugs, T.stand], [T.temp, `${sp.comfort} °C`]];
      out.why = [
        X(`VAV adam sayı və sahə normasına görə: (${RP} × ${n} + ${RA} × ${ROOM_M2}) ÷ (${RP} × 10 + ${RA} × ${ROOM_M2}) = ${q.toFixed(1)} ÷ ${oa(10, ROOM_M2).toFixed(1)} → ${vav}%. 0 adamda belə sahə norması (${(RA * ROOM_M2).toFixed(1)} L/s ≈ ${vavOf(0, 10, ROOM_M2)}%) qalır.`, `VAV by people and the area norm: (${RP} × ${n} + ${RA} × ${ROOM_M2}) ÷ (${RP} × 10 + ${RA} × ${ROOM_M2}) = ${q.toFixed(1)} ÷ ${oa(10, ROOM_M2).toFixed(1)} → ${vav}%. Even with 0 people the area norm (${(RA * ROOM_M2).toFixed(1)} L/s ≈ ${vavOf(0, 10, ROOM_M2)}%) stays.`, `VAV по людям и норме площади: (${RP} × ${n} + ${RA} × ${ROOM_M2}) ÷ (${RP} × 10 + ${RA} × ${ROOM_M2}) = ${q.toFixed(1)} ÷ ${oa(10, ROOM_M2).toFixed(1)} → ${vav}%. Даже при 0 людей остаётся норма площади (${(RA * ROOM_M2).toFixed(1)} л/с ≈ ${vavOf(0, 10, ROOM_M2)}%).`),
        X(`Təzə hava: ${RP} × ${n} + ${RA} × ${ROOM_M2} = ${q.toFixed(1)} L/s; CO₂ 600–800 ppm saxlanılır. CO₂ qalxsa VAV avtomatik artır.`, `Fresh air: ${RP} × ${n} + ${RA} × ${ROOM_M2} = ${q.toFixed(1)} L/s; CO₂ kept at 600–800 ppm. If CO₂ rises the VAV opens more by itself.`, `Свежий воздух: ${RP} × ${n} + ${RA} × ${ROOM_M2} = ${q.toFixed(1)} л/с; CO₂ 600–800 ppm. Если CO₂ растёт, VAV сам открывается больше.`),
        X(`Temperatur ${sp.comfort} °C: işçi 1–2 °C dəyişə bilər, sistem yalnız boşalanda müdaxilə edir.`, `Temperature ${sp.comfort} °C: staff may change it by 1–2 °C; the system steps in only when the room empties.`, `Температура ${sp.comfort} °C: сотрудник может сдвинуть на 1–2 °C, система вмешивается только когда комната пустеет.`),
      ];
    } else {
      const stage = m < 5 ? 0 : m < 10 ? 1 : m < 15 ? 2 : 3;
      const base = vavOf(0, 10, ROOM_M2);
      out.l = stage >= 1 ? 0 : 1; out.fan = stage >= 3 ? 0 : base / 100;
      out.mode = stage >= 3 ? "setback" : "comfort"; out.temp = stage >= 3 ? `${sp.setback}°` : `${sp.comfort}°`;
      out.chips = [[T.light, stage >= 1 ? T.off : T.on], [T.air, stage >= 3 ? "VAV 0%" : `VAV ${base}%`], [T.plugs, stage >= 2 ? T.cut : T.stand], [T.temp, stage >= 3 ? `${sp.setback} °C (Setback)` : `${sp.comfort} °C`]];
      out.why = [
        stage === 0 ? X(`Otaq ${m} dəq boşdur: 0–3(5) dəq heç nə sönmür — adam çaya, iclasa çıxıb qayıda bilər, işığın yanıb-sönməsi narahat edir.`, `Empty for ${m} min: for 0–3(5) min nothing turns off — people step out for tea or a meeting and come back; flicking lights annoys them.`, `Пусто ${m} мин: первые 0–3(5) мин ничего не гаснет — люди выходят ненадолго, мигание света раздражает.`) : null,
        stage >= 1 ? X("5–7 dəq: Şit Bloku işıq xəttini kəsir (mmWave tərpənmədən oturanı da görür — səhvən sönmür).", "5–7 min: the panel unit cuts the lighting line (mmWave also sees a person sitting still — no false switch-off).", "5–7 мин: блок в щите отключает линию света (mmWave видит и неподвижно сидящего — ложных отключений нет).") : null,
        stage >= 2 ? X("10–15 dəq: TV, printer, çaynik xətləri 0 Vt — gözləmə rejimi də elektrik yeyir.", "10–15 min: TV, printer and kettle lines to 0 W — standby also uses power.", "10–15 мин: линии ТВ, принтера, чайника 0 Вт — режим ожидания тоже потребляет.") : null,
        stage < 3 ? X(`Boş otaqda VAV sahə normasında qalır: ${RA} × ${ROOM_M2} = ${(RA * ROOM_M2).toFixed(1)} L/s ≈ ${base}% — mebel, materiallardan çıxan maddələr üçün.`, `In the empty room the VAV stays at the area norm: ${RA} × ${ROOM_M2} = ${(RA * ROOM_M2).toFixed(1)} L/s ≈ ${base}% — for emissions from furniture and materials.`, `В пустой комнате VAV держит норму площади: ${RA} × ${ROOM_M2} = ${(RA * ROOM_M2).toFixed(1)} л/с ≈ ${base}% — для выделений мебели и материалов.`) : null,
        stage >= 3 ? X(`15–20 dəq: Setback ${sp.setback} °C və VAV 0% (ASHRAE 62.1: boş «occupied-standby» zonada təzə hava sıfıra enə bilər). İşçi qayıdanda otaq bir neçə dəqiqəyə komfortda olur; işçi termostatı 22-yə salsa belə, boşalanda yenə 30–40% qənaət qalır.`, `15–20 min: setback ${sp.setback} °C and VAV 0% (ASHRAE 62.1: in an empty “occupied-standby” zone fresh air may drop to zero). When someone returns the room is back to comfort within minutes; even if a worker set 22 °C, 30–40% saving remains once it empties.`, `15–20 мин: setback ${sp.setback} °C и VAV 0% (ASHRAE 62.1: в пустой зоне «occupied-standby» свежий воздух можно снизить до нуля). При возвращении комфорт восстанавливается за минуты; даже если сотрудник поставил 22 °C, при пустой комнате остаётся 30–40% экономии.`) : X(`Temperatur hələ ${sp.comfort} °C saxlanılır — 15 dəqiqədən tez Setback-a keçmək komfortu pozardı.`, `Temperature stays at ${sp.comfort} °C — going to setback before 15 minutes would hurt comfort.`, `Температура пока ${sp.comfort} °C — setback раньше 15 минут ухудшил бы комфорт.`),
      ].filter(Boolean);
    }
  }
  if (id === "hall") {
    const n = v.people, nx = v.next;
    out.p = Math.round((n / 85) * 10);
    if (n > 0) {
      const vav = vavOf(n, 85, HALL_M2), q = oa(n, HALL_M2);
      out.l = 1; out.fan = vav / 100; out.temp = `${sp.comfort}°`;
      out.chips = [[T.light, T.on], [T.air, `VAV ${vav}%`], [T.fresh, `${q.toFixed(0)} L/s`], [T.temp, `${sp.comfort} °C`]];
      out.why = [
        X(`Zalda ${n} nəfər: 3D ToF sensoru dəqiq sayır (PIR 85 nəfəri ayırd edə bilmir). VAV (adam + sahə): (${RP} × ${n} + ${RA} × ${HALL_M2}) ÷ (${RP} × 85 + ${RA} × ${HALL_M2}) = ${vav}%.`, `${n} people in the hall: the 3D ToF sensor counts exactly (PIR cannot tell 85 people apart). VAV (people + area): (${RP} × ${n} + ${RA} × ${HALL_M2}) ÷ (${RP} × 85 + ${RA} × ${HALL_M2}) = ${vav}%.`, `В зале ${n} чел.: 3D ToF считает точно (PIR не различит 85 человек). VAV (люди + площадь): (${RP} × ${n} + ${RA} × ${HALL_M2}) ÷ (${RP} × 85 + ${RA} × ${HALL_M2}) = ${vav}%.`),
        X(`Təzə hava ${RP} × ${n} + ${RA} × ${HALL_M2} = ${q.toFixed(0)} L/s — zalda CO₂ ən tez qalxan yerdir.`, `Fresh air ${RP} × ${n} + ${RA} × ${HALL_M2} = ${q.toFixed(0)} L/s — CO₂ rises fastest in a hall.`, `Свежий воздух ${RP} × ${n} + ${RA} × ${HALL_M2} = ${q.toFixed(0)} л/с — в зале CO₂ растёт быстрее всего.`),
      ];
    } else if (nx <= 45) {
      out.l = 0; out.fan = 0.3; out.temp = `→ ${sp.comfort}°`;
      out.chips = [[T.light, T.off], [T.air, "AHU 30%"], [T.temp, `→ ${sp.comfort} °C`]];
      out.why = [X(`Tədbirə ${nx} dəq qalıb: zal 30–45 dəq əvvəl hazırlanır (təqvimdən), adamlar gələndə komfort olur.`, `${nx} min to the event: the hall is prepared 30–45 min ahead (from the calendar), so it is comfortable when people arrive.`, `До события ${nx} мин: зал готовится за 30–45 мин (по календарю), к приходу людей комфортно.`),
        X("İşıq hələ sönülüdür — adam girən an yanacaq.", "Lights stay off — they come on the moment someone enters.", "Свет пока выключен — включится, как только кто-то войдёт.")];
    } else {
      out.l = 0; out.fan = 0; out.mode = "deep"; out.temp = `${sp.deep}°`;
      out.chips = [[T.light, T.off], [T.air, "AHU 0%"], [T.temp, `${sp.deep} °C (Deep Sleep)`]];
      out.why = [X(`Zal boşdur və tədbirə ${nx} dəq var: Deep Sleep ${sp.deep} °C. Böyük həcm boş yerə saxlanılmır; avadanlıq və divarlar donmur/qızmır.`, `The hall is empty and the next event is ${nx} min away: Deep Sleep ${sp.deep} °C. A large empty volume is not conditioned for nothing; the walls and equipment stay safe.`, `Зал пуст, до события ${nx} мин: Deep Sleep ${sp.deep} °C. Большой объём не кондиционируется зря; стены и оборудование в безопасности.`)];
    }
  }
  if (id === "evening") {
    const r = v.rooms;
    out.p = Math.min(10, r);
    if (r === 0) {
      out.l = 0; out.fan = 0; out.mode = "night"; out.temp = `${sp.night}°`;
      out.chips = [[T.light, T.off], [T.air, "AHU 0%"], [T.plugs, T.cut], [T.temp, `${sp.night} °C`]];
      out.why = [season === "winter"
          ? X(`Heç kim yoxdur: bina gecə qorumasında ${sp.night} °C — boruların donmaması və səhər tez isinməsi üçün bu qədər kifayətdir.`, `No one is in: the building is held at ${sp.night} °C at night — enough to keep pipes from freezing and to warm up quickly in the morning.`, `Никого нет: ночная защита ${sp.night} °C — достаточно, чтобы трубы не замёрзли и утром быстро прогреть.`)
          : X(`Heç kim yoxdur: soyutma ${sp.night} °C-yə qədər buraxılır — bina, avadanlıq və mebel həddən artıq qızmır, səhər isə tez soyudulur.`, `No one is in: cooling is allowed to drift up to ${sp.night} °C — the building, equipment and furniture do not overheat, and it cools down quickly in the morning.`, `Никого нет: охлаждение допускает до ${sp.night} °C — здание, оборудование и мебель не перегреваются, утром быстро охлаждается.`),
        X("Çaynik, printer, TV xətləri 0 Vt; server otağı və nəzarətçi otağı 24/7 toxunulmazdır.", "Kettle, printer and TV lines at 0 W; the server room and the security desk are never touched.", "Линии чайников, принтеров, ТВ — 0 Вт; серверная и пост охраны не трогаются никогда."),
        X("22:00–07:00 su axını görülsə, klapan bağlanır (sızma).", "If water flows between 22:00 and 07:00, the valve closes (leak).", "Если вода течёт с 22:00 до 07:00 — клапан закрывается (утечка).")];
    } else if (r <= 4) {
      out.l = 0.5; out.fan = 0.25; out.temp = `${sp.comfort}°`;
      out.chips = [[T.light, X(`${r} otaqda`, `in ${r} rooms`, `в ${r} комн.`)], [T.air, `AHU 0% · ${T.local}`], [T.plugs, X("yalnız həmin otaqlarda", "only in those rooms", "только в этих комнатах")], [T.temp, `${sp.comfort} °C`]];
      out.why = [X(`${r} otaqda adam qalıb: böyük AHU-nu bütün mərtəbə üçün işlətmək əvəzinə dayandırılır, yalnız həmin otaqların fan-koylu işləyir.`, `People remain in ${r} rooms: instead of running the big AHU for the whole floor it stops, and only those rooms' fan coils run.`, `Люди остались в ${r} комн.: вместо работы большого AHU на весь этаж он стоит, работают только их фанкойлы.`),
        X(`Niyə 4? 55 otaqlı mərtəbədə 4 otaq ~7%-dir: AHU-nun minimal axını bundan çox havanı hərəkət etdirir, fan-koyl isə yalnız lazım olanı.`, `Why 4? On a 55-room floor 4 rooms are ~7%: the AHU's minimum flow moves far more air than that, a fan coil moves only what is needed.`, `Почему 4? На этаже из 55 комнат 4 — это ~7%: минимальный поток AHU гораздо больше, фанкойл даёт только нужное.`)];
    } else {
      const ahu = clamp(Math.round((r / 55) * 100), 20, 100);
      out.l = 0.8; out.fan = ahu / 100; out.temp = `${sp.comfort}°`;
      out.chips = [[T.light, X(`${r} otaqda`, `in ${r} rooms`, `в ${r} комн.`)], [T.air, `AHU ${ahu}%`], [T.plugs, X("yalnız dolu otaqlarda", "only occupied rooms", "только занятые")], [T.temp, `${sp.comfort} °C`]];
      out.why = [X(`${r} otaq dolu: fan-koyllar kifayət etmir, AHU otaqların payına görə ${ahu}%-də işləyir (minimum 20%), boş otaqların VAV-ı 0%.`, `${r} rooms occupied: fan coils are not enough, the AHU runs at ${ahu}% by the share of rooms (minimum 20%), empty rooms' VAV at 0%.`, `Занято ${r} комн.: фанкойлов мало, AHU на ${ahu}% по доле комнат (минимум 20%), VAV пустых — 0%.`)];
    }
  }
  return out;
}

const MOMENTS = [
  { id: "start", t: "07:15", I: Sunrise, h: { az: "Optimum Start", en: "Optimum Start", ru: "Optimum Start" }, ctl: [["people", 0, 10, 0]] },
  { id: "corr", t: "08:00", I: DoorOpen, h: { az: "Giriş və dəhliz", en: "Entrance and corridor", ru: "Вход и коридор" }, ctl: [["flow", 0, 20, 3], ["dimming"]] },
  { id: "office", t: "10:30", I: Users, h: { az: "İş otağı", en: "Office", ru: "Кабинет" }, ctl: [["people", 0, 10, 6], ["empty", 0, 30, 8]] },
  { id: "hall", t: "14:00", I: Building2, h: { az: "Akt zalı", en: "Assembly hall", ru: "Актовый зал" }, ctl: [["people", 0, 85, 0], ["next", 0, 180, 120]] },
  { id: "evening", t: "19:00", I: Moon, h: { az: "Axşam, gecə, bayram", en: "Evening, night, holidays", ru: "Вечер, ночь, праздники" }, ctl: [["rooms", 0, 20, 3]] },
];

function Room({ s }) {
  const ppl = Array.from({ length: 10 });
  const hot = { comfort: "#e4572e", setback: "#c99700", night: "#1f6f8b", deep: "#1f6f8b" }[s.mode] || "#e4572e";
  return (
    <svg viewBox="0 0 320 200" className="w-full" role="img" aria-label="room">
      <defs><radialGradient id="ixL2" cx=".5" cy="0" r="1"><stop offset="0" stopColor="#f7d873" stopOpacity=".8" /><stop offset="1" stopColor="#f7d873" stopOpacity="0" /></radialGradient></defs>
      <rect x="10" y="10" width="300" height="180" rx="14" fill={s.mode === "night" || s.mode === "deep" ? "#eef3f6" : "#fff"} stroke="#dfe5e8" style={{ transition: "fill .6s" }} />
      <rect x="110" y="18" width="100" height="8" rx="4" fill="#e8edf0" />
      <ellipse className="ix-light" cx="160" cy="80" rx="120" ry="70" fill="url(#ixL2)" opacity={s.l} />
      <circle cx="160" cy="22" r="6" fill="#0b3b4f" /><circle cx="160" cy="22" r="2.5" fill="#2fbf7a" className="ix-pulse" />
      {[40, 130, 220].map((x) => <rect key={x} x={x} y="140" width="62" height="8" rx="3" fill="#cfd8dd" />)}
      {ppl.map((_, i) => {
        const x = 52 + (i % 5) * 52, y = i < 5 ? 116 : 162, on = i < s.p;
        return <g key={i} className="ix-person" style={{ opacity: on ? 1 : 0, transform: on ? "none" : "translateY(6px)" }}><circle cx={x} cy={y - 14} r="6" fill="#0b3b4f" /><rect x={x - 7} y={y - 7} width="14" height="14" rx="6" fill="#145a73" /></g>;
      })}
      <g transform="translate(262 40)"><rect x="-22" y="-14" width="44" height="28" rx="6" fill="#eef2f4" stroke="#dfe5e8" />
        <g className="ix-fan" style={{ "--spd": s.fan ? `${0.6 / s.fan}s` : "1s", animationPlayState: s.fan ? "running" : "paused" }}><path d="M0 0 L0 -9 M0 0 L8 5 M0 0 L-8 5" stroke="#0b3b4f" strokeWidth="2.4" strokeLinecap="round" /></g></g>
      <g transform="translate(36 38)"><rect x="-4" y="-16" width="8" height="30" rx="4" fill="#eef2f4" stroke="#dfe5e8" /><circle cy="16" r="7" fill={hot} style={{ transition: "fill .6s" }} /></g>
      <text x="52" y="58" fontSize="13" fontFamily="var(--font-mono, monospace)" fill="#14212c">{s.temp}</text>
    </svg>
  );
}

/* shift a set-point ("21–22" or "26") by d °C, both ends */
function stepSP(v, d) {
  const p = String(v).split(/[–-]/).map((x) => parseFloat(String(x).replace(",", "."))).filter((x) => !isNaN(x));
  if (!p.length) return v;
  const r = (x) => String(Math.round((x + d) * 2) / 2).replace(/\.0$/, "");
  return p.map(r).join("–");
}

export default function DayLogic({ lang }) {
  const T = pick(TXT, lang);
  const [i, setI] = useState(2);
  const [season, setSeason] = useState("winter");
  const [SPS, setSPS] = useState(loadSP);
  const setSPv = (k, v) => setSPS((o) => { const n = { ...o, [season]: { ...o[season], [k]: v } }; try { localStorage.setItem("efficio.sp", JSON.stringify(n)); } catch { /* private mode */ } return n; });
  const [vals, setVals] = useState(() => Object.fromEntries(MOMENTS.map((m) => [m.id, Object.fromEntries(m.ctl.map((c) => [c[0], c.length > 1 ? c[3] : false]))])));
  const M = MOMENTS[i], v = vals[M.id];
  const s = decide(M.id, v, season, lang, SPS);
  const set = (k, x) => setVals((o) => ({ ...o, [M.id]: { ...o[M.id], [k]: x } }));
  return (
    <section>
      <Rv className="flex flex-wrap items-end gap-3"><h3 className="display text-[clamp(26px,3vw,38px)] leading-tight">{T.title}</h3><p className="max-w-2xl pb-1.5 text-[13.5px] text-muted">{T.sub}</p></Rv>
      <Rv d={100} className="relative mt-6">
        <div className="absolute left-0 right-0 top-[22px] hidden h-[3px] rounded-full bg-line sm:block" />
        <div className="ix-prog absolute left-0 top-[22px] hidden h-[3px] rounded-full bg-gradient-to-r from-[#2fbf7a] to-[#0b3b4f] sm:block" style={{ width: `${(i / (MOMENTS.length - 1)) * 100}%` }} />
        <div role="tablist" className="relative flex gap-2 overflow-x-auto pb-2 sm:grid sm:grid-cols-5 sm:overflow-visible">
          {MOMENTS.map((d, j) => (
            <button key={d.id} role="tab" aria-selected={i === j} onClick={() => setI(j)}
              className="ix-step flex min-w-[140px] shrink-0 flex-col items-center gap-1.5 rounded-2xl border border-line bg-surface px-3 py-2.5 text-center hover:-translate-y-0.5 sm:min-w-0">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-paper/80 text-petrol"><d.I size={16} /></span>
              <span className="font-mono text-[12px] opacity-80">{d.t}</span>
              <span className="text-[12.5px] font-medium leading-tight">{pick(d.h, lang)}</span>
            </button>
          ))}
        </div>
      </Rv>
      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_1.15fr]">
        <div className="ix-glass-l relative p-4">
          <Room s={s} />
          {/* controls */}
          <div className="mt-3 space-y-3">
            <div className="flex items-center gap-2">
              {["winter", "summer"].map((x) => (
                <button key={x} onClick={() => setSeason(x)} aria-pressed={season === x}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12.5px] transition-colors ${season === x ? "bg-petrol text-white" : "border border-line bg-surface text-muted hover:text-ink"}`}>
                  {x === "winter" ? <Snowflake size={13} /> : <Sun size={13} />}{T[x]}
                </button>
              ))}
              
            </div>
            <div className="rounded-xl border border-petrol/30 bg-surface p-3">
              <div className="flex items-center gap-1.5 text-[12.5px] font-semibold text-petrol"><Thermometer size={14} />{T.spEdit} · {T[season]}</div>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {["comfort", "setback", "night", "deep"].map((k) => (
                  <div key={k} className="text-[12px]"><div className="text-muted">{T.spName[k]}</div>
                    <div className="mt-0.5 flex items-center gap-1">
                      <button type="button" onClick={() => setSPv(k, stepSP(SPS[season][k], -0.5))} aria-label="−" className="grid h-7 w-7 shrink-0 place-items-center rounded-md border border-line hover:bg-petrol hover:text-white">−</button>
                      <input value={SPS[season][k]} onChange={(e) => setSPv(k, e.target.value.replace(/[^0-9–\-.,]/g, "").slice(0, 9))} className="h-7 w-full min-w-0 rounded-md border border-line bg-white px-1.5 text-center font-mono text-[13px]" inputMode="decimal" aria-label={T.spName[k]} />
                      <button type="button" onClick={() => setSPv(k, stepSP(SPS[season][k], 0.5))} aria-label="+" className="grid h-7 w-7 shrink-0 place-items-center rounded-md border border-line hover:bg-petrol hover:text-white">+</button>
                      <span className="text-muted">°C</span>
                    </div></div>
                ))}
              </div>
              <button onClick={() => { setSPS(SP_DEF); try { localStorage.removeItem("efficio.sp"); } catch { /* */ } }} className="mt-2 text-left text-[12px] text-muted underline">{T.spReset}</button>
            </div>
            {M.ctl.map((c) => c.length === 1 ? (
              <label key={c[0]} className="flex items-center gap-2 text-[13px]"><input type="checkbox" checked={!!v[c[0]]} onChange={(e) => set(c[0], e.target.checked)} className="h-4 w-4 accent-[#0b3b4f]" />{T[c[0]]}</label>
            ) : (
              <label key={c[0]} className={`block ${c[0] === "empty" && v.people > 0 ? "opacity-40" : ""}`}>
                <div className="flex justify-between text-[12.5px]"><span>{T[c[0]]}</span><b className="font-mono">{v[c[0]]}{c[0] === "empty" || c[0] === "next" ? ` ${T.min}` : ""}</b></div>
                <input type="range" min={c[1]} max={c[2]} value={v[c[0]]} disabled={c[0] === "empty" && v.people > 0} onChange={(e) => set(c[0], +e.target.value)} className="mt-1 w-full accent-[#0b3b4f]" />
              </label>
            ))}
          </div>
        </div>
        <div className="flex flex-col">
          <div className="font-mono text-[13px] text-muted">{M.t}</div>
          <h4 className="display mt-1 text-[28px] leading-tight">{pick(M.h, lang)}</h4>
          <div className="mt-4 text-[11px] font-semibold uppercase tracking-wide text-petrol">{T.state}</div>
          <div key={JSON.stringify(s.chips)} className="ix-fade mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {s.chips.map(([k, x]) => <div key={k} className="rounded-xl border border-line bg-surface px-3 py-2"><div className="text-[11px] text-muted">{k}</div><div className="mt-0.5 text-[13.5px] font-semibold">{x}</div></div>)}
          </div>
          <div className="mt-5 text-[11px] font-semibold uppercase tracking-wide text-petrol">{T.why}</div>
          <ol className="mt-2 space-y-2">
            {s.why.map((w, j) => <li key={w} className="ix-fade flex gap-2.5 text-[13.5px] leading-relaxed" style={{ animationDelay: `${j * 60}ms`, animationFillMode: "both" }}><span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-petrol/10 font-mono text-[11px] text-petrol">{j + 1}</span><span>{w}</span></li>)}
          </ol>
        </div>
      </div>
    </section>
  );
}
