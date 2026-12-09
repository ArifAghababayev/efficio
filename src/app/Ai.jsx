/* "AI analysis": results from the Python ML engine (XGBoost energy twin + SHAP), served by ml/api.py. */
import { useEffect, useMemo, useRef, useState } from "react";
import { BrainCircuit, Play, RotateCw, Upload, PlugZap, CircleCheck, CircleAlert, ThumbsUp, ThumbsDown, Download } from "lucide-react";
import { useApp } from "../store.jsx";
import { Button, Panel, Seg, Legend, Tip, useSize, go } from "../ui.jsx";
import { CHART_COLORS as C } from "../charts.jsx";
import { niceMax } from "../core/format.js";
import { apiBase, isRemote } from "../core/ml.js";
import { getLabels, setLabel, exportLabels } from "../core/labels.js";

const AXIS = { fontSize: 11, fill: C.axis, fontFamily: "var(--font-mono)" };

/* ── page text, AZ / EN / RU ── */
const L = {
  az: {
    off_t: "ML mühərriki işləmir", off_s: "Süni intellekt analizi Python serverində işləyir. Onu öz kompüterinizdə başladın, səhifə özü qoşulacaq.",
    on_t: "ML mühərriki qoşulub", on_s: "XGBoost enerji əkizi hazırdır. Nümunə binanı analiz edin və ya «Data» səhifəsindən öz faylınızı yükləyin.",
    run_sample: "Nümunə binanı analiz et", upload: "Öz faylımı yüklə", retry: "Yenidən yoxla", rerun: "Yenidən hesabla", busy: "XGBoost modeli öyrədilir və hər saat yoxlanılır…",
    steps: "Yeni PowerShell pəncərəsində:", err: "Xəta", src: "Mənbə",
    k_waste: "Aşkarlanan israf", k_cost: "İsrafın dəyəri", k_pot: "Mümkün qənaət", k_co2: "Qarşısı alına bilən CO₂", of_el: "elektrikin", in_days: (d) => `${d} gündə`, prevent: (a) => `bu dövrdə ${a} qarşısı alına bilərdi`, wasted: (x) => `dövrdə ${x} t israf`, gas: "qaz", per_yr: "/il",
    chart_t: "Faktiki və gözlənilən istehlak", chart_s: "Gözlənilən istehlak eyni saat, hava və adam sayı üçün XGBoost modelinin proqnozudur. Hər gün o günü görməmiş modellə proqnozlaşdırılır.",
    actual: "Faktiki", expected: "Gözlənilən (XGBoost)", waste: "İsraf", daily: "Günlük", hourly: "Saatlıq",
    list_t: "Tapıntılar və addımlar", list_s: "Pul itkisinə görə sıralanıb. Binada hər hansı dəyişiklikdən əvvəl məsul şəxs təsdiq etməlidir.",
    equip: "Ehtimal olunan avadanlıq", eq_t: "Avadanlıq üzrə israf", eq_s: "Hər tapıntının israfı onun səbəbinə uyğun avadanlıq qruplarına, illik istehlak payına görə bölünür.", eq_check: (p) => `Alt-sayğacların cəmi əsas sayğacın ${p}-i`, eq_th: ["Avadanlıq qrupu", "İllik kVt·saat", "Pay", "İsraf kVt·saat", "İsraf AZN", "Qrupun israf faizi"], eq_none: "Avadanlıq faylı yüklənməyib. «Data» səhifəsində saatlıq faylla birlikdə avadanlıq faylını da seçin.", files_t: "Yüklənmiş fayllar", role: { hourly: "saatlıq data", equipment: "avadanlıq cədvəli", ignored: "istifadə olunmadı" }, fb_q: "Bu, həqiqətən israfdır?", fb_real: "Düzdür", fb_false: "Səhv həyəcan", fb_cause: "Səbəb başqadır:", fb_pick: "səbəbi seçin", fb_undo: "geri al", fb_saved_real: "Düzdür kimi qeyd olundu", fb_saved_false: "Səhv həyəcan kimi qeyd olundu", fb_t: "Komanda rəyi: süni intellekti öyrədin", fb_s: (n, m) => `${m} tapıntıdan ${n}-i qiymətləndirilib. Rəyləriniz bu brauzerdə saxlanılır. Faylı yükləyin və GitHub-da ml/labels qovluğuna əlavə edin: GitHub Action parametrləri avtomatik yeniləyəcək.`, fb_name: "Adınız", fb_dl: "Rəyləri yüklə (JSON)", fb_done: (f) => `Yükləndi: ${f}`, remote: "Bu tab faylı ML serverinə göndərir (Vercel). Digər bölmələr data-nı yalnız bu kompüterdə emal edir.", waking: "Server oyanır, ilk dəfə 10–20 saniyə çəkə bilər…", saving: (a, p, e, r) => `İtki ${a} → həll ${p} qənaət edir (${e}), qalır ${r}`, saves: "Qənaət", inspect: "əvvəl yerində yoxlayın", of: "itkidən", evidence: "Sübut", drivers: "SHAP: israfı artıran şərtlər", owner: "Məsul", conf: { high: "yüksək etibar", medium: "orta etibar", low: "aşağı etibar · əvvəl yoxlayın" },
    hours: "saat", days: "gün", none: "Normal səs-küydən yuxarı israf tapılmadı.",
    cause_t: "Kök səbəblərə görə israf", cause_s: "Hər tapıntı qaydalarla bir səbəbə bağlanır: vaxt, adam sayı, temperatur, qazın da artıb-artmaması, artımın böyüyüb-böyüməməsi.",
    th: ["Səbəb", "Tapıntı", "kVt·saat", "Qaz m³", "AZN", "Qənaət"],
    m_twin: "Enerji əkizinin dəqiqliyi", m_ok: "ASHRAE Guideline 14 həddinə uyğundur", m_bad: "ASHRAE həddindən zəifdir, rəqəmləri təxmini qəbul edin",
    m_cv: "CV(RMSE)", m_nmbe: "NMBE", m_hours: "Yoxlanılan təmiz saatlar", m_gas: "Qaz modeli", m_time: "Hesablama vaxtı",
    m_file: "Fayl necə oxundu", m_header: "Başlıq sətri", m_wd: "İş günü məlumatı", m_gaps: "Doldurulan boşluqlar", m_field: "Sahə", m_col: "Sizin sütun",
    m_server: "ML server ünvanı", m_server_s: "Defolt: bu kompüter (localhost:8000). Data kompüterdən çıxmır. Başqa ünvan yazsanız, fayl həmin serverə göndəriləcək.", m_save: "Saxla və yoxla",
    wd_src: { file: "fayldan", occupancy: "adam sayından", weekday: "həftə günündən" },
  },
  en: {
    off_t: "The ML engine is not running", off_s: "AI analysis runs in a Python server. Start it on your computer and this page connects by itself.",
    on_t: "ML engine connected", on_s: "The XGBoost energy twin is ready. Analyse the sample building, or upload your own file on the Data page.",
    run_sample: "Analyse the sample building", upload: "Upload my file", retry: "Check again", rerun: "Recalculate", busy: "Training the XGBoost model and scanning every hour…",
    steps: "In a new PowerShell window:", err: "Error", src: "Source",
    k_waste: "Waste detected", k_cost: "Cost of waste", k_pot: "Potential savings", k_co2: "Avoidable CO₂", of_el: "of electricity", in_days: (d) => `in ${d} days`, prevent: (a) => `${a} preventable in this period`, wasted: (x) => `${x} t wasted in period`, gas: "gas", per_yr: "/yr",
    chart_t: "Actual vs expected consumption", chart_s: "Expected = the XGBoost model's forecast for the same hour, weather and occupancy. Each day is predicted by a model that never saw it.",
    actual: "Actual", expected: "Expected (XGBoost)", waste: "Waste", daily: "Daily", hourly: "Hourly",
    list_t: "Findings and actions", list_s: "Ranked by money you can stop losing. A responsible person confirms each action before anything changes in the building.",
    equip: "Likely equipment", eq_t: "Waste by equipment", eq_s: "Each finding's waste is split between the equipment groups its cause points to, in proportion to their annual use.", eq_check: (p) => `Sub-meters add up to ${p} of the main meter`, eq_th: ["Equipment group", "Annual kWh", "Share", "Waste kWh", "Waste AZN", "Group's waste rate"], eq_none: "No equipment file uploaded. On the Data page, select the equipment file together with the hourly file.", files_t: "Uploaded files", role: { hourly: "hourly data", equipment: "equipment table", ignored: "not used" }, fb_q: "Is this real waste?", fb_real: "Correct", fb_false: "False alarm", fb_cause: "Different cause:", fb_pick: "pick the cause", fb_undo: "undo", fb_saved_real: "Marked as correct", fb_saved_false: "Marked as false alarm", fb_t: "Team feedback: train the AI", fb_s: (n, m) => `${n} of ${m} findings reviewed. Your feedback is kept in this browser. Download the file and add it to ml/labels in GitHub: a GitHub Action re-tunes the settings automatically.`, fb_name: "Your name", fb_dl: "Download feedback (JSON)", fb_done: (f) => `Downloaded: ${f}`, remote: "This tab sends the file to the ML server (Vercel). The other sections process data only on this computer.", waking: "The server is starting; the first time can take 10–20 seconds…", saving: (a, p, e, r) => `Loss ${a} → fix saves ${p} (${e}), ${r} remains`, saves: "Saves", inspect: "inspect on site first", of: "of", evidence: "Evidence", drivers: "SHAP: conditions driving the excess", owner: "Owner", conf: { high: "high confidence", medium: "medium confidence", low: "low confidence · inspect first" },
    hours: "h", days: "days", none: "No waste above normal noise was found.",
    cause_t: "Waste by root cause", cause_s: "Each finding is matched to one cause by rules: time of day, occupancy, temperature, whether gas rose too, and whether the excess is growing.",
    th: ["Cause", "Findings", "kWh", "Gas m³", "AZN", "Savings"],
    m_twin: "Energy twin accuracy", m_ok: "Within ASHRAE Guideline 14 limits", m_bad: "Weaker than ASHRAE limits, treat numbers as indicative",
    m_cv: "CV(RMSE)", m_nmbe: "NMBE", m_hours: "Clean hours scored", m_gas: "Gas model", m_time: "Compute time",
    m_file: "How the file was read", m_header: "Header row", m_wd: "Workday flag", m_gaps: "Gaps filled", m_field: "Field", m_col: "Your column",
    m_server: "ML server address", m_server_s: "Default: this computer (localhost:8000), so data never leaves it. If you enter another address, files are sent to that server.", m_save: "Save and check",
    wd_src: { file: "from the file", occupancy: "from occupancy", weekday: "from weekday" },
  },
  ru: {
    off_t: "ML-движок не запущен", off_s: "ИИ-анализ работает на Python-сервере. Запустите его на своём компьютере, и страница подключится сама.",
    on_t: "ML-движок подключён", on_s: "Энергетический двойник XGBoost готов. Проанализируйте демо-здание или загрузите свой файл на странице «Данные».",
    run_sample: "Анализ демо-здания", upload: "Загрузить мой файл", retry: "Проверить снова", rerun: "Пересчитать", busy: "Обучаем модель XGBoost и проверяем каждый час…",
    steps: "В новом окне PowerShell:", err: "Ошибка", src: "Источник",
    k_waste: "Найдено потерь", k_cost: "Стоимость потерь", k_pot: "Возможная экономия", k_co2: "Предотвратимый CO₂", of_el: "электроэнергии", in_days: (d) => `за ${d} дн.`, prevent: (a) => `${a} можно было предотвратить`, wasted: (x) => `${x} т потеряно за период`, gas: "газ", per_yr: "/год",
    chart_t: "Факт и ожидаемое потребление", chart_s: "Ожидаемое — прогноз модели XGBoost для того же часа, погоды и числа людей. Каждый день прогнозирует модель, которая его не видела.",
    actual: "Факт", expected: "Ожидаемое (XGBoost)", waste: "Потери", daily: "По дням", hourly: "По часам",
    list_t: "Находки и действия", list_s: "Отсортировано по деньгам, которые можно перестать терять. Ответственный подтверждает каждое действие до изменений в здании.",
    equip: "Вероятное оборудование", eq_t: "Потери по оборудованию", eq_s: "Потери каждой находки делятся между группами оборудования, на которые указывает причина, пропорционально годовому потреблению.", eq_check: (p) => `Сумма подсчётчиков — ${p} от главного счётчика`, eq_th: ["Группа оборудования", "кВт·ч в год", "Доля", "Потери кВт·ч", "Потери AZN", "Доля потерь группы"], eq_none: "Файл оборудования не загружен. На странице «Данные» выберите его вместе с почасовым файлом.", files_t: "Загруженные файлы", role: { hourly: "почасовые данные", equipment: "таблица оборудования", ignored: "не используется" }, fb_q: "Это действительно потери?", fb_real: "Верно", fb_false: "Ложная тревога", fb_cause: "Другая причина:", fb_pick: "выберите причину", fb_undo: "отменить", fb_saved_real: "Отмечено как верное", fb_saved_false: "Отмечено как ложная тревога", fb_t: "Отзывы команды: обучите ИИ", fb_s: (n, m) => `Оценено ${n} из ${m} находок. Отзывы хранятся в этом браузере. Скачайте файл и добавьте его в ml/labels на GitHub: GitHub Action автоматически перенастроит параметры.`, fb_name: "Ваше имя", fb_dl: "Скачать отзывы (JSON)", fb_done: (f) => `Скачано: ${f}`, remote: "Эта вкладка отправляет файл на ML-сервер (Vercel). Остальные разделы обрабатывают данные только на этом компьютере.", waking: "Сервер запускается, первый раз это может занять 10–20 секунд…", saving: (a, p, e, r) => `Потери ${a} → решение экономит ${p} (${e}), остаётся ${r}`, saves: "Экономия", inspect: "сначала проверить на месте", of: "из", evidence: "Доказательство", drivers: "SHAP: условия, дающие перерасход", owner: "Ответственный", conf: { high: "высокая уверенность", medium: "средняя уверенность", low: "низкая · сначала проверить" },
    hours: "ч", days: "дн.", none: "Потерь выше обычного шума не найдено.",
    cause_t: "Потери по причинам", cause_s: "Каждая находка связывается с причиной по правилам: время суток, число людей, температура, рос ли газ, растёт ли перерасход.",
    th: ["Причина", "Находок", "кВт·ч", "Газ м³", "AZN", "Экономия"],
    m_twin: "Точность энергетического двойника", m_ok: "В пределах ASHRAE Guideline 14", m_bad: "Слабее норм ASHRAE, цифры ориентировочные",
    m_cv: "CV(RMSE)", m_nmbe: "NMBE", m_hours: "Проверено чистых часов", m_gas: "Модель газа", m_time: "Время расчёта",
    m_file: "Как прочитан файл", m_header: "Строка заголовка", m_wd: "Рабочий день", m_gaps: "Заполнено пропусков", m_field: "Поле", m_col: "Ваш столбец",
    m_server: "Адрес ML-сервера", m_server_s: "По умолчанию — этот компьютер (localhost:8000), данные не покидают его. Если указать другой адрес, файлы уйдут на тот сервер.", m_save: "Сохранить и проверить",
    wd_src: { file: "из файла", occupancy: "по числу людей", weekday: "по дню недели" },
  },
};

/* cause titles, actions and owners in each language (the engine sends English) */
const CAUSES = {
  hvac_idle: { az: ["Boş binada HVAC işləyir", "BMS qrafik dəyişikliyini sıfırlayın; içəridə 20 nəfərdən az adam olanda AHU işləyirsə xəbərdarlıq.", "BMS operatoru"], ru: ["HVAC работает в пустом здании", "Сбросить ручное изменение расписания BMS; тревога, если AHU работают при менее чем 20 людях.", "Оператор BMS"] },
  equipment_left_on: { az: ["İş saatından sonra açıq qalan avadanlıq", "Günün sonunda söndürmə yoxlama siyahısı; vacib olmayan yüklərə ağıllı rozetkalar.", "Təsərrüfat xidməti"], ru: ["Оборудование оставлено включённым", "Чек-лист отключения в конце дня; умные розетки на некритичных нагрузках.", "Хозяйственная служба"] },
  peak_heating: { az: ["Soyuq günlərdə pik saatlarda elektrik qızdırıcılar", "Komfortu qazan/AHU ilə həll edin; portativ qızdırıcıları qadağan edin; pik saat xəbərdarlığı.", "Təsərrüfat xidməti"], ru: ["Электрообогреватели в пиковые часы в холод", "Решить комфорт через котёл/AHU; запретить переносные обогреватели; оповещение в пик.", "Хозяйственная служба"] },
  cooling_degradation: { az: ["Soyutmanın səmərəliliyi düşür (çiller çirklənməsi və ya freon itkisi)", "Kondensator borularını təmizləyin, freonu yoxlayın, çillerin kVt/kVt soyutma göstəricisini qeyd edin.", "Baş mühəndis"], ru: ["Падает эффективность охлаждения (загрязнение чиллера или утечка хладагента)", "Очистить конденсатор, проверить заправку хладагента, вести учёт кВт чиллера на кВт холода.", "Главный инженер"] },
  cooling_overload: { az: ["Soyutma havanın izah etdiyindən çox işləyir", "Yayda 24–26 °C tənzimləməni, jalüzləri, açıq qapı və pəncərələri yoxlayın.", "HVAC operatoru"], ru: ["Охлаждение работает сильнее, чем требует погода", "Проверить уставки (летом 24–26 °C), жалюзи, открытые двери и окна.", "Оператор HVAC"] },
  heat_cool_clash: { az: ["İstilik və soyutma eyni vaxtda işləyir", "İstilik və soyutma arasında ölü zona qoyun; bütün bina üçün vahid mövsüm açarı.", "HVAC operatoru"], ru: ["Отопление и охлаждение работают одновременно", "Задать мёртвую зону между отоплением и охлаждением; единый сезонный переключатель.", "Оператор HVAC"] },
  late_shutdown: { az: ["İnsanlar çıxandan sonra sistemlər gec sönür", "HVAC-ı sabit taymerlə yox, adam sayına görə söndürün.", "BMS operatoru"], ru: ["Системы выключаются поздно после ухода людей", "Отключать HVAC по присутствию людей, а не по фиксированному таймеру.", "Оператор BMS"] },
  baseload_drift: { az: ["İş saatından kənar baza yük artır", "Gecə nəyin əlavə olunduğunu və ya sönmədiyini tapın; 22:00-dan sonra obxod.", "Təsərrüfat xidməti"], ru: ["Растёт базовая нагрузка в нерабочее время", "Найти, что добавилось или перестало выключаться ночью; обход после 22:00.", "Хозяйственная служба"] },
  weekend_left_on: { az: ["Həftəsonu avadanlıq söndürülmür", "Cümə günü söndürmə proseduru; BMS-də həftəsonu qənaət qrafiki.", "BMS operatoru"], ru: ["Оборудование не выключается на выходные", "Пятничная процедура отключения; график выходных в BMS.", "Оператор BMS"] },
  unexplained: { az: ["İzah olunmayan artıq istehlak, yoxlama lazımdır", "Addım atmazdan əvvəl yerində yoxlayın; sayğacı və son dəyişiklikləri yoxlayın.", "Baş mühəndis"], ru: ["Необъяснённый перерасход, нужна проверка", "Проверить на месте до действий; проверить счётчик и недавние изменения.", "Главный инженер"] },
};
const CAUSE_EN = { hvac_idle: "HVAC running in an empty building", equipment_left_on: "Equipment left on out of hours", peak_heating: "Electric heaters at peak hours on cold days", cooling_degradation: "Cooling efficiency falling", cooling_overload: "Cooling working harder than the weather explains", heat_cool_clash: "Heating and cooling at the same time", late_shutdown: "Systems shut down late", baseload_drift: "Off-hours base load creeping up", weekend_left_on: "Equipment not switched off for the weekend", unexplained: "Unexplained excess" };
const loc = (lang, f) => {
  const c = CAUSES[f.cause]?.[lang];
  return c ? { title: c[0], action: c[1], owner: c[2] } : { title: f.title, action: f.action, owner: f.owner };
};

/* ── progress card: the new dataset is being analysed; results appear here by themselves ── */
const PROG = {
  az: (n, s) => [`«${n}» analiz olunur…`, `${s} saniyə keçib. Nəticə hazır olan kimi bu səhifədə özü görünəcək — səhifəni yeniləməyin (yeniləsəniz, analiz yenidən başlamalı olacaq).`],
  en: (n, s) => [`Analysing “${n}”…`, `${s} s so far. The results appear on this page by themselves as soon as they are ready — do not refresh (a refresh would have to start the analysis again).`],
  ru: (n, s) => [`Анализ «${n}»…`, `Прошло ${s} с. Результат появится на этой странице сам, как только будет готов, — не обновляйте страницу (иначе анализ придётся начать заново).`],
};
function Progress({ T }) {
  const { ml, lang } = useApp();
  const [, tick] = useState(0);
  useEffect(() => { const id = setInterval(() => tick((x) => x + 1), 1000); return () => clearInterval(id); }, []);
  const sec = Math.max(0, Math.round((Date.now() - (ml.startedAt || Date.now())) / 1000));
  const [h, p] = (PROG[lang] || PROG.az)(ml.pending === "sample" ? "demo" : ml.pending, sec);
  return (
    <Panel>
      <div className="flex items-start gap-5" role="status" aria-live="polite">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-volt/20 text-ink"><RotateCw size={22} className="animate-spin" /></span>
        <div className="min-w-0 flex-1">
          <h3 className="display text-[24px]">{h}</h3>
          <p className="mt-1 max-w-2xl text-[14px] text-muted">{T.busy} {p}</p>
          <div className="mt-4 h-1.5 max-w-xl overflow-hidden rounded-full bg-line"><div className="h-full w-1/3 animate-[ai-bar_1.6s_ease-in-out_infinite] rounded-full bg-petrol" /></div>
        </div>
      </div>
    </Panel>
  );
}

/* ── connection card: shown until there is a result ── */
function Connect({ T }) {
  const { ml, runMLSample, checkML, cfg } = useApp();
  const cmds = `cd efficio\\ml\n.venv\\Scripts\\Activate.ps1\nuvicorn api:app --port 8000`;
  return (
    <Panel>
      <div className="flex flex-wrap items-start gap-5">
        <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-full ${ml.online ? "bg-ok/10 text-ok" : "bg-raised text-muted"}`}>{ml.online ? <BrainCircuit size={22} /> : <PlugZap size={22} />}</span>
        <div className="min-w-0 flex-1">
          <h3 className="display text-[24px]">{ml.online ? T.on_t : T.off_t}</h3>
          <p className="mt-1 max-w-2xl text-[14px] text-muted">{ml.online ? T.on_s : T.off_s}</p>
          {!ml.online && isRemote(cfg) && <p className="mt-3 text-[13px] text-muted">{ml.online === null ? T.waking : apiBase(cfg) || location.origin + "/api"}</p>}
          {!ml.online && !isRemote(cfg) && (
            <div className="mt-4 max-w-xl">
              <div className="text-[12.5px] text-muted">{T.steps}</div>
              <pre className="mt-1.5 overflow-x-auto rounded-md bg-ink p-4 font-mono text-[12.5px] leading-relaxed text-paper">{cmds}</pre>
              <div className="mt-1.5 font-mono text-[11.5px] text-muted">{apiBase(cfg)}</div>
            </div>
          )}
          {ml.error && <p className="mt-3 text-[13px] text-waste" role="alert">{T.err}: {ml.error}</p>}
          {ml.online && isRemote(cfg) && <p className="mt-3 text-[12.5px] text-muted">{T.remote}</p>}
          <div className="mt-5 flex flex-wrap gap-3">
            {ml.online ? (<>
              <Button onClick={runMLSample} disabled={ml.busy}><Play size={15} />{T.run_sample}</Button>
              <Button variant="ghost" onClick={() => go("/app/data/0")}><Upload size={15} />{T.upload}</Button>
            </>) : <Button onClick={checkML}><RotateCw size={15} />{T.retry}</Button>}
          </div>
          {ml.busy && <p className="mt-4 text-[13px] text-muted" role="status">{T.busy}</p>}
        </div>
      </div>
    </Panel>
  );
}

/* ── headline numbers ── */
function Kpis({ T, r }) {
  const { fmt } = useApp();
  const s = r.summary;
  const cells = [
    { k: T.k_waste, v: fmt.nf(s.waste_kwh), u: fmt.u.kwh, f: <><span className="font-medium text-waste">{fmt.pct(s.waste_kwh / Math.max(1, s.total_kwh))}</span> {T.of_el}{s.waste_m3 ? ` · ${fmt.nf(s.waste_m3)} m³ ${T.gas}` : ""}</>, dark: true },
    { k: T.k_cost, v: fmt.nf(s.waste_azn), u: "AZN", f: T.in_days(fmt.nf(s.period_days)) },
    { k: T.k_pot, v: fmt.nf(s.annual_potential_azn), u: "AZN" + T.per_yr, f: T.prevent(fmt.azn(s.potential_azn)), signal: true },
    { k: T.k_co2, v: fmt.nf(s.annual_potential_co2_t, 1), u: fmt.u.t + T.per_yr, f: T.wasted(fmt.nf(s.waste_co2_t, 1)) },
  ];
  return (
    <div className="grid overflow-hidden rounded-lg border border-line bg-surface sm:grid-cols-2 xl:grid-cols-4">
      {cells.map((c, i) => (
        <div key={i} className={`relative flex min-h-[140px] flex-col p-5 sm:p-6 ${i ? "border-t border-line sm:border-t-0" : ""} ${i % 2 ? "sm:border-l sm:border-line" : ""} ${i >= 2 ? "sm:border-t xl:border-t-0" : ""} ${i === 2 ? "xl:border-l" : ""} ${c.dark ? "bg-petrol text-white" : ""}`}>
          {c.signal && <div className="absolute inset-x-0 top-0 h-[3px] bg-volt" />}
          <div className={`kicker ${c.dark ? "!text-white/65" : ""}`}>{c.k}</div>
          <div className="mt-3 flex items-baseline gap-1.5"><span className="display num text-[clamp(30px,3vw,42px)] leading-none">{c.v}</span><span className={`text-[13px] ${c.dark ? "text-white/65" : "text-muted"}`}>{c.u}</span></div>
          <div className={`mt-auto pt-3 text-[12.5px] ${c.dark ? "text-white/70" : "text-muted"}`}>{c.f}</div>
        </div>
      ))}
    </div>
  );
}

/* ── actual vs expected chart, waste shaded ── */
function MlChart({ T, r, mode, height = 330 }) {
  const { fmt } = useApp();
  const ref = useRef(null), { w } = useSize(ref);
  const [tip, setTip] = useState(null);
  const S = r.series[mode];
  const W = Math.max(320, w), H = height, m = { l: 58, r: 14, t: 26, b: 30 };
  const pts = useMemo(() => S.t.map((t, i) => ({ x: Date.parse(t.length > 10 ? t + ":00Z" : t + "T00:00:00Z"), t, a: S.kwh[i], e: S.expected_kwh[i], wst: S.waste_kwh[i] })), [S]);
  const x0 = pts[0].x, x1 = pts[pts.length - 1].x;
  const ymax = niceMax(Math.max(...pts.map((p) => Math.max(p.a, p.e))) * 1.05);
  const X = (x) => m.l + ((x - x0) / (x1 - x0 || 1)) * (W - m.l - m.r);
  const Y = (y) => H - m.b - (y / ymax) * (H - m.t - m.b);
  const line = (f) => pts.map((p, i) => (i ? "L" : "M") + X(p.x).toFixed(1) + " " + Y(f(p)).toFixed(1)).join("");
  let area = "";
  for (let i = 0; i < pts.length - 1; i++) { const p = pts[i], q = pts[i + 1]; if (p.wst > 0 || q.wst > 0) area += `M${X(p.x)} ${Y(p.a)}L${X(q.x)} ${Y(q.a)}L${X(q.x)} ${Y(q.a - q.wst)}L${X(p.x)} ${Y(p.a - p.wst)}Z`; }
  const bands = r.findings.filter((f) => !["baseload_drift", "weekend_left_on"].includes(f.cause));
  const ticks = 8, tickX = Array.from({ length: ticks }, (_, i) => x0 + ((x1 - x0) * i) / (ticks - 1));
  const onMove = (e) => {
    const b = e.currentTarget.getBoundingClientRect(), mx = ((e.clientX - b.left) / b.width) * W;
    const xv = x0 + ((mx - m.l) / (W - m.l - m.r)) * (x1 - x0);
    let best = pts[0]; for (const p of pts) if (Math.abs(p.x - xv) < Math.abs(best.x - xv)) best = p;
    setTip({ x: (X(best.x) / W) * b.width, y: (Y(best.a) / H) * b.height, px: X(best.x), content: (
      <><b className="font-mono">{fmt.dfmt(best.t.slice(0, 10))}{mode === "hourly" ? " · " + best.t.slice(11, 16) : ""}</b><br />
        {T.actual}: {fmt.kwh(best.a)}<br />{T.expected}: {fmt.kwh(best.e)}<br />
        {best.wst > 0 && <span style={{ color: "#FF9C80" }}>{T.waste}: {fmt.kwh(best.wst)}</span>}</>) });
  };
  return (
    <div>
      <Legend className="mb-3" items={[[T.actual, { background: C.petrol }], [T.expected, { background: `repeating-linear-gradient(90deg, ${C.exp} 0 5px, transparent 5px 9px)` }], [T.waste, { background: C.waste, height: 8, opacity: 0.6 }]]} />
      <div ref={ref} className="relative w-full" style={{ height: H }}>
        {w > 0 && (
          <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} onMouseMove={onMove} onMouseLeave={() => setTip(null)} className="block select-none" role="img" aria-label={T.chart_t}>
            {[0, 1, 2, 3, 4].map((i) => { const v = (ymax / 4) * i; return <g key={i}><line x1={m.l} x2={W - m.r} y1={Y(v)} y2={Y(v)} stroke={C.grid} strokeDasharray={i ? "2 4" : ""} /><text x={m.l - 8} y={Y(v) + 4} textAnchor="end" {...AXIS}>{fmt.nf(v)}</text></g>; })}
            {tickX.map((x, i) => <text key={i} x={X(x)} y={H - 8} textAnchor={i === 0 ? "start" : i === ticks - 1 ? "end" : "middle"} {...AXIS}>{fmt.dshort(new Date(x).toISOString().slice(0, 10))}</text>)}
            {bands.map((f) => { const a = Math.max(m.l, X(Date.parse(f.start + ":00Z")) - 2), b = Math.min(W - m.r, X(Date.parse(f.end + ":00Z")) + 2); if (b < m.l || a > W - m.r) return null; return (
              <g key={f.id}><rect x={a} y={m.t - 4} width={Math.max(2, b - a)} height={H - m.t - m.b + 4} fill={C.waste} fillOpacity=".08" />
                <text x={(a + b) / 2} y={m.t - 9} textAnchor="middle" fontSize="10" fontWeight="600" fill={C.wasteText} fontFamily="var(--font-mono)">{f.id}</text></g>); })}
            <path d={area} fill={C.waste} fillOpacity=".55" pointerEvents="none" />
            <path d={line((p) => p.e)} fill="none" stroke={C.exp} strokeWidth="1.5" strokeDasharray="5 4" pointerEvents="none" />
            <path d={line((p) => p.a)} fill="none" stroke={C.petrol} strokeWidth={mode === "hourly" ? 1.3 : 1.7} pointerEvents="none" />
            {tip && <line x1={tip.px} x2={tip.px} y1={m.t} y2={H - m.b} stroke={C.ink} strokeOpacity=".35" pointerEvents="none" />}
            <text x="2" y="12" {...AXIS}>{fmt.u.kwh} / {mode === "hourly" ? "h" : fmt.u.day}</text>
          </svg>
        )}
        <Tip tip={tip} />
      </div>
    </div>
  );
}

/* ── one action card per finding ── */
function Feedback({ T, f, label, onLabel }) {
  const { lang } = useApp();
  const btn = "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[12.5px] transition-colors";
  const v = label?.verdict;
  return (
    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-3 text-[12.5px]">
      <span className="text-muted">{T.fb_q}</span>
      <button type="button" aria-pressed={v === "real"} onClick={() => onLabel(v === "real" && !label.correct_cause ? null : { verdict: "real" })}
        className={`${btn} ${v === "real" ? "border-ok bg-ok text-white" : "border-line hover:border-ok hover:text-ok"}`}><ThumbsUp size={13} />{T.fb_real}</button>
      <button type="button" aria-pressed={v === "false"} onClick={() => onLabel(v === "false" ? null : { verdict: "false" })}
        className={`${btn} ${v === "false" ? "border-waste bg-waste text-white" : "border-line hover:border-waste hover:text-waste"}`}><ThumbsDown size={13} />{T.fb_false}</button>
      <label className="inline-flex items-center gap-1.5 text-muted">{T.fb_cause}
        <select className="rounded-md border border-line bg-surface px-1.5 py-1 text-[12.5px] text-ink" value={label?.correct_cause || ""}
          onChange={(e) => onLabel(e.target.value ? { verdict: "real", correct_cause: e.target.value } : { verdict: "real" })}>
          <option value="">{T.fb_pick}</option>
          {Object.keys(CAUSES).filter((c) => c !== f.cause).map((c) => <option key={c} value={c}>{loc(lang, { cause: c, title: CAUSE_EN[c] }).title}</option>)}
        </select>
      </label>
    </div>
  );
}

function FindingCard({ T, f, rank, label, onLabel }) {
  const { fmt, lang } = useApp();
  const l = loc(lang, f);
  const confCls = { high: "border-ok/40 text-ok", medium: "border-line text-ink", low: "border-waste/40 text-waste" }[f.confidence];
  return (
    <article className="rounded-lg border border-line bg-surface p-5">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="kicker">#{rank} · {f.id} · {T.owner}: {l.owner}</span>
        <span className="ml-auto num text-[13px] text-muted">{fmt.dfmt(f.start.slice(0, 10))} – {fmt.dfmt(f.end.slice(0, 10))} · {fmt.nf(f.hours)} {T.hours}</span>
      </div>
      <h4 className="display mt-2 text-[19px] leading-snug">{l.title}</h4>
      <p className="mt-2 text-[14px]"><span className="font-medium">{l.action}</span></p>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-[12.5px]">
        <span className="rounded-full bg-volt/30 px-2.5 py-0.5 font-medium text-ink">{f.effectiveness > 0 ? T.saving(fmt.azn(f.azn), fmt.azn(f.potential_azn), fmt.pct(f.effectiveness), fmt.azn(f.azn - f.potential_azn)) : `${fmt.azn(f.azn)} · ${T.inspect}`}</span>
        <span className="rounded-full border border-line px-2.5 py-0.5">{fmt.kwh(f.kwh)}{f.m3 ? ` · ${fmt.nf(f.m3)} m³` : ""}</span>
        <span className={`rounded-full border px-2.5 py-0.5 ${confCls}`}>{T.conf[f.confidence]}</span>
      </div>
      <dl className="mt-3 grid gap-1 text-[12.5px] text-muted">
        <div><dt className="inline font-medium text-ink">{T.evidence}: </dt><dd className="inline">{f.evidence}</dd></div>
        {f.equipment && <div><dt className="inline font-medium text-ink">{T.equip}: </dt><dd className="inline">{f.equipment}</dd></div>}
        {f.drivers && f.drivers !== "—" && <div><dt className="inline font-medium text-ink">{T.drivers}: </dt><dd className="inline font-mono text-[11.5px]">{f.drivers}</dd></div>}
      </dl>
      {onLabel && <Feedback T={T} f={f} label={label} onLabel={onLabel} />}
    </article>
  );
}

function FeedbackPanel({ T, r, labels }) {
  const [author, setAuthor] = useState(() => { try { return localStorage.getItem("efficio.labels.author") || ""; } catch { return ""; } });
  const [done, setDone] = useState("");
  const n = Object.keys(labels).length;
  return (
    <Panel title={T.fb_t} sub={T.fb_s(n, r.findings.length)}>
      <div className="flex flex-wrap items-center gap-3">
        <input className="field max-w-[220px]" placeholder={T.fb_name} value={author} aria-label={T.fb_name}
          onChange={(e) => { setAuthor(e.target.value); try { localStorage.setItem("efficio.labels.author", e.target.value); } catch { /* ignore */ } }} />
        <Button onClick={() => setDone(exportLabels(r.source, r.params, author))} disabled={!n}><Download size={15} />{T.fb_dl}</Button>
        {done && <span className="text-[12.5px] text-ok" role="status">{T.fb_done(done)}</span>}
      </div>
    </Panel>
  );
}

function Findings({ T, r }) {
  const [mode, setMode] = useState(r.series.hourly ? "hourly" : "daily");
  const sorted = [...r.findings].sort((a, b) => b.potential_azn - a.potential_azn);
  const [labels, setLabels] = useState(() => getLabels(r.source));
  const key = (f) => [f.start, f.end, f.cause].join("|");
  const onLabel = (f) => (value) => setLabels({ ...setLabel(r.source, f, value) });
  return (
    <div className="space-y-5">
      <Kpis T={T} r={r} />
      <Panel title={T.chart_t} sub={T.chart_s} right={r.series.hourly && <Seg items={[["hourly", T.hourly], ["daily", T.daily]]} value={mode} onChange={setMode} />}>
        <MlChart T={T} r={r} mode={mode} />
      </Panel>
      <section>
        <h3 className="display text-[22px]">{T.list_t}</h3>
        <p className="mt-1 max-w-3xl text-[13.5px] text-muted">{T.list_s}</p>
        <div className="mt-4 grid gap-3 xl:grid-cols-2">
          {sorted.length ? sorted.map((f, i) => <FindingCard key={f.id} T={T} f={f} rank={i + 1} label={labels[key(f)]} onLabel={onLabel(f)} />) : <p className="text-[14px] text-muted">{T.none}</p>}
        </div>
      </section>
      {sorted.length > 0 && <FeedbackPanel T={T} r={r} labels={labels} />}
    </div>
  );
}

function Causes({ T, r }) {
  const { fmt, lang } = useApp();
  const max = Math.max(1, ...r.causes.map((c) => c.azn));
  if (!r.causes.length) return <Panel><p className="text-[14px] text-muted">{T.none}</p></Panel>;
  return (
    <Panel title={T.cause_t} sub={T.cause_s}>
      <div className="space-y-3">
        {r.causes.map((c) => (
          <div key={c.cause} className="grid items-center gap-x-4 gap-y-1 sm:grid-cols-[minmax(0,280px)_1fr]">
            <div className="text-[13.5px]">{loc(lang, c).title}</div>
            <div className="flex items-center gap-3">
              <div className="h-5 rounded-r-[4px] bg-waste-fill" style={{ width: `${Math.max(1, (c.azn / max) * 82)}%` }} title={fmt.azn(c.azn)} />
              <span className="num shrink-0 text-[12.5px] text-muted">{fmt.azn(c.azn)}</span>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-6 overflow-x-auto thin-scroll">
        <table className="tbl min-w-[640px] text-[13.5px]">
          <thead><tr>{T.th.map((h, i) => <th key={h} className={i ? "text-right" : ""}>{h}</th>)}</tr></thead>
          <tbody>{r.causes.map((c) => (
            <tr key={c.cause}><td>{loc(lang, c).title}</td><td className="num text-right">{c.n}</td><td className="num text-right">{fmt.nf(c.kwh)}</td>
              <td className="num text-right">{fmt.nf(c.m3)}</td><td className="num text-right">{fmt.nf(c.azn)}</td><td className="num text-right font-medium">{fmt.nf(c.potential_azn)}</td></tr>))}</tbody>
        </table>
      </div>
    </Panel>
  );
}

function Equipment({ T, r }) {
  const { fmt } = useApp();
  const e = r.equipment;
  if (!e) return <Panel title={T.eq_t}><p className="text-[13.5px] text-muted">{T.eq_none}</p></Panel>;
  const g = [...e.groups].sort((a, b) => b.waste_azn - a.waste_azn);
  const max = Math.max(1, ...g.map((x) => x.waste_azn));
  const ok = Math.abs(e.submeter_vs_main - 1) <= 0.03;
  return (
    <Panel title={T.eq_t} sub={T.eq_s}>
      <p className={`mb-4 inline-flex items-center gap-2 text-[13px] ${ok ? "text-ok" : "text-waste"}`}>{ok ? <CircleCheck size={15} /> : <CircleAlert size={15} />}{T.eq_check(fmt.pct(e.submeter_vs_main))}</p>
      <div className="space-y-3">
        {g.map((x) => (
          <div key={x.name} className="grid items-center gap-x-4 gap-y-1 sm:grid-cols-[minmax(0,300px)_1fr]">
            <div className="text-[13.5px]">{x.name}</div>
            <div className="flex items-center gap-3">
              <div className="h-5 rounded-r-[4px] bg-waste-fill" style={{ width: `${Math.max(0.5, (x.waste_azn / max) * 82)}%` }} />
              <span className="num shrink-0 text-[12.5px] text-muted">{fmt.azn(x.waste_azn)}</span>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-6 overflow-x-auto thin-scroll">
        <table className="tbl min-w-[720px] text-[13.5px]">
          <thead><tr>{T.eq_th.map((h, i) => <th key={h} className={i ? "text-right" : ""}>{h}</th>)}</tr></thead>
          <tbody>{g.map((x) => (
            <tr key={x.name}><td>{x.name}</td><td className="num text-right">{fmt.nf(x.annual_kwh)}</td><td className="num text-right">{fmt.pct(x.share)}</td>
              <td className="num text-right">{fmt.nf(x.waste_kwh)}</td><td className="num text-right">{fmt.nf(x.waste_azn)}</td><td className="num text-right font-medium">{fmt.pct(x.waste_pct_of_group)}</td></tr>))}</tbody>
        </table>
      </div>
    </Panel>
  );
}

function Model({ T, r }) {
  const { fmt, cfg, setCfg, checkML, ml } = useApp();
  const [addr, setAddr] = useState(cfg.mlApi || "");
  const q = r?.quality, gq = r?.gas_quality, s = r?.source;
  return (
    <div className="grid gap-5 xl:grid-cols-2">
      {r && (
        <Panel title={T.m_twin} sub={q.passes_ashrae ? T.m_ok : T.m_bad}>
          <div className="grid grid-cols-2 gap-4">
            {[[T.m_cv, q.cv_rmse_pct + "%", "≤ 30%"], [T.m_nmbe, q.nmbe_pct + "%", "±10%"], [T.m_hours, fmt.nf(q.test_hours), ""], [T.m_time, fmt.nf(r.engine.ms) + " ms", ""]].map(([a, b, c]) => (
              <div key={a}><div className="text-[12px] text-muted">{a}</div><div className="num mt-1 text-[22px] font-medium">{b} <span className="text-[12px] font-normal text-muted">{c}</span></div></div>
            ))}
          </div>
          {gq && gq.cv_rmse_pct != null && <p className="mt-4 text-[13px] text-muted">{T.m_gas}: CV(RMSE) {gq.cv_rmse_pct}% · NMBE {gq.nmbe_pct}%</p>}
          <p className="mt-4 flex items-center gap-2 text-[13px]">{q.passes_ashrae ? <CircleCheck size={16} className="text-ok" /> : <CircleAlert size={16} className="text-waste" />}{r.engine.model} · {r.engine.explainer}</p>
        </Panel>
      )}
      {r && (
        <Panel title={T.m_file} sub={`${T.src}: ${s.name} · ${fmt.nf(s.rows)} ${T.hours}`}>
          <p className="text-[13px] text-muted">{T.m_header}: <b className="text-ink">{s.header_row}</b> · {T.m_wd}: <b className="text-ink">{T.wd_src[s.workday_source]}</b> · {T.m_gaps}: <b className="text-ink">{s.gaps_filled}</b></p>
          <table className="tbl mt-3 text-[13px]"><thead><tr><th>{T.m_field}</th><th>{T.m_col}</th></tr></thead>
            <tbody>{Object.entries(s.columns).map(([k, v]) => <tr key={k}><td className="font-mono text-[12px]">{k}</td><td>{v}</td></tr>)}</tbody></table>
        </Panel>
      )}
      {r?.files && (
        <Panel title={T.files_t} className="xl:col-span-2">
          <ul className="space-y-2 text-[13.5px]">
            {r.files.map((f) => (
              <li key={f.name} className="flex flex-wrap items-baseline gap-x-3">
                <span className={`rounded-full border px-2.5 py-0.5 text-[12px] ${f.role === "ignored" ? "border-line text-muted" : "border-ok/40 text-ok"}`}>{T.role[f.role]}</span>
                <span className="font-mono text-[12.5px]">{f.name}</span>
                {f.reason && <span className="text-[12.5px] text-muted">{f.reason}</span>}
              </li>
            ))}
          </ul>
        </Panel>
      )}
      <Panel title={T.m_server} sub={T.m_server_s} className="xl:col-span-2">
        <div className="flex flex-wrap items-center gap-3">
          <input className="field max-w-md font-mono" placeholder="http://localhost:8000" value={addr} onChange={(e) => setAddr(e.target.value)} aria-label={T.m_server} />
          <Button onClick={() => { setCfg({ mlApi: addr.trim() }); setTimeout(checkML, 50); }}>{T.m_save}</Button>
          <span className="inline-flex items-center gap-2 text-[13px]"><span className={`h-2 w-2 rounded-full ${ml.online ? "bg-ok" : "bg-waste-fill"}`} />{ml.online ? T.on_t : T.off_t}</span>
        </div>
      </Panel>
    </div>
  );
}

export default function Ai({ sub }) {
  const { lang, ml, runML, cfg } = useApp();
  const T = L[lang];
  const r = ml.result;
  if (ml.busy && !r) return <div className="space-y-5"><Progress T={T} />{sub === 2 && <Model T={T} r={null} />}</div>;
  if (sub === 2 && !r) return <div className="space-y-5"><Connect T={T} /><Model T={T} r={null} /></div>;
  if (!r) return <Connect T={T} />;
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3 text-[13px] text-muted">
        <span className="inline-flex items-center gap-2"><BrainCircuit size={15} className="text-petrol" />{T.src}: <b className="text-ink">{r.source.name}</b> · {r.engine.model}</span>
        <Button variant="ghost" size="sm" className="ml-auto" onClick={() => runML()} disabled={ml.busy || !ml.online}><RotateCw size={14} className={ml.busy ? "animate-spin" : ""} />{T.rerun}</Button>
      </div>
      {ml.busy && <p className="text-[13px] text-muted" role="status">{T.busy}</p>}
      {ml.error && <p className="text-[13px] text-waste" role="alert">{T.err}: {ml.error}</p>}
      {isRemote(cfg) && <p className="text-[12.5px] text-muted">{T.remote}</p>}
      {sub === 0 && <Findings T={T} r={r} />}
      {sub === 1 && <div className="space-y-5"><Causes T={T} r={r} /><Equipment T={T} r={r} /></div>}
      {sub === 2 && <Model T={T} r={r} />}
    </div>
  );
}
