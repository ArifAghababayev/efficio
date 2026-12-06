# "Silva" — bütün limitləri zorlayan sınaq faylı

`tests/silva/make_silva.py` təşkilatçıların quruluşunda (pasport sətirləri, eyni sütunlar) fiziki modeldən bina yaradır. Model heç bir detektordan asılı deyil. Binaya 11 israf, 11 sayğac xətası, 5 tələ və 9 format tələsi gizlədilir. Cavab açarı ayrıca fayllardadır (`silva_heqiqet.csv`, `silva_acar.json`).

```
python tests/silva/make_silva.py Dataset_2025_ENERGY_AI_HACKATHON_v2.xlsx Avadanliqlar_Uzre_Illik_Istehlak_2025_v2.xlsx OUT 7
python tests/silva/ui_audit.py dashboard/index.html OUT/Silva_2026.xlsx out.json   # bütün səhifələr, xəta axtarışı
python tests/silva/score.py findings.json OUT/silva_heqiqet.csv                    # texniki tapşırığın qaydası ilə bal
```

## Nə zorlanır

**İsraf (11).** Aşağıdakı hallar gizlədilib:
- temperaturla yavaş artan çiller (başlanğıcı bulanıq);
- yalnız 12–20 °C-də işləyən toqquşma;
- eyni dövrdə müstəqil ikinci israf;
- faylın əvvəlində və sonunda israf;
- 3 günlük qısa israf;
- il boyu davam edən həftəsonu israfı;
- Novruz həftəsində binanın iş günü kimi işləməsi;
- 24 saat davam edən ("bütün gün") israf;
- mövsüm keçidində AHU.

**Tələlər (israf yoxdur).** Vatora bunlarda israf tapmamalıdır:
- isti dalğası (+6 °C);
- şaxta (−8 °C);
- uzaqdan iş həftəsi;
- körpü gün;
- il boyu yavaş artan IT yükü.

**Sayğac xətaları.** Mənfi, sıfır və donmuş göstəricilər, tək saatlıq sıçrayış, Vt·saat ilə yazılmış gün, itmiş gün, təkrar saatlar, temperatur kəsintisi və donması, adam sayı xətası.

**Format.** Fayl 2026-cı ilə aiddir. Tarix həm mətn, həm Excel tarixi kimi yazılıb. Saat "8:00", "08:00" və vaxt obyekti kimi gəlir. Bəzi rəqəmlər vergüllü mətndir. Qeyd sütununda yazılar var, data arasında boş sətir, sonda "CƏMİ" sətri var.

## Nəticə (seed 7)

| | Əvvəl | Düzəlişdən sonra |
|---|---|---|
| Tapılan israf (11-dən) | 9 | **11** |
| ±30% daxilində | 8 | **11** |
| Yalançı sətir | 6 (8 348 kVt·saat) | 2 (842 kVt·saat) |
| Dashboard: 69 görünüş — brauzer xətası / NaN | 0 / 0 | 0 / 0 |
| Python = JS (brauzer oxuyucusu ilə) | ✓ | ✓ (100 397,91) |

Bütün sayğac xətaları tapıldı və düzəldildi. Format tələlərinin hamısı düzgün oxundu.

## Silva-nın tapdığı 3 zəiflik və düzəlişləri (`engine_core.js` = `core_rule.py`)

1. **İsti dalğasında norma aşağı düşürdü.** Ən isti saatların əkizi olmur, pəncərə genişlənir və Theil–Sen meyli düzgün dəyəri hesablayırdı. Lakin "0,5…1,5 × baza" yoxlaması bu dəyəri rədd edib soyuq əkizlərin medianına qayıdırdı. Nəticədə isti dalğası israf sayılırdı (çiller +65 %, üç yalançı sətir). İndi hədəf temperatur bütün əkizlərdən kənardadırsa, meyl dəyəri 0,5…2 × bazaya sıxılır. Çiller −2 %-ə düzəldi.
2. **Bayram həftəsi il boyu təkrarlanan israfın içində itirdi.** İndi təkrarlanan tapıntının içində günlük artığı səviyyənin 3 mislindən və 4σ-dan böyük olan, ən az 2 günlük epizod ayrıca tapıntıya çıxarılır. Silva-da Novruz −2 % dəqiqliklə tapıldı. TEST v4-də 7 belə həftəsonu ayrıldı. Bunlar əvvəl il boyu israfın içində idi, indi texniki tapşırığın qaydası ilə ayrıca sətir kimi sayılır.
3. **"Bütün gün" sətri yox idi.** İş saatları, gecə və ən az bir başqa iş saatından kənar hissə eyni günlərdə (±3 gün) oxşar güclə (0,5…2 ×) artırsa, onlar bir "bütün gün" tapıntısında birləşir.

2025 faylının nəticəsi dəyişmədi: 95 164,36, 7 dövr. Sintetik fayl da dəyişmədi: 35 270,09. TEST v4: 118 935,72 kVt·saat, 25 sətir (texniki tapşırığın limiti).

## Yeni forma (6 dekabr, axşam)

Silva indi təşkilatçıların iki faylının **eyni formasındadır**: şablonların özü kopyalanır (pasport, başlıq üslubu, sütun enləri, 2025 iş təqvimi, iş saatı sütunu), yalnız enerji, temperatur və adam sayı dəyişir; avadanlıq faylında 6 qrupun payı şablondakına yaxındır və cəmi saatlıq cəmə bərabərdir. Çətinlik yalnız məzmundadır (sayğac və format xətası yoxdur — onlar `tests/juri/` və tələ paketindədir).

| Seed 7 | Nəticə |
|---|---|
| Tapılan israf | 10 / 11 (10 sətir; "bütün gün" həftəsonu hissəsi ilə birlikdə +0%) |
| ±30% daxilində | 9 |
| Yalançı sətir | 0 |
| Tapılmayan | S1: temperaturla yavaş artan çiller (11 325 kVt·saat) — isti dalğası ilə üst-üstə düşür |
| ±30%-dən kənar | S5 erkən start +32% |
| Dashboard: 74 görünüş | 0 xəta |
