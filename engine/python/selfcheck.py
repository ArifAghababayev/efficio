# -*- coding: utf-8 -*-
"""
Vatora — özünü yoxlama
======================
Nəticə göstərilməzdən əvvəl proqram öz sütun seçimini və nəticənin ağlabatanlığını yoxlayır.
Məqsəd hər formatı əvvəlcədən bilmək deyil: səhv olanda bunun SƏSSİZ qalmamasıdır.

Hər yoxlama: (açar, səviyyə, mətn). Səviyyə: "ok" | "info" | "warn" | "err".
  err  → nəticəyə etibar etmək olmaz (data saatlıq deyil, enerji kimi CO₂ seçilib və s.)
  warn → nəticə səhv ola bilər, sütun xəritəsinə baxın
JS-dəki Check.run ilə eyni qaydalar və hədlər.
"""
import re
import numpy as np
import pandas as pd

LIM = dict(rows_per_day=20, temp_spread=8.0, indoor_lo=14.0, indoor_hi=30.0, unused_cols=10, temp_days=120, ignored_share=0.25, cv_hour=0.30, nmbe=0.10,
           waste_hi=0.35, waste_lo=0.002, work_lo=0.45, work_hi=0.85, day_night=1.05, kwh_hi=50000.0, kwh_lo=0.05)
OTHER = r"co2|co₂|ppm|rutubet|humid|nem\b|radiasiya|radiation|irradi|solar|gunes|w/m|vt/m|\bqaz\b|\bgas\b|m³|m3\b|\bsu\b|water|daxili|indoor|inside|internal"


def _r0(x):
    v = int(round(x))
    return str(0 if v == 0 else v)


def _f(x, d=1):
    return f"{x:,.{d}f}".replace(",", " ")


def run(df, findings, g14=None):
    ci = df.attrs.get("check_info", {})
    out = []
    add = lambda k, lv, t: out.append((k, lv, t))
    # 1. data saatlıqdırmı
    rpd = ci.get("rows_per_day", 24)
    if rpd < LIM["rows_per_day"]:
        add("hourly", "err", f"Data saatlıq deyil: gündə orta hesabla {rpd:.0f} sətir var. Qayda saatlıq data tələb edir.")
    else:
        add("hourly", "ok", f"Data saatlıqdır ({len(df)} saat).")
    # 2. enerji sütunu
    key = ci.get("kwh_key", "")
    if re.search(OTHER, key):
        add("kwh_other", "err", f"Enerji kimi «{ci.get('kwh_col')}» götürülüb — bu, enerji sütununa oxşamır (CO₂ / qaz / temperatur …).")
    if ci.get("kwh_why") != "ad":
        add("kwh_name", "warn", f"Enerji sütunu adına görə yox, məzmununa görə seçildi: «{ci.get('kwh_col')}». Sütun xəritəsini yoxlayın.")
    else:
        add("kwh_name", "ok", f"Enerji: «{ci.get('kwh_col')}» (adına görə).")
    if ci.get("kwh_named_other_bigger"):
        add("kwh_other_named", "warn", "Adında enerji olan və daha böyük olan başqa sütun var: " + ", ".join(f"«{c}»" for c in ci["kwh_named_other_bigger"]) + ".")
    elif ci.get("kwh_named_other"):
        add("kwh_other_named", "info", "Başqa enerji sütunları da var (alt sayğaclar ola bilər): " + ", ".join(f"«{c}»" for c in ci["kwh_named_other"][:4]) + ". Ən böyüyü — ümumi sayğac götürüldü.")
    med = float(np.nanmedian(df["kwh"])) if len(df) else 0.0
    if med > LIM["kwh_hi"]:
        add("units", "warn", f"Saatlıq orta enerji çox böyükdür ({_f(med, 0)}). Vahid Vt·saat ola bilər.")
    elif 0 < med < LIM["kwh_lo"]:
        add("units", "warn", f"Saatlıq orta enerji çox kiçikdir ({med:.3f}). Vahid MVt·saat ola bilər.")
    # 3. temperatur
    if df.attrs.get("has_temp"):
        dm = df.groupby("dkey")["temp"].mean()
        if len(dm) >= LIM["temp_days"]:
            lo, hi = float(np.percentile(dm, 5)), float(np.percentile(dm, 95)); sp = hi - lo
            if sp < LIM["temp_spread"] or (lo >= LIM["indoor_lo"] and hi <= LIM["indoor_hi"]):
                add("temp_range", "warn", f"«{ci.get('temp_col')}» il ərzində {_r0(lo)}…{_r0(hi)} °C aralığında qalır — bu, xarici yox, daxili temperatura oxşayır.")
            else:
                add("temp_range", "ok", f"Xarici temperatur: «{ci.get('temp_col')}», gündəlik orta {_r0(lo)}…{_r0(hi)} °C.")
    else:
        add("temp_range", "warn", "Xarici temperatur tapılmadı → mövsüm rejimi (əkizlər yaxın tarixlərdən). Bu rejimdə nəticə temperaturlu hesabdan ±35 %-ə qədər fərqlənə bilər.")
    # 4. istifadə olunmayan rəqəmli bloklar
    rn, tn = ci.get("raw_num", 0), ci.get("table_num", 0)
    if rn > 0 and not ci.get("untangled"):
        ign = max(0, rn - tn) / rn
        if ign > LIM["ignored_share"]:
            add("ignored", "warn", f"Faylın rəqəmli xanalarının {ign:.0%}-i oxunan cədvəldən kənardadır — vərəqdə başqa bloklar ola bilər.")
    if ci.get("unused_numeric_cols", 0) > LIM["unused_cols"]:
        add("ignored_cols", "warn", f"Cədvəldə {ci['unused_numeric_cols']} sütun istifadə olunmayıb — vərəqin quruluşu tanınmamış ola bilər (məs. tarixlər sütunlarda).")
    if ci.get("untangled"):
        add("ignored", "info", "Vərəqin sağındakı tarix başlıqlı bloklar (saatlıq / gündəlik) cədvələ birləşdirildi.")
    # 5. iş günləri və gündüz / gecə
    ws = float(df.groupby("dkey")["work"].first().mean()) if len(df) else 0.0
    if not (LIM["work_lo"] <= ws <= LIM["work_hi"]):
        add("workdays", "warn", f"Günlərin {ws:.0%}-i iş günü sayılıb — adi ofis üçün qeyri-adidir.")
    wk = df[df["work"]]
    day = wk.loc[wk["whour"], "kwh"].mean() if len(wk) else np.nan
    night = wk.loc[wk["h"].isin([0, 1, 2, 3, 4]), "kwh"].mean() if len(wk) else np.nan
    if np.isfinite(day) and np.isfinite(night) and night > 0 and day / night < LIM["day_night"]:
        add("day_night", "warn", f"İş saatlarında enerji gecədən çox deyil ({_f(day)} / {_f(night)}). Enerji sütunu və ya iş saatları səhv ola bilər.")
    # 6. norma və nəticə
    g14 = g14 if g14 is not None else df.attrs.get("g14")
    if g14:
        cv, nb = g14.get("cvH", g14.get("cv_h", 0)), g14.get("nmbeH", g14.get("nmbe_h", 0))
        if cv > LIM["cv_hour"] or abs(nb) > LIM["nmbe"]:
            add("g14", "warn", f"Norma binanı zəif izah edir: CV(RMSE) {cv:.0%}, NMBE {nb:+.1%} (ASHRAE G14: ≤30 %, ±10 %).")
        else:
            add("g14", "ok", f"Norma ASHRAE G14 həddindədir: CV(RMSE) {cv:.1%}, NMBE {nb:+.1%}.")
    tot = float(df["kwh"].sum()); w = float(sum(f["kwh"] for f in findings))
    sh = w / tot if tot > 0 else 0.0
    if sh > LIM["waste_hi"]:
        add("waste_share", "warn", f"İsraf istehlakın {sh:.0%}-i — çox böyükdür, sütunları yoxlayın.")
    elif sh < LIM["waste_lo"]:
        add("waste_share", "info", f"İsraf demək olar yoxdur ({sh:.2%}). Bu nadirdir — sütun xəritəsinə bir baxın.")
    mapw = [x for x in out if x[0] in ("kwh_name", "temp_range", "ignored_cols", "kwh_other_named", "units", "day_night") and x[1] == "warn" or x[0] == "waste_share"]
    if len(mapw) >= 2:
        out.insert(0, ("mapping", "err", f"{len(mapw)} ayrı yoxlama sütun seçimini şübhəli göstərir — sütun xəritəsi çox güman səhvdir. Nəticəyə etibar etməzdən əvvəl Data səhifəsində sütunları yoxlayın."))
    lv = "err" if any(x[1] == "err" for x in out) else "warn" if any(x[1] == "warn" for x in out) else "ok"
    return dict(level=lv, checks=out)

