# Dəyişikliklər (30 noyabr → 6 dekabr 2026)

## 2026-12-07 — Optimallaşdırma simulyatoru
- Yeni səhifə: Optimallaşdırma (Simulyator · Metodika · Təkrarlanmanın qarşısı) — mentorun 2-ci mərhələ tapşırığı.
- A çiller nasosları VFD, B AHU VFD + CO₂ DCV, C işıq sensorları, D Vatora paneli; saat-saat iki rejim, kVt·saat, AZN, CO₂, aralıq.
- engine/js/optimize.js = engine/python/optimize.py; tests/optimize/parity.py (paritet OK). Sənəd: docs/OPTIMIZATION.md.

## 6 dekabr 2026 — Etibarlılıq, İş tapşırığı, Vatora Düyünü

- **Etibarlılıq** (`engine/js/reliability.js`): siqnal/σ, nisbi böyüklük, gün sayı, təmizləmədə sabitlik, əkiz dəstəyi, həcm → 10 bal; ekstrapolyasiya + qeyri-sabitlik + qısa/kiçik → aşağı. Silva və sintetikdə: 30 real tapıntıdan 29 yüksək, 1 orta; 3 yalançıdan 2 aşağı, 1 yüksək. Qəbz kartlarında və Kumbarada.
- **İş tapşırığı** (`dashboard/src/workorder.js`): qəbz kartında və Kumbarada düymə; çap olunur.
- **Vatora Düyünü** (`device/`, `docs/VATORA_DUYUNU.md`): ESP32 proşivkası, cihazda işləyən qaydalar (histerezis, ağ siyahı, əlaqə itəndə) + kompüter testi. Aparatda yoxlanmayıb.
- Kumbara: "Söndür" (pauza) düyməsi; oynadanda səhifə yerində qalır. Simulyasiya səhifəsi dashboarddan çıxarıldı.

## 6 dekabr 2026 — Silva, Kumbara

- **Silva** (`tests/silva/`, `docs/SILVA.md`): hakaton səviyyəli çətin sınaq faylı + cavab açarı + jüri qaydası ilə bal + bütün dashboard səhifələrinin avtomatik yoxlaması. Əvvəl 9/11, indi 11/11 israf, hamısı ±30% daxilində; yalançı 6 → 2.
- Qayda düzəlişləri (JS = Python): isti dalğası/şaxtada ekstrapolyasiya (0,5…2 × baza); il boyu təkrarlanan israfın içindən kəskin epizod ayrılır (bayram); "bütün gün" tapıntısı. 2025 və sintetik nəticə dəyişmədi; TEST v4 → 118 935,72 (25 sətir).
- **Kumbara** (`engine/js/ledger.js`, İsraf necə tapıldı → "Kumbara: gün-gün"): hər qəbzin hər günü ④–⑭ addımlarla; günün qəpiyi = Σ(faktiki − norma); cəm qəbzə bərabərdir (test: 54 tapıntı, fərq < 10⁻⁶ kVt·saat).
- İcmal: "Saat × gün xəritəsi" → "İsraf təqvimi". Simulyasiya: həftəlik qrafik, israf sahəsi, sürgü düzəldildi.

## 6 dekabr 2026 — Simulyasiya

- `engine/js/simulate.js`: öyrən → iki ssenarili proqnoz ("həll olunsa / olunmasa") → canlı CUSUM xəbərdarlığı. Əsas qaydanın eyni hədləri və qəbul testləri; bir problem — bir mesaj; öyrənilməmiş şəraitdə xəbərdarlıq yoxdur; proqnoz dövründə model ~30 gündən bir yenidən öyrənir.
- `engine_core.js`: `cfg.trainEnd` — qayda yalnız o tarixdən əvvəli öyrənir; verilməsə nəticə dəyişmir.
- Dashboard → Simulyasiya səhifəsi (`dashboard/src/sim_page.js`, `build/patch_sim.py`): bölgü sürgüsü, üç açarlı qrafik, "Canlı oynat", xəbərdarlıq lenti, real problemlərlə tutuşdurma.
- Testlər: `tests/sim/test_sim.js` (sızma testi, reqressiya, sintetik həqiqət 5/5, yalançı 0). Ətraflı: `docs/SIMULATION.md`.
- Diaqnoz: mənbəli nasazlıq bazası (`dashboard/src/fault_db.js`, `docs/FAULT_DB.md`); Zonalar → Qaydalar statuslarla.

## Əvvəlki dəyişikliklər

- **Diaqnoz səhifəsi** (`dashboard/src/diag_page.js`): 5 sistem səviyyəsi üzrə 16 nasazlıqlıq kitabxana (cədvəl, keçid, setback, çiller, qazan, nasoslar, AHU, işıq, rozetka, server, split); hər qəbzin imzası (günün hissəsi, temperatur zonası və həssaslığı, kVt ölçüsü, profil forması, başlanğıc, müddət) → ən ehtimallı 3 səbəb faizlə; eyni nasazlıq + oxşar kVt → bir kök səbəb; NIST iyerarxiyası (Schein & Bushby 2006): yuxarı səviyyəli səbəb eyni vaxtdakı aşağı səviyyəli qəbzi "əlamət" kimi altına alır, kVt·saat bir dəfə sayılır; uyğunsuz imza → "naməlum anomaliya" + operator qeydi (yadda qalır). 2025: 7 qəbz → 6 kök səbəb (W-04 + W-05 = isitmə-soyutma toqquşması, 22 381 kVt·saat). TEST v4: 22 qəbz → 11 kök səbəb. Diaqnoz fərziyyədir, israf rəqəmi dəyişmir.

- **Vahid sıçrayışı artıq düzəldilir:** günlük cəm ~1000 dəfə fərqlidirsə (Vt·saat / MVt·saat qarışması) o gün kVt·saata çevrilir, başqa böyük sıçrayışda gün çıxarılır. Əvvəl yalnız hesabat verilirdi və bir Vt·saat günü israfı 2,5 milyon kVt·saata qaldırırdı.
- `tests/juri/`: təşkilatçıların TEST v4 quruluşunda 9 növ sayğac xətası olan sınaq faylı yaradan skript və cavab açarı (fayl özü public repoya qoyulmayıb). Vatora 9/9 növü tapır; israf 122 808 kVt·saat (xətasız orijinal 123 287).

- **Sıçrayış = sayğac xətası yalnız qonşu saatlar normal olanda** (≤1,5 × norma). TEST v4-də bütün günü 3 dəfə yüksək olan həftəsonları (8–9 fevral, 15–16 və 22–23 mart, 17–18 may, 22 noyabr və s.) əvvəl 32 "sıçrayış" saatı kimi silinirdi — bunlar real israfdır. TEST v4: 120 107,69 → 123 287,23 kWh. Köhnə faylların nəticəsi dəyişmədi; xətalı test faylında 3 əsl sıçrayış yenə tapılır.
- Təmizləmə səhifəsində "Sınaq" düyməsi: cari dataya 25 süni sayğac xətası əlavə edir (fayla toxunmur).

- **Özünü yoxlama** (`engine/js/selfcheck.js`, `engine/python/selfcheck.py`, eyni qaydalar): data saatlıqdırmı, enerji sütunu adla seçilibmi və enerjiyə oxşayırmı (CO₂/qaz deyil), daha böyük enerji sütunu qalıbmı, vahid (Vt·saat/MVt·saat), temperatur daxili temperatura oxşayırmı, istifadə olunmayan sütun/blok, iş günü payı, iş saatı > gecə, ASHRAE G14, israf payı. ≥2 sütun şübhəsi → qırmızı "etibar etməyin". Dashboardda səhifənin başında zolaq, Data → Sütunlar-da tam siyahı.
- **Oxuyucu:** Vt·saat / MVt·saat avtomatik kVt·saata çevrilir; bir neçə enerji sütunu varsa ümumi sayğac (ən böyüyü) seçilir; HVAC/işıq/ventilyasiya rejimi iş saatı bayrağı sayılmır; 1990–2100 xaricindəki "tarixlər" (rəqəmli başlıq) atılır.
- **Düşmən test paketi** (`tests/`): 22 çətin quruluşlu fayl, Python + JS. Nəticə: səssiz səhv 0; köhnə faylların nəticəsi dəyişmədi.
- **Hakaton günü yoxlama siyahısı:** `docs/HAKATON_YOXLAMA.md`.

- **Qarışıq format (TEST v4 faylı).** Solda adi cədvəl, sağda "tarix başlıqları sütunlar üzrə" bloklar (xarici temperatur, iş saatı, günəş radiasiyası, ventilyasiya — saatlıq; iş günü, həftə günü, qaz — gündəlik) artıq tanınır və tarix+saat üzrə əsas cədvələ birləşdirilir (`Detect.untangle`, `vatora_io.untangle`).
- **Səhv sütun seçiminin qarşısı:** daxili temperatur xarici temperatur kimi, CO₂ / qaz / su / radiasiya enerji və ya adam sayı kimi götürülmür; bir neçə temperatur olanda xarici seçilir.
- **Sıçrayış təmizləməsi:** yalnız ≤2 ardıcıl saatlıq sıçrayış sayğac xətası sayılır; uzun artım real hadisədir və qaydaya verilir (əvvəl TEST v4-də gecə israfının 233 saatı səhvən silinirdi). Köhnə faylların nəticəsi dəyişmədi.
- TEST v4 nəticəsi (Python = JS): 123 287,23 kWh, 22 dövr (sıçrayış qaydası dəqiqləşdirildikdən sonra).

- **Mühərrik dəyişdi.** Reqressiya modeli əvəzinə "eyni şərait → eyni enerji" qaydası: əkiz saatlar, median norma, σ, CUSUM, 5 dövr özünü təmizləmə, qəbul şərtləri. Python və JS sentə qədər eyni nəticə verir (2025: 95 164,36 kWh, 7 dövr).
- **Sütun adından asılı olmayan oxuyucu.** Sütunlar ada görə (az/en/ru/tr), tapılmasa məzmuna görə tanınır; iş günləri, iş saatları, temperatur və doluluq yoxdursa datanın öz davranışından çıxarılır; 15 dəqiqəlik data, kumulyativ sayğac, 1–24 saatlar, Excel seriya tarixləri.
- **Sayğac təmizləməsi (GEPIII dərsi).** Mənfi, sıfır, donmuş (≥6 saat), tək saatlıq sıçrayış (≥3×), səhv temperatur/doluluq, vahid atlaması.
- **"Təmizləmə" səhifəsi:** sayğac yoxlaması, "təmizləməsiz nə olardı" müqayisəsi, qaydanın özünü təmizləməsi, ASHRAE G14.
- **"İsraf necə tapıldı" səhifəsi:** mərkəzdə ümumi israf (dövr qövsləri ilə), ətrafında 16 addım; hər addımda sadə izah kartı və hər dövr üçün açılan izah.
- **Yüklənən fayl yadda qalır** (IndexedDB): səhifə yenilənəndə nəticə demo dataya qayıtmır.
- Sürüşdürmə zolaqları dartılır; vizual cilalama (enerji şəbəkəsi fonu, şarj zolağı, sxem simvolları).
- Proqnoz (walk-forward, yalnız keçmiş datadan) Python-da: `engine/python/forecast.py`.
