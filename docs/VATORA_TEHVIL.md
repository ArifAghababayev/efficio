# VATORA — tam təhvil sənədi (Claude üçün davam faylı)

> **Bu faylı oxuyan Claude üçün:** Bu sənəd Hüseyn Amanatovun Claude ilə SOCAR hakatonu üçün apardığı uzun iş sessiyasının tam xülasəsidir. Sənin vəzifən işi qaldığı yerdən davam etdirməkdir. Komanda lideri sənə bu faylı yükləyib. Ona, işi Hüseynlə birlikdə qurmuş həmkar kimi kontekstdə olan biri kimi cavab ver. Hər şeyi yenidən soruşma, cavab bu sənəddədir. Kod GitHub-dadır: **github.com/huseynamanatov419-dot/vatora** (branch `main`). Repo əlçatan deyilsə, istifadəçidən ZIP istə.
>
> **Vaxt:** sənəd 7 dekabr 2026-da yazılıb. Hakaton **11 dekabr 2026**-dadır.

---

## 1. Hakaton və tapşırıq

**Tədbir:** SOCAR və Energetika Nazirliyinin **"Energy & AI Hackathon"**-u. Komandanın adı **Efficio**, məhsulun adı **Vatora**, şüarı "Building Energy Intelligence".

**Tapşırıq:** 12 mərtəbəli ofis binasının ("A binası") 2025-ci il üzrə saatlıq elektrik datası verilib. Binanın sahəsi 18 600 m², ştatda 1 600 işçi var, iş saatları 08:00–18:00-dır. Hər mərtəbədə 55 otaq var, mərtəbələr eyni sahədədir. Datadan enerji israfını tapmaq lazımdır.

**Rəsmi texniki tapşırıq dörd addımdan ibarətdir:**

| Addım | Qiymətləndirmə | Bal |
|---|---|---|
| 1. İsrafı tapın | Aşkarlama | 20 |
| 2. İnnovativ ideya | İnnovasiya 10, tətbiq 20 | 30 |
| 3. Prototip / PoC | Texniki işləklik | 20 |
| 4. Qənaəti hesablayın | Qənaət | 25 |
| Təqdimat | — | 5 |

**Təşkilatçıların əlavə açıqlamaları (3 dekabr):**
- Hakaton günü **gizli israflı yeni dataset** veriləcək. Bal etalon cavabla müqayisə əsasında veriləcək.
- Ümumi israf sayı əvvəlcədən deyilmir. Model bacardığı qədər israf tapmalıdır.
- Eyni dövrdə bir neçə müstəqil problem ola bilər və hər biri ayrıca sətirdə göstərilməlidir.
- İş saatları faylın "İş / qeyri-iş saatı" sütunundan götürülməlidir.
- Slayd hazırlanmalıdır: nə işlənib və üsul niyə işləyir.

**Təşkilatçı faylları:**
- `Dataset_2025_ENERGY_AI_HACKATHON_v2.xlsx` — saatlıq data. Sütunlar: Tarix, Saat, kVt·saat, Gün tipi, İş/qeyri-iş saatı, Xarici temperatur, Adam sayı, Qeyd. Başlıqda sahə və ştat yazılıb.
- `Avadanliqlar_Uzre_Illik_Istehlak_2025_v2.xlsx` — avadanlıq qrupları üzrə illik istehlak.

**Avadanlıq faylındakı illik istehlak (2025):**

| Qrup | kVt·saat | Pay |
|---|---|---|
| Çiller/VRF soyutma | 390 847 | 32,6% |
| AHU ventilyasiya + VAV | 261 898 | 21,8% |
| Qazanxana və nasoslar | 171 432 | 14,3% |
| Elektrik qızdırıcılar, rozetkalar | 149 672 | 12,5% |
| İşıqlandırma, liftlər, İT | 124 366 | 10,3% |
| Server otağı | 101 699 | 8,5% |

Binanın illik istehlakı təxminən 1,2 GVt·saatdır. Çiller və AHU birlikdə 54,4% təşkil edir.

**Tarif:** 12,5 qəpik/kVt·saat, ƏDV daxil (Tarif Şurası, 29.12.2024, qeyri-əhali "digər" qrupu). **CO₂ əmsalı:** 0,45 kq/kVt·saat.

---

## 2. Hüseyn və iş qaydaları (bunlara mütləq əməl et)

**Hüseyn haqqında:** Hüseyn Amanatov ASOIU-da elektrik və elektronika mühəndisliyi tələbəsidir və Efficio komandasının üzvüdür.

**Ünsiyyət qaydaları:**
- Cavablar **Azərbaycan dilində** olmalıdır.
- Mətn **axıcı nəsr** şəklində yazılmalıdır. Hüseyn bullet siyahılarını sevmir.
- Rəqəmlər **Parametr | Dəyər** cədvəlində verilməlidir.
- Tam dürüst ol. Bilinməyəni "fərziyyə" kimi yaz, rəqəm uydurma.
- Hüseyn bir ideya verəndə onu iddialı şəkildə genişləndir və onun düşünmədiyi şeylər əlavə et.
- İzah **sadə** olmalıdır, "riyaziyyat məsələsi həll edirik" üslubunda. Mürəkkəb düsturları addım-addım aç.
- Uşaq üslubunda vizuallar istəmir. Görünüş peşəkar olmalıdır, çünki AI və IT mühəndisləri qarşısında təqdim edəcək.
- Tədqiqat təklifləri Hüseyn təsdiqləyənə qədər "Qərar gözləyir" statusunda qalır.
- Komanda üzvü **Arif**-in GitHub-dakı düzəlişləri geri qaytarılmamalıdır.

**Jurnal:** Hər ideya və hər görülən iş jurnala yazılır. Jurnal nömrələnmiş elementlərdən və tarixli log sətirlərindən ibarətdir, hazırda №68-dədir. Jurnalın faylı repoda `docs/JURNAL.html`-dir.

**Hər mesajın sonunda iki link olmalıdır:**
- Vatora: https://claude.ai/artifact/CUP3LSDjHgfpw7D1JD7dtc
- Jurnal: https://claude.ai/artifact/CiXpLELa5k9ZdXz4bfSkK2

Bu iki artefakt Hüseynin hesabındadır. Başqa hesabdan onlara yalnız baxmaq olar: dashboard public-dir, jurnal isə yalnız sahibinə açıqdır. Yeni hesabda dashboardu yeniləmək lazım gələrsə, `dashboard/index.html`-dən yeni artefakt yaradılmalı və linki komandaya verilməlidir. Dashboard yenilənəndə həmişə public qalmalıdır.

**Git qaydaları:** commit-lər Azərbaycan dilində yazılır. Push üçün `git -c push.negotiate=true push origin main` istifadə olunur.

---

## 3. Əsas ideya: "eyni şərait → eyni enerji"

Vatora binanın özünü özü ilə müqayisə edir. Hər saat üçün ilin **əkiz saatları** tapılır. Əkiz saat eyni gün tipində, eyni saatda, yaxın xarici temperaturda və yaxın adam sayında olan saatdır. Əkizlərin **mediani** həmin saatın **normasıdır**. Saatın normadan artığı israf adayıdır.

**Robust σ:** normadan sapmaların yayılması paylanmanın sol tərəfindən, yəni modadan aşağı olan hissədən ölçülür. Bunun səbəbi israfın yalnız yuxarı sapma verməsidir.

**CUSUM detektoru:** kiçik, amma davamlı artıqları gün-gün toplayır. Parametrlər belədir:

| Parametr | Dəyər |
|---|---|
| k (yol verilən sapma) | ½ · 8% · median norma |
| h (siqnal həddi) | 3σ + k |
| Gündəlik qayda | S(bu gün) = max(0, S(dünən) + x − k); S > h olarsa siqnal verilir |
| Bağlanma | 3 ardıcıl normal gün (x ≤ 2k) |

**Özünü təmizləmə:** 5 iterasiya aparılır. Tapılmış israf günləri normadan çıxarılır və norma yenidən hesablanır.

**Qəbul testləri:**
- payı ≥ 0,02%;
- normadan ≥ 8%;
- ≥ 2σ.

Bundan sonra birləşdirmə və kəsmə (merge/trim) aparılır. Maksimum **25 sətir** saxlanılır.

**Günün hissələri:** iş saatları, səhər tezdən, axşam, gecə (23–04), qeyri-iş günü və "bütün gün".

**Sonradan əlavə olunan qaydalar:**
- **Ekstrapolyasiya sıxacı.** Hədəf temperatur bütün əkizlərin diapazonundan kənardadırsa, Theil–Sen meyli bazanın 0,5…2 qatı ilə məhdudlaşdırılır. Bu qayda isti dalğasında yalançı israfın qarşısını alır.
- **Burst split.** Təkrarlanan tapıntının içində kəskin sıçrayış günləri varsa, onlar ayrıca epizodik tapıntı kimi çıxarılır. Şərtlər: günlük artıq > max(3×səviyyə, səviyyə + 4σ), ən azı 2 gün, aralarında ≤ 3 gün. Novruz israfı belə tutulur.
- **"Bütün gün" birləşməsi.** İş saatı, gecə və digər qeyri-iş hissələri eyni tarixlərdə (±3 gün) və oxşar güclə (0,5…2×) üst-üstə düşürsə, bir "bütün gün" tapıntısına birləşdirilir. Məsələn, server kondisionerinin 24 saat işləməsi belə görünür. Bu tapıntı həmin tarixlərdəki həftəsonu tapıntılarını da özünə qatır.
- **cfg.trainEnd:** yalnız müəyyən tarixdən əvvəlki datadan öyrənmək üçündür (sızma olmasın deyə).

**Python və JS eyni nəticə verir:** Python `engine/python/core_rule.py`, JS isə `engine/js/engine_core.js`-dir. 2025 faylında nəticə sentinə qədər eynidir.

---

## 4. Əsas nəticələr

**İsraf aşkarlanması:**

| Fayl | Tapılan israf, kVt·saat | Sətir |
|---|---|---|
| 2025 (təşkilatçı) | 95 164,36 | 7 |
| Sintetik test | 35 270,09 | 8 |
| TEST v4 | 118 935,72 | 25 (limit) |
| Silva (təşkilatçı formasında) | 90 114,81 | 10 |

**Silva sınaq faylı.** Bu fayl Claude tərəfindən yaradılıb və bütün limitləri yoxlamaq üçündür (adı Skyfall filmindəki Silva-dandır). İçində 11 gizli israf, tələlər və format xətaları var. Yaradıcı skript `tests/silva/make_silva.py`, qiymətləndirici `tests/silva/score.py`-dir.
- Nəticə: 11 israfdan 10-u tapılıb, onlardan 9-u ±30% dəqiqlikdədir, yalançı tapıntı yoxdur.
- Zəif yer 1: yavaş-yavaş pisləşən çiller (S1) tapılmır, çünki isti dalğası ilə üst-üstə düşür.
- Zəif yer 2: S5 israfı +32% çıxır.

**2025-in 7 qəbzi:**
- W-01 soyutma səmərəliliyi, 23 176 kVt·saat;
- W-02 ventilyasiya, 22 087;
- N-03 qeyri-iş günü bina gecə rejiminə keçmir, 19 970;
- W-04 və W-05 isitmə ilə soyutma toqquşur, 12 962 və 9 420;
- daha iki kiçik qəbz.

**Etibarlılıq:** real tapıntıların 29-u yüksək, 1-i orta etibarlılıqdadır. Yalançı tapıntıların 2-si aşağı, 1-i yüksək çıxır.

**UI auditi:** bütün səhifələr, qəbzlər və dillər üzrə 75–129 görünüş yoxlanılıb, xəta yoxdur (`tests/silva/ui_audit.py`).

---

## 5. Dashboard (Vatora) — səhifələr

Dashboard tək HTML fayldır (`dashboard/index.html`) və oflayn işləyir: data kompüterdən çıxmır. Dillər az/en/ru-dur. İstifadəçi Data səhifəsində Excel faylını yükləyir, avadanlıq faylını da yükləmək olar.

Dashboard baza HTML-dən və patch-lardan yığılır: `bash dashboard/build/build.sh`. Patch-lar ardıcıllıqla belədir: patch_robust, clean, flow, slider, persist, polish, electric, flowintro, labels, selfcheck, diag, rules, wastecal, allday, bank, reliab, chat, **opt**. Mənbə kodları `dashboard/src/*.js`-dədir.

**Səhifələr:**
- **İcmal:** KPI-lar, "İsraf təqvimi" (hər qəbz üçün Gantt) və özünü yoxlama.
- **Axın (16 addım):** metodun addım-addım izahı.
  - Orada **"Gün-gün sübut"** alt bölməsi var. Əvvəlki adı "Kumbara" idi və Hüseynə xoş gəlmədiyi üçün dəyişdirildi; sikkəli banka vizualı isə saxlanıldı.
  - Hər qəbzin hər günü ④–⑭ addımları ilə göstərilir: günün payı, yığılan, Σ günlük paylar = qəbz.
  - Oynat / ⏸ Söndür düymələri var. Oynayanda səhifə aşağı sürüşmür, yalnız cədvəl qutusu sürüşür.
  - ⑨ və ⑩ yanındakı ⓘ sadə izah kartını açır: şərt, k = norma × 8% ÷ 2, h = 3σ + k, gündəlik qayda və qəbzin dəftəri.
- **İsraf qəbzləri:**
  - Hər qəbzdə etibarlılıq nişanı var: 10 balda 6 dəlil (z, nisbi böyüklük, gün sayı, sabitlik, əkiz dəstəyi, həcm). ≥7 yüksək, 4–6 orta, ≤3 aşağı sayılır.
  - **"İş tapşırığı"** düyməsi var. Qayda əsasında, LLM-siz, internetsiz işləyir. Göstərdikləri: kimə, harada/nə vaxt, sayğac nə göstərir, ən ehtimallı səbəb, kök səbəb, əvvəl nəyi yoxlamaq, nəyi ölçmək, həll, qənaət, bağlanma şərti. Çap etmək olar.
  - Açılan bölmələr: "Niyə bu səbəb?", "Hər səbəb hansı dəyərlərdən asılıdır" (şərt, çəki, ✓/✗), nasazlıq bazası və mənbələr, etibarlılıq, sayğacın görmədiyi nasazlıqlar.
- **Optimallaşdırma (YENİ, 7 dekabr):** Simulyator · Metodika · Təkrarlanmanın qarşısı. Bax §7.
- **Avadanlıq, Data, Ayarlar** (tarif, COP, CO₂).
- **Rus dili (7 dekabr):** yeni bölmələr X(en, az) ilə yazıldığı üçün RU-da ingiliscə görünürdü. `dashboard/build/patch_ru.py` + `dashboard/i18n/ru.json` (~700 cüt) RU rejimində ekrana düşən hər mətni lüğətlə tərcümə edir (MutationObserver). Bütün səhifələr yoxlanıb. Qalan ingiliscə: nasazlıq bazasının uzun sahələri (ind, proof, impact, lim — iş tapşırığının açılan bölmələrində). Faylın öz sütun adları (Azərbaycanca) data olduğu üçün tərcümə olunmur. Yeni mətn əlavə edəndə ru.json-a da əlavə et.
- **Zonalar (Xəritə · Növbətçi zona · Qaydalar) — ARXİVDƏ (7 dekabr, Hüseynin qərarı).** Menyudan `dashboard/build/patch_nozones.py` ilə çıxarılıb, kod saxlanılır. Hüseyn özü deməyincə dashboarda geri qaytarma.
- **Köməkçi chat:** oflayn, intent əsaslıdır. Qəbz ID-si, "niyə", etibarlılıq, "neçə", CUSUM və "ən böyük israf" suallarını tanıyır. NFC normallaşdırması tətbiq olunub, çünki əvvəl ö/ü hərfləri xarab olurdu.

**Nasazlıq bazası (`fault_db.js`):**
- 26 nasazlıq var: 16-sı sayğacda görünür, 10-u görünmür.
- 18 mənbədən istifadə olunub: PNNL, NIST, ASHRAE və s.
- Diaqnoz belə işləyir:
  - əlamət şərtləri çəkilərlə yoxlanılır;
  - bal = uyğun gələn çəki ÷ ümumi çəki;
  - ehtimal ∝ bal⁴, ən yaxşı 5 nasazlıq üzrə;
  - ən yaxşı bal < 0,55 olarsa, nəticə "bilinmir" olur.

**Çıxarılan bölmələr (Hüseynin qərarı ilə; geri qaytarma):**
- **Zonalar:** arxivdədir (7 dekabr). Geri qaytarmaq üçün `build.sh`-dən `patch_nozones`-u silmək kifayətdir, amma yalnız Hüseyn icazə verərsə.
- **Diaqnoz səhifəsi:** məzmunu iş tapşırığına köçürüldü.
- **Proqnoz/Simulyasiya səhifəsi:** 6 ay öyrənib 6 ay proqnoz verirdi. Hüseyn onu qarışıq və utandırıcı tapdı. Kodu saxlanılıb (`engine/js/simulate.js`, `docs/SIMULATION.md`), amma build-ə daxil deyil.

---

## 6. Vatora Düyünü (cihaz)

ESP32 proşivkasıdır və bunları ölçür:
- 3 cərəyan sıxacı;
- temperatur;
- PIR sensoru;
- rele.

Cihazda işləyən qaydalar:
- RMS cərəyandan kVt hesablanır;
- 15 dəqiqəlik histerezis;
- ağ siyahı;
- əlaqə kəsiləndə təhlükəsiz rejimə keçir;
- israf bayrağı qoyur.

Fayllar: `device/vatora_node/node_logic.h`, `vatora_node.ino`. Testi `g++ device/test/test_logic.cpp` ilə işə salınır, 9 yoxlamanın hamısı keçir. Sənəd: `docs/VATORA_DUYUNU.md`.

Hələ edilməyənlər:
- dashboard tərəfində `/node` qəbuledicisi;
- fiziki cihaz.

---

## 7. Mentorun rəyi və 2-ci mərhələ (7 dekabr) — ƏN SON İŞ

**Mentorun rəyi:**
- Hesabatı müsbət qiymətləndirdi: tarixlər, rəqəmlər və müqayisəli təhlil xoşuna gəldi.
- Növbəti mərhələ üçün istəyi: **israfın qarşısının alınması**, yəni təkrarlanmanı önləyən mexanizm.
- Optimallaşdırmada nəzərə alınmalı amillər: adam sayı, xarici temperatur və iş qrafiki.
- Diqqət çiller/VRF və AHU/VAV sistemlərinə yönəlməlidir (54,4%).
- Araşdırılacaq həllər:
  1. çiller nasoslarına VFD;
  2. AHU üçün VFD və ya CO₂ ilə DCV;
  3. işıqlandırmada hərəkət/mövcudluq sensorları;
  4. Energy Dashboard.
- BMS-in olub-olmadığı məlum deyil, ona görə simulyasiya əsaslı prototip istənir.
- Ən azı bir həll üzrə işlək simulyasiya hazırlanmalıdır. Nəticə kVt·saat və AZN ilə göstərilməli, fərziyyələr və metodika aydın olmalıdır.

**Görülən iş:** yeni **Optimallaşdırma** səhifəsi quruldu.
- Hesablama `engine/js/optimize.js`-dədir və `engine/python/optimize.py` ilə eyni nəticə verir. Paritet testi: `python3 tests/optimize/parity.py Dataset.xlsx Avadanliqlar.xlsx`.
- Sənəd: `docs/OPTIMIZATION.md`.
- Səhifənin hesablama məntiqi:
  - İlin hər saatı iki dəfə hesablanır: bugünkü rejim və tədbir tətbiq olunmuş rejim.
  - Hər sistemin saatlıq yükü modeldir. İllik cəmi avadanlıq faylına kalibrlənib, çünki saatlıq alt-sayğac yoxdur.
  - İstismar saatları adam sayından tapılır: iş günü orta adam sayı zirvənin ≥10%-i olan saatlar. Nəticə 08:00–19:59, ildə 2 880 saat çıxır.

**Model düsturları:**

| Tədbir | Bugünkü rejim | Optimallaşdırılmış rejim |
|---|---|---|
| A. Çiller nasosları → VFD | Sabit sürət. Güc = 15% × çiller qrupu ÷ çillerin iş saatları (20,4 kVt) | P × max(0,5; PLR)² ÷ 0,97; PLR = (T − 10) ÷ (31,9 − 10) |
| B. AHU → VFD + DCV | VAV, damperlə, VFD-siz (EnergyPlus əyrisi: 0,371 + 0,973s − 0,342s²) | ASHRAE 90.1 App. G VSD əyrisi: 0,0013 + 0,147s + 0,9506s² − 0,0998s³; s = max(0,30; PLR soyutma; PLR isitmə; təmiz hava ÷ təchizat). Təmiz hava = 2,5 L/s·nəfər + 0,3 L/s·m² (ASHRAE 62.1). DCV-nin soyutma qənaəti = 1,2·1,006·ΔV·(T − 24) ÷ COP 3 (yalnız hiss olunan istilik) |
| C. İşıq → sensor | İstismar saatlarında tam yanır, qalan vaxt 15% | 0,15 + 0,85·(1 − (1 − p)^k), p = adam ÷ ştat, k = 1600 ÷ 660 otaq |
| D. Vatora paneli | Ölçülən israf (simulyasiya deyil) | Qəbz → iş tapşırığı → siqnal |

**2025 nəticəsi:**

| Tədbir | Bu gün, kVt·saat | Optimallaşdırılmış, kVt·saat | Qənaət, kVt·saat | Sistemin %-i | AZN/il | Aralıq, kVt·saat |
|---|---|---|---|---|---|---|
| A | 58 627 | 29 163 | 29 464 | 50% | 3 683 | 17 710–52 269 |
| B | 261 898 | 151 909 | 109 989 | 42% | 13 749 | 107 908–137 550 |
| C | 74 619 | 66 985 | 7 634 | 10% | 954 | 5 090–10 179 |
| D | — | — | 95 164 | binanın 7,9%-i | 11 896 | — |
| **Cəmi** | | | **242 253** | **binanın 20,2%-i** | **30 282** | CO₂ 109 t/il |

**Nəticələrin şərhi:**
- **D və A–C üst-üstə düşmür.** D normadan yuxarı olan artığa aiddir, A–C isə normal yükə.
- **İşıq qənaəti ədəbiyyatdan azdır.** LBNL meta-analizində orta qənaət 24%-dir, burada 10% çıxır. Səbəb binada zirvə saatlarında işçilərin təxminən 78%-nin içəridə olmasıdır.
- **B aşağı sərhəddir.** Rütubət hesablamaya daxil edilməyib.

**Mənbələr:**
- LBNL: nasoslar çiller sisteminin gücünün 18%-i; ACEEE: 25%-ə qədər.
- ASHRAE 90.1 Appendix G, Cədvəl G3.1.3.15.
- EnergyPlus Fan:VariableVolume (damper əyrisi).
- ASHRAE 62.1 (ofis üçün təmiz hava normaları).
- Williams və b. 2012, LBNL meta-analizi (işıq sensorları).
- Tarif Şurası, 29.12.2024.

**Səhifədə olanlar:**
- 4 tədbir kartı: hər birində açma-bağlama düyməsi və fərziyyə sürgüləri (nasos payı, minimal sürət, minimal hava sərfi, ventilyatorun bugünkü tipi CAV və ya damper, işığın payı, həmişə yanan hissə).
- "Bir gün, saat-saat" qrafiki: indiki ↔ optimal rejim, sistem üzrə kVt və onu idarə edən amil.
- Aylar üzrə qənaət qrafiki və illik cədvəl.
- Metodika hissəsində düsturlar və Parametr | Dəyər | Mənbə cədvəlləri.
- "Təkrarlanmanın qarşısı" hissəsi:
  - 6 addımlıq dövrə: ölç → müqayisə et → siqnal → iş tapşırığı → avtomatlaşdır → təsdiqlə. Ideya budur ki, VFD "əl" rejimində 100%-də qalarsa, qənaət itir və Vatora qəbz açır.
  - Matris: hər sistem üzrə adam sayı × xarici temperatur × iş qrafiki qaydaları.
  - 2025-in 7 qəbzinin hər biri üçün təkrarını hansı tədbirin dayandırdığı.

---

## 8. Qalan işlər (prioritet sırası ilə)

1. **Slaydlar (7 ədəd) — ən təcilisi, hələ başlanmayıb.** Rəsmi struktura uyğun olmalıdır: problem → metod (eyni şərait → eyni enerji, CUSUM) → tapılan israflar (2025: 95 164 kVt·saat) → innovasiya (iş tapşırığı, etibarlılıq, Vatora Düyünü, təkrarlanmanın qarşısı) → prototip (dashboard demosu) → qənaət (242 253 kVt·saat = 30 282 AZN/il) → komanda/yekun.
2. **Mentora qısa yazılı hesabat** (§7-nin nəticələri). İstəyə görə hazırlanır.
3. **Xərc və geri ödəmə müddəti.** Hər tədbir üçün təchizatçı qiyməti lazımdır, AZN qənaəti hazırdır.
4. **Yeni faylla tam məşq.** Hakaton günü yeni fayl veriləcək, ona görə hamısı bir dəfə sınaqdan keçirilməlidir.
5. **"A binası" adının səhvi:** başqa fayl yükləyəndə köhnə bina adı qalır.
6. **Qərar gözləyənlər:**
   - №58 "Növbəti ölçmə": AI ən ucuz ayırıcı sensoru təklif etsin.
   - HVAC payı sürgüsünün qeydi (68,7%).
   - 0,5 əmsalının mənbəyi.
   - Komandanın Excel nasazlıq kitabxanasına düzəlişlər.
7. **Qurulmayanlar:**
   - Vatora Düyünü üçün `/node` qəbuledicisi;
   - etibarlılıq, gün-gün sübut və diaqnoz üçün Python versiyası;
   - Silva S1 (yavaş-yavaş pisləşən çiller) zəifliyi.

---

## 9. Repo xəritəsi və əmrlər

```
engine/js/engine_core.js     əsas qayda (brauzer)
engine/python/core_rule.py   əsas qayda (Python, eyni nəticə)
engine/js/ledger.js          gün-gün sübut (Σ günlük paylar = qəbz)
engine/js/reliability.js     etibarlılıq (10 bal)
engine/js/optimize.js        optimallaşdırma simulyatoru (YENİ)
engine/python/optimize.py    onun Python versiyası
engine/js/simulate.js        köhnə proqnoz (build-də yoxdur)
dashboard/src/*.js           səhifələr (bank_page, workorder, fault_db, rules_page, opt_page ...)
dashboard/build/build.sh     yığma → dashboard/index.html
tests/silva/                 Silva yaradıcısı, qiymətləndirici, UI auditi
tests/optimize/parity.py     Python = JS testi
device/                      Vatora Düyünü
docs/                        OPTIMIZATION, SILVA, VATORA_DUYUNU, FAULT_DB, SIMULATION, JURNAL.html
```

Əmrlər:

```
bash dashboard/build/build.sh
python3 tests/silva/ui_audit.py $PWD/dashboard/index.html FAYL.xlsx /tmp/out.json
python3 tests/optimize/parity.py Dataset.xlsx Avadanliqlar.xlsx
python3 engine/python/optimize.py Dataset.xlsx Avadanliqlar.xlsx
node tests/ledger/test_ledger.js
```

---

## 10. Söhbəti necə davam etdirmək

Yeni Claude ilk cavabında qısaca belə deməlidir: "Kontekstdəyəm. Son iş mentorun 2-ci mərhələsi üçün Optimallaşdırma simulyatoru idi. Növbəti ən təcili iş 7 slayddır." Sonra komanda liderinin sualına keçməlidir.

Komanda lideri dashboardu başa düşmək istəsə, onu bu sıra ilə gəzdir:
1. İcmal;
2. Axın → Gün-gün sübut;
3. İsraf qəbzləri → İş tapşırığı;
4. Optimallaşdırma.

Hər addımda nəyin göstərildiyini sadə dillə izah et.

---

## 11. Sənəd yazıldıqdan sonra (7 dekabr, axşam) verilən suallar və cavablar

### 11.1 "İsrafın hansı avadanlıqdan gəldiyini haradan bilirsən?"

Dəqiq bilmirik. Binada bir əsas sayğac var və o, yalnız binanın ümumi istehlakını ölçür. Vatora israfın mənbəyini birbaşa ölçmür, izlərdən çıxarır. İstifadə olunan izlər bunlardır:

- **Günün hissəsi:** gecə, iş saatı və ya həftəsonu.
- **Temperaturla əlaqə:**
  - artıq istidə böyüyürsə, səbəb çillerdir;
  - soyuqda böyüyürsə, qızdırıcılar və ya qazanxana nasoslarıdır;
  - temperaturdan asılı deyilsə, işıq, ventilyator və ya serverdir.
- **Artığın gücü:** avadanlıq faylındakı illik payların saatlara bölünməsi ilə müqayisə olunur.
- **Forma:**
  - 24 saat düz artıq server kondisionerinə işarədir;
  - hər həftəsonu təkrarlanan artıq BMS qrafikinin səhv qurulduğunu göstərir;
  - tədricən böyüyən artıq avadanlığın köhnəldiyini göstərir.

Bu izlər nasazlıq bazasındakı 26 nasazlığın şərtləri ilə tutuşdurulur və hər nasazlıq üçün bal və ehtimal hesablanır. Ən yaxşı bal 0,55-dən aşağıdırsa, cavab "bilinmir" olur.

Jüriyə belə demək lazımdır: "Sayğac israfın nə vaxt olduğunu və nə qədər olduğunu deyir. İzlər onun kimə aid olduğunu göstərir. Sıxac ampermetri ilə ölçmə isə bunu təsdiqləyir." Bu təsdiq iş tapşırığındakı "Təsdiq üçün ölçün" sətridir. Vatora Düyünü də elə bu ölçməni avtomatlaşdırmaq üçündür.

Təklif (hələ qurulmayıb): iş tapşırığına "Diaqnoz ehtimaldır, təsdiq ölçmə ilə olur" sətrini əlavə etmək.

### 11.2 "İcmalda itki 12 min AZN-dir, Optimallaşdırmada isə niyə 3 qatıdır?"

Bu iki rəqəm bir-birinə zidd deyil, çünki fərqli şeyləri ölçür.

| Hissə | Nə ölçür | AZN/il |
|---|---|---|
| D — israfın dayandırılması | Artıq işləmə; ölçülüb, faktdır | 11 896 |
| A–C — modernləşdirmə | Normal işin daha səmərəli edilməsi; simulyasiya, aralığı var | 18 386 |
| Cəmi | | 30 282 (≈ 2,5 qat) |

A–C-nin 13 749 AZN-i AHU ventilyatorlarına qoyulan VFD-dən gəlir. Bunun səbəbi AHU qrupunun özünün böyük olmasıdır: ildə 261 898 kVt·saat. Bugünkü vəziyyətdə ventilyator damperlə boğulur və yarım hava sərfində də gücün təxminən 70%-ni çəkir. VFD ilə eyni hava sərfi təxminən 30% güc tələb edir.

Slayd üçün cümlə: "12 min AZN artıq yandırılan puldur. 18 min AZN isə modernləşdirmə potensialıdır."

### 11.3 Komandanın "Idea_1.pdf" ideyası — xərc və qənaət

**İdeyanın məzmunu:** serverxanada Lokal Edge Server qurulur. Otaqlara, dəhlizlərə və reception-a kombinə tavan sensorları qoyulur (mmWave + CO₂ + T + rütubət + Lux). Hündür zallarda ToF qapı sayğacı və 1,5 m hündürlükdə divar sensoru olur. Sanitar qovşaqlarda və mətbəxdə PIR + rütubət sensoru, binanın fasadında isə xarici hava sensoru yerləşdirilir.

Şitlərə CT + NILM qoyulur: gizli qızdırıcını cos φ ≈ 1 əlamətindən tanıyır. DIN-reykaya kontaktorlar quraşdırılır. AHU-ya rekuperator, bypass və VFD əlavə olunur, kanallara VAV damper qoyulur. BACnet/Modbus gateway, Energy Dashboard və saat 19:00-da gün sonu hesabatı da layihəyə daxildir.

İdarəetmə ssenarisi belədir:
- Boş zonada 15 dəqiqəlik geri sayım başlayır, sonra yük avtomatik kəsilir.
- Adam qayıdanda sistem 1 saniyəyə bərpa olunur.
- Temperatur nöqtələri: qışda 21–22 °C, yayda 23–24 °C; boş otaqda 19–20 °C (setback).
- İdeyanın öz iddiası: qənaət 15–30%.

**Təxmini xərc.** Bunlar təchizatçı təklifi deyil, bazar səviyyəsinə görə kobud təxminlərdir. Hesab ~760 zona üzrə aparılıb (12 × 55 otaq, üstəgəl dəhliz və zallar).

| Hissə | Cəmi, AZN | 1 otaq, AZN | 1 mərtəbə, AZN |
|---|---|---|---|
| Sensorlar (~760 ədəd) | 190 000 – 390 000 | 290 – 590 | 15 800 – 32 500 |
| NILM + kontaktorlar | 50 000 – 100 000 | 75 – 150 | 4 200 – 8 300 |
| Mərkəzi avadanlıq (AHU VFD 15–25k, nasos VFD 5–8k, rekuperator 50–150k, server/gateway 15–30k) | 85 000 – 213 000 | 130 – 325 | 7 100 – 17 800 |
| Quraşdırma və sazlama (~30%) | 100 000 – 210 000 | 150 – 320 | 8 300 – 17 500 |
| **Cəmi xərc** | **~425 000 – 910 000** | **~645 – 1 385** | **~35 400 – 76 100** |
| İllik qənaət (15–30% × tarif 12,5 qəpik) | 22 000 – 45 000 | 33 – 68 | 1 830 – 3 750 |
| Geri ödəmə | ~10 – 40 il | ~10 – 40 il | ~10 – 40 il |

**Zəif yer:** geri ödəmə müddəti uzundur. Səbəbləri iki dənədir: elektrik tarifi aşağıdır və xərcin böyük hissəsini hər otağa qoyulan sensorlar aparır. Qənaətin çox hissəsi isə otaqlardan deyil, mərkəzi AHU və nasoslardan gəlir. Bu nəticə bizim simulyasiyamızla da üst-üstə düşür: 30 282 AZN/il, yəni yuxarıdakı aralığın ortası.

**Tövsiyə olunan yol: mərhələli tətbiq**

| Mərhələ | Nə edilir | Xərc, AZN | Qənaət, AZN/il | Geri ödəmə |
|---|---|---|---|---|
| 1 | AHU və nasoslara VFD, BMS qrafik qaydaları, Vatora, əsas şitlərdə NILM | 60 000 – 100 000 | 25 000 – 30 000 | ~2–4 il |
| 2 | Sensorlar yalnız dəyişkən zonalara: zallar, reception, dəhliz, iclas otaqları (~60–80 ədəd) | 30 000 – 50 000 | 3 000 – 6 000 | ~6–10 il |
| 3 | Hər otağa sensor və rekuperator — yalnız 1-ci və 2-ci mərhələlər nəticəni sübut edəndən sonra | böyük | əlavə | uzun |

1-ci mərhələ Vatora-nın Optimallaşdırma səhifəsində artıq hesablanıb. Real rəqəm üçün VFD və sensor təchizatçılarından 2–3 qiymət təklifi almaq lazımdır.

**Növbəti iş:** bu cədvəlləri sadələşdirib slayda çevirmək.
