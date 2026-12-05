# Vatora — veb sayta köçürmə bələdçisi (Arif üçün)

Bu sənəd 30 noyabrdan sonra Vatora-da nə dəyişdiyini, israf tapma qaydasının kodda harada yaşadığını və onu veb sayta (Vite tətbiqinə) necə qoşmağı izah edir.

## 1. Qısa xülasə

30 noyabr versiyasında (repodakı kök `index.html`, sənin `localhost:5173` saytın da ondan qurulub) israfı **reqressiya modeli** tapırdı: binanın "enerji əkizi" temperatur, adam sayı və saatdan qurulan bir modeldi. O mühərrik demo datada 67 089, 2025 faylında isə 89 845 kVt·saat göstərirdi.

İndi mühərrik tamamilə dəyişib: **əsas qayda "eyni şərait → eyni enerji"**. Model öyrədilmir. Hər saat eyni şəraitdəki başqa saatlarla ("əkiz saatlar") müqayisə olunur. Nəticələr:

| Fayl | Saat | Ümumi istehlak | İsraf | Dövr |
|---|---|---|---|---|
| `dataset_2025.xlsx` (təşkilatçıların faylı, repoda yoxdur) | 8 760 | 1 199 913 kWh | **95 164,36 kWh** | 7 |
| `data/sintetik_test_bina.xlsx` | 8 760 | 917 272 kWh | 35 270,09 kWh | 8 |
| `data/sintetik_xetali.xlsx` (qəsdən sayğac xətaları) | 8 730 | 909 448 kWh | 35 291,37 kWh | 8 |

Python (`engine/python/core_rule.py`) və JavaScript (`engine/js/engine_core.js`) sentə qədər eyni nəticəni verir. Sayta köçürəndən sonra yuxarıdakı rəqəmlər çıxmırsa, nəsə səhv köçürülüb.

## 2. Repoda nə haradadır

| Qovluq / fayl | Nədir |
|---|---|
| `index.html` (kök) | 30 noyabr versiyası — **dəyişdirilməyib**. "Həllər" (Solutions) səhifəsi yalnız buradadır. |
| `dashboard/index.html` | İndiki Vatora (claude.ai-dəki public versiya ilə eyni). Tək fayldır, internet lazım deyil. |
| `engine/js/io.js` | Excel/CSV oxuyucu (kitabxanasız; `DecompressionStream` + `DOMParser`, yəni brauzer lazımdır). |
| `engine/js/detect_robust.js` | Sütunları tanıyan modul (`Detect`). |
| `engine/js/engine_core.js` | İsraf tapan mühərrik (`Engine`) — **qaydanın özü**. |
| `engine/js/demo.html` | Ən sadə nümunə: 3 fayl qoşulur, fayl seçilir, nəticə çap olunur. Saytdan əvvəl bununla yoxla. |
| `engine/python/` | Eyni qaydanın Python versiyası, testlər və Monte-Carlo sınaqları. |
| `dashboard/src/` | Yeni səhifələr: `flow_page.js` ("İsraf necə tapıldı"), `clean_page.js` ("Təmizləmə"). |
| `dashboard/build/` | `build.sh`: 30 noyabr bazasından indiki dashboardu addım-addım yığan patch zənciri. |
| `data/` | Yalnız sintetik fayllar. Təşkilatçıların 2025 faylı public repoya qoyulmayıb. |
| `docs/Vatora_tam_izah.pdf` | Bütün metodun və hər qərarın əsasının tam izahı (22 səhifə). |

## 3. Sayta qoşmaq — 3 addım

**1) Faylları köçür.** `engine/js/io.js`, `detect_robust.js`, `engine_core.js`, `selfcheck.js` → saytın `src/engine/` qovluğuna.

**2) Modul et.** Fayllar adi skriptdir (`const IO = ...`, `const Detect = ...`, `const Engine = ...`). Vite-də hər faylın sonuna bir sətir əlavə et:

```js
// io.js sonuna
export { IO };
// detect_robust.js sonuna
export { Detect };
// engine_core.js sonuna
export { Engine };
// selfcheck.js sonuna
export { Check };
```

Fayllar bir-birini çağırmır, ona görə əlavə `import` lazım deyil.

**3) Çağır.** Saytda fayl yükləmə düyməsinin işləyicisi belə olmalıdır:

```js
import { IO } from "./engine/io.js";
import { Detect } from "./engine/detect_robust.js";
import { Engine } from "./engine/engine_core.js";

async function analyseFiles(files, cfg = { tariff: 0.125, cop: 3, boilerEff: 0.9 }) {
  const sheets = [];
  for (const f of files) sheets.push(...(await IO.readFile(f)));   // [{ name, rows: [[...], ...] }]
  const det = Detect.fromSheets(sheets);          // ən uzun vərəq = saatlıq data, qısa vərəq = avadanlıq
  if (!det.ts) throw new Error("Saatlıq data tapılmadı");
  const rows = Detect.build(det.ts, det.map);     // saatlıq sətirlər; rows.notes = nə dolduruldu
  if (rows.length < 48) throw new Error("Data çox qısadır");
  const R = Engine.analyze(rows, Detect.equipment(det.eq), cfg);
  const check = Check.run(R, rows.checkInfo, "az");   // { level: "ok"|"warn"|"err", checks: [{ k, lv, t }] } — saytda mütləq göstər
  return { R, det, rows, sheets, check };
}
```

İstifadəçi sütunları əl ilə dəyişmək istəsə: `det.map` obyektində rolun sütun nömrəsini dəyiş (`{ kwh: 3, temp: 5, ... }`) və `Detect.build(det.ts, map)` → `Engine.analyze(...)` yenidən çağır.

### Nəticə obyekti `R` — UI-nin istifadə etdiyi əsas sahələr

| Sahə | Mənası |
|---|---|
| `R.total`, `R.waste`, `R.avoid` | Ümumi istehlak, israf, 2-ci gündə tutulsaydı qarşısı alınan hissə (kWh) |
| `R.findings[]` | Dövrlər, israfa görə azalan sırada. Hər birində: `id` (W-01 / N-01), `part`, `type`, `start`, `end`, `recurring`, `excess`, `avoidable`, `pct`, `tMean`, `peak`, `twin`, `idx` (saat indeksləri), `trace` (16 addımın izi) |
| `R.rows[]` | Saatlıq sətirlər: `ts`, `day`, `h`, `kwh`, `temp`, `occ`, `part`, `cls`, `exp` (norma), `res` (faktiki − norma) |
| `R.days`, `R.months` | Gündəlik və aylıq cəmlər (qrafiklər üçün) |
| `R.cleaning` | Sayğac təmizləməsinin hesabatı (Təmizləmə səhifəsi) |
| `R.history`, `R.segLog`, `R.unitStats` | 5 təmizləmə dövrünün izi, CUSUM seqmentləri (axın xəritəsi) |
| `R.g14` | ASHRAE G14 göstəriciləri (CV(RMSE), NMBE — saatlıq və aylıq) |
| `R.twinDetail(i)` | İstənilən saatın əkizlərini qaytarır (sübut cədvəli) |
| `R.quality`, `R.period`, `R.src` | Keyfiyyət, dövr, sütunların necə tanındığı |

## 4. Qayda kodda harada yazılıb

16 addım `engine_core.js`-də (və eyni ardıcıllıqla `core_rule.py`-də):

| № | Addım | `engine_core.js` | Python |
|---|---|---|---|
| 1 | Faylı oxumaq, sütunları tanımaq | `detect_robust.js`: `fromSheets`, `guess`, `build` | `vatora_io.py`: `load_any`, `assign_roles` |
| 2 | Çatışmayanı doldurmaq (iş günü, iş saatı, temperatur/doluluq yoxdursa) | `inferWorkdays`, `inferWorkHours`, `otsu`, `interp` | `infer_workdays`, `infer_workhours`, `otsu` |
| 3 | Sayğac xətalarını təmizləmək | `cleanMeter`, `spikeCheck` | `clean_meter`, `spike_check` |
| 4 | Günü hissələrə bölmək | `PART_OF` | `conditions` |
| 5 | Hər saatın şəraiti (doluluq sinfi, `te` temperaturu) | `analyze` → sətir 254–258 | `conditions`, `mode_rule` |
| 6 | Əkiz saatlar (±0,75 °C, eyni doluluq, dolu binada eyni saat, ≥12) | `analyze` → `reference`, `twinQuantile` | `reference`, `_twin_quantile` |
| 7 | Norma = əkizlərin medianı (1-ci dövrdə 25% kvantil); lazım olsa Theil–Sen | `reference`, `theilSen` | `reference` |
| 8 | Fərq = faktiki − norma | `analyze` → `ex` | `detect` |
| 9 | Normal tərəddüd σ (sol tərəfdən) | `centerScale` | `clean_center_scale` (`vatora_detect.py`) |
| 10 | Dövrü tapmaq (CUSUM) | `cusum` | `cusum_segments` |
| 11 | Təmizləyib təkrarlamaq ×5 | `analyze` → `for (it < RULE.iterations)` | `detect` |
| 12 | Qəbul şərtləri (≥0,02 %, ≥8 %, ≥2σ) | `analyze` → `okShare`, `okRel`, `okSigma` | `detect` |
| 13 | Birləşdirmək, kənarları kəsmək | `analyze` → `merged`, `e.trim` | `detect` |
| 14 | kWh və qənaət | `analyze` → `findings` (`excess`, `avoidable`) | `detect` |
| 15 | Səbəbin barmaq izi | `analyze` → `type` (sətir 426–431) | `explain` |
| 16 | Sübut (ən pis gün ↔ normal əkiz gün) | `twinDetail`, `peak`, `twin` | `explain` |

Bütün rəqəmlər (hədlər) bir yerdədir: `engine_core.js`-in başındakı `RULE` obyekti (Python-da `core_rule.py` → `RULE`). **Onları testsiz dəyişmə** — hər dəyişiklikdən sonra yuxarıdakı 3 faylda nəticəni yoxla.

## 5. Dashboardda 30 noyabrdan sonra nə əlavə olunub

| Əlavə | Harada |
|---|---|
| Yeni mühərrik (əsas qayda) | `engine/js/engine_core.js` |
| Sütun adından asılı olmayan oxuyucu | `engine/js/detect_robust.js` |
| "İsraf necə tapıldı" — 16 addımlıq interaktiv xəritə, hər addımda hər dövr, sadə izah kartları | `dashboard/src/flow_page.js` |
| "Təmizləmə" səhifəsi — sayğac yoxlaması, özünü təmizləmə, ASHRAE G14 | `dashboard/src/clean_page.js` |
| Yüklənən fayl brauzerdə qalır (IndexedDB) — səhifə yenilənəndə demo dataya qayıtmır | `dashboard/build/patch_persist.py` |
| Sürüşdürmə zolaqları dartılır | `patch_slider.py` |
| Vizual: enerji şəbəkəsi fonu, israf nüvəsi dövr qövsləri ilə, şarj zolağı, sxem simvolları | `patch_polish.py`, `patch_electric.py` |

Sayta köçürərkən ən rahatı `dashboard/index.html`-i açıb bu səhifələrin HTML/CSS-ini öz komponentlərinə keçirməkdir. `build.sh` hansı dəyişikliyin hansı patch-də olduğunu göstərir.

**Diqqət:** "Həllər" (Solutions) səhifəsi, qrafikin kəsilməsi və zonaların hissəli yenilənməsi yalnız kökdəki 30 noyabr `index.html`-indədir. Saytında onlar artıq var, sadəcə yeni mühərrikin nəticələrini (`R.findings` sahələri yuxarıda) ora ötür.

## 6. Yoxlama siyahısı

1. `engine/js/demo.html`-i brauzerdə aç və `data/sintetik_test_bina.xlsx`-i seç → **35 270,09 kWh, 8 dövr** görməlisən.
2. Saytına qoşandan sonra eyni faylı yüklə → eyni rəqəm.
3. `data/sintetik_xetali.xlsx` → 35 291,37 kWh. Təmizləmə söndürülsə (`cfg.noClean = true`) 2 saxta dövr əlavə olunur — Təmizləmə səhifəsindəki müqayisə budur.
4. 2025 faylı ilə → 95 164,36 kWh, 7 dövr.
