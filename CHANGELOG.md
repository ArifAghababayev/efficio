# Dəyişikliklər (30 noyabr → 5 dekabr 2026)

- **Qarışıq format (TEST v4 faylı).** Solda adi cədvəl, sağda "tarix başlıqları sütunlar üzrə" bloklar (xarici temperatur, iş saatı, günəş radiasiyası, ventilyasiya — saatlıq; iş günü, həftə günü, qaz — gündəlik) artıq tanınır və tarix+saat üzrə əsas cədvələ birləşdirilir (`Detect.untangle`, `vatora_io.untangle`).
- **Səhv sütun seçiminin qarşısı:** daxili temperatur xarici temperatur kimi, CO₂ / qaz / su / radiasiya enerji və ya adam sayı kimi götürülmür; bir neçə temperatur olanda xarici seçilir.
- **Sıçrayış təmizləməsi:** yalnız ≤2 ardıcıl saatlıq sıçrayış sayğac xətası sayılır; uzun artım real hadisədir və qaydaya verilir (əvvəl TEST v4-də gecə israfının 233 saatı səhvən silinirdi). Köhnə faylların nəticəsi dəyişmədi.
- TEST v4 nəticəsi (Python = JS): 120 107,69 kWh, 22 dövr.

- **Mühərrik dəyişdi.** Reqressiya modeli əvəzinə "eyni şərait → eyni enerji" qaydası: əkiz saatlar, median norma, σ, CUSUM, 5 dövr özünü təmizləmə, qəbul şərtləri. Python və JS sentə qədər eyni nəticə verir (2025: 95 164,36 kWh, 7 dövr).
- **Sütun adından asılı olmayan oxuyucu.** Sütunlar ada görə (az/en/ru/tr), tapılmasa məzmuna görə tanınır; iş günləri, iş saatları, temperatur və doluluq yoxdursa datanın öz davranışından çıxarılır; 15 dəqiqəlik data, kumulyativ sayğac, 1–24 saatlar, Excel seriya tarixləri.
- **Sayğac təmizləməsi (GEPIII dərsi).** Mənfi, sıfır, donmuş (≥6 saat), tək saatlıq sıçrayış (≥3×), səhv temperatur/doluluq, vahid atlaması.
- **"Təmizləmə" səhifəsi:** sayğac yoxlaması, "təmizləməsiz nə olardı" müqayisəsi, qaydanın özünü təmizləməsi, ASHRAE G14.
- **"İsraf necə tapıldı" səhifəsi:** mərkəzdə ümumi israf (dövr qövsləri ilə), ətrafında 16 addım; hər addımda sadə izah kartı və hər dövr üçün açılan izah.
- **Yüklənən fayl yadda qalır** (IndexedDB): səhifə yenilənəndə nəticə demo dataya qayıtmır.
- Sürüşdürmə zolaqları dartılır; vizual cilalama (enerji şəbəkəsi fonu, şarj zolağı, sxem simvolları).
- Proqnoz (walk-forward, yalnız keçmiş datadan) Python-da: `engine/python/forecast.py`.
