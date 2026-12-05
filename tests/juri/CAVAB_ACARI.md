# Sayğac xətalı sınaq faylı — cavab açarı

Fayl: `Dataset_2025_ENERGY_AI_TEST_v4_SAYQAC_XETALI.xlsx` — təşkilatçıların TEST v4 faylı ilə eyni quruluş (solda cədvəl, sağda tarix başlıqlı bloklar); yalnız aşağıdakı yerlər qəsdən dəyişdirilib.

| Xəta növü | Say | Harada | Vatora gözlənilən reaksiya |
|---|---|---|---|
| Mənfi göstərici | 3 saat | 2025-03-04 10:00; 2025-08-12 14:00; 2025-11-05 02:00 | çıxarılır |
| Sıfır göstərici | 6 saat | 2025-04-09 | çıxarılır |
| Donmuş sayğac | 12 saat | 2025-06-11 | çıxarılır |
| Tək saatlıq sıçrayış | 4 saat | 2025-02-18 11:00; 2025-05-06 03:00; 2025-09-23 15:00; 2025-12-02 21:00 | çıxarılır |
| Vahid sıçrayışı (Vt·saat) | 1 gün | 2025-01-21 | gün kVt·saata çevrilir |
| Temperatur xətası | 2 saat | 2025-01-28 05:00; 2025-07-21 14:00 | qonşu saatlardan bərpa |
| Adam sayı xətası | 1 saat | 2025-03-19 10:00 | qonşu saatlardan bərpa |
| Boş saatlar | 24 saat | 2025-10-14 (24 saat) | hesabat (analiz olan saatlarla) |
| Təkrar saatlar | 3 saat | 2025-07-08 09:00–11:00 (3 saat iki dəfə) | birləşdirilir |

## Nəticə (Vatora, 5 dekabr 2026)

| Parametr | Dəyər |
|---|---|
| Orijinal TEST v4 (xətasız) israf | 123 287 kVt·saat, 22 dövr |
| Bu fayl, təmizləmə ilə | 122 808 kVt·saat, 22 dövr (fərq −0,4%: 24 saatlıq boş gün və çıxarılan saatlar) |
| Bu fayl, təmizləməsiz | 2 527 779 kVt·saat, 13 dövr (Vt·saat günü və sıçrayışlar israf sayılır) |
| Tapılan xəta növləri | 9 / 9 |
| Python = brauzer | bəli |
