# Vatora — Building Energy Intelligence

Vatora finds energy waste in a building's hourly meter data and turns it into a receipt with an owner and a price. Everything runs in the browser: no server, no AI service, and the data never leaves the computer.

**Əsas qayda:** eyni şəraitdə (doluluq, xarici temperatur, dolu binada günün saatı) bina eyni enerjini sərf etməlidir. Bina eyni şəraitdə daha az sərf edə bildiyini artıq göstəribsə, ondan artıq sərf edilən və bir neçə gün davam edən enerji israfdır.

## Repo

| Yol | Nədir |
|---|---|
| `dashboard/index.html` | **İndiki Vatora** (dekabr 2026): yeni mühərrik, "İsraf necə tapıldı" xəritəsi, "Təmizləmə" səhifəsi, yüklənən faylın yadda qalması |
| `index.html` | 30 noyabr versiyası (köhnə reqressiya mühərriki, "Həllər" səhifəsi) — tarixçə üçün saxlanılıb |
| `engine/js/` | Brauzer mühərriki: `io.js` (Excel/CSV), `detect_robust.js` (sütunlar), `engine_core.js` (qayda), `simulate.js` (öyrən → proqnoz → canlı xəbərdarlıq, DOM-suz), `demo.html` (minimal nümunə) |
| `engine/python/` | Eyni qaydanın Python versiyası (`core_rule.py`, `vatora_io.py`), proqnoz və sınaqlar |
| `dashboard/src/`, `dashboard/build/` | Yeni səhifələrin mənbəyi və dashboardu yığan `build.sh` |
| `data/` | Sintetik test faylları |
| `docs/PORTING.md` | **Veb sayta köçürmə bələdçisi** — haradan başlamaq lazımdır |
| `docs/ESAS_QAYDA.md`, `docs/Vatora_tam_izah.pdf` | Metodun izahı |
| `tests/` | "Düşmən" test paketi: `python tests/make_trap_pack.py && python tests/run_trap_pack.py` |
| `docs/SILVA.md` | **Silva**: bütün limitləri zorlayan sınaq faylı (11 israf, 5 tələ, sayğac və format xətaları) və tapdığı 3 zəifliyin düzəlişi |
| `docs/OPTIMIZATION.md` | **Optimallaşdırma simulyatoru** (mentorun 2-ci mərhələsi): çiller nasoslarına VFD, AHU üçün VFD + CO₂ DCV, işıq sensorları; saat-saat iki rejim, kVt·saat və AZN; paritet `python3 tests/optimize/parity.py` |
| `engine/js/ledger.js` | **Gün-gün sübut**: hər qəbzin israfı gün-gün, addım-addım; cəm qəbzə bərabərdir (`node tests/ledger/test_ledger.js`) |
| `engine/js/reliability.js` | Hər tapıntıya etibarlılıq (yüksək/orta/aşağı, 6 dəlil); yoxlama: `node tests/reliability/calibrate.js` |
| `dashboard/src/workorder.js` | Qəbzdən çap olunan **iş tapşırığı** (diaqnoz, yoxlama, ölçmə, həll, qənaət; LLM/internet lazım deyil) |
| `device/`, `docs/VATORA_DUYUNU.md` | **Vatora Düyünü**: ESP32 proşivkası, cihazdakı qaydalar (test: `g++ device/test/test_logic.cpp`) |
| `docs/SIMULATION.md` | (dashboarddan çıxarılıb, kod saxlanılır) | **Simulyasiya**: ilk dövrü öyrənib qalanını iki ssenari ilə proqnozlaşdırır, gün-gün canlı xəbərdarlıq; testlər `node tests/sim/test_sim.js` |
| `docs/HAKATON_YOXLAMA.md` | Hakaton günü nəticəyə inanmazdan əvvəl 5 dəqiqəlik yoxlama |
| `docs/AUDIT.md` | İsraf qaydasının tam auditi (blok-blok, davam edir) |
| `docs/JURNAL.html` | Komandanın jurnalı: tapşırıqlar, fikirlər, mənbələr (brauzerdə açın) |
| `CHANGELOG.md` | 30 noyabrdan bəri dəyişikliklər |

## Yoxlama rəqəmləri

| Fayl | İsraf | Dövr |
|---|---|---|
| `data/sintetik_test_bina.xlsx` | 35 270,09 kWh | 8 |
| `data/sintetik_xetali.xlsx` | 35 291,37 kWh | 8 |
| 2025 faylı (repoda yoxdur) | 95 164,36 kWh | 7 |
| TEST v4 faylı (repoda yoxdur) | 118 935,72 kWh | 25 (limit) |
| TEST v4 + 9 növ sayğac xətası (`tests/juri/`, repoda yoxdur) | 119 253,55 kWh | 25 (limit) |
| Silva 2026 (`tests/silva/make_silva.py`, cavab açarı ilə) | 100 397,91 kWh · 11/11 israf tapıldı, 11-i ±30% daxilində | 14 |

Python: `pip install -r engine/python/requirements.txt && python engine/python/core_rule.py FAYL.xlsx`
Brauzer: `engine/js/demo.html`-i açıb fayl seçin.
