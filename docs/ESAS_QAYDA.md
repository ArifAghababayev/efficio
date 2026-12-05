# Vatora — əsas qayda: "eyni şərait → eyni enerji"

## Qayda bir cümlədə

Eyni şəraitdə bina eyni enerjini sərf etməlidir. Bina eyni şəraitdə daha az sərf edə bildiyini artıq göstəribsə, ondan artıq sərf edilən və bir neçə gün davam edən enerji israfdır.

"Şərait" üç şeydir: binadakı insan sayı səviyyəsi (boş, qismən, dolu), xarici temperatur və bina dolu olanda günün saatı. Bina boş olanda saatın fərqi yoxdur: boş bina gecə saat 2-də də, şənbə günorta da eyni "istirahət" səviyyəsində olmalıdır. Sütunların, binanın və ilin adı qaydaya daxil deyil, ona görə qayda istənilən yeni faylda dəyişmədən işləyir.

## Qaydanın addımları

Birinci addımda hər saat üçün "əkiz saatlar" tapılır: insan sayı səviyyəsi eyni olan, xarici temperaturu ±0,75 °C fərqlənən və bina doludursa günün eyni saatına düşən saatlar. Əkiz azdırsa, pəncərə genişlənir və temperatur fərqi əkizlər üzərində qurulan robust meyllə düzəldilir. Boş qeyri-iş günü əlavə olaraq binanın sübut olunmuş istirahət səviyyəsi, yəni iş günü gecəsi ilə müqayisə olunur.

İkinci addımda istinad təmiz əkiz saatların medianı götürülür. Hər saatın fərqi faktiki istehlakdan istinadı çıxmaqla tapılır.

Üçüncü addımda günün hər hissəsi və insan sayı səviyyəsi üçün gündəlik orta fərq hesablanır. Binanın normal tərəddüdü (σ) bu paylanmanın sol tərəfindən ölçülür, çünki israf həmişə yuxarı istiqamətdədir və sol tərəfə toxunmur.

Dördüncü addımda davamlılıq testi aparılır. Fərqlər CUSUM üsulu ilə toplanır: hər gün istinadın 4%-indən artıq olan hissə yığılır. Yığım 3σ-ı keçəndə israf dövrü başlayır. Ardıcıl 3 gün fərq istinadın 8%-indən aşağı olanda dövr bağlanır. Bu, həm iki günlük böyük sıçrayışı, həm də aylarla davam edən kiçik artımı tutur.

Beşinci addımda dövr qəbul olunur, əgər dövr boyu orta artım istinadın ən az 8%-i və normal tərəddüdün ən az 2 qatıdırsa, həcmi də illik istehlakın ən az 0,02%-ini təşkil edirsə.

Altıncı addımda tapılan israf günləri istinaddan çıxarılır və hər şey 5 dəfə təkrarlanır. Beləliklə istinad yalnız təmiz günlərdən qurulur. Sonda dövrün kənar günləri dəqiqləşdirilir: artımı dövrün tipik artımının yarısından az olan ilk və son günlər dövrə daxil edilmir.

Yeddinci addımda dövrün israfı hesablanır: dövrdəki bütün saatların faktiki minus istinad fərqinin cəmi. Normal tərəddüd yalnız dövrün içində toplanır və orada müsbət-mənfi bir-birini silir, ona görə komandaya gələn mətndəki kimi səs-küy israf sayılmır.

## 2025 datasının nəticəsi

| № | Dövr | Günün hissəsi | Artıq, kVt·saat |
| --- | --- | --- | --- |
| 1 | 23.06 – 21.07 | iş saatları | 23 176 |
| 2 | 13.08 – 26.09 | iş saatları | 22 087 |
| 3 | 01.01 – 31.12 | qeyri-iş günü | 19 970 |
| 4 | 07.04 – 06.05 | iş saatları | 12 962 |
| 5 | 04.11 – 08.12 | iş saatları | 9 420 |
| 6 | 15.01 – 05.02 | iş saatları | 7 139 |
| 7 | 12.11 – 28.11 | gecə | 412 |

Cəmi 95 165 kVt·saat, illik istehlakın 7,93%-i, 11 896 AZN (12,5 qəpik/kVt·saat).

## Dəqiqlik necə ölçülüb

Qayda üç müstəqil sınaqdan keçib. Nəticələr `sinaq_sintetik_fayl.csv` və `sinaq_30_bina.csv` fayllarındadır.

Birinci sınaq israfsız binadır: 2025 datasından tapılan israf çıxarılıb. Qayda burada 3 191 kVt·saat (illik istehlakın 0,29%-i) "israf" tapdı. Komandaya gələn max(0, ·) metodu eyni faylda 90 424 kVt·saat tapırdı.

İkinci sınaq 7 israf gizlədilmiş faylda aparıldı. Qayda 7-sinin 7-sini tapdı, kVt·saat xətası −15% ilə +11% arasındadır, tarixlər dəqiq üst-üstə düşür.

Üçüncü sınaqda fiziki modelə əsaslanan 30 süni bina yaradıldı: 5-i israfsız, 25-ində 3–6 təsadüfi israf var. Binalar həm bu qaydadan, həm də regressiya mühərrikindən tam müstəqildir.

| Göstərici | Dəyər |
| --- | --- |
| Gizlədilmiş israf hadisəsi | 98 |
| Tapılan hadisələr | 93% |
| kVt·saatı ±30% dəqiqliklə tapılan hadisələr | 71% |
| Qısa sıçrayış / həftəsonu / gecə / səhər tezdən | 100% / 80% / 79% / 75% (±30% daxilində) |
| Bina üzrə ümumi israfın xətası (median) | −2% |
| Ümumi xətanın yarısının düşdüyü aralıq | −28% … +6% |
| Yalançı israf (israfsız hissədə tapılan) | orta 0,04%, ən çox 0,18% illik istehlak |

Ən çətin hal soyutma yükü ilə mütənasib, isti ayları tam əhatə edən israfdır. Belə hadisələrin yalnız 47%-i ±30% dəqiqliklə tapılır.

## Məhdudiyyətlər

Səbəb israfın formasından çıxarılan fərziyyədir, alt-sayğac olmadan ölçülə bilməz. Bütün temperatur aralığını tutan uzun israf (məsələn, bütün yay boyu) üçün təmiz əkiz az olur və israf aşağı qiymətləndirilə bilər. İstinadın 8%-indən kiçik israf qəsdən israf sayılmır. Datada ən azı bir neçə ay olmalıdır.

## İşə salmaq

```
pip install -r requirements.txt
python core_rule.py YENI_FAYL.xlsx --out netice.xlsx
```

Nəticə faylında beş vərəq var. **Tapıntılar** texniki tapşırığın tələb etdiyi formatdadır. **Qənaət** və **Xülasə** vərəqlərində kVt·saat və manat hesabı, **Saatlıq** vərəqində hər saat üçün faktiki istehlak, istinad və fərq, **Qayda parametrləri** vərəqində isə bütün hədlər var.

## Fərqli fayl gəlsə (dayanıqlılıq, 3 dekabr 2026)

`vatora_io.py` faylı oxuyur və hər sütunun rolunu əvvəl adına (az / en / ru / tr), tapılmasa məzmununa görə tanıyır:
tarix formatı, "08:00" saatı, 2–4 dəyərli bayraqlar (gün ərzində dəyişmirsə gün tipi, dəyişirsə saat tipi),
mənfi ola bilən və həftə günündən asılı olmayan temperatur, gecə sıfıra enən tam ədədli insan sayı,
gecə də sıfıra enməyən enerji. Yeganə mütləq lazım olan sütun enerjidir.

Çatışmayan məlumatı datanın özü doldurur: iş günləri insan sayından, o da yoxdursa enerjinin gündüz/gecə
nisbətindən (bayramlar özü tapılır); iş saatları insan sayının, o da yoxdursa enerjinin iş günü profilindən;
temperatur yoxdursa "mövsüm rejimi" (əkiz saatlar ±10 gün yaxın tarixlərdən); insan sayı yoxdursa gecə və
qeyri-iş günü boş, qalan saatlar dolu sayılır. 15 dəqiqəlik data saatlıq cəmə, sayğacın yığılan göstəricisi
saatlıq fərqə çevrilir; tarix yoxdursa sətirlər ardıcıl saat sayılır.

Sınaq (sinaq_ferqli_fayllar.csv, sinaq_30_bina_sutunsuz.csv): ad, dil, sıra, format dəyişəndə və bayraqlar
yoxdursa nəticə tam eynidir (2025: 95 164 kVt·saat, 7/7). İnsan sayı yoxdursa 30 binada tapılan 92,9% → 90,8%.
Temperatur yoxdursa tapılan 67%-ə düşür, yalançı israf 1,5%-ə qalxır: hava olmadan yavaş mövsümi artımı israfdan
ayırmaq çətindir. Python və dashboard (detect_robust.js + engine_core.js) bütün variantlarda eyni nəticə verir.


## 5 dekabr 2026 əlavələri

**Qarışıq format.** Solda adi cədvəl, sağda "tarix başlıqları sütunlar üzrə" bloklar (TEST v4: xarici temperatur, iş saatı, radiasiya, ventilyasiya — saatlıq; iş günü, həftə günü, qaz — gündəlik) tanınır və tarix+saat üzrə əsas cədvələ birləşdirilir.

**Sütun seçimi.** Daxili temperatur xarici kimi, CO₂ / qaz / su / radiasiya enerji və ya adam sayı kimi götürülmür; bir neçə temperatur varsa xarici seçilir; bir neçə enerji sütunu varsa ən böyüyü (ümumi sayğac). Vt·saat və MVt·saat ada görə kVt·saata çevrilir. HVAC / işıq / ventilyasiya rejimi iş saatı bayrağı sayılmır. 1990–2100 xaricindəki "tarixlər" atılır.

**Təmizləmə.** Sıçrayış (≥3 × eyni saatın, eyni gün tipinin ±14 gün medianı) yalnız ≤2 ardıcıl saat olanda **və** qonşu saatlar normal olanda (≤1,5 × norma) sayğac xətası sayılır; bütün gün yüksəkdirsə, bu real hadisədir və qaydaya verilir. Gündəlik cəm əvvəlki 7 günün medianından ~1000 dəfə fərqlidirsə (Vt·saat / MVt·saat qarışması) o gün kVt·saata çevrilir; başqa ≥8 dəfəlik sıçrayışda gün çıxarılır.

**Özünü yoxlama** (`selfcheck.py` / `selfcheck.js`): data saatlıqdırmı; enerji adla seçilibmi və CO₂/qaz deyilmi; daha böyük enerji sütunu qalıbmı; vahid; temperatur daxili temperatura oxşayırmı (gündəlik orta 5–95 % aralığı < 8 °C və ya 14…30 °C içində); temperatur yoxdursa xəbərdarlıq (±35 %); istifadə olunmayan sütun > 10; iş günü payı 45–85 %; iş saatı / gecə ≥ 1,05; ASHRAE G14; israf payı 0,2–35 %. İki və daha çox sütun şübhəsi (və ya məzmunla seçilmiş enerji + sıfıra yaxın israf) → "etibar etməyin".

**Sınaq.** 22 "düşmən" fayl (`tests/`): 20 düz, 2 xəbərdarlıqla, səssiz səhv 0 (Python və JS). TEST v4: 123 287,23 kVt·saat, 22 dövr; ona 9 növ sayğac xətası əlavə olunmuş fayl: 9/9 tapılır, 122 807,65 kVt·saat.
