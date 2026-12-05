# Hakaton günü: nəticəyə inanmazdan əvvəl 5 dəqiqəlik yoxlama

Vatora yeni faylı yükləyən kimi özü yoxlayır (səhifənin başındakı zolaq). Amma son söz komandanındır. Fayl yüklənəndən sonra aşağıdakıları ardıcıl edin.

## 1. Özünü yoxlama zolağı (10 saniyə)

| Zolaq | Mənası | Nə etmək |
|---|---|---|
| Yaşıl, kiçik: "sütun seçimi və nəticə ağlabatandır" | Bütün yoxlamalar keçdi | 2-ci addıma keçin |
| Sarı: "nəticəni yoxlayın" | Bir şey şübhəlidir | Siyahıdakı səbəbi oxuyun, "Sütunlara bax" |
| Qırmızı: "bu nəticəyə hələ etibar etməyin" | Sütun xəritəsi çox güman səhvdir və ya data saatlıq deyil | Nəticəni slayda yazmayın; sütunları əl ilə düzəldin |

## 2. Sütun xəritəsi (1 dəqiqə) — Data → Sütunlar

Hər rolun yanında faylın ilk dəyərləri görünür. Bunlara baxın:

| Rol | Doğru görünüş | Səhv işarəsi |
|---|---|---|
| Enerji | Gecə kiçik, gündüz böyük ədədlər (adətən 10–2 000) | 400–1 200 arası, az dəyişən (CO₂), m³ (qaz) |
| Xarici temperatur | Qışda 0 ətrafı, yayda 30+ | İl boyu 18–26 (daxili temperatur) |
| Adam sayı | Gecə 0–10, gündüz yüzlərlə | — |
| Gün tipi / iş saatı | "İş günü / Qeyri-iş günü", "İş saatı / Qeyri-iş saatı" | "Soyutma / Ventilyasiya" (HVAC rejimi) |

Səhv varsa: açılan siyahıdan düzgün sütunu seçin → "Yenidən hesabla".

## 3. Ağlabatanlıq (1 dəqiqə)

| Parametr | Ağlabatan aralıq |
|---|---|
| İsraf / ümumi istehlak | 2–20 % (adi ofis); 0 % və ya 35 %+ şübhəlidir |
| Norma dəqiqliyi (Təmizləmə → G14) | Saatlıq CV(RMSE) ≤ 30 %, NMBE ±10 % |
| Dövr sayı | Adətən 3–25 |
| İş günləri | İlin 60–75 %-i |

## 4. Qrafik (1 dəqiqə) — İcmal

"Faktiki" və "Enerji əkizi" xətləri israfsız günlərdə üst-üstə düşməlidir. Bütün il boyu bir-birindən uzaqdırsa, sütun və ya vahid səhvdir.

## 5. Ən böyük tapıntı (1 dəqiqə) — İsraf qəbzləri → 1-ci qəbz

Sübut cədvəlində ən pis gün və onun "əkiz" normal günü yan-yana durur. Hava və adam sayı oxşar, enerji fərqli olmalıdır. Bu sizə ağlabatan görünürsə, nəticə hazırdır.

---

**Texniki təminat:** `tests/` qovluğundakı 22 "düşmən" fayl (çevrilmiş bloklar, CO₂, daxili temperatur, qaz, Vt·saat/MVt·saat, alt sayğaclar, bir neçə vərəq, gündəlik data, başlıqsız fayl və s.) hər dəyişiklikdən sonra həm Python, həm brauzer mühərriki ilə yoxlanır. Tələb: **səssiz səhv = 0** — nəticə ya düzdür, ya da özünü yoxlama xəbərdarlıq edir.
