# Vatora Düyünü — fiziki cihaz (proqram tərəfi hazırdır, aparat yığılmayıb)

Əsas sayğac binanın **nə qədər** israf etdiyini göstərir. Hansı **xəttin** israf etdiyini isə göstərmir. Düyün bu boşluğu doldurur. O, bir elektrik lövhəsinə qoşulan kiçik cihazdır: xətləri cərəyan sıxacları ilə ölçür, zonanın boş olub-olmadığını görür və icazə verilən xətləri özü söndürə bilir. Nasazlıq bazasında 10 nasazlıq yalnız sensorla təsdiqlənir: filtr ΔP-si, vibrasiya, klapan vəziyyəti və s. (`docs/FAULT_DB.md`). Düyün bu nasazlıqlar üçün qurulub.

## Tərkibi

| Hissə | Nə üçün |
|---|---|
| ESP32 DevKit | idarəetmə, Wi-Fi |
| 3 × SCT-013-030 cərəyan sıxacı (+ burden, 1,65 V ofset) | xətt cərəyanı. Xətti kəsmədən, kabelin üstündən taxılır |
| DS18B20 | otaq temperaturu |
| HC-SR501 (PIR) və ya kamera adam sayğacı | zona boşdurmu |
| 2 kanallı rele modulu | qızdırıcı və işıq xəttini söndürmək |
| SDP810 (I²C), istəyə görə | AHU filtrində təzyiq fərqi (ΔP) |
| ADXL345 (I²C), istəyə görə | ventilyator və nasos vibrasiyası |

Rele mexaniki olaraq şəbəkə gərginliyini açıb-bağlayır. Onu yalnız səlahiyyətli elektrik quraşdırmalıdır. Cərəyan sıxacları isə xəttə toxunmadan ölçür, onlarla pilot təhlükəsizdir.

## Cihazın içində nə işləyir (`device/vatora_node/node_logic.h`)

Zonalar → Qaydalar səhifəsindəki qaydalar cihazın özündə işləyir. Ona görə şəbəkə kəsiləndə də qaydalar dayanmır.

- **Histerezis 15 dəqiqə.** Zona 15 dəqiqə ardıcıl boş qalmasa, rejim dəyişmir.
- **Ağ siyahı.** Soyuducu, server və təhlükəsizlik sistemi heç vaxt söndürülmür.
- **Əlaqə itəndə.** Vatora 10 dəqiqə cavab vermirsə, qızdırıcı sönür, qalanlar olduğu kimi qalır.
- **İsraf bayrağı.** İş saatından kənar və ya boş zonada xəttin gücü baza səviyyəsindən ən az 30 % və 0,2 kVt artıqdırsa, israf qeyd olunur.

Məntiq aparatdan asılı deyil. Kompüterdə belə test olunur:

```
g++ -std=c++17 device/test/test_logic.cpp -o /tmp/t && /tmp/t     # 9 yoxlama
```

`vatora_node.ino` ESP32 üçün Arduino faylıdır: ölçür, qaydaları tətbiq edir, hər 60 saniyədən bir JSON göndərir. **Aparat olmadığı üçün o, yığılıb (kompilyasiya) cihazda yoxlanmayıb.** Yalnız `node_logic.h` test olunub.

## Göndərilən məlumat

```json
{"node":"VD-01","t":22.4,"pir":0,"ch":[{"role":0,"kw":1.840,"on":0,"waste":1},{"role":1,"kw":0.110,"on":1,"waste":0},{"role":4,"kw":1.260,"on":1,"waste":0}]}
```

`role` dəyərləri: 0 qızdırıcı, 1 işıq, 2 rozetka, 3 soyuducu, 4 server, 5 təhlükəsizlik.

## Vatora ilə necə birləşir

1. Vatora sayğac datasında israf tapır və Diaqnoz ən ehtimallı səbəbi deyir. Məsələn, "ofis avadanlığı gecə söndürülmür".
2. Həmin qəbzin iş tapşırığında "Təsdiq üçün ölçün" sətri hansı xətti ölçmək lazım olduğunu deyir.
3. Düyün o xəttə taxılır. Bir neçə gündən sonra onun `waste` bayrağı səbəbi təsdiq edir və ya rədd edir. Rele isə problemi elə həmin gecə dayandırır.

Hələ qurulmayanlar:
- Vatora tərəfində JSON qəbul edən server nöqtəsi (`/node`);
- Düyün məlumatının dashboardda göstərilməsi.
