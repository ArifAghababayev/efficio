/* Ported verbatim from the original single-file app (then named Vatora). Logic unchanged. */
/* ===================== I18N: AZ / EN / RU ===================== */
const I18N = {
  az: {
    tagline: "Binalar üçün enerji intellekti", login_title: "Xoş gəldiniz", login_sub: "Enerji menecerinin iş masası. İsrafı görünən edir, sahibinə çatdırır, qənaəti sübut edir.",
    user: "İstifadəçi", pass: "Şifrə", enter: "Daxil ol", demo_enter: "Demo ilə daxil ol", login_hint: "Şifrə yalnız bu kompüterdə, şifrələnmiş (SHA-256) saxlanılır.", reg_title: "Hesabınızı yaradın", reg_sub: "İlk dəfə: öz istifadəçi adınızı və şifrənizi seçin.", pass2: "Şifrəni təkrarlayın", reg_btn: "Hesab yarat", reg_err_len: "Şifrə ən azı 6 simvol olmalıdır", reg_err_match: "Şifrələr eyni deyil", reg_err_user: "İstifadəçi adını yazın", set_pass: "Şifrəni dəyiş", set_pass_ok: "Şifrə dəyişdi", login_err: "İstifadəçi və ya şifrə yanlışdır",
    offline_badge: "Tam oflayn · data kompüterdən çıxmır",
    p_overview: "İcmal", p_receipts: "İsraf qəbzləri", p_equipment: "Avadanlıq", p_zones: "Zonalar", p_reports: "Hesabatlar", p_data: "Data", p_settings: "Ayarlar",
    s_pulse: "Baxış", s_twin: "Enerji əkizi", s_months: "Aylar", s_open: "Açıq", s_closed: "Bağlanmış", s_owners: "Sahiblər", s_groups: "Qruplar", s_finger: "Barmaq izləri",
    s_map: "Open space xəritəsi", s_duty: "Növbətçi zonası", s_rules: "Qaydalar", s_files: "Fayllar", s_eis: "EİS hesabatı", s_method: "Metodologiya", s_upload: "Yüklə", s_columns: "Sütunlar", s_quality: "Keyfiyyət",
    k_total: "İllik istehlak", k_waste: "Aşkarlanan israf", k_money: "İtirilən məbləğ", k_open: "Açıq israflar", of_total: "ümumi istehlakın", co2: "CO₂", per_year: "il", findings_n: "tapıntı",
    tab_twin: "Faktiki vs əkiz", tab_heat: "Saat × gün xəritəsi", maximize: "Böyüt", close: "Bağla", back_year: "← Bütün il",
    actual: "Faktiki", expected: "Enerji əkizi (gözlənilən)", waste: "İsraf", normal: "Normal",
    hero_line: (w, p, a) => `Bu bina il ərzində <b>${w}</b> israf edib — istehlakın <b>${p}</b>-i. Efficio bunun <b>${a}</b>-ni vaxtında tutub qarşısını ala bilərdi.`,
    demo_note: "Nümayiş datası. Öz Excel faylınızı «Data» səhifəsindən yükləyin.",
    real_note: (n) => `Yüklənmiş data: ${n}`,
    top_receipts: "Ən böyük israflar", see_all: "Hamısı", delay_title: "Gecikmənin qiyməti", delay_sub: "Efficio israfı ikinci gündə tutur: dövrün ilk iki günü itkidir, qalan günlər qənaətdir. İl boyu təkrarlanan israfın isə hamısının qarşısı alına bilər.",
    caught: "Aşkarlanana qədər", avoided: "Qarşısı alınan", days: "gün", workdays: "iş günü", nonwork_days: "qeyri-iş günü",
    r_receipt: "İsraf qəbzi", r_period: "Dövr", r_cause: "Ehtimal olunan səbəb", r_evidence: "Sübut: eyni şəraitdə normal gün", r_owner: "Məsul", r_action: "Tövsiyə olunan addım", r_status: "Status", r_open: "Açıq", r_closed: "Bağlanıb", r_close: "Bağla", r_reopen: "Yenidən aç", r_print: "PDF qəbz", r_detect: "Aşkarlanma günü", r_days_open: "gündür açıqdır", r_none: "Bu siyahıda qəbz yoxdur.",
    r_twin_line: (d1, k1, d2, k2) => `${d1}: ${k1} · əkizi ${d2}: ${k2}`,
    eq_title: "Avadanlıq qrupları: normal və artıq istehlak", eq_note: "Datada yalnız əsas sayğac var. İsrafın qruplara bölünməsi barmaq izinə əsaslanan fərziyyədir: toqquşma yarı-yarıya çiller və qazanxanaya, qeyri-iş günü yükü yarı-yarıya işıq/İT və ventilyasiyaya yazılır.",
    eq_dashed: "Kəsik xətt — normal səviyyə", eq_solid: "Bütöv xətt — faktiki səviyyə",
    fp_title: "İsrafın barmaq izi: 24 saat ərzində artıq yük", fp_hours: "saat",
    z_title: "Open space zonaları", z_time: "Vaxt", z_day: "Gün", z_people: "nəfər", z_eco: "Qənaət rejimi", z_comfort: "Komfort", z_waste: "Boş zonada komfort", z_rule_now: "Bugünkü BMS", z_rule_nebz: "Efficio qaydası",
    z_note: "Təşkilatçıların göstərişi: 12 mərtəbə, hər mərtəbə eyni sahədə, hər mərtəbədə 55 otaq. Otaqların sahəsi və bölgüsü, adamların zonalara paylanması və avadanlığın işə salınma saatları simulyasiyadır; real tətbiqdə kart sistemi, kamera sayğacları və ya Wi-Fi qoşulmaları ilə doldurulur.",
    z_duty_title: "Növbətçiləri bir zonaya toplamaq", z_duty_sub: "Qeyri-iş günü binada bir neçə növbətçi qalır. Hamısı bir zonaya toplanırsa, qalan zonalar dərin qənaət rejiminə keçir.",
    z_active: "Açıq qalan otaq", z_hvac_share: "İqlim sisteminin zona yükündəki payı (fərziyyə)", z_extra: "Əlavə illik qənaət", z_rules_list: [
      ["Histerezis 15 dəqiqə", "Zonada adam sayı 15 dəqiqə ardıcıl sıfır olmasa rejim dəyişmir. Çaya çıxan işçiyə görə kondisioner sönmür."],
      ["Qrafikdən əvvəlcədən hazırlıq", "İş qrafiki sabah kimin gələcəyini bilir. Zona gəlişdən 30 dəqiqə əvvəl komfort rejiminə keçir."],
      ["Fərdi gecikmə payı", "Hər işçinin son 2 ayda çıxış vaxtlarının 90%-i öyrənilir. Zona o vaxta qədər hazır saxlanılır."],
      ["Qrafik ilə turniket uyğunsuzluğu", "Qrafikdə 40, binada 5 nəfər varsa, ayrıca siqnal yaranır."],
      ["Mövsüm kilidi", "Xarici temperatur keçid aralığındadırsa, isitmə ilə soyutma eyni zonada eyni anda işləyə bilməz."],
      ["Ağ siyahı", "Qeyri-iş günü bütün rozetkalar sönür; yalnız soyuducu, server və təhlükəsizlik sistemi işləyir."],
      ["Əlaqə itəndə", "Ağıllı rozetka əlaqəni itirsə: qızdırıcı sönür, soyuducu yanılı qalır."],
      ["Anonim say", "Kamera görüntünü yerində emal edir; nə şəkil, nə üz saxlanılır — sistemə yalnız rəqəm gedir."],
    ],
    rep_title: "Avtomatik yaradılan fayllar", rep_sub: "Hər fayl açıq olan datadan bu kompüterdə yaranır.",
    rep_exec: "Rəhbər xülasəsi", rep_exec_d: "Bir səhifə: nəticə, manat, tövsiyələr (PDF)", rep_eis: "EİS illik hesabatı", rep_eis_d: "Enerji Səmərəliliyi İnformasiya Sistemi üçün (Excel)",
    rep_receipts: "İsraf qəbzləri", rep_receipts_d: "Hər tapıntı üçün bir səhifə (PDF)", rep_findings: "Tapıntılar cədvəli", rep_findings_d: "Saatlıq sübutlarla bütün anomaliyalar (Excel)", rep_make: "Yarat",
    pdf_hint: "PDF pəncərəsində «PDF kimi saxla» seçin.",
    eis_intro: "EİS hesabatı aşağıdakı vərəqlərdən ibarətdir:", eis_sheets: ["Bina məlumatı", "Aylıq istehlak", "Aşkarlanan israflar", "Tövsiyə olunan tədbirlər", "Qənaət (M&V)"],
    method: [
      ["1. Datanı tanıyır", "İstənilən Excel/CSV faylında tarix, istehlak, temperatur, adam sayı və gün tipi sütunlarını adlarına və dəyərlərinə görə özü tapır. Siz yalnız yoxlayırsınız."],
      ["2. İş təqvimini öyrənir", "Turniket sayına görə hansı günün iş günü olduğunu özü müəyyən edir: bayram və köçürülmüş günlər əl ilə yazılmır."],
      ["3. Hər saata əkiz tapır", "Eyni insan sayı səviyyəsi (boş / yarımdolu / dolu), ±0,75 °C eyni temperatur və bina dolu olanda eyni saat. Bu təmiz əkiz saatların medianı həmin saatın normasıdır. Boş qeyri-iş günü həm də iş günü gecəsi ilə müqayisə olunur: bina o səviyyəyə enə bildiyini artıq göstərib."],
      ["4. İsrafı vedrə qaydası ilə tutur", "Günün hər hissəsində gündəlik artıqlıq vedrəyə yığılır (CUSUM): bir təsadüfi gün vedrəni doldurmur, bir neçə gün dalbadal artıqlıq doldurur. Qəbul: orta artım normanın ≥8%-i və normal tərəddüdün ≥2 qatı. Tərəddüd yalnız aşağı tərəfdən ölçülür, ona görə israflı il normanı korlamır."],
      ["5. Səbəbi təxmin edir", "Binanın neytral temperatur zonasını (ən az enerji tələb etdiyi havanı) özü tapır. Artım soyutma yükü ilə böyüyürsə — çiller; istidə sabitdirsə — ventilyasiya; mülayim havadadırsa — isitmə ilə soyutmanın toqquşması; soyuqdadırsa — qızdırıcılar; boş binadadırsa — gecə, axşam və ya həftəsonu rejimi."],
      ["6. Qəbz yazır", "Hər israfı manatla, sahibi və sübutu ilə qəbz kimi verir; qənaəti beynəlxalq IPMVP məntiqi ilə ölçür."],
    ],
    up_title: "Excel və ya CSV faylını buraya atın", up_sub: "Bir neçə fayl birdən: saatlıq istehlak + avadanlıq siyahısı. Heç nə internetə göndərilmir.", up_pick: "Fayl seç", up_demo: "Nümayiş datasını yüklə", up_reading: "Oxunur…", up_err: "Bu faylda saatlıq zaman sırası tapılmadı.",
    col_title: "Tanınan sütunlar", col_sub: "Proqram sütunları özü tanıdı. Səhvdirsə dəyişin və yenidən hesablayın.", col_recalc: "Yenidən hesabla", col_none: "— yoxdur —",
    c_time: "Tarix / vaxt", c_hour: "Saat (ayrıca)", c_kwh: "İstehlak, kVt·saat", c_temp: "Xarici temperatur", c_occ: "Adam sayı", c_day: "Gün tipi", c_whour: "İş / qeyri-iş saatı",
    q_rows: "Sətir", q_period: "Dövr", q_work: "İş günü (öyrənilib)", q_nonwork: "Qeyri-iş günü", q_acc: "Modelin dəqiqliyi (normal günlər)", q_bal: "Neytral temperatur zonası (öyrənilib)", q_cool: "soyutma", q_heat: "isitmə", q_time: "Hesablama vaxtı", q_excl: "Modeldən çıxarılan anomal günlər",
    set_title: "Ayarlar", set_lang: "Dil", set_tariff: "Elektrik tarifi, AZN/kVt·saat", set_co2: "Şəbəkənin emissiya əmsalı, kq CO₂/kVt·saat", set_cop: "Çillerin soyutma əmsalı (COP)", set_boiler: "Qazanın səmərəliliyi", set_building: "Binanın adı", set_logout: "Çıxış",
    set_esp: "Fiziki svetofor (ESP32)", set_esp_d: "USB ilə qoşulmuş ESP32 lövhəsi binanın vəziyyətinə görə rəngini dəyişir. Chrome/Edge lazımdır.", set_esp_btn: "Qoşul", set_esp_ok: "Qoşuldu", set_esp_no: "Bu brauzer Web Serial dəstəkləmir",
    st_green: "Normal", st_yellow: "Şübhəli", st_red: "İsraf",
    chat_title: "Efficio köməkçisi", chat_hello: "Salam! Mən datanı oxumuşam. Soruşun: ən böyük israf, ümumi itki, həftəsonu, istənilən ay, tövsiyələr.", chat_ph: "Sual yazın…",
    chat_chips: ["Ən böyük israf hansıdır?", "Neçə manat itirdik?", "Həftəsonu nə baş verir?", "İyulda nə olub?", "Nə etməliyik?"],
    gas_line: (m3) => `Toqquşma epizodlarında qazanın əlavə yandırdığı qaz: təxminən ${m3} m³ (fərziyyə: COP və qazan səmərəliliyi Ayarlarda).`,
    months: ["Yan", "Fev", "Mar", "Apr", "May", "İyn", "İyl", "Avq", "Sen", "Okt", "Noy", "Dek"],
    monthsFull: ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avqust", "sentyabr", "oktyabr", "noyabr", "dekabr"],
    m_title: "Aylar üzrə: faktiki, əkiz və israf",
    owners_title: "İsrafın sahibləri", owners_sub: "Hər qəbz rola gedir. 3 gün bağlanmasa, bir pillə yuxarıya ötürülür.", esc: "Eskalasiya",
    T: {
      chiller: { t: "Soyutma sistemi səmərəliliyini itirib", c: (f) => `İş saatlarında istehlak gözləniləndən +${Math.round(f.pct * 100)}% yüksəkdir və artıq yük isti günlərdə daha çox böyüyür. Çiller/VRF eyni soyuğu daha çox enerji ilə istehsal edir.`, a: "Kondensatorları təmizləyin, freon səviyyəsini və kompressor rejimini yoxlayın.", o: "Baş mühəndis (HVAC)" },
      ahu: { t: "Ventilyasiya lazım olandan güclü işləyir", c: () => "Hər iş saatında demək olar sabit artıq yük var və hava ilə böyümür. Ventilyasiya qurğusunun sürəti və ya qrafiki dəyişib.", a: "AHU tezlik çeviricisini və iş qrafikini yoxlayın; CO₂ sensoruna görə idarəyə keçin.", o: "HVAC operatoru" },
      heaters: { t: "Fərdi qızdırıcılar işə düşüb", c: () => "İlin ən soyuq dövründə iş saatlarında sabit artıq yük var. Mərkəzi istilik çatmır və işçilər elektrik qızdırıcıları qoşur.", a: "İsitmə sistemini balanslayın. Qızdırıcıları turniketə bağlı ağıllı rozetkaya keçirin.", o: "Təsərrüfat şöbəsi" },
      clash: { t: "İsitmə ilə soyutma toqquşur", c: () => "Keçid mövsümündə, mülayim havada iş saatlarında artıq yük var. Soyutma ilə isitmə eyni anda işləyir və bir-birini neytrallaşdırır.", a: "BMS-də mövsüm kilidi qurun: temperatur aralığına görə ya isitmə, ya soyutma.", o: "BMS operatoru" },
      night: { t: "İş günü gecələri bina gecə rejiminə keçmir", c: () => "Artıq yük iş saatlarında deyil, iş günlərinin axşamı və gecəsindədir: işçilər çıxandan sonra sistemlər söndürülmür.", a: "BMS-də gecə qrafikini yoxlayın; son çıxan işçinin turniket qeydindən sonra mərtəbəni gecə rejiminə keçirin.", o: "BMS operatoru" },
      evening: { t: "İş günü bitəndən sonra yük azalmır", c: () => "Artıq yük iş günlərinin axşam saatlarındadır (18:00–22:00): işçilər çıxıb, amma işıq, ventilyasiya və ya ofis avadanlığı açıq qalır.", a: "BMS-də axşam qrafikini yoxlayın; mərtəbəni son çıxan işçinin turniket qeydindən sonra gecə rejiminə keçirin.", o: "BMS operatoru" },
      early: { t: "Sistemlər çox tez işə salınır", c: () => "Artıq yük səhər tezdən (05:00–07:00), insanlar gəlməmiş yaranır: isitmə, soyutma və ya ventilyasiya lazım olandan erkən başlayır.", a: "Səhər hazırlığını iş qrafikinə bağlayın: zona ilk işçinin gəlişindən 30 dəqiqə əvvəl açılsın.", o: "BMS operatoru" },
      nonwork: { t: "Qeyri-iş günü bina gecə rejiminə keçmir", c: (f) => `Binada cəmi ~${Math.round(f.occ)} nəfər olduğu halda yük iş günü gecəsindən orta hesabla ~${f.avgKw.toFixed(1)} kVt yüksək qalır.`, a: "İş təqvimini BMS-ə yükləyin, növbətçiləri bir zonaya toplayın, rozetkalarda ağ siyahı tətbiq edin.", o: "BMS operatoru" },
    },
  },
  en: {
    tagline: "Building Energy Intelligence", login_title: "Welcome back", login_sub: "The energy manager's desk. It makes waste visible, routes it to an owner and proves the savings.",
    user: "Username", pass: "Password", enter: "Sign in", demo_enter: "Enter with demo", login_hint: "The password is stored only on this computer, hashed (SHA-256).", reg_title: "Create your account", reg_sub: "First time: choose your own username and password.", pass2: "Repeat password", reg_btn: "Create account", reg_err_len: "Password must be at least 6 characters", reg_err_match: "Passwords do not match", reg_err_user: "Enter a username", set_pass: "Change password", set_pass_ok: "Password changed", login_err: "Wrong username or password",
    offline_badge: "Fully offline · data never leaves this computer",
    p_overview: "Overview", p_receipts: "Waste receipts", p_equipment: "Equipment", p_zones: "Zones", p_reports: "Reports", p_data: "Data", p_settings: "Settings",
    s_pulse: "At a glance", s_twin: "Energy twin", s_months: "Months", s_open: "Open", s_closed: "Closed", s_owners: "Owners", s_groups: "Groups", s_finger: "Fingerprints",
    s_map: "Open-space map", s_duty: "Duty zone", s_rules: "Rules", s_files: "Files", s_eis: "EIS report", s_method: "Method", s_upload: "Upload", s_columns: "Columns", s_quality: "Quality",
    k_total: "Annual consumption", k_waste: "Detected waste", k_money: "Money lost", k_open: "Open issues", of_total: "of total use", co2: "CO₂", per_year: "yr", findings_n: "findings",
    tab_twin: "Actual vs twin", tab_heat: "Hour × day map", maximize: "Maximize", close: "Close", back_year: "← Whole year",
    actual: "Actual", expected: "Energy twin (expected)", waste: "Waste", normal: "Normal",
    hero_line: (w, p, a) => `This building wasted <b>${w}</b> this year — <b>${p}</b> of its use. Efficio could have caught and stopped <b>${a}</b> of it in time.`,
    demo_note: "Demo data. Upload your own Excel on the «Data» page.", real_note: (n) => `Loaded data: ${n}`,
    top_receipts: "Largest waste", see_all: "See all", delay_title: "The price of delay", delay_sub: "Efficio catches waste on the second day: the first two days are lost, every day after that is saving. Year-round recurring waste is avoidable in full.",
    caught: "Until detected", avoided: "Avoided", days: "days", workdays: "work days", nonwork_days: "non-work days",
    r_receipt: "Waste receipt", r_period: "Period", r_cause: "Likely cause", r_evidence: "Evidence: a normal day in the same conditions", r_owner: "Owner", r_action: "Recommended action", r_status: "Status", r_open: "Open", r_closed: "Closed", r_close: "Close", r_reopen: "Reopen", r_print: "PDF receipt", r_detect: "Detected on", r_days_open: "days open", r_none: "No receipts in this list.",
    r_twin_line: (d1, k1, d2, k2) => `${d1}: ${k1} · its twin ${d2}: ${k2}`,
    eq_title: "Equipment groups: normal vs excess use", eq_note: "The data has only the main meter. Splitting waste into groups is a fingerprint-based hypothesis: clashes are split half chiller / half boiler, non-work load half lighting-IT / half ventilation.",
    eq_dashed: "Dashed line — normal level", eq_solid: "Solid line — actual level",
    fp_title: "Waste fingerprint: excess load across 24 hours", fp_hours: "hour",
    z_title: "Open-space zones", z_time: "Time", z_day: "Day", z_people: "people", z_eco: "Eco mode", z_comfort: "Comfort", z_waste: "Comfort in empty zone", z_rule_now: "Today's BMS", z_rule_nebz: "Efficio rule",
    z_note: "Organisers' brief: 12 floors, every floor the same area, 55 rooms per floor. Room areas and layout, how people spread over zones and equipment start times are simulated; in production they come from badges, camera counters or Wi-Fi connections.",
    z_duty_title: "Consolidate duty staff into one zone", z_duty_sub: "On non-work days a few duty staff remain. If they all sit in one zone, every other zone can go into deep eco mode.",
    z_active: "Rooms kept on", z_hvac_share: "HVAC share of zone load (assumption)", z_extra: "Extra annual saving", z_rules_list: [
      ["15-minute hysteresis", "A zone changes mode only after 15 minutes at zero. A coffee break doesn't switch off the AC."],
      ["Pre-conditioning from schedule", "The schedule knows who comes tomorrow. The zone reaches comfort 30 minutes before arrival."],
      ["Personal late-leave margin", "Each person's 90th-percentile leave time over 2 months is learned; their zone stays ready until then."],
      ["Schedule vs turnstile mismatch", "40 scheduled but 5 in the building raises a separate alert."],
      ["Season lock", "In the transition temperature band, heating and cooling cannot run in the same zone at once."],
      ["Whitelist", "On non-work days all sockets switch off except fridges, servers and security."],
      ["When the link drops", "If a smart socket loses connection: heater off, fridge stays on."],
      ["Anonymous counting", "Cameras process on-device; no images or faces stored — only a number leaves."],
    ],
    rep_title: "Automatically generated files", rep_sub: "Every file is created on this computer from the open data.",
    rep_exec: "Executive summary", rep_exec_d: "One page: result, money, recommendations (PDF)", rep_eis: "EIS annual report", rep_eis_d: "For the national Energy Efficiency Information System (Excel)",
    rep_receipts: "Waste receipts", rep_receipts_d: "One page per finding (PDF)", rep_findings: "Findings table", rep_findings_d: "All anomalies with hourly evidence (Excel)", rep_make: "Create",
    pdf_hint: "In the print window choose «Save as PDF».",
    eis_intro: "The EIS report contains these sheets:", eis_sheets: ["Building", "Monthly consumption", "Detected waste", "Recommended measures", "Savings (M&V)"],
    method: [
      ["1. Reads any data", "Finds date, consumption, temperature, occupancy and day-type columns in any Excel/CSV by name and by values. You only confirm."],
      ["2. Learns the work calendar", "Decides from turnstile counts which days are work days — holidays and moved days are never typed in."],
      ["3. Finds each hour's twins", "The same occupancy level (empty / partial / full), the same temperature within ±0.75 °C and, when the building is full, the same hour. The median of these clean twin hours is that hour's norm. An empty non-work day is also compared with a work-day night: the building has already shown it can get down to that level."],
      ["4. Catches waste with a bucket rule", "For each part of the day the daily excess is poured into a bucket (CUSUM): one random day never fills it, several days in a row do. Accepted when the excess is ≥8% of the norm and ≥2× the normal spread. The spread is measured on the lower side only, so a wasteful year cannot spoil the norm."],
      ["5. Guesses the cause", "Learns the building's neutral temperature band itself. Excess growing with cooling load — chiller; flat in hot weather — ventilation; in mild weather — heating and cooling clash; in the cold — heaters; in an empty building — night, evening or weekend mode."],
      ["6. Writes receipts", "Prices every waste in manat with an owner and evidence, and measures savings with IPMVP logic."],
    ],
    up_title: "Drop an Excel or CSV file here", up_sub: "Several files at once: hourly consumption + equipment list. Nothing is sent to the internet.", up_pick: "Choose file", up_demo: "Load demo data", up_reading: "Reading…", up_err: "No hourly time series found in this file.",
    col_title: "Recognised columns", col_sub: "The program recognised the columns itself. Change them if wrong and recalculate.", col_recalc: "Recalculate", col_none: "— none —",
    c_time: "Date / time", c_hour: "Hour (separate)", c_kwh: "Consumption, kWh", c_temp: "Outdoor temperature", c_occ: "Occupancy", c_day: "Day type", c_whour: "Work / non-work hour",
    q_rows: "Rows", q_period: "Period", q_work: "Work days (learned)", q_nonwork: "Non-work days", q_acc: "Model accuracy (normal days)", q_bal: "Neutral temperature band (learned)", q_cool: "cooling", q_heat: "heating", q_time: "Compute time", q_excl: "Anomalous days left out of the model",
    set_title: "Settings", set_lang: "Language", set_tariff: "Electricity tariff, AZN/kWh", set_co2: "Grid emission factor, kg CO₂/kWh", set_cop: "Chiller COP", set_boiler: "Boiler efficiency", set_building: "Building name", set_logout: "Sign out",
    set_esp: "Physical traffic light (ESP32)", set_esp_d: "A USB-connected ESP32 changes colour with the building's state. Needs Chrome/Edge.", set_esp_btn: "Connect", set_esp_ok: "Connected", set_esp_no: "This browser doesn't support Web Serial",
    st_green: "Normal", st_yellow: "Suspicious", st_red: "Waste",
    chat_title: "Efficio assistant", chat_hello: "Hi! I've read the data. Ask about the biggest waste, total loss, weekends, any month, or what to do.", chat_ph: "Type a question…",
    chat_chips: ["What is the biggest waste?", "How much money did we lose?", "What happens on weekends?", "What happened in July?", "What should we do?"],
    gas_line: (m3) => `Extra gas burned by the boiler during clash episodes: about ${m3} m³ (assumptions: COP and boiler efficiency in Settings).`,
    months: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
    monthsFull: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
    m_title: "By month: actual, twin and waste",
    owners_title: "Waste owners", owners_sub: "Each receipt goes to a role. If not closed in 3 days it escalates one level up.", esc: "Escalation",
    T: {
      chiller: { t: "Cooling plant lost efficiency", c: (f) => `Work-hour use is +${Math.round(f.pct * 100)}% above expected, and the excess grows on hotter days. The chiller/VRF makes the same cold with more energy.`, a: "Clean condensers, check refrigerant level and compressor staging.", o: "Chief engineer (HVAC)" },
      ahu: { t: "Ventilation runs above need", c: () => "An almost flat excess in every work hour that does not grow with weather. Air-handler speed or schedule changed.", a: "Check the AHU drive and schedule; switch to CO₂-based control.", o: "HVAC operator" },
      heaters: { t: "Personal heaters switched on", c: () => "A flat excess in work hours during the coldest weeks. Central heating falls short and staff plug in electric heaters.", a: "Balance the heating system; move heaters to badge-linked smart sockets.", o: "Facilities department" },
      clash: { t: "Heating and cooling clash", c: () => "Excess in work hours during mild transition weather: cooling and heating run at the same time and cancel each other.", a: "Add a season lock in the BMS: heating or cooling by temperature band, never both.", o: "BMS operator" },
      night: { t: "Building stays on during work-day nights", c: () => "The excess sits in work-day evenings and nights, not in work hours: systems are not switched off after staff leave.", a: "Check the BMS night schedule; switch a floor to night mode after the last badge-out.", o: "BMS operator" },
      evening: { t: "Load does not drop after the work day", c: () => "The excess sits in work-day evenings (18:00–22:00): staff have left, but lights, ventilation or office equipment stay on.", a: "Check the BMS evening schedule; switch a floor to night mode after the last badge-out.", o: "BMS operator" },
      early: { t: "Systems start far too early", c: () => "The excess appears early in the morning (05:00–07:00), before people arrive: heating, cooling or ventilation start earlier than needed.", a: "Tie morning start-up to the schedule: a zone opens 30 minutes before the first arrival.", o: "BMS operator" },
      nonwork: { t: "Building never enters night mode on non-work days", c: (f) => `With only ~${Math.round(f.occ)} people inside, load stays ~${f.avgKw.toFixed(1)} kW above a work-day night.`, a: "Load the work calendar into the BMS, consolidate duty staff into one zone, whitelist sockets.", o: "BMS operator" },
    },
  },
  ru: {
    tagline: "Энергетический интеллект зданий", login_title: "Добро пожаловать", login_sub: "Рабочий стол энергоменеджера. Делает потери видимыми, передаёт их ответственному и доказывает экономию.",
    user: "Пользователь", pass: "Пароль", enter: "Войти", demo_enter: "Войти в демо", login_hint: "Пароль хранится только на этом компьютере в виде хэша (SHA-256).", reg_title: "Создайте учётную запись", reg_sub: "Впервые: выберите своё имя пользователя и пароль.", pass2: "Повторите пароль", reg_btn: "Создать", reg_err_len: "Пароль — минимум 6 символов", reg_err_match: "Пароли не совпадают", reg_err_user: "Введите имя пользователя", set_pass: "Сменить пароль", set_pass_ok: "Пароль изменён", login_err: "Неверный пользователь или пароль",
    offline_badge: "Полностью офлайн · данные не покидают компьютер",
    p_overview: "Обзор", p_receipts: "Квитанции потерь", p_equipment: "Оборудование", p_zones: "Зоны", p_reports: "Отчёты", p_data: "Данные", p_settings: "Настройки",
    s_pulse: "Сводка", s_twin: "Энергодвойник", s_months: "Месяцы", s_open: "Открытые", s_closed: "Закрытые", s_owners: "Ответственные", s_groups: "Группы", s_finger: "Отпечатки",
    s_map: "Карта open space", s_duty: "Зона дежурных", s_rules: "Правила", s_files: "Файлы", s_eis: "Отчёт EİS", s_method: "Методология", s_upload: "Загрузка", s_columns: "Столбцы", s_quality: "Качество",
    k_total: "Годовое потребление", k_waste: "Выявленные потери", k_money: "Потерянная сумма", k_open: "Открытые потери", of_total: "от общего", co2: "CO₂", per_year: "год", findings_n: "находок",
    tab_twin: "Факт vs двойник", tab_heat: "Карта час × день", maximize: "Развернуть", close: "Закрыть", back_year: "← Весь год",
    actual: "Факт", expected: "Энергодвойник (ожидаемое)", waste: "Потери", normal: "Норма",
    hero_line: (w, p, a) => `За год здание потеряло <b>${w}</b> — <b>${p}</b> потребления. Efficio могло вовремя поймать и предотвратить <b>${a}</b> из них.`,
    demo_note: "Демо-данные. Загрузите свой Excel на странице «Данные».", real_note: (n) => `Загружено: ${n}`,
    top_receipts: "Крупнейшие потери", see_all: "Все", delay_title: "Цена задержки", delay_sub: "Efficio ловит потери на второй день: первые два дня — потери, все следующие — экономия. Круглогодичные повторяющиеся потери предотвратимы полностью.",
    caught: "До обнаружения", avoided: "Предотвращено", days: "дн.", workdays: "рабочих дней", nonwork_days: "нерабочих дней",
    r_receipt: "Квитанция потерь", r_period: "Период", r_cause: "Вероятная причина", r_evidence: "Доказательство: обычный день в тех же условиях", r_owner: "Ответственный", r_action: "Рекомендуемое действие", r_status: "Статус", r_open: "Открыта", r_closed: "Закрыта", r_close: "Закрыть", r_reopen: "Открыть снова", r_print: "PDF квитанция", r_detect: "Обнаружено", r_days_open: "дн. открыта", r_none: "В этом списке квитанций нет.",
    r_twin_line: (d1, k1, d2, k2) => `${d1}: ${k1} · двойник ${d2}: ${k2}`,
    eq_title: "Группы оборудования: норма и перерасход", eq_note: "В данных только главный счётчик. Распределение потерь по группам — гипотеза по отпечатку: конфликт делится пополам между чиллером и котельной, нерабочая нагрузка — между освещением/ИТ и вентиляцией.",
    eq_dashed: "Пунктир — нормальный уровень", eq_solid: "Сплошная — фактический уровень",
    fp_title: "Отпечаток потерь: перерасход по 24 часам", fp_hours: "час",
    z_title: "Зоны open space", z_time: "Время", z_day: "День", z_people: "чел.", z_eco: "Эко-режим", z_comfort: "Комфорт", z_waste: "Комфорт в пустой зоне", z_rule_now: "Текущая BMS", z_rule_nebz: "Правило Efficio",
    z_note: "По указанию организаторов: 12 этажей одинаковой площади, на каждом 55 комнат. Площади и планировка комнат, распределение людей по зонам и время включения оборудования моделируются; в реальности — по пропускам, камерам-счётчикам или Wi-Fi.",
    z_duty_title: "Собрать дежурных в одной зоне", z_duty_sub: "В нерабочие дни остаются несколько дежурных. Если все в одной зоне, остальные переходят в глубокий эко-режим.",
    z_active: "Оставлено комнат", z_hvac_share: "Доля климата в нагрузке зоны (допущение)", z_extra: "Доп. годовая экономия", z_rules_list: [
      ["Гистерезис 15 минут", "Зона меняет режим только после 15 минут без людей. Кофе-брейк не выключает кондиционер."],
      ["Подготовка по графику", "График знает, кто придёт завтра. Зона выходит на комфорт за 30 минут до прихода."],
      ["Личный запас задержки", "Изучается 90-й перцентиль времени ухода каждого за 2 месяца; зона готова до этого времени."],
      ["График vs турникет", "40 по графику и 5 в здании — отдельный сигнал."],
      ["Сезонная блокировка", "В переходном диапазоне температур отопление и охлаждение не работают в одной зоне одновременно."],
      ["Белый список", "В нерабочие дни все розетки выключены, кроме холодильников, серверов и охраны."],
      ["Потеря связи", "Если умная розетка теряет связь: обогреватель выключен, холодильник включён."],
      ["Анонимный подсчёт", "Камера обрабатывает на месте; ни изображений, ни лиц — в систему уходит только число."],
    ],
    rep_title: "Автоматически создаваемые файлы", rep_sub: "Каждый файл создаётся на этом компьютере из открытых данных.",
    rep_exec: "Сводка для руководителя", rep_exec_d: "Одна страница: результат, деньги, рекомендации (PDF)", rep_eis: "Годовой отчёт EİS", rep_eis_d: "Для Информационной системы энергоэффективности (Excel)",
    rep_receipts: "Квитанции потерь", rep_receipts_d: "Страница на каждую находку (PDF)", rep_findings: "Таблица находок", rep_findings_d: "Все аномалии с почасовыми доказательствами (Excel)", rep_make: "Создать",
    pdf_hint: "В окне печати выберите «Сохранить как PDF».",
    eis_intro: "Отчёт EİS содержит листы:", eis_sheets: ["Здание", "Помесячное потребление", "Выявленные потери", "Рекомендуемые меры", "Экономия (M&V)"],
    method: [
      ["1. Читает любые данные", "Сам находит столбцы даты, потребления, температуры, людей и типа дня в любом Excel/CSV по названию и значениям."],
      ["2. Изучает календарь", "По турникету сам определяет рабочие дни — праздники и переносы вручную не вводятся."],
      ["3. Находит часам двойников", "Тот же уровень заполненности (пусто / частично / полно), та же температура ±0,75 °C и, когда здание заполнено, тот же час. Медиана этих чистых часов-двойников — норма часа. Пустой нерабочий день сравнивается и с ночью рабочего дня: здание уже показало, что может опуститься до этого уровня."],
      ["4. Ловит потери правилом ведра", "Для каждой части дня суточный перерасход копится в «ведре» (CUSUM): один случайный день его не наполняет, несколько дней подряд — наполняют. Принимается при перерасходе ≥8% нормы и ≥2 обычных разбросов. Разброс меряется только по нижней стороне, поэтому год с потерями не портит норму."],
      ["5. Угадывает причину", "Сам находит нейтральный диапазон температур здания. Перерасход растёт с нагрузкой охлаждения — чиллер; ровный в жару — вентиляция; в мягкую погоду — конфликт отопления и охлаждения; в холод — обогреватели; в пустом здании — ночной, вечерний или выходной режим."],
      ["6. Пишет квитанции", "Каждая потеря — в манатах, с ответственным и доказательством; экономия по логике IPMVP."],
    ],
    up_title: "Перетащите Excel или CSV сюда", up_sub: "Несколько файлов сразу: почасовое потребление + оборудование. Ничего не отправляется в интернет.", up_pick: "Выбрать файл", up_demo: "Загрузить демо", up_reading: "Чтение…", up_err: "В файле не найден почасовой ряд.",
    col_title: "Распознанные столбцы", col_sub: "Программа распознала столбцы сама. Исправьте при ошибке и пересчитайте.", col_recalc: "Пересчитать", col_none: "— нет —",
    c_time: "Дата / время", c_hour: "Час (отдельно)", c_kwh: "Потребление, кВт·ч", c_temp: "Наружная температура", c_occ: "Число людей", c_day: "Тип дня", c_whour: "Рабочий / нерабочий час",
    q_rows: "Строк", q_period: "Период", q_work: "Рабочих дней (выучено)", q_nonwork: "Нерабочих дней", q_acc: "Точность модели (обычные дни)", q_bal: "Нейтральный диапазон температур (выучен)", q_cool: "охлаждение", q_heat: "отопление", q_time: "Время расчёта", q_excl: "Аномальные дни, исключённые из модели",
    set_title: "Настройки", set_lang: "Язык", set_tariff: "Тариф, AZN/кВт·ч", set_co2: "Коэффициент выбросов, кг CO₂/кВт·ч", set_cop: "COP чиллера", set_boiler: "КПД котла", set_building: "Название здания", set_logout: "Выйти",
    set_esp: "Физический светофор (ESP32)", set_esp_d: "ESP32 по USB меняет цвет по состоянию здания. Нужен Chrome/Edge.", set_esp_btn: "Подключить", set_esp_ok: "Подключено", set_esp_no: "Браузер не поддерживает Web Serial",
    st_green: "Норма", st_yellow: "Подозрение", st_red: "Потери",
    chat_title: "Помощник Efficio", chat_hello: "Здравствуйте! Я прочитал данные. Спросите о крупнейшей потере, общей сумме, выходных, любом месяце или что делать.", chat_ph: "Введите вопрос…",
    chat_chips: ["Какая потеря крупнейшая?", "Сколько денег потеряно?", "Что происходит в выходные?", "Что было в июле?", "Что нам делать?"],
    gas_line: (m3) => `Дополнительный газ котла в эпизодах конфликта: около ${m3} м³ (допущения: COP и КПД котла в Настройках).`,
    months: ["Янв", "Фев", "Мар", "Апр", "Май", "Июн", "Июл", "Авг", "Сен", "Окт", "Ноя", "Дек"],
    monthsFull: ["январь", "февраль", "март", "апрель", "май", "июнь", "июль", "август", "сентябрь", "октябрь", "ноябрь", "декабрь"],
    m_title: "По месяцам: факт, двойник и потери",
    owners_title: "Ответственные за потери", owners_sub: "Каждая квитанция идёт роли. Не закрыта за 3 дня — эскалация на уровень выше.", esc: "Эскалация",
    T: {
      chiller: { t: "Холодильная установка потеряла эффективность", c: (f) => `В рабочие часы потребление на +${Math.round(f.pct * 100)}% выше ожидаемого, и перерасход растёт в жаркие дни. Чиллер/VRF тратит больше энергии на тот же холод.`, a: "Очистить конденсаторы, проверить хладагент и ступени компрессора.", o: "Главный инженер (HVAC)" },
      ahu: { t: "Вентиляция работает сильнее нужного", c: () => "Почти постоянный перерасход в каждый рабочий час, не зависящий от погоды. Изменилась скорость или график приточной установки.", a: "Проверить частотник и график AHU; перейти на управление по CO₂.", o: "Оператор HVAC" },
      heaters: { t: "Включены личные обогреватели", c: () => "Ровный перерасход в рабочие часы в самые холодные недели. Центрального отопления не хватает, сотрудники включают обогреватели.", a: "Сбалансировать отопление; перевести обогреватели на умные розетки, привязанные к пропускам.", o: "Хозяйственный отдел" },
      clash: { t: "Конфликт отопления и охлаждения", c: () => "Перерасход в рабочие часы в мягкую переходную погоду: охлаждение и отопление работают одновременно.", a: "Сезонная блокировка в BMS: по диапазону температур либо отопление, либо охлаждение.", o: "Оператор BMS" },
      night: { t: "Ночью в рабочие дни здание не выключается", c: () => "Перерасход приходится на вечера и ночи рабочих дней, а не на рабочие часы: системы не выключаются после ухода сотрудников.", a: "Проверить ночной график BMS; переводить этаж в ночной режим после последнего выхода по пропуску.", o: "Оператор BMS" },
      evening: { t: "После рабочего дня нагрузка не снижается", c: () => "Перерасход приходится на вечер рабочих дней (18:00–22:00): сотрудники ушли, а свет, вентиляция или офисная техника остаются включёнными.", a: "Проверить вечерний график BMS; переводить этаж в ночной режим после последнего выхода по пропуску.", o: "Оператор BMS" },
      early: { t: "Системы включаются слишком рано", c: () => "Перерасход появляется рано утром (05:00–07:00), до прихода людей: отопление, охлаждение или вентиляция стартуют раньше нужного.", a: "Привязать утренний запуск к графику: зона открывается за 30 минут до первого прихода.", o: "Оператор BMS" },
      nonwork: { t: "В нерабочие дни здание не уходит в ночной режим", c: (f) => `При ~${Math.round(f.occ)} людях нагрузка на ~${f.avgKw.toFixed(1)} кВт выше рабочей ночи.`, a: "Загрузить календарь в BMS, собрать дежурных в одной зоне, белый список розеток.", o: "Оператор BMS" },
    },
  },
};

/* ===================== IO: xlsx/csv reader, xlsx writer (no libraries, offline) ===================== */

const SOL = {
  az: {
    p: "Həllər", s_where: "Harada və nə vaxt", s_prevent: "Qarşısını almaq", s_compare: "Müqayisə",
    where_title: "İsrafın xəritəsi: ilin hər günü", where_sub: "Hər xana bir gündür. Rəng israfın növünü, tündlük gücünü göstərir. Boz xanalar qeyri-iş günləridir.",
    hw_title: "Həftənin günü × saat: israf harada cəmlənir", where_loc: "Harada", where_when: "Nə vaxt", where_hours: "Saatlar", where_days: "Həftənin günləri", where_temp: "Hava", where_per_day: "Gündə orta", where_worst: "Ən pis gün", where_equip: "Avadanlıq",
    where_note: "Yer avadanlıq faylı və israfın barmaq izi əsasında təyin olunur. Alt-sayğac olmadan bu, ölçmə deyil, əsaslandırılmış fərziyyədir.",
    catch_title: "Necə tutulur", catch_how: "Efficio necə tutdu", catch_rule: "Erkən xəbərdarlıq qaydası", catch_sensor: "Dəqiq tutmaq üçün sensor",
    ideas: "Qarşısını alma ideyaları", eff: "Effekt", save_y: "İllik qənaət", capex: "Xərc", payback: "Geri ödəmə", time: "Müddət", diff: "Çətinlik", select: "Plana əlavə et", in_plan: "Planda",
    d1: "Asan", d2: "Orta", d3: "Çətin", wk: "həftə", yr: "il", mo: "ay", immediate: "dərhal",
    cmp_title: "İdeyaların müqayisəsi", cmp_sub: "Hər dairə bir ideyadır: sağa getdikcə bahalı, yuxarı getdikcə qənaəti çox. Sol-yuxarı künc ən sərfəlidir. Dairənin ölçüsü tətbiq müddətini göstərir.",
    cmp_rank: "Sıralama", cmp_by: "Sırala", by_payback: "Geri ödəmə", by_save: "Qənaət", by_cost: "Xərc",
    plan_title: "Seçilmiş plan", plan_sub: "Eyni israfa bir neçə tədbir tətbiq olunanda effektlər toplanmır, ardıcıl azalır: 1 − (1−e₁)(1−e₂)…", plan_cost: "Ümumi xərc", plan_save: "İllik qənaət", plan_pb: "Geri ödəmə", plan_cover: "Qarşısı alınan israf", plan_export: "Planı Excel-ə yüklə", plan_empty: "Plan boşdur. «Qarşısını almaq» səhifəsində ideyaları seçin.",
    assume: "Xərclər Bakı bazarı üçün təxmini aralıqdır və redaktə oluna bilər. Qənaət israfın gələn il eyni şəkildə təkrarlanacağı fərziyyəsi ilə hesablanır.",
    edit_cost: "Xərci dəyiş (AZN)", applies: "Tətbiq olunur", none: "—",
    LOC: { chiller: "Çiller qurğusu — dam / texniki otaq", ahu: "Hava ötürücü qurğular (AHU) — texniki mərtəbə və ventilyasiya xətləri", heaters: "İş zonaları — mərkəzi istiliyin zəif çatdığı open space və kabinetlər", clash: "İqlim sistemi — çiller və qazanxana eyni vaxtda, bütün mərtəbələr", night: "Bütün mərtəbələr — işıq, ventilyasiya, İT avadanlığı", nonwork: "Bütün bina — növbətçi zonasından kənar mərtəbələr" },
    CATCH: {
      chiller: ["Ardıcıl iş günlərində artıq yük isti günlərdə daha çox böyüdü (temperatur ilə korrelyasiya).", "Çillerin kVt-ı ilə soyutma yükünün nisbəti 3 iş günü ardıcıl 15%-dən çox artsa — xəbərdarlıq.", "Çiller panelinə alt-sayğac + soyuq su giriş/çıxış temperaturu (COP ölçümü)."],
      ahu: ["İş saatlarında sabit artıq yük, hava ilə böyümür.", "İş saatlarında baza yükü 5 iş günündən 4-ündə 1σ-dan yuxarıdırsa — xəbərdarlıq.", "AHU tezlik çeviricisindən Hz/kVt məlumatı və otaqlarda CO₂ sensoru."],
      heaters: ["İlin ən soyuq dövründə iş saatlarında sabit artıq yük.", "Soyuq günlərdə iş saatı yükü eyni temperaturlu əvvəlki günlərdən 10%+ yüksəkdirsə — xəbərdarlıq.", "Ölçmə funksiyalı ağıllı rozetkalar (qızdırıcılar qoşulan yerlərdə)."],
      clash: ["Mülayim havada iş saatlarında artıq yük — nə isti, nə soyuq.", "Xarici temperatur keçid aralığındadırsa və həm çiller, həm qazan işləyirsə — dərhal xəbərdarlıq.", "BMS-dən çiller və qazan iş siqnalları (on/off)."],
      night: ["Artıq yük iş saatlarında deyil, axşam və gecədədir.", "Son turniket çıxışından 1 saat sonra yük gecə səviyyəsinə düşmürsə — xəbərdarlıq.", "Turniket sistemi ilə inteqrasiya + mərtəbə alt-sayğacları."],
      nonwork: ["Qeyri-iş günlərində binada 2–6 nəfər olduğu halda yük iş günü gecəsindən yüksəkdir.", "Qeyri-iş günü saat 10:00-a qədər yük gecə səviyyəsinə düşmürsə — xəbərdarlıq.", "İş təqvimi BMS-də + mərtəbə alt-sayğacları."],
    },
  },
  en: {
    p: "Solutions", s_where: "Where & when", s_prevent: "Prevention", s_compare: "Compare",
    where_title: "Waste map: every day of the year", where_sub: "Each cell is a day. Colour shows the type of waste, darkness its size. Grey cells are non-work days.",
    hw_title: "Weekday × hour: where waste concentrates", where_loc: "Where", where_when: "When", where_hours: "Hours", where_days: "Weekdays", where_temp: "Weather", where_per_day: "Per day", where_worst: "Worst day", where_equip: "Equipment",
    where_note: "Location is inferred from the equipment file and the waste fingerprint. Without sub-meters it is a reasoned hypothesis, not a measurement.",
    catch_title: "How it is caught", catch_how: "How Efficio caught it", catch_rule: "Early-warning rule", catch_sensor: "Sensor to catch it exactly",
    ideas: "Prevention ideas", eff: "Effect", save_y: "Annual saving", capex: "Cost", payback: "Payback", time: "Time", diff: "Difficulty", select: "Add to plan", in_plan: "In plan",
    d1: "Easy", d2: "Medium", d3: "Hard", wk: "wk", yr: "yr", mo: "mo", immediate: "immediate",
    cmp_title: "Comparing the ideas", cmp_sub: "Each circle is an idea: further right costs more, higher saves more. The top-left corner pays back fastest. Circle size shows implementation time.",
    cmp_rank: "Ranking", cmp_by: "Sort", by_payback: "Payback", by_save: "Saving", by_cost: "Cost",
    plan_title: "Selected plan", plan_sub: "When several measures hit the same waste, effects don't add up, they compound: 1 − (1−e₁)(1−e₂)…", plan_cost: "Total cost", plan_save: "Annual saving", plan_pb: "Payback", plan_cover: "Waste prevented", plan_export: "Download plan (Excel)", plan_empty: "The plan is empty. Pick ideas on the «Prevention» page.",
    assume: "Costs are indicative ranges for the Baku market and can be edited. Savings assume the waste would repeat the same way next year.",
    edit_cost: "Edit cost (AZN)", applies: "Applies to", none: "—",
    LOC: { chiller: "Chiller plant — roof / plant room", ahu: "Air handling units (AHU) — plant floor and ventilation risers", heaters: "Work zones — open spaces and offices where central heat falls short", clash: "HVAC — chiller and boiler running together, all floors", night: "All floors — lighting, ventilation, IT", nonwork: "Whole building — floors outside the duty zone" },
    CATCH: {
      chiller: ["Over consecutive work days the excess grew on hotter days (correlates with temperature).", "Alert if chiller kW per unit of cooling load rises >15% for 3 work days in a row.", "Sub-meter on the chiller panel + chilled-water supply/return temperature (COP)."],
      ahu: ["A flat excess in work hours that does not grow with weather.", "Alert if work-hour base load is >1σ high on 4 of 5 work days.", "Hz/kW from the AHU drive and CO₂ sensors in rooms."],
      heaters: ["A flat work-hour excess in the coldest weeks of the year.", "Alert if work-hour load on cold days is 10%+ above earlier days at the same temperature.", "Smart sockets with metering where heaters are plugged in."],
      clash: ["Work-hour excess in mild weather — neither hot nor cold.", "Immediate alert if outdoor temperature is in the transition band and both chiller and boiler run.", "Chiller and boiler run signals (on/off) from the BMS."],
      night: ["The excess sits in evenings and nights, not in work hours.", "Alert if load is not at night level 1 hour after the last badge-out.", "Turnstile integration + floor sub-meters."],
      nonwork: ["On non-work days with 2–6 people inside, load stays above a work-day night.", "Alert if load is not at night level by 10:00 on a non-work day.", "Work calendar in the BMS + floor sub-meters."],
    },
  },
  ru: {
    p: "Решения", s_where: "Где и когда", s_prevent: "Предотвращение", s_compare: "Сравнение",
    where_title: "Карта потерь: каждый день года", where_sub: "Каждая клетка — день. Цвет — тип потерь, насыщенность — величина. Серые клетки — нерабочие дни.",
    hw_title: "День недели × час: где сосредоточены потери", where_loc: "Где", where_when: "Когда", where_hours: "Часы", where_days: "Дни недели", where_temp: "Погода", where_per_day: "В среднем в день", where_worst: "Худший день", where_equip: "Оборудование",
    where_note: "Место определяется по файлу оборудования и отпечатку потерь. Без подсчётчиков это обоснованная гипотеза, а не измерение.",
    catch_title: "Как ловится", catch_how: "Как Efficio поймало", catch_rule: "Правило раннего оповещения", catch_sensor: "Датчик для точного обнаружения",
    ideas: "Идеи предотвращения", eff: "Эффект", save_y: "Экономия в год", capex: "Затраты", payback: "Окупаемость", time: "Срок", diff: "Сложность", select: "В план", in_plan: "В плане",
    d1: "Легко", d2: "Средне", d3: "Сложно", wk: "нед.", yr: "г.", mo: "мес.", immediate: "сразу",
    cmp_title: "Сравнение идей", cmp_sub: "Каждый круг — идея: правее дороже, выше больше экономии. Левый верхний угол окупается быстрее всего. Размер круга — срок внедрения.",
    cmp_rank: "Рейтинг", cmp_by: "Сортировка", by_payback: "Окупаемость", by_save: "Экономия", by_cost: "Затраты",
    plan_title: "Выбранный план", plan_sub: "Если несколько мер действуют на одну потерю, эффекты не складываются, а перемножаются: 1 − (1−e₁)(1−e₂)…", plan_cost: "Общие затраты", plan_save: "Экономия в год", plan_pb: "Окупаемость", plan_cover: "Предотвращено потерь", plan_export: "Скачать план (Excel)", plan_empty: "План пуст. Выберите идеи на странице «Предотвращение».",
    assume: "Затраты — ориентировочные диапазоны для рынка Баку, их можно изменить. Экономия рассчитана при допущении, что потери повторятся в следующем году.",
    edit_cost: "Изменить затраты (AZN)", applies: "Применяется к", none: "—",
    LOC: { chiller: "Чиллерная — кровля / техпомещение", ahu: "Приточные установки (AHU) — техэтаж и вентиляционные стояки", heaters: "Рабочие зоны — open space и кабинеты, где не хватает центрального тепла", clash: "Климат — чиллер и котельная одновременно, все этажи", night: "Все этажи — освещение, вентиляция, ИТ", nonwork: "Всё здание — этажи вне зоны дежурных" },
    CATCH: {
      chiller: ["В последовательные рабочие дни перерасход рос в жаркие дни (корреляция с температурой).", "Оповещение, если кВт чиллера на единицу холодильной нагрузки растёт >15% 3 рабочих дня подряд.", "Подсчётчик на щите чиллера + температура подачи/обратки (COP)."],
      ahu: ["Ровный перерасход в рабочие часы, не зависящий от погоды.", "Оповещение, если базовая нагрузка в рабочие часы >1σ в 4 из 5 рабочих дней.", "Гц/кВт с частотника AHU и датчики CO₂ в помещениях."],
      heaters: ["Ровный перерасход в рабочие часы в самые холодные недели.", "Оповещение, если в холод нагрузка на 10%+ выше прежних дней при той же температуре.", "Умные розетки с учётом там, где включены обогреватели."],
      clash: ["Перерасход в рабочие часы в мягкую погоду.", "Мгновенное оповещение, если температура в переходном диапазоне и работают и чиллер, и котёл.", "Сигналы работы чиллера и котла из BMS."],
      night: ["Перерасход вечером и ночью, а не в рабочие часы.", "Оповещение, если через час после последнего выхода нагрузка не на ночном уровне.", "Интеграция с турникетом + подсчётчики по этажам."],
      nonwork: ["В нерабочие дни при 2–6 людях нагрузка выше рабочей ночи.", "Оповещение, если к 10:00 нерабочего дня нагрузка не на ночном уровне.", "Календарь в BMS + подсчётчики по этажам."],
    },
  },
};

for (const l of ["az", "en", "ru"]) Object.assign(I18N[l], { p_solutions: SOL[l].p, s_where: SOL[l].s_where, s_prevent: SOL[l].s_prevent, s_compare: SOL[l].s_compare });

/* AI analysis page (Python ML engine) */
Object.assign(I18N.az, { p_ai: "Süni intellekt", s_ai_find: "Tapıntılar", s_ai_cause: "Kök səbəblər", s_ai_model: "Model və bağlantı" });
Object.assign(I18N.en, { p_ai: "AI analysis", s_ai_find: "Findings", s_ai_cause: "Root causes", s_ai_model: "Model & connection" });
Object.assign(I18N.ru, { p_ai: "ИИ-анализ", s_ai_find: "Находки", s_ai_cause: "Причины", s_ai_model: "Модель и связь" });

/* Sections from the teammate's Vatora dashboard (same names as his) */
Object.assign(I18N.az, { p_flow: "İsraf necə tapıldı", p_optimize: "Optimallaşdırma", p_clean: "Təmizləmə", s_flowmap: "16 addım", s_bank: "Gün-gün sübut", s_ai: "Süni intellekt (XGBoost)", s_optsim: "Simulyator", s_optmeth: "Metodika", s_optprev: "Təkrarlanmanın qarşısı", s_sched: "Qrafiklər", s_meter: "Sayğac yoxlaması", s_self: "Qaydanın özünü təmizləməsi", s_g14: "Model keyfiyyəti (ASHRAE G14)" });
Object.assign(I18N.en, { p_flow: "How the waste was found", p_optimize: "Optimization", p_clean: "Cleaning", s_flowmap: "16 steps", s_bank: "Day-by-day proof", s_ai: "AI (XGBoost)", s_optsim: "Simulator", s_optmeth: "Method", s_optprev: "Preventing repeats", s_sched: "Schedules", s_meter: "Meter checks", s_self: "Rule self-cleaning", s_g14: "Model quality (ASHRAE G14)" });
Object.assign(I18N.ru, { p_flow: "Как найдены потери", p_optimize: "Оптимизация", p_clean: "Очистка", s_flowmap: "16 шагов", s_bank: "Доказательство по дням", s_ai: "ИИ (XGBoost)", s_optsim: "Симулятор", s_optmeth: "Методика", s_optprev: "Предотвращение", s_sched: "Графики", s_meter: "Проверка счётчика", s_self: "Самоочистка правила", s_g14: "Качество модели (ASHRAE G14)" });

export { I18N, SOL };

Object.assign(I18N.az, { p_idea: "Əsas ideya", s_ideaba: "Əvvəl və sonra", s_ideapct: "Faizlər → dəqiq rəqəm", s_ideahow: "Necə hesablandı" });
Object.assign(I18N.en, { p_idea: "Main idea", s_ideaba: "Before and after", s_ideapct: "Percentages → exact figures", s_ideahow: "How it was computed" });
Object.assign(I18N.ru, { p_idea: "Основная идея", s_ideaba: "До и после", s_ideapct: "Проценты → точные цифры", s_ideahow: "Как посчитано" });

/* finding types the engine can produce that the first texts lacked (from the teammate's dictionary) */
Object.assign(I18N.az.T, {
  allday: { t: "Bütün gün (24 saat) artıq yük", c: (f) => `İş saatlarında, gecə və axşam eyni günlərdə eyni güclü (~${Math.round(f.avgKw)} kVt) artıq yük var: bir avadanlıq gecə-gündüz işləyir.`, a: "24 saat işləyən avadanlığı tapın: server otağı kondisioneri, nasos, ventilyasiya; əl rejimində qalan qurğuları yoxlayın.", o: "Baş mühəndis" },
  hvac: { t: "Əsas istilik/soyuq sisteminin səmərəliliyi düşüb", c: (f) => `İş saatlarında istehlak gözləniləndən +${Math.round(f.pct * 100)}% yüksəkdir və artıq yük binanın öz yükü ilə birlikdə böyüyür. Faylda temperatur olmadığı üçün bunun soyutma, yoxsa isitmə olduğu ayrıca deyilə bilmir.`, a: "Çiller/VRF və qazanxananın rejimini, filtrləri və nasosları yoxlayın.", o: "Baş mühəndis (HVAC)" },
  base: { t: "İş saatlarında sabit əlavə yük", c: (f) => `İş saatlarında istehlak gözləniləndən +${Math.round(f.pct * 100)}% yüksəkdir, artım yükdən asılı deyil. Adətən ventilyasiyanın tam gücdə və ya əl rejimində qalması, söndürülməyən avadanlıq.`, a: "AHU rejimini və BMS cədvəlini yoxlayın, əl rejimində qalan avadanlığı tapın.", o: "Baş mühəndis (HVAC)" }
});
Object.assign(I18N.en.T, {
  allday: { t: "All-day (24 h) excess load", c: (f) => `The same extra load (~${Math.round(f.avgKw)} kW) appears in work hours, at night and in the evening on the same days: one piece of equipment runs around the clock.`, a: "Find the equipment running 24 h: server-room AC, pumps, ventilation; check units left in manual mode.", o: "Chief engineer" },
  hvac: { t: "Main heating/cooling plant lost efficiency", c: (f) => `Work-hour use is +${Math.round(f.pct * 100)}% above expected and the excess grows with the building's own load. The file has no temperature, so cooling and heating cannot be told apart.`, a: "Check chiller/VRF and boiler staging, filters and pumps.", o: "Chief engineer (HVAC)" },
  base: { t: "Flat extra load in work hours", c: (f) => `Work-hour use is +${Math.round(f.pct * 100)}% above expected and the excess does not follow the load. Usually ventilation left at full speed or in manual mode, or equipment not switched off.`, a: "Check AHU mode and the BMS schedule; find equipment left in manual mode.", o: "Chief engineer (HVAC)" }
});
Object.assign(I18N.ru.T, {
  allday: { t: "Круглосуточная лишняя нагрузка", c: (f) => `Одинаковая лишняя нагрузка (~${Math.round(f.avgKw)} кВт) в рабочие часы, ночью и вечером в одни и те же дни: оборудование работает круглосуточно.`, a: "Найдите оборудование, работающее 24 ч: кондиционер серверной, насосы, вентиляция; проверьте ручной режим.", o: "Главный инженер" },
  hvac: { t: "Основная система тепла/холода потеряла эффективность", c: (f) => `В рабочие часы потребление на +${Math.round(f.pct * 100)}% выше ожидаемого, и перерасход растёт вместе с нагрузкой здания. В файле нет температуры, поэтому охлаждение и отопление не различить.`, a: "Проверить ступени чиллера/VRF и котла, фильтры и насосы.", o: "Главный инженер (HVAC)" },
  base: { t: "Ровная добавочная нагрузка в рабочие часы", c: (f) => `В рабочие часы потребление на +${Math.round(f.pct * 100)}% выше ожидаемого, перерасход не зависит от нагрузки. Обычно вентиляция на полной мощности или в ручном режиме, невыключенное оборудование.`, a: "Проверить режим AHU и расписание BMS; найти оборудование в ручном режиме.", o: "Главный инженер (HVAC)" }
});
Object.assign(I18N.az, { s_ideacost: "Xərc və geri ödəmə" });
Object.assign(I18N.en, { s_ideacost: "Cost and payback" });
Object.assign(I18N.ru, { s_ideacost: "Затраты и окупаемость" });
Object.assign(I18N.az, { s_ideazones: "Otaqlar və zonalar" });
Object.assign(I18N.en, { s_ideazones: "Rooms and zones" });
Object.assign(I18N.ru, { s_ideazones: "Комнаты и зоны" });

Object.assign(I18N.az, { s_ideaapply: "Tətbiq və məhdudiyyətlər" });
Object.assign(I18N.en, { s_ideaapply: "Rollout and limits" });
Object.assign(I18N.ru, { s_ideaapply: "Внедрение и ограничения" });
