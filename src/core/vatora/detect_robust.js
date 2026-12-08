const Detect = (() => {
  /* Sütunların rolu iki yolla tanınır: 1) ada görə (az / en / ru / tr), 2) tapılmasa məzmuna görə.
     Python vatora_io.py ilə eyni qaydalar. Yeganə mütləq lazım olan: enerji sütunu. */
  const AZ = { "ı": "i", "ə": "e", "ş": "s", "ç": "c", "ğ": "g", "ö": "o", "ü": "u", "İ": "i", "I": "i" };
  const asc = (x) => String(x == null ? "" : x).replace(/[ıəşçğöüİI]/g, (c) => AZ[c]).toLowerCase().replace(/i̇/g, "i").replace(/\s+/g, " ").trim();
  const norm = (x) => String(x == null ? "" : x).toLocaleLowerCase("tr").normalize("NFD").replace(/̇/g, "").normalize("NFC");
  const NAME = {
    kwh: /kwh|kvt|квт|kw\b|serfiyyat|istehlak|consumption|energy|enerji|энерг|потреб|tuketim|mwh|\bload\b|yuk\b|elektrik|electric|meter|sayg/,
    whour: /((\bis\b|qeyri|work|office|mesai|рабоч|нерабоч|nonwork|non-work).{0,12}(saat|hour|час))|((saat|hour|час).{0,12}(\bis\b|qeyri|work|рабоч|mesai))/,
    day: /((gun|day|день|tatil|bayram|holiday|праздн).{0,12}(\bis\b|qeyri|work|tip|type|рабоч|holiday|bayram|tatil|kind))|((\bis\b|qeyri|work|рабоч|calisma).{0,12}(gun|day|день))|holiday|bayram|праздн|tatil/,
    temp: /temp|hava|xarici|outdoor|ambient|outside|температ|sicaklik|°c|\bt_?out\b|weather/,
    occ: /isci|istifadeci|adam|nefer|occup|people|person|headcount|visitor|turniket|turnstile|сотруд|челов|kisi|personel|staff|employee|user/,
    time: /tarix|date|datetime|timestamp|vaxt|zaman|дата|время|tarih|^time$|^ts$/,
    hour: /^(saat|hour|час|time|vaxt|saat araligi|interval|hh|hr)$|^(saat|hour|час)\b/,
  };
  /* başqa ölçülər: enerji, xarici temperatur və ya adam sayı kimi götürülməməlidir */
  const INDOOR = /daxili|indoor|inside|internal|otaq|room|внутр|\bic\b|ic ortam/;
  const OUTDOOR = /xarici|outdoor|outside|ambient|наруж|\bdis\b|hava temp|weather/;
  const OTHER = /co2|co₂|ppm|rutubet|humid|nem\b|radiasiya|radiation|irradi|solar|gunes|w\/m|vt\/m|\bqaz\b|\bgas\b|m³|m3\b|\bsu\b|water|daxili|indoor|inside|internal/;
  const TMIN = Date.UTC(1990, 0, 1), TMAX = Date.UTC(2100, 0, 1);
  const FLAGBAN = /hvac|rejim|mode|isiq|light|vent|status|qeyd|note|comment|alarm|режим/;
  /* ada görə vahid: Vt·saat → /1000, MVt·saat → ×1000 */
  const unitFactor = (key) => (/mwh|mvt|мвт/.test(key) ? 1000 : /(\bwh\b|vt[·.\s]?saat|вт[·.\s]?ч)/.test(key) && !/kwh|kvt|квт/.test(key) ? 0.001 : 1);
  const BAN = {
    kwh: /\bqaz\b|\bgas\b|m³|m3\b|\bsu\b|water|co2|co₂|ppm|radiasiya|radiation|солнеч|газ|вода/,
    temp: INDOOR,
    occ: /co2|co₂|ppm/,
  };
  const NONWORK = /qeyri|non|nonwork|off|weekend|holiday|tatil|bayram|выход|нерабоч|праздн|hefte ?sonu|istirahet|closed|^0$|^false$|^no$|^yox$/;
  const WORK = /\bis\b|is gunu|is saati|work|рабоч|calisma|mesai|open|^1$|^true$|^yes$|^he$/;
  const START = Date.UTC(2025, 0, 1);
  const empty = (v) => v === null || v === undefined || v === "" || (typeof v === "number" && !isFinite(v));
  const isClock = (v) => typeof v === "string" && /^\s*\d{1,2}[:.]\d{2}/.test(v);
  const isDateStr = (v) => typeof v === "string" && /^\s*\d{1,4}[-./]\d{1,2}[-./]\d{1,4}/.test(v);
  const isDateLike = (v) => v instanceof Date || (typeof v === "number" && v > 30000 && v < 80000) || isDateStr(v);
  const toNum = (v) => { if (typeof v === "number") return isFinite(v) ? v : NaN; if (typeof v !== "string") return NaN; let s = v.trim().replace(/ | /g, ""); if (/^-?\d+,\d+$/.test(s)) s = s.replace(",", "."); return /^-?\d+(\.\d+)?$/.test(s) || /^-?\d*\.?\d+(e-?\d+)?$/i.test(s) ? +s : NaN; };
  let DAYFIRST = true;
  function toDate(v) {
    if (v instanceof Date) return isNaN(v) ? null : v;
    if (typeof v === "number") return new Date(Math.round((v - 25569) * 86400e3));
    if (typeof v === "string") {
      let m = v.match(/^\s*(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2})(?::(\d{2}))?)?/);
      if (m) return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0)));
      m = v.match(/^\s*(\d{1,2})[./](\d{1,2})[./](\d{4})(?:\s+(\d{1,2})(?::(\d{2}))?)?/);
      if (m) { const [a, b] = DAYFIRST ? [+m[1], +m[2]] : [+m[2], +m[1]]; return new Date(Date.UTC(+m[3], b - 1, a, +(m[4] || 0), +(m[5] || 0))); }
    }
    return null;
  }
  function hourOf(v) {
    if (empty(v)) return NaN;
    if (v instanceof Date) return v.getUTCHours();
    if (typeof v === "string") { let m = v.match(/^\s*(\d{1,2})[:.](\d{2})/); if (m) return +m[1]; m = v.match(/^\s*(\d{1,2})\s*$/) || v.match(/^\s*(\d{1,2})\s*[-–]/); return m ? +m[1] : NaN; }
    return v > 0 && v < 1 ? Math.round(v * 24) : v;
  }
  function headerRow(rows) {
    const filled = (r) => (r || []).filter((v) => !empty(v));
    const width = Math.max(0, ...rows.slice(0, 200).map((r) => filled(r).length));
    const need = width === 1 ? 1 : 2;   // tək sütunlu cədvəldə başlıq bir sözdür
    for (let i = 0; i < Math.min(60, rows.length - 1); i++) {
      const f = filled(rows[i]);
      const strs = f.filter((v) => typeof v === "string" && !isDateStr(v) && !isClock(v) && isNaN(toNum(v))).length;
      if (strs < need || strs < f.length * 0.8) continue;
      const next = rows.slice(i + 1, i + 6).filter((r) => filled(r).length);
      if (next.length && next.every((r) => filled(r).some((v) => !isNaN(toNum(v)) || v instanceof Date || isDateStr(v) || isClock(v)))) return i;
    }
    return -1;
  }

  /* ---- qarışıq format: solda adi cədvəl, sağda "tarix başlıqları sütunlar üzrə" bloklar ----
     Blok başlığı sətri: bir xanada blokun adı, sağında ≥20 tarix. Altındakı sətirlərdə:
       ad xanası saatdırsa (00:00 … 23:00) → saatlıq blok (tarix × saat), deyilsə → gündəlik dəyişən.
     Hamısı tarix (+saat) üzrə əsas cədvələ yeni sütun kimi birləşdirilir. */
  const dkey = (v) => { const d = toDate(v); return d && !isNaN(d) ? d.toISOString().slice(0, 10) : null; };
  function untangle(sheet) {
    const rows = sheet.rows, R = Math.min(rows.length, 20000);
    const heads = [];
    for (let i = 0; i < R; i++) {
      const r = rows[i]; if (!r) continue;
      let c0 = -1, cnt = 0;
      for (let c = 1; c < r.length; c++) { if (isDateLike(r[c]) && dkey(r[c])) { if (c0 < 0) c0 = c - 1; cnt++; } }
      if (cnt >= 20 && c0 >= 0 && typeof r[c0] === "string" && !empty(r[c0]) && !isDateLike(r[c0])) heads.push({ i, c0, cols: r.map((v, c) => (c > c0 && dkey(v) ? [c, dkey(v)] : null)).filter(Boolean) });
    }
    if (!heads.length) return sheet;
    const cmin = Math.min(...heads.map((h) => h.c0));
    const hourly = [], daily = [];
    heads.forEach((h, k) => {
      const stop = k + 1 < heads.length ? heads[k + 1].i : R;
      const name = String(rows[h.i][h.c0]).trim(), hrs = new Map();
      for (let i = h.i + 1; i < stop; i++) {
        const r = rows[i] || [], lab = r[h.c0]; if (empty(lab)) { if (hrs.size || i > h.i + 1) break; continue; }
        const hh = isClock(lab) || (typeof lab === "number" && Number.isInteger(lab) && lab >= 0 && lab <= 24) ? hourOf(lab) : NaN;
        const vals = new Map(h.cols.map(([c, d]) => [d, r[c]]));
        if (isFinite(hh)) hrs.set(hh, vals); else daily.push({ name: String(lab).trim(), vals });
      }
      if (hrs.size >= 12) { const sh = hrs.has(24) && !hrs.has(0) ? -1 : 0; hourly.push({ name, get: (d, hr) => { const m = hrs.get(hr - sh); return m ? m.get(d) : null; } }); }
    });
    if (!hourly.length && !daily.length) return sheet;
    // əsas cədvəl: blokların solundakı sütunlar
    const left = rows.map((r) => (r || []).slice(0, cmin).map((v) => v));
    while (left.length && left.every((r) => empty(r[r.length - 1]))) left.forEach((r) => r.pop());
    const hi = headerRow(left);
    let header, body;
    if (hi >= 0 && left[0] && left[0].length) {
      header = left[hi].map((v) => (empty(v) ? "" : String(v)));
      body = left.slice(hi + 1).filter((r) => r.some((v) => !empty(v)));
    } else {   // əsas cədvəl yoxdur: tarix × saat oxunu bloklardan qururuq
      header = ["Tarix", "Saat"]; body = [];
      const days = [...new Set(heads.flatMap((h) => h.cols.map(([, d]) => d)))].sort();
      for (const d of days) for (let hr = 0; hr < 24; hr++) body.push([d, String(hr).padStart(2, "0") + ":00"]);
    }
    // tarix və saat sütunu
    const W = header.length, frac = (f) => (c) => body.filter((r) => f(r[c])).length / Math.max(1, body.length);
    let dc = -1, hc = -1;
    for (let c = 0; c < W && dc < 0; c++) if (frac((v) => !empty(v) && !!dkey(v))(c) > 0.8) dc = c;
    for (let c = 0; c < W && hc < 0; c++) if (c !== dc && frac((v) => isClock(v) || (typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= 24))(c) > 0.8) hc = c;
    if (dc < 0) return sheet;
    const hourAt = (r) => { if (hc >= 0) return hourOf(r[hc]); const d = toDate(r[dc]); return d ? d.getUTCHours() : NaN; };
    const names = [...hourly.map((b) => b.name), ...daily.map((b) => b.name)];
    const out = [header.concat(names)];
    for (const r of body) {
      const d = dkey(r[dc]), hr = hourAt(r), row = r.slice(0, W); while (row.length < W) row.push(null);
      for (const b of hourly) row.push(d && isFinite(hr) ? b.get(d, hr) ?? null : null);
      for (const b of daily) row.push(d ? b.vals.get(d) ?? null : null);
      out.push(row);
    }
    const res = { ...sheet, rows: out };
    res.untangled = { hourly: hourly.map((b) => b.name), daily: daily.map((b) => b.name), mainCols: W };
    return res;
  }
  function analyseSheet(sheet) {
    const rows = sheet.rows; const hi = headerRow(rows);
    const header = hi >= 0 ? Array.from(rows[hi], (v) => (v == null ? "" : String(v))) : [];
    const body = rows.slice(hi + 1).filter((r) => r && r.some((v) => !empty(v)));
    const ncol = Math.max(header.length, 0, ...body.slice(0, 50).map((r) => (r ? r.length : 0)));
    const stats = [];
    for (let c = 0; c < ncol; c++) {
      let n = 0, num = 0, dat = 0, clk = 0, str = 0, sum = 0, mn = Infinity, mx = -Infinity, ints = 0, mono = 0, prev = null;
      const seen = new Set(), x = new Float64Array(body.length).fill(NaN);
      body.forEach((r, j) => {
        const v = r[c]; if (empty(v) || (typeof v === "string" && !v.trim())) return;
        n++; seen.add(v instanceof Date ? v.getTime() : String(v));
        if (v instanceof Date || isDateStr(v)) dat++;
        if (isClock(v)) clk++;
        const z = toNum(v);
        if (!isNaN(z)) { num++; sum += z; x[j] = z; if (z < mn) mn = z; if (z > mx) mx = z; if (Math.abs(z - Math.round(z)) < 1e-9) ints++; if (prev !== null && z >= prev) mono++; prev = z; }
        else if (typeof v === "string" && !isClock(v) && !isDateStr(v)) str++;
      });
      const name = header[c] || "#" + (c + 1), N = Math.max(1, n);
      const srt = Float64Array.from(Array.from(x).filter((v) => isFinite(v))).sort();
      const qs = (q) => { const p = q * (srt.length - 1), i = Math.floor(p); return srt.length ? (i + 1 < srt.length ? srt[i] + (p - i) * (srt[i + 1] - srt[i]) : srt[i]) : NaN; };
      const negF = srt.length ? srt.filter((v) => v < 0).length / srt.length : 1;
      stats.push({ c, name, key: asc(name), n, numF: num / N, datF: dat / N, clkF: clk / N, distinct: seen.size, str, num, dat, clk,
        mean: num ? sum / num : 0, min: num ? mn : NaN, max: num ? mx : NaN, lo: qs(0.005), hi: qs(0.995), negF, intshare: num ? ints / num : 0, mono: num > 2 ? mono / (num - 1) : 0, x });
    }
    return { name: sheet.name, header, body, stats };
  }
  const OK = {
    kwh: (s) => s.numF > 0.8 && s.negF < 0.01,
    temp: (s) => s.numF > 0.8 && s.lo >= -60 && s.hi <= 65,
    occ: (s) => s.numF > 0.8 && s.negF < 0.01,
    day: (s) => s.distinct >= 2 && s.distinct <= 4,
    whour: (s) => s.distinct >= 2 && s.distinct <= 4,
    time: (s) => s.datF > 0.8 || (s.numF > 0.8 && s.min > 20000 && s.max < 80000),
    hour: (s) => s.clkF > 0.8 || (s.numF > 0.8 && s.min >= 0 && s.max <= 24 && s.distinct >= 20),
  };
  /* vaxt oxu: tarix (+ saat) → hər sətrin vaxtı (ms) */
  function timeAxis(an, m) {
    const body = an.body, out = new Array(body.length).fill(null), notes = [];
    if (m.time < 0) { for (let j = 0; j < body.length; j++) out[j] = START + j * 36e5; notes.push("notime"); return { ts: out, notes }; }
    const ds = body.map((r) => r[m.time]);
    let maxA = 0, maxB = 0;
    for (const v of ds) { const k = typeof v === "string" && v.match(/^\s*(\d{1,2})[./](\d{1,2})[./]\d{4}/); if (k) { maxA = Math.max(maxA, +k[1]); maxB = Math.max(maxB, +k[2]); } }
    DAYFIRST = !(maxB > 12 && maxA <= 12);
    const st = an.stats[m.time];
    const dt = ds.map((v) => (st.datF < 0.5 && typeof v !== "string" ? (isNaN(toNum(v)) ? null : toDate(toNum(v))) : toDate(v)));
    const hasClock = dt.filter((d) => d && d.getUTCHours() !== 0).length > 0.2 * dt.length;
    const day = (d) => Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
    if (m.hour >= 0) {
      const hs = body.map((r) => hourOf(r[m.hour])), fin = hs.filter((h) => isFinite(h));
      const shift = fin.length && Math.min(...fin) >= 1 && Math.max(...fin) === 24 ? 1 : 0;
      if (shift) notes.push("h24");
      dt.forEach((d, j) => { if (d && isFinite(hs[j])) out[j] = day(d) + (((hs[j] - shift) % 24 + 24) % 24) * 36e5; });
    } else if (hasClock) dt.forEach((d, j) => { if (d) out[j] = d.getTime(); });
    else { const k = new Map(); dt.forEach((d, j) => { if (!d) return; const key = day(d), c = k.get(key) || 0; k.set(key, c + 1); out[j] = key + c * 36e5; }); notes.push("order"); }
    return { ts: out, notes };
  }
  function guess(an) {
    const m = { time: -1, hour: -1, kwh: -1, temp: -1, occ: -1, day: -1, whour: -1 }, why = {};
    const used = new Set(), S = an.stats;
    const set = (k, s, w) => { m[k] = s.c; why[k] = w; used.add(s.c); };
    for (const k of ["time", "kwh", "whour", "day", "temp", "occ", "hour"]) {
      const hits = S.filter((s) => !used.has(s.c) && NAME[k].test(s.key) && !(BAN[k] && BAN[k].test(s.key)) && OK[k](s));
      if (k === "kwh" && hits.length > 1) hits.sort((a, b) => b.mean * unitFactor(b.key) - a.mean * unitFactor(a.key));   // ümumi sayğac alt sayğaclardan böyükdür
      if (hits.length) set(k, k === "temp" ? (hits.find((s) => OUTDOOR.test(s.key)) || hits[0]) : hits[0], "name");
    }
    if (m.time < 0) { const s = S.find((s) => !used.has(s.c) && s.datF > 0.8); if (s) set("time", s, "content"); }
    // Excel tarixi ədəd kimi saxlayır (45658 = 2025-01-01): artan, 20000–80000 aralığında, addımı ≤1 gün
    if (m.time < 0) { const s = S.find((s) => !used.has(s.c) && s.numF > 0.95 && s.min > 20000 && s.max < 80000 && s.mono > 0.99 && (s.max - s.min) / Math.max(1, s.num - 1) <= 1.01); if (s) set("time", s, "content"); }
    if (m.hour < 0) { const s = S.find((s) => !used.has(s.c) && (s.clkF > 0.8 || (s.numF > 0.95 && s.intshare > 0.99 && s.min >= 0 && s.max <= 24 && s.distinct >= 20 && s.distinct <= 25) || (s.numF > 0.95 && s.min >= 0 && s.max < 1 && s.distinct >= 20 && s.distinct <= 25))); if (s) set("hour", s, "content"); }
    const { ts } = timeAxis(an, m);
    const hasTs = m.time >= 0;
    // bayraqlar: 2–4 dəyər; gün ərzində dəyişmirsə gün tipi, dəyişirsə saat tipi
    if (hasTs && (m.day < 0 || m.whour < 0)) {
      for (const s of S) {
        if (used.has(s.c) || s.distinct < 2 || s.distinct > 4 || s.n < 0.5 * an.body.length || FLAGBAN.test(s.key)) continue;
        const per = new Map();
        an.body.forEach((r, j) => { if (ts[j] === null) return; const k = Math.floor(ts[j] / 864e5); if (!per.has(k)) per.set(k, new Set()); const v = r[s.c]; if (!empty(v)) per.get(k).add(String(v)); });
        let c1 = 0; for (const v of per.values()) if (v.size <= 1) c1++;
        const role = c1 / Math.max(1, per.size) > 0.98 ? "day" : "whour";
        if (m[role] < 0) set(role, s, "content");
      }
    }
    // ədədi sütunlar: temperatur → insan sayı → enerji
    const wd = ts.map((t) => (t === null ? null : (new Date(t).getUTCDay() + 6) % 7));
    const cand = S.filter((s) => !used.has(s.c) && !OTHER.test(s.key) && s.numF >= 0.8 && s.distinct >= 5).map((s) => {
      const x = s.x, fin = Array.from(x).filter((v) => isFinite(v)); let weekly = NaN;
      if (hasTs && fin.length > 100) {
        const we = [], wk = []; x.forEach((v, j) => { if (!isFinite(v) || wd[j] === null) return; (wd[j] >= 5 ? we : wk).push(v); });
        const mu = fin.reduce((a, v) => a + v, 0) / fin.length, sd = Math.sqrt(fin.reduce((a, v) => a + (v - mu) ** 2, 0) / fin.length) || 1;
        weekly = we.length && wk.length ? Math.abs(wk.reduce((a, v) => a + v, 0) / wk.length - we.reduce((a, v) => a + v, 0) / we.length) / sd : 0;
      }
      const srt = Float64Array.from(fin).sort(), p = 0.95 * (srt.length - 1), i = Math.floor(p), pk = srt.length ? (i + 1 < srt.length ? srt[i] + (p - i) * (srt[i + 1] - srt[i]) : srt[i]) : 0;
      const zero = pk > 0 ? Array.from(x).filter((v) => v <= 0.03 * pk).length / x.length : 1;
      return { s, weekly, zero };
    });
    const wv = (f, d) => (isFinite(f.weekly) ? f.weekly : d);
    let rest = cand;
    if (m.temp < 0) {
      const t = cand.filter((f) => f.s.lo >= -60 && f.s.hi <= 65 && (f.s.negF >= 0.01 || (isFinite(f.weekly) && f.weekly < 0.15)))
        .sort((a, b) => (a.s.negF < 0.01) - (b.s.negF < 0.01) || wv(a, 9) - wv(b, 9));
      if (t.length) { set("temp", t[0].s, "content"); rest = cand.filter((f) => f !== t[0]); }
    }
    rest = rest.filter((f) => f.s.negF < 0.01);
    if (m.occ < 0) {
      const o = rest.filter((f) => f.s.intshare > 0.95 && f.zero > 0.2 && (!isFinite(f.weekly) || f.weekly > 0.3)).sort((a, b) => b.zero - a.zero);
      if (o.length && (rest.length > 1 || m.kwh >= 0)) { set("occ", o[0].s, "content"); rest = rest.filter((f) => f !== o[0]); }
    }
    if (m.kwh < 0 && rest.length) {
      rest.sort((a, b) => (a.zero > 0.2) - (b.zero > 0.2) || -wv(a, 0) + wv(b, 0) || b.s.mean - a.s.mean);
      set("kwh", rest[0].s, "content");
    }
    an.why = why;
    return m;
  }
  /* pick timeseries sheet + equipment sheet across all loaded sheets */
  function fromSheets(allSheets) {
    const an = allSheets.map(untangle).map((sh) => { const a = analyseSheet(sh); a.untangled = sh.untangled || null; return a; });
    const ts = an.filter((a) => a.body.length >= 48).sort((a, b) => b.body.length - a.body.length)[0];
    const eq = an.find((a) => a !== ts && a.body.length >= 2 && a.body.length <= 60 && a.stats.some((s) => s.str >= a.body.length * 0.6) && a.stats.some((s) => s.num >= a.body.length * 0.6));
    if (ts) ts.meta = metaFrom(allSheets.find((s) => s.name === ts.name));
    return { ts, eq, map: ts ? guess(ts) : null };
  }
  /* bayraq dəyərinin mənası: sözdən; bilinmirsə orta enerjisi yüksək olan dəyər "iş"dir */
  function flagMap(body, c, kwh) {
    const vals = new Map();
    body.forEach((r, j) => { const v = r[c]; if (empty(v)) return; const k = asc(v); if (!vals.has(k)) vals.set(k, []); if (isFinite(kwh[j])) vals.get(k).push(kwh[j]); });
    const out = new Map(), unknown = [];
    for (const k of vals.keys()) { if (NONWORK.test(k)) out.set(k, false); else if (WORK.test(k)) out.set(k, true); else unknown.push(k); }
    if (unknown.length) { const mu = (k) => { const a = vals.get(k); return a.length ? a.reduce((x, y) => x + y, 0) / a.length : -Infinity; }; const top = [...vals.keys()].reduce((a, k) => (mu(k) > mu(a) ? k : a)); for (const k of unknown) out.set(k, k === top); }
    return (v) => (empty(v) ? null : out.has(asc(v)) ? out.get(asc(v)) : null);
  }
  function build(ts, map) {
    const body = ts.body, notes = [];
    const ax = timeAxis(ts, map); notes.push(...ax.notes);
    if (map.kwh < 0) return Object.assign([], { notes: ["nokwh"] });
    const uf = unitFactor(ts.stats[map.kwh].key);
    let kwh = body.map((r) => toNum(r[map.kwh]) * uf);
    if (uf !== 1) notes.push(uf < 1 ? "unitWh" : "unitMWh");
    const ks = ts.stats[map.kwh], dif = []; for (let j = 1; j < kwh.length; j++) if (isFinite(kwh[j]) && isFinite(kwh[j - 1])) dif.push(Math.abs(kwh[j] - kwh[j - 1]));
    dif.sort((a, b) => a - b);
    const md = dif.length ? (dif.length % 2 ? dif[(dif.length - 1) / 2] : 0.5 * (dif[dif.length / 2 - 1] + dif[dif.length / 2])) : 0;
    if (ks.mono > 0.99 && ks.max > 50 * Math.max(1e-9, md)) { kwh = kwh.map((v, j) => (j && isFinite(v) && isFinite(kwh[j - 1]) ? Math.max(0, v - kwh[j - 1]) : NaN)); notes.push("cumulative"); }
    const fDay = map.day >= 0 ? flagMap(body, map.day, kwh) : null, fHr = map.whour >= 0 ? flagMap(body, map.whour, kwh) : null;
    let rows = [];
    body.forEach((r, j) => {
      if (ax.ts[j] === null || !isFinite(kwh[j]) || ax.ts[j] < TMIN || ax.ts[j] > TMAX) return;   // 1990–2100 xaricindəki "tarix" data deyil (məs. rəqəmli başlıq)
      const temp = map.temp >= 0 ? toNum(r[map.temp]) : NaN, occ = map.occ >= 0 ? toNum(r[map.occ]) : NaN;
      rows.push({ ts: ax.ts[j], kwh: kwh[j], temp: isFinite(temp) ? temp : null, occ: isFinite(occ) ? occ : null, work: fDay ? fDay(r[map.day]) : null, whour: fHr ? fHr(r[map.whour]) : null });
    });
    // saatlıq addım: 15 dəqiqəlik və s. → saatlıq cəm; təkrar saat → orta
    const sorted = rows.map((r) => r.ts).sort((a, b) => a - b), steps = [];
    for (let j = 1; j < sorted.length; j++) steps.push(sorted[j] - sorted[j - 1]);
    steps.sort((a, b) => a - b);
    const step = steps.length ? (steps.length % 2 ? steps[(steps.length - 1) / 2] : 0.5 * (steps[steps.length / 2 - 1] + steps[steps.length / 2])) : 36e5;
    rows.forEach((r) => (r.ts = Math.floor(r.ts / 36e5) * 36e5));
    const byTs = new Map(); for (const r of rows) { if (!byTs.has(r.ts)) byTs.set(r.ts, []); byTs.get(r.ts).push(r); }
    const nBefore = rows.length;
    if (byTs.size < rows.length) {
      const avg = (a) => { const f = a.filter((v) => v !== null); return f.length ? f.reduce((x, y) => x + y, 0) / f.length : null; };
      const sub = step < 36e5;
      rows = [...byTs.entries()].map(([t, g]) => ({ ts: t, kwh: sub ? g.reduce((a, r) => a + r.kwh, 0) : avg(g.map((r) => r.kwh)), temp: avg(g.map((r) => r.temp)), occ: avg(g.map((r) => r.occ)),
        work: (g.find((r) => r.work !== null) || { work: null }).work, whour: (g.find((r) => r.whour !== null) || { whour: null }).whour }));
      if (sub) notes.push("sub:" + Math.round(step / 6e4));
    }
    rows.sort((a, b) => a.ts - b.ts);
    rows.notes = notes;
    { // özünü yoxlama üçün: sütun seçimi haqqında məlumat
      const st = ts.stats, k = st[map.kwh], used = new Set(Object.values(map).filter((c) => c >= 0));
      const other = st.filter((x) => x.c !== map.kwh && NAME.kwh.test(x.key) && !BAN.kwh.test(x.key) && x.numF > 0.8);
      const days = new Map(); for (const r of rows) { const d = Math.floor(r.ts / 864e5); days.set(d, (days.get(d) || 0) + 1); }
      const cnt = [...days.values()].sort((a, b) => a - b), rpd = cnt.length ? (cnt.length % 2 ? cnt[(cnt.length - 1) / 2] : 0.5 * (cnt[cnt.length / 2 - 1] + cnt[cnt.length / 2])) : 0;
      rows.checkInfo = { kwhCol: k.name, kwhWhy: ts.why ? ts.why.kwh : "name", kwhKey: k.key, kwhNamedOther: other.map((x) => x.name),
        kwhNamedOtherBigger: other.filter((x) => x.mean * unitFactor(x.key) > k.mean * uf).map((x) => x.name),
        tempCol: map.temp >= 0 ? st[map.temp].name : "", untangled: !!ts.untangled, rowsPerDay: rpd,
        unusedCols: st.filter((x) => !used.has(x.c) && x.n >= 24).length };
    }
    rows.dup = step < 36e5 ? 0 : nBefore - rows.length;   // təkrar saatlar (15 dəqiqəlik datada sayılmır)
    return rows;
  }
  /* building facts written above the table (name, area, staff, hours) */
  function metaFrom(sheet) {
    const out = {}; if (!sheet) return out;
    for (const r of sheet.rows.slice(0, 15)) for (let i = 0; i < (r ? r.length : 0); i++) {
      const k = norm(r[i]); const v = r[i + 1];
      if (v == null || v === "") continue;
      if (/obyektin adı|building name|название/.test(k)) out.name = String(v).split(/[—–-]/)[0].trim();
      if (/sahə|area|площад/.test(k)) out.area = v;
      if (/işçi sayı|staff|сотрудник/.test(k)) out.staff = String(v);
    }
    return out;
  }
  function equipment(eq) {
    if (!eq) return null;
    const sc = eq.stats.find((s) => s.str >= eq.body.length * 0.6), nc = eq.stats.filter((s) => s.num >= eq.body.length * 0.6).sort((a, b) => b.mean - a.mean)[0];
    if (!sc || !nc) return null;
    return eq.body.map((r) => ({ name: String(r[sc.c] ?? ""), kwh: +r[nc.c] })).filter((g) => g.name && isFinite(g.kwh) && g.kwh > 0 && !/cəm|total|итог|всего|sum/.test(norm(g.name)));
  }
  return { fromSheets, build, equipment, analyseSheet, guess, norm };
})();

export { Detect };
