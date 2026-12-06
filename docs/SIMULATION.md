# Simulyasiya: öyrən → proqnozlaşdır → canlı xəbərdarlıq

Dashboard → **Simulyasiya**. Kod: `engine/js/simulate.js` (hesablama, DOM-suz, Node-da da işləyir), `dashboard/src/sim_page.js` (yalnız göstəriş), `engine/js/engine_core.js` (`cfg.trainEnd`).

## Nə edir

1. **Öyrənmə.** İstifadəçi bölgü tarixini sürgü ilə seçir (standart: faylın ortası). Əsas qayda yalnız ondan əvvəlki günləri görür: israfı tapır, təmiz əkiz saatlardan normanı qurur.
2. **İki ssenarili proqnoz** (bölgü anında bir dəfə qurulur):
   - *Problemlər həll olunsa* — yalnız keçmişin təmiz əkiz saatlarından norma.
   - *Problemlər həll olunmasa* — norma + öyrənmədə tapılan israfların **eyni şəraitdə** təkrarı. Temperaturdan asılı israf (çiller, AHU, toqquşma, qızdırıcı) həmin gün hissəsində və müşahidə olunan temperatur aralığında, il boyu təkrarlanan israf isə həmin gün hissəsinin bütün saatlarında təkrarlanır. Birdəfəlik israf proqnoza salınmır.
3. **Canlı xəbərdarlıq.** Proqnoz dövrü gün-gün oynadılır. Hər analiz vahidində (gün hissəsi × doluluq) günlük fərq (faktiki − norma) əsas qaydanın eyni CUSUM-u ilə izlənir. Xəbərdarlıq yalnız bu şərtlərin hamısı ödənəndə gedir:
   - CUSUM həddi keçilib (h = 3σ + k, k = ½·8%·norma, σ yalnız öyrənmədən);
   - indiyədək orta artım ≥ 8 % norma və ≥ 2σ;
   - həcm ≥ illik istehlakın 0,02 %-i. Bu, əsas qaydanın qəbul testləri ilə eynidir.

   Problem açıq qaldıqca təkrar mesaj getmir. Gecə, səhər tezdən və axşam bir "iş saatından kənar" problemi sayılır. 3 normal gündən sonra problem bağlanır.
4. **Öyrənməyə davam.** Açardır, standart vəziyyətdə açıqdır. Proqnoz dövründə model hər ~30 gündən bir həmin günə qədərki bütün datadan yenidən öyrənir: ən çox 6 dəfə, qrafikdə ↻ ilə işarələnir. Xəbərdarlıqlar bu canlı normaya əsaslanır.
5. **Şərait əhatəsi.** Proqnoz saatının şəraiti öyrənmədə görünməyibsə, norma ekstrapolyasiyadır. Şərait dedikdə doluluq qrupu, saat və temperatur ±2 °C nəzərdə tutulur. Belə günlər qrafikdə boz rənglə göstərilir, öyrənilənə qədər yoxlanmır və xəbərdarlıq getmir.

## Sızma yoxdur

Öyrənmə nəticəsi və proqnoz gələcək datadan asılı deyil. `tests/sim/test_sim.js` proqnoz dövrünün kVt·saatını təsadüfi dəyişib nəticələrin eyni qaldığını yoxlayır. `trainEnd` verilməsə əsas qaydanın nəticəsi dəyişmir (2025: 95 164,36; sintetik: 35 270,09).

```
node tests/sim/test_sim.js                         # testlər (sintetik fixture repoda)
node tests/sim/run_sim.js ROWS.json 2025-07-01 [heqiqet.csv]
STEP=0 node tests/sim/run_sim.js ...               # yenidən öyrənməsiz (standart: dashboard kimi)
```

## Nəticələr (bölgü 1 iyul 2025, öyrənməyə davam açıq)

| Fayl | Həqiqət | Tutuldu | Orta gecikmə | Yalançı | Proqnoz CV (gündəlik, israfsız) |
|---|---|---|---|---|---|
| Sintetik bina | məlum (gizlədilmiş 5 israf) | 5 / 5 | 6,8 gün | 0 | 2,9 % |
| 2025 | tam il analizi | 5 / 5 | 4,2 gün | 0 | 4,4 % |
| TEST v4 | tam il analizi | 14 / 14 | 2,5 gün | 0 | — |

Başqa bölgü tarixlərində də yoxlanılıb (`tests/sim/run_sim.js`). Bölgü tez olduqca, yəni öyrənmə qısa olduqca, şərait əhatəsi azalır və gecikmə artır. Sürgünün minimumu 120 gündür.

## Məhdudiyyətlər

- Proqnoz dövrünün faktiki temperaturu və adam sayı giriş kimi götürülür, yəni hava proqnozu mükəmməl və iş qrafiki məlum sayılır. Real işdə hava proqnozunun xətası əlavə olunur.
- 2025 və TEST v4 üçün "həqiqət" Vatora-nın öz tam il analizidir. Real dəqiqliyi yalnız məlum həqiqətli data (sintetik və ya jüri faylı) göstərir.
- Kiçik, il boyu davam edən israf gec tutulur (sintetik G: +4 kVt həftəsonu → 19 gün). Bu, yalançı xəbərdarlığın sıfır olmasının qiymətidir.
- "Həll olunmasa" xətti öyrənmədə görünən şəraiti köçürür. Payızdakı toqquşma (2025, noyabr) yazdakından soyuq havada baş verdiyi üçün proqnoza düşmür, onu canlı xəbərdarlıq 2 gündə tutur.
