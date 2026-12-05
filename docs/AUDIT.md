# Vatora — israf qaydasının tam auditi

Məqsəd: innovativ həllərə keçməzdən əvvəl 16 addımı başdan sona yoxlamaq. Hər blokda: addım nə edir → nə ilə yoxlanılıb → harada zəifdir → açıq qalan.

| Blok | Addımlar | Vəziyyət |
|---|---|---|
| A. Faylın oxunması, çatışmayanın doldurulması | 1–2 | Baxıldı (5 dekabr) |
| B. Sayğac təmizləməsi | 3 | Növbədə |
| C. Norma: əkiz saatlar, median, σ | 4–9 | — |
| D. Dövrlər: CUSUM, 5 dövr, qəbul, birləşdirmə | 10–13 | — |
| E. Nəticə, pul, səbəb | 14–16 | — |
| F. Heç vaxt yoxlanılmayanlar | — | — |

## Ən böyük açıq risk

Bütün dəqiqlik rəqəmləri (israfın 92,9 %-i tapılır, kVt·saat 71 %-də ±30 % içində) öz sintetik binalarımızdan gəlir: israfı da, qaydanı da biz yazmışıq. Jüri israfı başqa cür qoya bilər (yavaş artan, 1 günlük, il boyu 3–5 %). Cavab: kənar, insan tərəfindən etiketlənmiş data ilə sınaq (məs. LEAD, 200 bina, saatlıq, anomaliya etiketləri).

## Blok A — 1-ci və 2-ci addımlar

**1. Oxuma.** Başlıq sətri, sağdakı tarix başlıqlı bloklar, rollar (əvvəl ad — az/en/ru/tr, sonra məzmun).

| Sınaq | Nəticə |
|---|---|
| 2025 faylı | düz |
| TEST v4 (sağda bloklar) | əvvəl səhv (CO₂ enerji, daxili temperatur xarici kimi) → düzəldildi |
| 9 variant (dil, ad, sıra) | 9/9 düz |
| 22 düşmən fayl | 20 düz, 2 xəbərdarlıqla, səssiz səhv 0 |

Zəif: düşmən faylları TEST v4 səhvindən **sonra** yazılıb — tanıdığımız səhv növlərini yoxlayır. Mənasız adlar + gizli CO₂ → ayıra bilmir, amma qırmızı "etibar etməyin" deyir.

**2. Çatışmayanı doldurmaq.** İş günü (adam sayı → yük nisbəti, Otsu), iş saatı (adam profili → yük qalxması), temperatur yoxdursa mövsüm rejimi.

| Fayldakı sütunlar | İsraf (2025) | Fərq |
|---|---|---|
| Hamısı | 95 164 kVt·saat | — |
| Adam sayı yoxdur | 94 782 | −0,4 % |
| Temperatur yoxdur | 82 479 | −13 % |
| Yalnız tarix + saat + enerji | 74 223 | −22 % |

Gün tipləri və iş saatları (08–18) yalnız tarix+saat+enerji ilə də 365/365 düz tapılır. Ən böyük təsir temperaturdur: onsuz isitmə israfının bir hissəsi "mövsümi normal" sayılır. Müdafiə: sarı zolaq "temperatur yoxdur, ±35 %".

**Hökm:** adlar və temperatur varsa etibarlı; temperatur yoxdursa nəticə aşağı düşür; adlar mənasızdırsa insan yoxlaması lazımdır.
