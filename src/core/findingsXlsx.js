/* "Tapıntılar cədvəli" in the organisers' format: № · start · end · part of day · excess kWh · probable cause · short evidence,
   a total row with a SUM formula, then notes and terms. A small self-contained XLSX writer (styles, merges, formulas, row heights). */
import { Reliability } from "./vatora/reliability.js";
import { dxFeat, dxScore } from "../legacy/vatora_pages.js";

/* ---------- zip (store) ---------- */
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = (b) => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function zip(files) {
  const enc = new TextEncoder(), parts = [], central = []; let off = 0;
  for (const [name, text] of files) {
    const nb = enc.encode(name), data = enc.encode(text), crc = crc32(data);
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
    h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, nb.length, true);
    parts.push(new Uint8Array(h.buffer), nb, data);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true);
    c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true); c.setUint16(28, nb.length, true); c.setUint32(42, off, true);
    central.push(new Uint8Array(c.buffer), nb);
    off += 30 + nb.length + data.length;
  }
  const size = central.reduce((a, b) => a + b.length, 0), e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, size, true); e.setUint32(16, off, true);
  return new Blob([...parts, ...central, new Uint8Array(e.buffer)], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const col = (i) => String.fromCharCode(65 + i);
const serial = (iso) => (Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) - Date.UTC(1899, 11, 30)) / 864e5;

/* style ids */
const ST = { title: 1, sub: 2, head: 3, txt: 4, date: 5, num: 6, int: 7, txtZ: 8, dateZ: 9, numZ: 10, intZ: 11, totL: 12, totN: 13, note: 14, noteB: 15 };
const STYLES = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
  '<numFmts count="1"><numFmt numFmtId="164" formatCode="yyyy\\-mm\\-dd"/></numFmts>' +
  '<fonts count="5"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="14"/><color rgb="FF1F3A5F"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><i/><sz val="10"/><color rgb="FF56636E"/><name val="Calibri"/></font></fonts>' +
  '<fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>' +
  '<fill><patternFill patternType="solid"><fgColor rgb="FF1F3A5F"/><bgColor indexed="64"/></patternFill></fill>' +
  '<fill><patternFill patternType="solid"><fgColor rgb="FFF3F5F8"/><bgColor indexed="64"/></patternFill></fill>' +
  '<fill><patternFill patternType="solid"><fgColor rgb="FFE2E8F0"/><bgColor indexed="64"/></patternFill></fill></fills>' +
  '<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FFC9D1DC"/></left><right style="thin"><color rgb="FFC9D1DC"/></right><top style="thin"><color rgb="FFC9D1DC"/></top><bottom style="thin"><color rgb="FFC9D1DC"/></bottom><diagonal/></border></borders>' +
  '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="16">' +
  '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
  '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>' +
  '<xf numFmtId="0" fontId="4" fillId="0" borderId="0" xfId="0" applyFont="1"/>' +
  '<xf numFmtId="0" fontId="2" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>' +
  [0, 3].map((fill) => [0, 164, 4, 1].map((nf) => `<xf numFmtId="${nf}" fontId="0" fillId="${fill}" borderId="1" xfId="0" applyNumberFormat="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="top"${nf === 1 ? ' horizontal="center"' : ""} wrapText="1"/></xf>`).join("")).join("") +
  '<xf numFmtId="0" fontId="3" fillId="4" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>' +
  '<xf numFmtId="4" fontId="3" fillId="4" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>' +
  '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>' +
  '<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1"/>' +
  '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';

/* ---------- texts ---------- */
const TX = {
  az: {
    sheet: "Tapıntılar", title: (y) => `Tapıntılar cədvəli — Efficio Team (${y})`,
    sub: 'Komanda: Efficio · Metod: "eyni şərait → eyni enerji" (əkiz saatlar + CUSUM), Vatora mühərriki',
    head: ["№", "Başlanğıc tarixi", "Son tarix", "Günün hissəsi", "Artıq istehlak, kVt·saat", "Ehtimal olunan səbəb", "Sübut (qısa)"],
    part: { night: "gecə", early: "səhər tezdən", work: "iş saatları", evening: "axşam", all: "bütün gün", nonwork: "qeyri-iş günü" },
    cause: "Ehtimallı səbəb", total: "Cəmi",
    lvl: { high: "yüksək", mid: "orta", low: "aşağı" },
    ev: (d, h, p, kw) => `${d} gün ərzində cəmi ${h} saat istehlak normadan orta hesabla ${p}% (+${kw} kVt) çox olub. Norma — eyni gün tipi, eyni saat, oxşar xarici temperatur və adam sayı olan normal saatların orta göstəricisidir. Artıq gün-gün toplanıb və təsadüfi ola bilməyəcək həddi keçəndə dövr qeyd olunub.`,
    twin: (pd, pk, td, tk, t, o) => ` Ən pis gün ${pd}: ${pk} kVt·saat; eyni şəraitli normal gün ${td}: ${tk} kVt·saat (${t} °C, ${o} nəfər).`,
    rel: (l, s) => ` Etibarlılıq: ${l} (${s}/10).`, code: (id) => ` Kod: ${id}.`,
    extrap: " Diqqət: ilin ən isti/soyuq günləridir, müqayisə üçün oxşar günlər azdır — yerində təsdiq tələb edir.",
    n1: (n, tot, pc, azn, tar) => `Tapılan dövr sayı: ${n}. Cəmi artıq istehlak binanın illik istehlakının (${tot} kVt·saat) ${pc}%-idir; ${tar} AZN/kVt·saat tarifi ilə ≈ ${azn} AZN.`,
    n2: 'Günün hissəsi faylın "İş / qeyri-iş saatı" sütununa və təşkilatçının bölgüsünə görədir: gecə 23:00–04:59, səhər tezdən 05:00–07:59, iş saatları 08:00–17:59, axşam 18:00–22:59.',
    n3: (ex) => `Eyni dövrdə bir neçə müstəqil problem ayrıca sətirdə göstərilib${ex ? ` (məs. ${ex})` : ""}.`,
    n4: "Artıq istehlak = dövrün saatları üzrə Σ(faktiki − norma); norma eyni gün tipi, saat, temperatur və doluluqdakı əkiz saatların medianıdır.",
    n5: '"Ehtimal olunan səbəb" sayğac imzasından nasazlıq bazası (PNNL, NIST, ASHRAE mənbələri) üzrə ehtimaldır; yerində ölçmə ilə təsdiqlənməlidir.',
    terms: "Terminlər:",
    t: ["Norma — həmin saat üçün gözlənilən istehlak: ilin eyni gün tipindəki (iş / qeyri-iş günü), eyni saatdakı, oxşar xarici temperatur və adam sayındakı normal saatların orta (median) dəyəri. Bina özü ilə müqayisə olunur.",
      "Artıq istehlak — dövrün hər saatında faktiki istehlak ilə norma arasındakı fərqin cəmi.",
      "Dövrün qeyd olunması — gündəlik artıqlar toplanır; kiçik təsadüfi dalğalanmalar hər gün silinir. Toplam binanın adi gündəlik dalğalanmasının təxminən 3 mislini keçəndə israf dövrü başlayır, 3 normal gündən sonra bağlanır.",
      "Etibarlılıq (10 bal) — artığın böyüklüyü, müddəti, nəticənin sabitliyi və müqayisə üçün oxşar saatların kifayət qədər olması üzrə qiymət: 7–10 yüksək, 4–6 orta, 0–3 aşağı.",
      "Kod (N-01, W-02 …) — Efficio veb-prototipindəki qəbz nömrəsi; ətraflı gün-gün sübut orada görünür."],
    and: "və", file: "Efficio_Tapintilar_cedveli",
  },
  en: {
    sheet: "Findings", title: (y) => `Findings table — Efficio Team (${y})`,
    sub: 'Team: Efficio · Method: "same conditions → same energy" (twin hours + CUSUM), Vatora engine',
    head: ["№", "Start date", "End date", "Part of day", "Excess use, kWh", "Probable cause", "Evidence (short)"],
    part: { night: "night", early: "early morning", work: "work hours", evening: "evening", all: "all day", nonwork: "non-work day" },
    cause: "Probable cause", total: "Total",
    lvl: { high: "high", mid: "medium", low: "low" },
    ev: (d, h, p, kw) => `Over ${d} days, ${h} hours in total used on average ${p}% (+${kw} kW) more than the norm. The norm is the typical value of normal hours with the same day type, same hour, similar outdoor temperature and people count. The excess was accumulated day by day and the period was flagged when it passed a level chance cannot reach.`,
    twin: (pd, pk, td, tk, t, o) => ` Worst day ${pd}: ${pk} kWh; normal day with the same conditions ${td}: ${tk} kWh (${t} °C, ${o} people).`,
    rel: (l, s) => ` Reliability: ${l} (${s}/10).`, code: (id) => ` Code: ${id}.`,
    extrap: " Note: these are the year's hottest/coldest days, with few similar days to compare — needs on-site confirmation.",
    n1: (n, tot, pc, azn, tar) => `Periods found: ${n}. Total excess is ${pc}% of the building's annual use (${tot} kWh); at ${tar} AZN/kWh ≈ ${azn} AZN.`,
    n2: 'Part of day follows the file\'s "work / non-work hour" column and the organisers\' split: night 23:00–04:59, early morning 05:00–07:59, work hours 08:00–17:59, evening 18:00–22:59.',
    n3: (ex) => `Several independent problems in the same period are shown on separate rows${ex ? ` (e.g. ${ex})` : ""}.`,
    n4: "Excess = Σ(actual − norm) over the period's hours; the norm is the median of twin hours with the same day type, hour, temperature and occupancy.",
    n5: '"Probable cause" is a likelihood from the meter signature against a fault database (PNNL, NIST, ASHRAE sources); it must be confirmed on site.',
    terms: "Terms:",
    t: ["Norm — the expected use for that hour: the typical (median) value of normal hours with the same day type (work / non-work), same hour, similar outdoor temperature and people count. The building is compared with itself.",
      "Excess use — the sum, over every hour of the period, of actual use minus the norm.",
      "Flagging a period — daily excesses are accumulated; small random wobbles are forgiven each day. When the sum passes about 3 times the building's normal daily wobble the waste period starts; it closes after 3 normal days.",
      "Reliability (10 points) — a score for the size of the excess, its duration, the stability of the result and whether there were enough similar hours to compare: 7–10 high, 4–6 medium, 0–3 low.",
      "Code (N-01, W-02 …) — the receipt number in the Efficio web prototype, where the day-by-day proof is shown."],
    and: "and", file: "Efficio_Findings_table",
  },
  ru: {
    sheet: "Находки", title: (y) => `Таблица находок — Efficio Team (${y})`,
    sub: 'Команда: Efficio · Метод: «одинаковые условия → одинаковая энергия» (часы-близнецы + CUSUM), движок Vatora',
    head: ["№", "Дата начала", "Дата окончания", "Часть суток", "Перерасход, кВт·ч", "Вероятная причина", "Доказательство (кратко)"],
    part: { night: "ночь", early: "раннее утро", work: "рабочие часы", evening: "вечер", all: "весь день", nonwork: "нерабочий день" },
    cause: "Вероятная причина", total: "Итого",
    lvl: { high: "высокая", mid: "средняя", low: "низкая" },
    ev: (d, h, p, kw) => `За ${d} дн. в сумме ${h} ч потребление было в среднем на ${p}% (+${kw} кВт) выше нормы. Норма — типичное значение нормальных часов с тем же типом дня, тем же часом, похожей наружной температурой и числом людей. Превышение накапливалось по дням; период отмечен, когда оно превысило уровень, недостижимый случайно.`,
    twin: (pd, pk, td, tk, t, o) => ` Худший день ${pd}: ${pk} кВт·ч; нормальный день с теми же условиями ${td}: ${tk} кВт·ч (${t} °C, ${o} чел.).`,
    rel: (l, s) => ` Надёжность: ${l} (${s}/10).`, code: (id) => ` Код: ${id}.`,
    extrap: " Внимание: это самые жаркие/холодные дни года, похожих дней для сравнения мало — нужна проверка на месте.",
    n1: (n, tot, pc, azn, tar) => `Найдено периодов: ${n}. Суммарный перерасход — ${pc}% годового потребления здания (${tot} кВт·ч); по тарифу ${tar} AZN/кВт·ч ≈ ${azn} AZN.`,
    n2: "Часть суток — по столбцу файла «рабочий / нерабочий час» и делению организаторов: ночь 23:00–04:59, раннее утро 05:00–07:59, рабочие часы 08:00–17:59, вечер 18:00–22:59.",
    n3: (ex) => `Несколько независимых проблем в одном периоде показаны отдельными строками${ex ? ` (напр. ${ex})` : ""}.`,
    n4: "Перерасход = Σ(факт − норма) по часам периода; норма — медиана часов-близнецов с тем же типом дня, часом, температурой и заполненностью.",
    n5: "«Вероятная причина» — вероятность по подписи счётчика из базы неисправностей (источники PNNL, NIST, ASHRAE); требует подтверждения на месте.",
    terms: "Термины:",
    t: ["Норма — ожидаемое потребление для этого часа: типичное (медиана) значение нормальных часов с тем же типом дня (рабочий / нерабочий), тем же часом, похожей наружной температурой и числом людей. Здание сравнивается само с собой.",
      "Перерасход — сумма по всем часам периода разницы между фактическим потреблением и нормой.",
      "Отметка периода — дневные превышения накапливаются; мелкие случайные колебания прощаются каждый день. Когда сумма превышает примерно 3 обычных дневных колебания здания, период потерь начинается; он закрывается после 3 нормальных дней.",
      "Надёжность (10 баллов) — оценка величины превышения, длительности, стабильности результата и достаточности похожих часов для сравнения: 7–10 высокая, 4–6 средняя, 0–3 низкая.",
      "Код (N-01, W-02 …) — номер квитанции в веб-прототипе Efficio, где показано доказательство по дням."],
    and: "и", file: "Efficio_Tablica_nahodok",
  },
};

const nfL = (lang) => (v, d = 0) => {
  const [i, f] = Math.abs(v).toFixed(d).split("."), sep = lang === "en" ? "," : " ", dec = lang === "en" ? "." : ",";
  return (v < 0 ? "−" : "") + i.replace(/\B(?=(\d{3})+(?!\d))/g, sep) + (f ? dec + f : "");
};

export function findingsWorkbook({ R, lang = "az", tariff = 0.125, typeName }) {
  const T = TX[lang] || TX.az, nf = nfL(lang);
  const F = (R.findings || []).slice().sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : a.end < b.end ? -1 : 1));
  const year = (R.period && R.period.from || "2025").slice(0, 4);

  const rowsData = F.map((f, i) => {
    let cause = typeName(f.type);
    try {
      const sc = dxScore(dxFeat(f, R));
      if (sc && sc.known && sc.best && sc.best.m) cause += `. ${T.cause}: ${lang === "az" ? sc.best.m.n[1] : sc.best.m.n[0]}`;
    } catch { /* diagnosis unavailable */ }
    let rel = null; try { rel = Reliability.rate(R, f); } catch { /* */ }
    const hours = f.hours || (f.idx && f.idx.length) || 0;
    let ev = T.ev(nf(f.days), nf(hours), nf(Math.round((f.pct || 0) * 100)), nf(f.avgKw || 0, 1));
    if (f.twin && f.peak) ev += T.twin(f.peak.day, nf(f.peak.kwh, 1), f.twin.day, nf(f.twin.kwh, 1), nf(f.twin.t, 1), nf(f.twin.occ));
    if (rel) ev += T.rel(T.lvl[rel.level] || rel.level, rel.score);
    ev += T.code(f.id);
    if (rel && rel.extrap) ev += T.extrap;
    return { i: i + 1, f, part: T.part[f.part] || f.part, cause, ev };
  });

  /* example of overlapping periods with different parts, for note 3 */
  let ex = "";
  for (let a = 0; a < F.length && !ex; a++) for (let b = a + 1; b < F.length; b++)
    if (F[a].part !== F[b].part && !F[a].recurring && !F[b].recurring && F[a].start <= F[b].end && F[b].start <= F[a].end) { ex = `${F[b].start} – ${F[a].end < F[b].end ? F[a].end : F[b].end}: ${T.part[F[a].part]} ${T.and} ${T.part[F[b].part]}`; break; }

  const sumEx = F.reduce((a, f) => a + f.excess, 0);
  const W = [5, 13, 13, 15, 14, 46, 70];
  const lines = (s, w) => Math.max(1, Math.ceil(String(s).length / (w * 1.15)));
  let x = "";
  const heights = {};
  const cell = (r, c, v, s, f) => {
    const ref = col(c) + r;
    if (f) return `<c r="${ref}" s="${s}"><f>${f}</f><v>${v}</v></c>`;
    if (typeof v === "number") return `<c r="${ref}" s="${s}"><v>${v}</v></c>`;
    return `<c r="${ref}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${esc(v)}</t></is></c>`;
  };
  const row = (r, cells, ht) => { x += `<row r="${r}"${ht ? ` ht="${ht}" customHeight="1"` : ""}>${cells.join("")}</row>`; heights[r] = ht; };

  row(1, [cell(1, 0, T.title(year), ST.title)], 22);
  row(2, [cell(2, 0, T.sub, ST.sub)]);
  row(4, T.head.map((h, c) => cell(4, c, h, ST.head)), 45);
  rowsData.forEach((d, k) => {
    const r = 5 + k, z = k % 2 === 1;
    const s = (a, b) => (z ? b : a);
    const ht = Math.max(30, 15 * Math.max(lines(d.ev, W[6]), lines(d.cause, W[5])) + 4);
    row(r, [
      cell(r, 0, d.i, s(ST.int, ST.intZ)), cell(r, 1, serial(d.f.start), s(ST.date, ST.dateZ)), cell(r, 2, serial(d.f.end), s(ST.date, ST.dateZ)),
      cell(r, 3, d.part, s(ST.txt, ST.txtZ)), cell(r, 4, Math.round(d.f.excess * 100) / 100, s(ST.num, ST.numZ)),
      cell(r, 5, d.cause, s(ST.txt, ST.txtZ)), cell(r, 6, d.ev, s(ST.txt, ST.txtZ)),
    ], ht);
  });
  const last = 4 + rowsData.length, tr = last + 1;
  row(tr, [cell(tr, 3, T.total, ST.totL), cell(tr, 4, Math.round(sumEx * 100) / 100, ST.totN, rowsData.length ? `SUM(E5:E${last})` : "0")], 20);

  const notes = [
    T.n1(nf(rowsData.length), nf(Math.round(R.total)), nf((sumEx / Math.max(1, R.total)) * 100, 2), nf(Math.round(sumEx * tariff)), nf(tariff, 3)),
    T.n2, T.n3(ex), T.n4, T.n5,
  ];
  const merges = [];
  let r = tr + 2;
  for (const n of notes) { row(r, [cell(r, 0, n, ST.note)], 15 * lines(n, 160) + 3); merges.push(`A${r}:G${r}`); r++; }
  r++;
  row(r, [cell(r, 0, T.terms, ST.noteB)]); r++;
  for (const n of T.t) { row(r, [cell(r, 0, n, ST.note)], 15 * lines(n, 160) + 3); merges.push(`A${r}:G${r}`); r++; }

  const sheet = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
    `<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:G${r - 1}"/><sheetViews><sheetView workbookViewId="0"><pane ySplit="4" topLeftCell="A5" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/>` +
    "<cols>" + W.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join("") + "</cols>" +
    `<sheetData>${x}</sheetData>` +
    (merges.length ? `<mergeCells count="${merges.length}">${merges.map((m) => `<mergeCell ref="${m}"/>`).join("")}</mergeCells>` : "") +
    '<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup orientation="landscape" paperSize="9" fitToWidth="1" fitToHeight="0"/></worksheet>';

  const files = [
    ["[Content_Types].xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>'],
    ["_rels/.rels", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
    ["xl/workbook.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${esc(T.sheet)}" sheetId="1" r:id="rId1"/></sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`],
    ["xl/_rels/workbook.xml.rels", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],
    ["xl/styles.xml", STYLES],
    ["xl/worksheets/sheet1.xml", sheet],
  ];
  return { blob: zip(files), name: `${T.file}_${year}.xlsx` };
}
