# Optimallaşdırma simulyatoru (mentorun 2-ci mərhələ tapşırığı)

Dashboardda yeni səhifə: **Optimallaşdırma** (Simulyator · Metodika · Təkrarlanmanın qarşısı).
Hesablama: `engine/js/optimize.js` (brauzer) = `engine/python/optimize.py` (istinad). Paritet testi: `tests/optimize/parity.py`.

## Metod
Binada bir əsas sayğac var; hər sistemin saatlıq alt-sayğacı yoxdur. Hər sistemin saatlıq yükü modelləşdirilir və illik cəmi
avadanlıq faylındakı alt-sayğac rəqəminə kalibrlənir. İlin hər saatı iki dəfə hesablanır — bugünkü rejim və tədbirli rejim.

| Tədbir | Bugünkü rejim | Optimallaşdırılmış rejim | Mənbə |
|---|---|---|---|
| A. Çiller nasosları → VFD | sabit sürət, çiller işlədikcə | P × max(0,5; PLR)² ÷ 0,97 | LBNL (nasoslar çiller sisteminin 18 %-i) |
| B. AHU → VFD + CO₂ DCV | VAV, damperlə (EnergyPlus əyrisi) | ASHRAE 90.1 App. G VSD əyrisi; təmiz hava 2,5 L/s·nəfər + 0,3 L/s·m² | ASHRAE 90.1, 62.1 |
| C. İşıq → mövcudluq sensoru | istismar saatlarında tam | 0,15 + 0,85·(1 − (1 − p)^k) | LBNL meta-analizi (orta 24 %) ilə yoxlanılır |
| D. Vatora paneli | ölçülən israf | qəbz → iş tapşırığı → siqnal | — |

PLR = (T − 10 °C) ÷ (T_layihə − 10 °C); istismar saatları adam sayından tapılır (iş günü orta adam sayı zirvənin ≥ 10 %-i).
Tarif 12,5 qəpik/kVt·saat, ƏDV daxil (Tarif Şurası, 29.12.2024, qeyri-əhali "digər").

## 2025 nəticəsi (Dataset_2025 v2 + Avadanlıqlar v2)

| Tədbir | Bugünkü, kVt·saat | Optimal, kVt·saat | Qənaət, kVt·saat | Sistemin % | AZN/il | Aralıq, kVt·saat |
|---|---|---|---|---|---|---|
| A | 58 627 | 29 163 | 29 464 | 50 % | 3 683 | 17 710–52 269 |
| B | 261 898 | 151 909 | 109 989 | 42 % | 13 749 | 107 908–137 550 |
| C | 74 619 | 66 985 | 7 634 | 10 % | 954 | 5 090–10 179 |
| A–C | | | 147 088 | binanın 12,3 % | 18 386 | |
| D (ölçülən) | | | 95 164 | binanın 7,9 % | 11 896 | |
| **Cəmi** | | | **242 253** | **binanın 20,2 %** | **30 282** | CO₂ 109 t |

## Bilinməyənlər
Saatlıq alt-sayğac, BMS və avadanlıq pasportları, rütubət (DCV-nin gizli istilik qənaəti sayılmır — B aşağı sərhəddir),
xərc və geri ödəmə (təchizatçı qiyməti lazımdır).
