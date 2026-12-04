# Dəyişikliklər (30 noyabr → 5 dekabr 2026)

- **Mühərrik dəyişdi.** Reqressiya modeli əvəzinə "eyni şərait → eyni enerji" qaydası: əkiz saatlar, median norma, σ, CUSUM, 5 dövr özünü təmizləmə, qəbul şərtləri. Python və JS sentə qədər eyni nəticə verir (2025: 95 164,36 kWh, 7 dövr).
- **Sütun adından asılı olmayan oxuyucu.** Sütunlar ada görə (az/en/ru/tr), tapılmasa məzmuna görə tanınır; iş günləri, iş saatları, temperatur və doluluq yoxdursa datanın öz davranışından çıxarılır; 15 dəqiqəlik data, kumulyativ sayğac, 1–24 saatlar, Excel seriya tarixləri.
- **Sayğac təmizləməsi (GEPIII dərsi).** Mənfi, sıfır, donmuş (≥6 saat), tək saatlıq sıçrayış (≥3×), səhv temperatur/doluluq, vahid atlaması.
- **"Təmizləmə" səhifəsi:** sayğac yoxlaması, "təmizləməsiz nə olardı" müqayisəsi, qaydanın özünü təmizləməsi, ASHRAE G14.
- **"İsraf necə tapıldı" səhifəsi:** mərkəzdə ümumi israf (dövr qövsləri ilə), ətrafında 16 addım; hər addımda sadə izah kartı və hər dövr üçün açılan izah.
- **Yüklənən fayl yadda qalır** (IndexedDB): səhifə yenilənəndə nəticə demo dataya qayıtmır.
- Sürüşdürmə zolaqları dartılır; vizual cilalama (enerji şəbəkəsi fonu, şarj zolağı, sxem simvolları).
- Proqnoz (walk-forward, yalnız keçmiş datadan) Python-da: `engine/python/forecast.py`.
