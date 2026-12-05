# -*- coding: utf-8 -*-
"""
Vatora — dayanıqlı fayl oxuyucu
================================

Məqsəd: yarışma günü verilən yeni faylın sütun adları, sırası, dili, formatı fərqli olsa
belə israf axtarışı dayanmasın. Proqram hər sütunun nə olduğunu iki yolla tanıyır:

  1. Ada görə (azərbaycan, ingilis, rus, türk sözləri).
  2. Ada görə tapılmasa — məzmuna görə:
       tarix/vaxt   → dəyərlərin 80%-i tarix kimi oxunur;
       saat         → "08:00" formatı və ya 0–23 tam ədədləri;
       enerji       → mənfi olmayan ədəd, həftə içi / həftəsonu fərqi var, gecə də sıfıra enmir;
       insan sayı   → tam ədədlər, gecə və həftəsonu sıfıra yaxın;
       temperatur   → −50…60 aralığında, həftənin günündən asılı deyil;
       gün / saat bayrağı → 2–3 fərqli dəyər; gün ərzində dəyişmirsə gün tipi, dəyişirsə saat tipi.

Hansı sütun tapılmasa, onun yerini datanın özü doldurur:
  iş günləri    → bayraq yoxdursa insan sayından, o da yoxdursa enerjinin gündüz/gecə nisbətindən
                  (bayram günləri də özü tapılır);
  iş saatları   → bayraq yoxdursa insan sayının, o da yoxdursa enerjinin iş günü saat profilindən;
  temperatur    → yoxdursa "mövsüm rejimi": əkiz saatlar yaxın tarixlərdən götürülür;
  insan sayı    → yoxdursa bina gecə və qeyri-iş günü boş, qalan saatlarda dolu sayılır.

Yeganə mütləq lazım olan: enerji sərfiyyatı sütunu. Tarix də yoxdursa, sətirlər ardıcıl
saatlar kimi qəbul olunur (başlanğıc --start ilə verilir).
"""
import re
import numpy as np
import pandas as pd

AZ = str.maketrans({"ı": "i", "ə": "e", "ş": "s", "ç": "c", "ğ": "g", "ö": "o", "ü": "u", "İ": "i", "I": "i"})


def norm(s):
    s = str(s if s is not None else "").replace("İ", "i").translate(AZ).lower()
    return re.sub(r"\s+", " ", s.replace("i̇", "i")).strip()


NAME = {   # sütun rolu → ad nümunəsi (normallaşdırılmış adda axtarılır); sıra vacibdir
    "kwh": r"kwh|kvt|квт|kw\b|serfiyyat|istehlak|consumption|energy|enerji|энерг|потреб|tuketim|mwh|\bload\b|yuk\b|elektrik|electric|meter|sayg",
    "whour": r"((\bis\b|qeyri|work|office|mesai|рабоч|нерабоч|nonwork|non-work).{0,12}(saat|hour|час))|((saat|hour|час).{0,12}(\bis\b|qeyri|work|рабоч|mesai))",
    "day": r"((gun|day|день|tatil|bayram|holiday|праздн).{0,12}(\bis\b|qeyri|work|tip|type|рабоч|holiday|bayram|tatil|kind))|((\bis\b|qeyri|work|рабоч|calisma).{0,12}(gun|day|день))|holiday|bayram|праздн|tatil",
    "temp": r"temp|hava|xarici|outdoor|ambient|outside|температ|sicaklik|°c|\bt_?out\b|weather",
    "occ": r"isci|istifadeci|adam|nefer|occup|people|person|headcount|visitor|turniket|turnstile|сотруд|челов|kisi|personel|staff|employee|user",
    "time": r"tarix|date|datetime|timestamp|vaxt|zaman|дата|время|tarih|^time$|^ts$",
    "hour": r"^(saat|hour|час|time|vaxt|saat araligi|interval|hh|hr)$|^(saat|hour|час)\b",
}
NONWORK_WORDS = r"qeyri|non|nonwork|off|weekend|holiday|tatil|bayram|выход|нерабоч|праздн|hefte ?sonu|istirahet|closed|^0$|^false$|^no$|^yox$"
WORK_WORDS = r"\bis\b|is gunu|is saati|work|рабоч|calisma|mesai|open|^1$|^true$|^yes$|^he$"
CLOCK = re.compile(r"^\s*(\d{1,2})[:.](\d{2})")


# ---------------------------------------------------------------------------- oxuma
def _read_tables(path):
    p = str(path).lower()
    if p.endswith((".xlsx", ".xlsm", ".xls")):
        book = pd.read_excel(path, header=None, sheet_name=None)
        return list(book.items())
    for enc in ("utf-8-sig", "cp1251", "latin1"):
        try:
            return [("csv", pd.read_csv(path, header=None, sep=None, engine="python", encoding=enc, dtype=object))]
        except UnicodeDecodeError:
            continue
    raise ValueError("Fayl oxunmadı")


def _is_dateish(v):
    if isinstance(v, (pd.Timestamp, np.datetime64)) or hasattr(v, "year") and hasattr(v, "month"):
        return True
    return bool(isinstance(v, str) and re.match(r"^\s*\d{1,4}[-./]\d{1,2}[-./]\d{1,4}", v))


def _is_numish(v):
    if isinstance(v, (int, float, np.integer, np.floating)) and not isinstance(v, bool):
        return np.isfinite(v)
    if isinstance(v, str):
        return bool(re.match(r"^\s*-?\d+([.,]\d+)?\s*$", v))
    return False


def _header_row(raw):
    """Başlıq sətri: əsasən mətndən ibarət, altındakı sətirlərdə isə ədəd/tarix olan ilk sətir."""
    n = min(60, len(raw) - 1)
    for i in range(n):
        cells = [v for v in raw.iloc[i].tolist() if not (v is None or (isinstance(v, float) and np.isnan(v)) or str(v).strip() == "")]
        strs = [v for v in cells if isinstance(v, str) and not _is_dateish(v) and not bool(CLOCK.match(v)) and not _is_numish(v)]
        need = 1 if raw.shape[1] == 1 else 2      # tək sütunlu cədvəldə başlıq bir sözdür
        if len(strs) < need or len(strs) < 0.8 * len(cells):
            continue
        nxt = [raw.iloc[j].tolist() for j in range(i + 1, min(i + 6, len(raw)))]
        nxt = [r for r in nxt if any(not (v is None or (isinstance(v, float) and np.isnan(v))) for v in r)]
        if nxt and all(sum(_is_numish(v) or _is_dateish(v) or (isinstance(v, str) and bool(CLOCK.match(v))) or hasattr(v, "hour") for v in r) >= 1 for r in nxt):
            return i
    return None


def _to_num(s):
    if s.dtype.kind in "if":
        return s.astype(float)
    t = s.astype(str).str.strip().str.replace(" ", "").str.replace(" ", "")
    t = t.where(~t.str.match(r"^-?\d+,\d+$"), t.str.replace(",", "."))
    return pd.to_numeric(t, errors="coerce")


def _to_dt(s):
    """Tarix sütununu oxuyur; gün/ay sırası ehtimalını datanın ardıcıllığına görə seçir."""
    if s.map(lambda v: isinstance(v, (pd.Timestamp,)) or (hasattr(v, "year") and hasattr(v, "month") and not isinstance(v, str))).mean() > 0.8:
        return pd.to_datetime(s.astype(object), errors="coerce")
    st = s.astype(str).str.strip()
    best, score = None, -1
    for kw in ({"format": "ISO8601"}, {"dayfirst": True}, {"dayfirst": False}):
        try:
            d = pd.to_datetime(st, errors="coerce", **kw)
        except (ValueError, TypeError):
            continue
        ok = d.notna().mean()
        mono = (d.dropna().diff().dropna() >= pd.Timedelta(0)).mean() if d.notna().sum() > 2 else 0
        sc = ok + mono
        if sc > score + 1e-9:
            best, score = d, sc
    return best


def _hour_of(s):
    """Saat sütunu: "08:00", 8, 0.333 (Excel vaxt kəsri), datetime.time."""
    def one(v):
        if v is None or (isinstance(v, float) and np.isnan(v)):
            return np.nan
        if hasattr(v, "hour") and not isinstance(v, str):
            return float(v.hour)
        if isinstance(v, str):
            m = CLOCK.match(v)
            if m:
                return float(m.group(1))
            m = re.match(r"^\s*(\d{1,2})\s*$", v) or re.match(r"^\s*(\d{1,2})\s*[-–]", v)
            return float(m.group(1)) if m else np.nan
        v = float(v)
        return round(v * 24) if 0 < v < 1 else v
    return s.map(one).astype(float)



# ---------------------------------------------------------------------------- qarışıq format
INDOOR = r"daxili|indoor|inside|internal|otaq|room|внутр|\bic\b|ic ortam"
OUTDOOR = r"xarici|outdoor|outside|ambient|наруж|\bdis\b|hava temp|weather"
OTHER = r"co2|co₂|ppm|rutubet|humid|nem\b|radiasiya|radiation|irradi|solar|gunes|w/m|vt/m|\bqaz\b|\bgas\b|m³|m3\b|\bsu\b|water|daxili|indoor|inside|internal"
FLAGBAN = r"hvac|rejim|mode|isiq|light|vent|status|qeyd|note|comment|alarm|режим"


def _unit_factor(key):
    """Ada görə vahid: Vt·saat → /1000, MVt·saat → ×1000, qalan hallarda kVt·saat."""
    if re.search(r"mwh|mvt|мвт", key):
        return 1000.0
    if re.search(r"(?<![kк])(\bwh\b|vt[·.\s]?saat|вт[·.\s]?ч)", key) and not re.search(r"kwh|kvt|квт", key):
        return 0.001
    return 1.0


BAN = {"kwh": r"\bqaz\b|\bgas\b|m³|m3\b|\bsu\b|water|co2|co₂|ppm|radiasiya|radiation|солнеч|газ|вода",
       "temp": INDOOR, "occ": r"co2|co₂|ppm"}


def _empty(v):
    return v is None or (isinstance(v, float) and np.isnan(v)) or (isinstance(v, str) and v.strip() == "")


def _dkey(v):
    """Xananı 'YYYY-MM-DD' açarına çevirir (Timestamp, Excel seriya ədədi, mətn)."""
    if _empty(v) or isinstance(v, bool):
        return None
    if hasattr(v, "year") and hasattr(v, "month") and not isinstance(v, str):
        try:
            return pd.Timestamp(v).strftime("%Y-%m-%d")
        except (ValueError, TypeError):
            return None
    if isinstance(v, (int, float, np.integer, np.floating)):
        return (pd.Timestamp("1899-12-30") + pd.Timedelta(days=int(round(float(v))))).strftime("%Y-%m-%d") if 30000 < float(v) < 80000 else None
    if isinstance(v, str):
        m = re.match(r"^\s*(\d{4})-(\d{1,2})-(\d{1,2})", v)
        if m:
            return f"{int(m.group(1)):04d}-{int(m.group(2)):02d}-{int(m.group(3)):02d}"
        m = re.match(r"^\s*(\d{1,2})[./](\d{1,2})[./](\d{4})", v)
        if m:
            return f"{int(m.group(3)):04d}-{int(m.group(2)):02d}-{int(m.group(1)):02d}"
    return None


def _clock_hour(v):
    if _empty(v) or isinstance(v, bool):
        return None
    if hasattr(v, "hour") and not isinstance(v, str) and not hasattr(v, "year"):
        return int(v.hour)
    if isinstance(v, str):
        m = CLOCK.match(v)
        return int(m.group(1)) if m else None
    if isinstance(v, (int, np.integer)) or (isinstance(v, float) and float(v).is_integer()):
        return int(v) if 0 <= v <= 24 else None
    return None


def untangle(raw):
    """Solda adi cədvəl, sağda 'tarix başlıqları sütunlar üzrə' bloklar olan vərəqi tək cədvələ çevirir.
    Blok başlığı sətri: bir xanada blokun adı, sağında ≥20 tarix. Altındakı sətirlər: ad xanası saatdırsa
    (00:00 … 23:00) saatlıq blok, deyilsə gündəlik dəyişən. Tarix (+saat) üzrə əsas cədvələ sütun kimi əlavə olunur.
    JS-dəki Detect.untangle ilə eyni qayda."""
    V = raw.values.tolist()
    R = min(len(V), 20000)
    heads = []
    for i in range(R):
        r = V[i]; c0, cnt = -1, 0
        for c in range(1, len(r)):
            if _dkey(r[c]):
                if c0 < 0:
                    c0 = c - 1
                cnt += 1
        if cnt >= 20 and c0 >= 0 and isinstance(r[c0], str) and not _empty(r[c0]) and not _dkey(r[c0]):
            heads.append(dict(i=i, c0=c0, cols=[(c, _dkey(r[c])) for c in range(c0 + 1, len(r)) if _dkey(r[c])]))
    if not heads:
        return raw, None
    cmin = min(h["c0"] for h in heads)
    hourly, daily = [], []
    for k, h in enumerate(heads):
        stop = heads[k + 1]["i"] if k + 1 < len(heads) else R
        name = str(V[h["i"]][h["c0"]]).strip(); hrs = {}
        for i in range(h["i"] + 1, stop):
            r = V[i]; lab = r[h["c0"]]
            if _empty(lab):
                if hrs or i > h["i"] + 1:
                    break
                continue
            hh = _clock_hour(lab)
            vals = {d: r[c] for c, d in h["cols"]}
            if hh is not None:
                hrs[hh] = vals
            else:
                daily.append((str(lab).strip(), vals))
        if len(hrs) >= 12:
            sh = -1 if (24 in hrs and 0 not in hrs) else 0
            hourly.append((name, hrs, sh))
    if not hourly and not daily:
        return raw, None
    left = raw.iloc[:, :cmin].copy()
    while left.shape[1] and left.iloc[:, -1].map(_empty).all():
        left = left.iloc[:, :-1]
    hi = _header_row(left) if left.shape[1] else None
    if hi is not None:
        header = ["" if _empty(v) else str(v) for v in left.iloc[hi].tolist()]
        body = [r for r in left.iloc[hi + 1:].values.tolist() if any(not _empty(v) for v in r)]
    else:
        header = ["Tarix", "Saat"]
        days = sorted({d for h in heads for _, d in h["cols"]})
        body = [[d, f"{hr:02d}:00"] for d in days for hr in range(24)]
    W = len(header)
    frac = lambda f, c: sum(1 for r in body if f(r[c])) / max(1, len(body))
    dc = next((c for c in range(W) if frac(lambda v: not _empty(v) and _dkey(v) is not None, c) > 0.8), -1)
    hc = next((c for c in range(W) if c != dc and frac(lambda v: _clock_hour(v) is not None and not hasattr(v, "year"), c) > 0.8), -1)
    if dc < 0:
        return raw, None

    def hour_at(r):
        if hc >= 0:
            return _clock_hour(r[hc])
        v = r[dc]
        return int(v.hour) if hasattr(v, "hour") and not isinstance(v, str) else None
    names = [n for n, _, _ in hourly] + [n for n, _ in daily]
    out = [header + names]
    for r in body:
        d, hr = _dkey(r[dc]), hour_at(r)
        row = list(r[:W]) + [None] * max(0, W - len(r))
        for _, hrs, sh in hourly:
            m = hrs.get(hr - sh) if (d and hr is not None) else None
            row.append(m.get(d) if m else None)
        for _, vals in daily:
            row.append(vals.get(d) if d else None)
        out.append(row)
    return pd.DataFrame(out), dict(hourly=[n for n, _, _ in hourly], daily=[n for n, _ in daily], main_cols=W)

# ---------------------------------------------------------------------------- sütun profilləri
def _profile(col, name):
    vals = col.dropna()
    vals = vals[vals.astype(str).str.strip() != ""]
    n = max(1, len(vals))
    if len(vals) == 0:
        return dict(name=name, key=norm(name), n=0, num=0.0, date=0.0, clock=0.0, distinct=0)
    num = _to_num(vals)
    p = dict(name=name, key=norm(name), n=len(vals),
             num=float(num.notna().sum() / n),
             date=float(vals.map(_is_dateish).sum() / n),
             clock=float(vals.map(lambda v: (isinstance(v, str) and bool(CLOCK.match(v))) or (hasattr(v, "hour") and not hasattr(v, "year"))).sum() / n),
             distinct=int(vals.astype(str).nunique()))
    x = num.dropna().values
    if len(x):
        p.update(min=float(x.min()), max=float(x.max()), mean=float(x.mean()),
                 lo=float(np.percentile(x, 0.5)), hi=float(np.percentile(x, 99.5)), neg=float(np.mean(x < 0)),
                 intshare=float(np.mean(np.abs(x - np.round(x)) < 1e-9)),
                 mono=float(np.mean(np.diff(x) >= 0)) if len(x) > 2 else 0.0)
    return p


def _flag_values(series, kwh):
    """Bayraq sütunundakı hər dəyərin "iş" mənasında olub-olmadığını tapır.
    Sözdən bilinmirsə: orta enerjisi yüksək olan dəyər "iş" sayılır."""
    s = series.astype(str).map(norm)
    vals = [v for v in s.unique() if v not in ("nan", "none", "")]
    out = {}
    for v in vals:
        if re.search(NONWORK_WORDS, v):
            out[v] = False
        elif re.search(WORK_WORDS, v):
            out[v] = True
    unknown = [v for v in vals if v not in out]
    if unknown:
        means = {v: float(kwh[s == v].mean()) for v in vals}
        top = max(vals, key=lambda v: means[v])
        for v in unknown:
            out[v] = v == top
    return s.map(out).astype(object).where(s.isin(list(out)), None)


# ---------------------------------------------------------------------------- rolların təyini
def assign_roles(df):
    prof = {c: _profile(df[c], c) for c in df.columns}
    roles, why = {}, {}
    used = set()

    def ok(role, p):
        if role == "kwh":
            return p["num"] > 0.8 and p.get("neg", 1) < 0.01
        if role == "temp":
            return p["num"] > 0.8 and -60 <= p.get("lo", 0) and p.get("hi", 0) <= 65
        if role == "occ":
            return p["num"] > 0.8 and p.get("neg", 1) < 0.01
        if role in ("day", "whour"):
            return 2 <= p["distinct"] <= 4
        if role == "time":
            return p["date"] > 0.8 or p["num"] > 0.8 and 20000 < p.get("min", 0) and p.get("max", 0) < 80000
        if role == "hour":
            return p["clock"] > 0.8 or (p["num"] > 0.8 and 0 <= p.get("min", -1) and p.get("max", 99) <= 24 and p["distinct"] >= 20)
        return False

    for role in ["time", "kwh", "whour", "day", "temp", "occ", "hour"]:
        hits = [c for c, p in prof.items() if c not in used and re.search(NAME[role], p["key"])
                and not (role in BAN and re.search(BAN[role], p["key"])) and ok(role, p)]
        if role == "temp":   # xarici temperatur birinci
            hits = [c for c in hits if re.search(OUTDOOR, prof[c]["key"])] + [c for c in hits if not re.search(OUTDOOR, prof[c]["key"])]
        if role == "kwh" and len(hits) > 1:   # ümumi sayğac alt sayğaclardan böyükdür
            hits.sort(key=lambda c: -prof[c].get("mean", 0) * _unit_factor(prof[c]["key"]))
        if hits:
            roles[role], why[role] = hits[0], "ad"
            used.add(hits[0])
    # --- məzmuna görə
    if "time" not in roles:
        for c, p in prof.items():
            if c not in used and p["date"] > 0.8:
                roles["time"], why["time"] = c, "məzmun (tarix formatı)"; used.add(c); break
    if "hour" not in roles:
        for c, p in prof.items():
            if c not in used and (p["clock"] > 0.8 or (p["num"] > 0.95 and p.get("intshare", 0) > 0.99 and p.get("min", -1) >= 0 and p.get("max", 99) <= 24 and 20 <= p["distinct"] <= 25)):
                roles["hour"], why["hour"] = c, "məzmun (saat formatı)"; used.add(c); break
    return roles, why, prof, used


def _flag_roles(df, ts, roles, why, prof, used):
    """Adı tanınmayan bayraq sütunları: 2–4 fərqli dəyər. Gün ərzində dəyişmirsə gün tipi,
    dəyişirsə saat tipi."""
    if ts is None or ("day" in roles and "whour" in roles):
        return
    dkey = ts.dt.strftime("%Y-%m-%d")
    for c, p in prof.items():
        if c in used or not (2 <= p["distinct"] <= 4) or p["n"] < 0.5 * len(df) or re.search(FLAGBAN, p["key"]):
            continue
        s = df[c].astype(str)
        const = (s.groupby(dkey).nunique() <= 1).mean()
        role = "day" if const > 0.98 else "whour"
        if role not in roles:
            roles[role], why[role] = c, "məzmun (" + ("gün ərzində dəyişməyən" if role == "day" else "gün ərzində dəyişən") + " 2–4 dəyərli sütun)"
            used.add(c)


def _numeric_roles(df, ts, roles, why, prof, used):
    """Ad ilə tapılmayan enerji / temperatur / insan sayı sütunlarını məzmuna görə tapır."""
    wd = ts.dt.dayofweek.values if ts is not None else None
    cand = []
    for c, p in prof.items():
        if c in used or p["num"] < 0.8 or p["distinct"] < 5 or re.search(OTHER, p["key"]):
            continue
        x = _to_num(df[c]).values.astype(float)
        f = dict(c=c, p=p, x=x)
        if wd is not None and np.isfinite(x).sum() > 100:
            ok = np.isfinite(x)
            we, wk = x[ok & (wd >= 5)], x[ok & (wd < 5)]
            sd = np.nanstd(x) or 1.0
            f["weekly"] = abs(np.nanmean(wk) - np.nanmean(we)) / sd if len(we) and len(wk) else 0.0
        else:
            f["weekly"] = np.nan
        pk = np.nanpercentile(x, 95) if np.isfinite(x).any() else 0
        f["zero"] = float(np.nanmean(x <= 0.03 * pk)) if pk > 0 else 1.0
        cand.append(f)
    # temperatur: mənfi dəyər ola bilər, həftənin günündən asılı deyil
    if "temp" not in roles:
        t = [f for f in cand if -60 <= f["p"]["lo"] and f["p"]["hi"] <= 65 and (f["p"]["neg"] >= 0.01 or (np.isfinite(f["weekly"]) and f["weekly"] < 0.15))]
        t.sort(key=lambda f: (f["p"]["neg"] < 0.01, f["weekly"] if np.isfinite(f["weekly"]) else 9))
        if t:
            roles["temp"], why["temp"] = t[0]["c"], "məzmun (−50…60 aralığı, həftə günündən asılı deyil)"
            used.add(t[0]["c"]); cand = [f for f in cand if f["c"] != t[0]["c"]]
    rest = [f for f in cand if f["p"]["neg"] < 0.01]
    # insan sayı: tam ədədlər, boş saatlarda sıfıra yaxın
    if "occ" not in roles:
        o = [f for f in rest if f["p"].get("intshare", 0) > 0.95 and f["zero"] > 0.2 and (not np.isfinite(f["weekly"]) or f["weekly"] > 0.3)]
        o.sort(key=lambda f: -f["zero"])
        if o and (len(rest) > 1 or "kwh" in roles):
            roles["occ"], why["occ"] = o[0]["c"], "məzmun (tam ədəd, boş saatlarda ~0)"
            used.add(o[0]["c"]); rest = [f for f in rest if f["c"] != o[0]["c"]]
    if "kwh" not in roles and rest:
        rest.sort(key=lambda f: (f["zero"] > 0.2, -(f["weekly"] if np.isfinite(f["weekly"]) else 0), -f["p"]["mean"]))
        roles["kwh"], why["kwh"] = rest[0]["c"], "məzmun (mənfi olmayan, gecə sıfıra enmir)"
        used.add(rest[0]["c"])


# ---------------------------------------------------------------------------- iş təqvimi
def otsu(v):
    v = np.sort(np.asarray(v, dtype=float))
    n = len(v)
    if n < 4:
        return np.nan, 0.0
    cs = np.cumsum(v); tot = cs[-1]
    best, k_best = -1.0, 1
    for k in range(1, n):
        m0 = cs[k - 1] / k; m1 = (tot - cs[k - 1]) / (n - k)
        b = k * (n - k) * (m0 - m1) ** 2
        if b > best:
            best, k_best = b, k
    lo, hi = v[:k_best], v[k_best:]
    sep = (hi.mean() - lo.mean()) / max(1e-9, np.sqrt(0.5 * (lo.var() + hi.var())))
    return 0.5 * (v[k_best - 1] + v[k_best]), float(sep)


def infer_workdays(out, has_occ):
    """Gün tipi sütunu yoxdursa iş günlərini datanın özündən tapır. Qaytarır: (gün → iş?, izah)."""
    g = out.groupby("dkey")
    wd = g["date"].first().dt.dayofweek
    if has_occ:
        mx = g["occ"].max()
        top = float(np.median(np.sort(mx.values)[::-1][:int(np.ceil(0.3 * len(mx)))]))
        return (mx > max(1.0, top) * 0.25), "insan sayından (günün maksimumu pikin 25%-dən çox)"
    day = out[out["h"].between(10, 15)].groupby("dkey")["kwh"].mean()
    night = out[out["h"].isin([0, 1, 2, 3, 4])].groupby("dkey")["kwh"].mean()
    lr = np.log(np.maximum(day, 1e-9) / np.maximum(night.reindex(day.index).fillna(day), 1e-9))
    thr, sep = otsu(lr.values)
    if not np.isfinite(thr) or sep < 2.0:
        return (wd < 5), "həftənin günündən (enerjidə iş/qeyri-iş fərqi aydın deyil)"
    high = lr > thr
    share = high.groupby(wd.reindex(high.index)).mean()
    workwd = set(share[share >= 0.5].index)
    if not workwd:
        return high, "enerjinin gündüz/gecə nisbətindən"
    w = high & wd.reindex(high.index).isin(workwd)
    names = ["B.e", "Ç.a", "Ç", "C.a", "C", "Ş", "B"]
    return w, ("enerjinin gündüz/gecə nisbətindən (iş həftəsi: " + ", ".join(names[i] for i in sorted(workwd))
               + f"; bayram və istirahət günləri özü tapıldı: {int((~w).sum())} gün)")


def infer_workhours(out, has_occ):
    """İş saatı sütunu yoxdursa: iş günlərində insan sayının (yoxdursa enerjinin) saatlıq medianı
    gecə ilə pik arasındakı yarı səviyyəni keçən saatlar."""
    wk = out[out["work"]]
    src = "occ" if has_occ else "kwh"
    prof = wk.groupby("h")[src].median().reindex(range(24))
    if prof.isna().all():
        return np.array([8 <= h <= 17 for h in range(24)]), "standart 08:00–18:00"
    lo, hi = np.nanmin(prof.values), np.nanmax(prof.values)
    v = np.nan_to_num(prof.values, nan=-np.inf)
    if has_occ:
        # iş saatı: insanların çoxu (≥50%) binadadır; gəliş saatı da sayılır (≥25% və növbəti saat ≥50%)
        nxt = np.append(v[1:], -np.inf)
        on = (v >= 0.5 * hi) | ((v >= 0.25 * hi) & (nxt >= 0.5 * hi))
    else:
        on = v >= lo + 0.5 * (hi - lo)
    # ən uzun ardıcıl blok saxlanılır
    best, cur, bs, s = 0, 0, 0, 0
    for h in range(24):
        if on[h]:
            if cur == 0:
                s = h
            cur += 1
            if cur > best:
                best, bs = cur, s
        else:
            cur = 0
    mask = np.zeros(24, dtype=bool); mask[bs:bs + best] = True
    txt = f"{bs:02d}:00–{bs + best:02d}:00"
    return mask, ("insan sayının" if has_occ else "enerjinin") + f" iş günü profilindən ({txt})"



# ---------------------------------------------------------------------------- data təmizləmə
# ASHRAE Great Energy Predictor III qaliblərinin əsas dərsi: model yox, datanın təmizlənməsi qərar verir.
# Sayğac xətası israf deyil: onu israf kimi saymaq da, normaya qatmaq da nəticəni korlayır.
CLEAN = {"stuck_hours": 6, "spike_x": 3.0, "spike_run": 2, "spike_calm": 1.5, "spike_days": 14, "temp_lo": -40.0, "temp_hi": 55.0,
         "temp_jump": 8.0, "occ_x": 3.0, "scale_x": 8.0}


def _runs(mask):
    """Ardıcıl True blokları: [(başlanğıc, son)]"""
    out, st = [], None
    for i, m in enumerate(mask):
        if m and st is None:
            st = i
        elif not m and st is not None:
            out.append((st, i - 1)); st = None
    if st is not None:
        out.append((st, len(mask) - 1))
    return out


def _items(ts, val, runs, ref=None):
    return [[str(ts[a])[:16], str(ts[b])[:16], int(b - a + 1), float(np.nansum(val[a:b + 1])),
             float(np.nanmean(ref[a:b + 1])) if ref is not None else None] for a, b in runs]


def clean_meter(x, n_raw=None):
    """Sayğac xətalarını tapır. Mənfi, sıfır və donmuş göstəricili saatlar analizdən çıxarılır;
    səhv temperatur və insan sayı qonşu saatlardan bərpa olunur (xətti interpolyasiya)."""
    ts = x["ts"].values; k = x["kwh"].values.astype(float); n = len(k)
    checks = []
    # 1. boşluqlar və təkrarlar (yalnız hesabat)
    span = int((x["ts"].iloc[-1] - x["ts"].iloc[0]) / pd.Timedelta(hours=1)) + 1 if n else 0
    gi = [[str(ts[a])[:16], str(ts[a + 1])[:16], int((x["ts"].iloc[a + 1] - x["ts"].iloc[a]) / pd.Timedelta(hours=1)) - 1, 0.0, None]
          for a, _ in [(i, i) for i in np.where(np.diff(x["ts"].values.astype("datetime64[h]").astype(np.int64)) > 1)[0]]]
    checks.append(dict(key="gap", n=int(span - n), kwh=0.0, action="report", items=gi[:50]))
    checks.append(dict(key="dup", n=int((n_raw or n) - n), kwh=0.0, action="merged", items=[]))
    # 2. mənfi göstərici
    neg = k < 0
    # 3. sıfır: bina heç vaxt tam sıfır işlətmir (gecə də baza yükü var) → sayğac/rabitə kəsintisi
    zero = (k == 0) & (np.median(k) > 1)
    # 4. donmuş sayğac: eyni dəyər ≥6 saat dalbadal
    same = np.r_[False, np.diff(k) == 0]
    stuck = np.zeros(n, dtype=bool)
    for a, b in _runs(same):
        a0 = a - 1
        if b - a0 + 1 >= CLEAN["stuck_hours"] and k[a0] > 0:
            stuck[a0:b + 1] = True
    stuck &= ~zero
    for key, m in (("neg", neg), ("zero", zero), ("stuck", stuck)):
        r = _runs(m)
        checks.append(dict(key=key, n=int(m.sum()), kwh=float(k[m].sum()), action="removed", items=_items(ts, k, r)[:50]))
    # 5. temperatur: fiziki həddən kənar və ya tək saatlıq sıçrayış → bərpa
    t = x["temp"].values.astype(float).copy()
    if np.isfinite(t).mean() > 0.5:
        bad_t = np.isfinite(t) & ((t < CLEAN["temp_lo"]) | (t > CLEAN["temp_hi"]))
        tp, tn = np.r_[np.nan, t[:-1]], np.r_[t[1:], np.nan]
        jump = np.isfinite(tp) & np.isfinite(tn) & (np.abs(t - 0.5 * (tp + tn)) > CLEAN["temp_jump"]) & (np.abs(tp - tn) < CLEAN["temp_jump"] / 2)
        bt = bad_t | jump
        checks.append(dict(key="temp", n=int(bt.sum()), kwh=0.0, action="interpolated", items=_items(ts, t, _runs(bt))[:50]))
        t[bt] = np.nan; x["temp"] = t
    # 6. insan sayı: mənfi və ya pikdən 3 dəfə böyük → bərpa
    o = x["occ"].values.astype(float).copy()
    if np.isfinite(o).mean() > 0.5 and np.nanmax(o) > 0:
        pos = o[np.isfinite(o) & (o > 0)]
        p99 = np.percentile(pos, 99) if len(pos) else 0
        bo = np.isfinite(o) & ((o < 0) | ((o > CLEAN["occ_x"] * p99) if p99 > 0 else False))
        checks.append(dict(key="occ", n=int(bo.sum()), kwh=0.0, action="interpolated", items=_items(ts, o, _runs(bo))[:50]))
        o[bo] = np.nan; x["occ"] = o
    err = neg | zero | stuck
    x = x[~err].reset_index(drop=True)
    # 7. vahid sıçrayışı: günlük cəm əvvəlki 7 günün medianından ≥8 dəfə fərqli (Wh/kVt·saat qarışması) → yalnız hesabat
    dk = x["ts"].dt.strftime("%Y-%m-%d")
    day = x.groupby(dk)["kwh"].sum()
    sc = []
    v = day.values
    for i in range(len(v)):
        prev = v[max(0, i - 7):i]
        if len(prev) >= 3:
            m = np.median(prev)
            if m > 0 and (v[i] >= CLEAN["scale_x"] * m or v[i] <= m / CLEAN["scale_x"]):
                sc.append([day.index[i], day.index[i], 24, float(v[i]), float(m)])
    # düzəliş: ~1000 dəfə fərq → vahid qarışması (Vt·saat / MVt·saat), günü çeviririk; başqa böyük sıçrayış → günü çıxarırıq
    fix = {}
    for it in sc:
        q = it[3] / it[4]
        fix[it[0]] = 0.001 if 300 <= q <= 3000 else 1000.0 if 1 / 3000 <= q <= 1 / 300 else 0.0 if q >= CLEAN["scale_x"] else 1.0
    if fix:
        f = dk.map(fix).fillna(1.0).values
        x = x.copy(); x["kwh"] = x["kwh"].values * np.where(f > 0, f, 1.0)
        x = x[f != 0].reset_index(drop=True)
    checks.append(dict(key="scale", n=len(sc), kwh=0.0, action="fixed" if any(v != 1.0 for v in fix.values()) else "report", items=sc[:50]))
    return x, dict(checks=checks, rows_in=int(n_raw or n), rows_used=int(len(x)))


def spike_check(out):
    """Tək saatlıq sıçrayış: eyni saat, eyni gün tipi, ±14 günün medianından ≥3 dəfə çox.
    Analizdən çıxarılır (yoxsa bir saatlıq sıçrayış bütöv günü israflı göstərir), siyahıda kVt·saatı ilə saxlanılır:
    komanda onu sayğac xətası və ya qısa hadisə kimi qiymətləndirə bilər."""
    d = pd.to_datetime(out["date"]).values.astype("datetime64[D]").astype(np.int64)
    d0 = d.min(); di = (d - d0).astype(int); nd = di.max() + 1
    P = np.full((nd, 24), np.nan); P[di, out["h"].values] = out["kwh"].values
    W = np.full(nd, -1); W[di] = out["work"].values.astype(int)
    M = np.full((nd, 24), np.nan)
    L = CLEAN["spike_days"]
    for j in range(nd):
        if W[j] < 0:
            continue
        c = [i for i in range(max(0, j - L), min(nd, j + L + 1)) if i != j and W[i] == W[j]]
        if c:
            blk = P[c]
            with np.errstate(all="ignore"):
                M[j] = np.array([np.median(col[np.isfinite(col)]) if np.isfinite(col).any() else np.nan for col in blk.T])
    k = out["kwh"].values
    ref = M[di, out["h"].values]
    m = np.isfinite(ref) & (k > CLEAN["spike_x"] * ref)
    # yalnız qısa sıçrayış (≤ spike_run ardıcıl saat) sayğac xətasıdır; uzun artım real hadisədir
    tsv = pd.to_datetime(out["ts"]).values.astype("datetime64[h]").astype(np.int64)
    with np.errstate(all="ignore"):
        ratio = np.where(np.isfinite(ref) & (ref > 0), k / ref, 1.0)
    i = 0
    while i < len(m):
        if not m[i]:
            i += 1; continue
        j = i
        while j + 1 < len(m) and m[j + 1] and tsv[j + 1] - tsv[j] == 1:
            j += 1
        # qonşu saatlar normal olmalıdır: bütün gün yüksəkdirsə, bu sayğac xətası yox, real hadisədir
        calm = lambda q, nb: nb < 0 or nb >= len(m) or tsv[nb] - tsv[q] not in (1, -1) or not (ratio[nb] > CLEAN["spike_calm"])
        if j - i + 1 > CLEAN["spike_run"] or not calm(i, i - 1) or not calm(j, j + 1):
            m[i:j + 1] = False
        i = j + 1
    ts = out["ts"].values
    return m, dict(key="spike", n=int(m.sum()), kwh=float((k[m] - ref[m]).sum()), action="removed",
                items=[[str(ts[i])[:16], str(ts[i])[:16], 1, float(k[i]), float(ref[i])] for i in np.where(m)[0]][:50])

# ---------------------------------------------------------------------------- əsas funksiya
def load_any(path, start="2025-01-01"):
    tables = _read_tables(path)
    best = None
    info_by_sheet = {}
    for sheet, raw in tables:
        raw0 = raw
        raw, unt = untangle(raw)
        info_by_sheet[sheet] = dict(raw_num=int(raw0.map(lambda v: _is_numish(v) and not isinstance(v, bool)).values.sum()), unt=unt)
        raw = raw.dropna(how="all").dropna(axis=1, how="all").reset_index(drop=True)
        if len(raw) < 48:
            continue
        hi = _header_row(raw)
        if hi is None:
            body, names = raw, [f"Sütun {i + 1}" for i in range(raw.shape[1])]
        else:
            body = raw.iloc[hi + 1:].reset_index(drop=True)
            names = [str(v) if not (isinstance(v, float) and np.isnan(v)) else f"Sütun {i + 1}" for i, v in enumerate(raw.iloc[hi].tolist())]
        body.columns = [f"{n}" if names.count(n) == 1 else f"{n} ({i + 1})" for i, n in enumerate(names)]
        body = body.dropna(how="all").reset_index(drop=True)
        if best is None or len(body) > len(best[1]):
            best = (sheet, body)
            info_by_sheet[sheet]["table_num"] = int(body.map(lambda v: _is_numish(v) and not isinstance(v, bool)).values.sum())
    if best is None:
        raise ValueError("Faylda saatlıq cədvəl tapılmadı (ən az 48 sətir lazımdır).")
    sheet, df = best
    roles, why, prof, used = assign_roles(df)
    notes = []

    # --- vaxt oxu
    ts = None
    if "time" in roles:
        p = prof[roles["time"]]
        d = pd.to_datetime(_to_num(df[roles["time"]]), unit="D", origin="1899-12-30") if p["date"] < 0.5 else _to_dt(df[roles["time"]])
        has_clock = d.notna().any() and (d.dt.hour.fillna(0) != 0).mean() > 0.2
        if "hour" in roles:
            h = _hour_of(df[roles["hour"]])
            if h.min() >= 1 and h.max() == 24:
                h = h - 1; notes.append("Saat 1–24 kimi verilib → 0–23-ə çevrildi")
            ts = d.dt.normalize() + pd.to_timedelta(h % 24, unit="h")
        elif has_clock:
            ts = d
        else:
            k = df.groupby(d.dt.normalize()).cumcount()
            ts = d.dt.normalize() + pd.to_timedelta(k, unit="h")
            notes.append("Saat sütunu yoxdur → günün içində sətir sırası saat kimi götürüldü")
    _flag_roles(df, ts, roles, why, prof, used)
    _numeric_roles(df, ts, roles, why, prof, used)
    if "kwh" not in roles:
        raise ValueError("Enerji sərfiyyatı sütunu tapılmadı. Sütunlar: " + ", ".join(map(str, df.columns)))
    if ts is None:
        ts = pd.Series(pd.Timestamp(start) + pd.to_timedelta(np.arange(len(df)), unit="h"))
        notes.append(f"Tarix sütunu tapılmadı → sətirlər {start} 00:00-dan ardıcıl saatlar kimi götürüldü")

    kwh = _to_num(df[roles["kwh"]])
    uf = _unit_factor(prof[roles["kwh"]]["key"])
    if uf != 1.0:
        kwh = kwh * uf
        notes.append("Enerji " + ("Vt·saat" if uf < 1 else "MVt·saat") + " ilə verilib → kVt·saata çevrildi")
    if prof[roles["kwh"]].get("mono", 0) > 0.99 and prof[roles["kwh"]]["max"] > 50 * max(1e-9, np.nanmedian(np.abs(np.diff(kwh.dropna().values)))):
        kwh = kwh.diff().clip(lower=0)
        notes.append("Enerji sütunu sayğacın yığılan göstəricisidir → saatlıq fərqə çevrildi")
    x = pd.DataFrame({"ts": ts, "kwh": kwh})
    x["temp"] = _to_num(df[roles["temp"]]) if "temp" in roles else np.nan
    x["occ"] = _to_num(df[roles["occ"]]) if "occ" in roles else np.nan
    x["work"] = _flag_values(df[roles["day"]], kwh) if "day" in roles else None
    x["whour"] = _flag_values(df[roles["whour"]], kwh) if "whour" in roles else None
    x = x.dropna(subset=["ts", "kwh"])
    x = x[(x["ts"] >= pd.Timestamp("1990-01-01")) & (x["ts"] < pd.Timestamp("2100-01-01"))]   # rəqəmli başlıq və s. data deyil

    n_raw = len(x)
    # --- saatlıq addıma gətirmək (15 dəqiqəlik və s. → saatlıq cəm; təkrar saatlar → orta)
    step = x["ts"].sort_values().diff().dropna().median() if len(x) > 2 else pd.Timedelta(hours=1)
    x["ts"] = x["ts"].dt.floor("h")
    if x["ts"].duplicated().any():
        agg = {"kwh": "sum" if step < pd.Timedelta(hours=1) else "mean", "temp": "mean", "occ": "mean",
               "work": "first", "whour": "first"}
        x = x.groupby("ts", sort=True).agg(agg).reset_index()
        if step < pd.Timedelta(hours=1):
            notes.append(f"Data {int(step.total_seconds() // 60)} dəqiqəlikdir → saatlıq cəmə çevrildi")
    elif not x["ts"].is_monotonic_increasing:
        x = x.sort_values("ts", kind="stable").reset_index(drop=True)

    x = x.reset_index(drop=True)
    x, clean_rep = clean_meter(x, n_raw=n_raw if step >= pd.Timedelta(hours=1) else len(x))

    out = pd.DataFrame()
    out["date"] = x["ts"].dt.normalize().values
    out["h"] = x["ts"].dt.hour.values
    out["ts"] = x["ts"].values
    out["kwh"] = x["kwh"].astype(float).values
    out["temp"] = x["temp"].astype(float).values
    out["occ"] = x["occ"].astype(float).values
    has_temp = bool(np.isfinite(out["temp"]).mean() > 0.5)
    has_occ = bool(np.isfinite(out["occ"]).mean() > 0.5 and np.nanmax(out["occ"]) > 0)
    out["dkey"] = pd.to_datetime(out["date"]).dt.strftime("%Y-%m-%d")
    if has_temp:
        out["temp"] = out["temp"].interpolate().bfill().ffill()
        out["tday"] = out.groupby("dkey")["temp"].transform("mean")
    else:
        out["temp"] = np.nan; out["tday"] = np.nan
    if has_occ:
        out["occ"] = out["occ"].interpolate().bfill().ffill()
    else:
        out["occ"] = 0.0

    # --- iş günləri
    src = {}
    wflag = x["work"].values
    if "day" in roles and pd.notna(wflag).mean() > 0.5:
        out["work"] = pd.Series(wflag).fillna(True).astype(bool).values
        src["İş günləri"] = f"faylın \"{roles['day']}\" sütunundan"
    else:
        w, how = infer_workdays(out, has_occ)
        out["work"] = out["dkey"].map(w).fillna(False).astype(bool).values
        src["İş günləri"] = how
    # --- iş saatları
    hflag = x["whour"].values
    if "whour" in roles and pd.notna(hflag).mean() > 0.5:
        out["whour"] = pd.Series(hflag).fillna(False).astype(bool).values
        src["İş saatları"] = f"faylın \"{roles['whour']}\" sütunundan"
        wk = out[out["work"]]
        cnt = wk.groupby("h")["whour"].mean().reindex(range(24)).fillna(0)
        wh = (cnt > 0.5).values
    else:
        wh, how = infer_workhours(out, has_occ)
        out["whour"] = wh[out["h"].values]
        src["İş saatları"] = how
    out["whour"] = out["whour"].astype(bool) & out["work"].astype(bool)
    sm, sc = spike_check(out)
    clean_rep["checks"].append(sc)
    if sm.any():
        out = out[~sm].reset_index(drop=True)
        clean_rep["rows_used"] = int(len(out))
    out["part"] = np.select(
        [~out["work"], out["whour"], out["h"].isin([23, 0, 1, 2, 3, 4]), out["h"] < 12],
        ["qeyri-iş günü", "iş saatları", "gecə", "səhər tezdən"], "axşam")
    src["Enerji"] = f"\"{roles['kwh']}\" ({why['kwh']})"
    src["Temperatur"] = f"\"{roles['temp']}\" ({why['temp']})" if has_temp else "yoxdur → mövsüm rejimi: əkiz saatlar yaxın tarixlərdən"
    src["İnsan sayı"] = f"\"{roles['occ']}\" ({why['occ']})" if has_occ else "yoxdur → gecə və qeyri-iş günü boş, qalan saatlar dolu sayılır"
    src["Tarix"] = f"\"{roles['time']}\" ({why['time']})" if "time" in roles else notes[-1] if notes else "—"
    inf = info_by_sheet.get(sheet, {})
    kname = [c for c, p in prof.items() if c != roles["kwh"] and re.search(NAME["kwh"], p["key"]) and not re.search(BAN["kwh"], p["key"])
             and p.get("num", 0) > 0.8]
    check_info = dict(kwh_col=str(roles["kwh"]), kwh_why=why["kwh"], kwh_key=prof[roles["kwh"]]["key"],
                      kwh_named_other=[str(c) for c in kname],
                      kwh_named_other_bigger=[str(c) for c in kname if prof[c].get("mean", 0) * _unit_factor(prof[c]["key"]) > prof[roles["kwh"]].get("mean", 0) * uf],
                      temp_col=str(roles.get("temp", "")), raw_num=inf.get("raw_num", 0), table_num=inf.get("table_num", 0),
                      untangled=bool(inf.get("unt")),
                      unused_numeric_cols=int(sum(1 for c, p in prof.items() if c not in roles.values() and p.get("n", 0) >= 24)), rows_per_day=float(x.groupby(x["ts"].dt.normalize()).size().median()) if len(x) else 0.0)
    out.attrs.update(check_info=check_info, cleaning=clean_rep, has_temp=has_temp, has_occ=has_occ, roles=roles, source=src, notes=notes, sheet=sheet,
                     work_hours=[int(h) for h in np.where(wh)[0]])
    return out, roles
