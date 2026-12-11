import { useEffect, useRef, useState } from "react";
import { X, ArrowUp, ChevronLeft, ChevronRight } from "lucide-react";
import { useApp } from "../store.jsx";
import { I18N } from "../core/i18n.js";
import { Logo, capFirst } from "../ui.jsx";
import { Reliability } from "../core/vatora/reliability.js";

/* Offline assistant: answers from the analysed data with fixed rules, no AI service.
   Same matching rules as the original app; answers are built as React nodes. */
export default function Assistant({ onClose }) {
  const app = useApp();
  const { t } = app;
  const [msgs, setMsgs] = useState(() => [{ who: "b", body: hello(app) }]);
  const [q, setQ] = useState("");
  const box = useRef(null);
  const chips = useRef(null);
  useEffect(() => { box.current?.scrollTo({ top: 1e9, behavior: "smooth" }); }, [msgs]);
  useEffect(() => { const k = (e) => e.key === "Escape" && onClose(); addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [onClose]);

  const ask = (text) => {
    const v = text.trim(); if (!v) return;
    setMsgs((m) => [...m, { who: "u", body: v }]);
    setTimeout(() => setMsgs((m) => [...m, { who: "b", body: answer(v, app) }]), 260);
    setQ("");
  };

  return (
    <aside className="fixed bottom-20 right-3 z-50 flex max-h-[min(640px,calc(100vh-110px))] w-[min(400px,calc(100vw-24px))] flex-col overflow-hidden rounded-lg border border-line bg-surface shadow-[0_30px_70px_-25px_rgba(20,33,44,.45)] rise sm:right-5" aria-label={t.chat_title}>
      <header className="flex shrink-0 items-center gap-3 bg-petrol px-4 py-3.5 text-white">
        <Logo light size={30} />
        <div className="min-w-0"><div className="text-[14px] font-medium">{t.chat_title}</div><div className="truncate text-[11.5px] text-white/65">{t.offline_badge}</div></div>
        <button onClick={onClose} className="ml-auto grid h-8 w-8 place-items-center rounded-md hover:bg-white/10" aria-label="Close"><X size={16} /></button>
      </header>
      <div ref={box} className="thin-scroll flex-1 space-y-3 overflow-y-auto p-4" role="log" aria-live="polite">
        {msgs.map((m, i) => (
          <div key={i} className={`max-w-[88%] rounded-md px-3.5 py-2.5 text-[13.5px] leading-relaxed fadein ${m.who === "u" ? "ml-auto bg-ink text-paper" : "border border-line bg-raised"}`}>{m.body}</div>
        ))}
      </div>
      <div className="relative flex shrink-0 items-center border-t border-line">
        <button type="button" onClick={() => chips.current?.scrollBy({ left: -160, behavior: "smooth" })} className="grid h-8 w-7 shrink-0 place-items-center text-muted hover:text-ink" aria-label="Sola"><ChevronLeft size={16} /></button>
        <div ref={chips} onWheel={(e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { e.currentTarget.scrollLeft += e.deltaY; } }}
          className="flex min-w-0 flex-1 flex-nowrap gap-1.5 overflow-x-auto scroll-smooth py-2.5 scrollbar-none">
          {(CHIPS[app.lang] || t.chat_chips).map((c) => (
            <button key={c} type="button" onClick={() => ask(c)}
              className="inline-flex h-8 shrink-0 items-center whitespace-nowrap rounded-full border border-line px-3 text-[12px] leading-none text-muted transition-colors hover:border-ink/40 hover:text-ink">{c}</button>
          ))}
        </div>
        <button type="button" onClick={() => chips.current?.scrollBy({ left: 160, behavior: "smooth" })} className="grid h-8 w-7 shrink-0 place-items-center text-muted hover:text-ink" aria-label="Sağa"><ChevronRight size={16} /></button>
      </div>
      <form onSubmit={(e) => { e.preventDefault(); ask(q); }} className="flex shrink-0 gap-2 border-t border-line p-3">
        <input className="field !py-2" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.chat_ph} aria-label={t.chat_ph} />
        <button className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-petrol text-white hover:bg-petrol-2" aria-label="Send"><ArrowUp size={16} /></button>
      </form>
    </aside>
  );
}

/* ── Köməkçinin beyni: oflayn, qaydalarla. Azərbaycan hərfləri ASCII-yə salınır (ə→e, ö→o …),
   ona görə "böyük", "boyuk", "БОЛЬШ" eyni tanınır. Əvvəlki versiyada NFD normallaşdırması "ö/ü/ş/ç"
   hərflərini parçalayırdı və azərbaycanca sualların çoxu salamlaşma cavabına düşürdü. */
const CHIPS = {
  az: ["Ən böyük israf hansıdır?", "Neçə israf tapıldı?", "Neçə manat itirdik?", "İsraf necə tapılır?", "Gecə nə baş verir?", "Nə etməliyik?", "Süni intellekt harada?"],
  en: ["What is the biggest waste?", "How many wastes were found?", "How much money did we lose?", "How is waste found?", "What happens at night?", "What should we do?", "Where is the AI?"],
  ru: ["Самые большие потери?", "Сколько потерь найдено?", "Сколько денег потеряно?", "Как находятся потери?", "Что происходит ночью?", "Что делать?", "Где ИИ?"],
};
const AZ = { "ə": "e", "ö": "o", "ü": "u", "ı": "i", "ş": "s", "ç": "c", "ğ": "g", "i̇": "i" };
const norm = (x) => x.toLocaleLowerCase("tr").normalize("NFC").replace(/i̇|[əöüışçğ]/g, (c) => AZ[c] || c).replace(/[̇]/g, "");
const L = (app, az, en, ru) => (app.lang === "az" ? az : app.lang === "ru" ? ru || en : en);
const PART = {
  work: ["iş saatları", "work hours", "рабочие часы"], evening: ["axşam", "evening", "вечер"], night: ["gecə", "night", "ночь"],
  early: ["səhər tezdən", "early morning", "раннее утро"], nonwork: ["qeyri-iş günü", "non-work day", "нерабочий день"], all: ["bütün gün", "all day", "весь день"],
};
const REL = { high: ["yüksək", "high", "высокая"], mid: ["orta", "medium", "средняя"], low: ["aşağı", "low", "низкая"] };
const pn = (app, p) => { const a = PART[p] || [p, p, p]; return L(app, a[0], a[1], a[2]); };
function hello(app) {
  const R = app.R, n = R ? R.findings.length : 0;
  return L(app,
    `Salam! Faylı oxumuşam: ${n} israf dövrü tapılıb. Soruşa bilərsiniz: ən böyük israf, neçə manat, istənilən qəbz (məs. "W-02"), ay, gecə/axşam/həftəsonu, israf necə tapılır, nə etməliyik, süni intellekt.`,
    `Hi! I've read the file: ${n} waste periods found. Ask about the biggest waste, money lost, any receipt (e.g. "W-02"), a month, night/evening/weekend, how waste is found, what to do, or the AI.`,
    `Здравствуйте! Файл прочитан: найдено ${n} периодов потерь. Спросите о самых больших потерях, деньгах, любой квитанции («W-02»), месяце, ночи/вечере/выходных, методе, что делать или об ИИ.`);
}
function answer(q, app) {
  const { t, fmt, R, cfg } = app;
  const s = norm(q), F = R.findings, tf = cfg.tariff || 0.125;
  const has = (re) => re.test(s);
  const rel = (f) => { try { return Reliability.rate(R, f); } catch (e) { return null; } };
  const line = (f, k, more) => {
    const r = rel(f), tt = t.T[f.type] || { t: f.type, c: () => "", a: "" };
    return (
      <div key={k} className={k ? "mt-3" : ""}>
        <b>{f.id} · {tt.t}</b><br />
        {fmt.dfmt(f.start)} – {fmt.dfmt(f.end)} · {pn(app, f.part)} · {fmt.kwh(f.excess)} · <b>{fmt.azn(f.excess * tf)}</b>
        {r && <><br /><span className="text-muted">{L(app, "Etibarlılıq", "Reliability", "Надёжность")}: {L(app, ...REL[r.level])} ({r.score}/10)</span></>}
        {more && <><br /><span className="text-muted">{tt.c(f)}</span>{tt.a && <><br />{L(app, "Tövsiyə", "Advice", "Совет")}: {tt.a}</>}</>}
      </div>
    );
  };
  // 1. qəbz nömrəsi: "W-02", "w2", "n 1"
  const idm = s.match(/\b([wnшн])\s*-?\s*(\d{1,2})\b/);
  if (idm) {
    const id = (/[nн]/.test(idm[1]) ? "N" : "W") + "-" + idm[2].padStart(2, "0");
    const f = F.find((x) => x.id === id);
    if (!f) return L(app, `${id} adlı qəbz yoxdur. Bu faylda qəbzlər: ${F.map((x) => x.id).join(", ")}.`, `There is no receipt ${id}. Receipts in this file: ${F.map((x) => x.id).join(", ")}.`, `Квитанции ${id} нет. В файле: ${F.map((x) => x.id).join(", ")}.`);
    const r = rel(f);
    return <>{line(f, 0, true)}<div className="mt-2 text-muted">{L(app,
      `Sübut: ${f.days} gün ərzində istehlak eyni şəraitli normal saatlardan orta hesabla ${Math.round((f.pct || 0) * 100)}% (+${fmt.nf(f.avgKw || 0, 1)} kVt) çox olub. Gün-gün sübut: "İsraf necə tapıldı → Gün-gün sübut".${r && r.extrap ? " Diqqət: ekstremal temperatur, müqayisə üçün oxşar günlər azdır — yerində təsdiq tələb edir." : ""}`,
      `Evidence: for ${f.days} days use was on average ${Math.round((f.pct || 0) * 100)}% (+${fmt.nf(f.avgKw || 0, 1)} kW) above normal hours with the same conditions. Day by day: "How waste was found → Day-by-day proof".${r && r.extrap ? " Note: extreme temperature, few comparable days — confirm on site." : ""}`,
      `Доказательство: ${f.days} дн. потребление было в среднем на ${Math.round((f.pct || 0) * 100)}% (+${fmt.nf(f.avgKw || 0, 1)} кВт) выше нормы при тех же условиях.`)}</div></>;
  }
  // 2. salam
  if (has(/^(salam|hello|hi|hey|привет|здравств)/)) return hello(app);
  // 3. neçə israf
  if (has(/nece (israf|qebz|dovr|period)|how many|сколько (потер|квитан|период)/))
    return L(app, <>Bu faylda <b>{F.length}</b> israf dövrü tapılıb, cəmi <b>{fmt.kwh(R.waste)}</b> = <b>{fmt.azn(R.waste * tf)}</b> ({fmt.pct(R.waste / R.total)} illik istehlakın). Ən böyük 3-ü: {F.slice(0, 3).map((f) => f.id).join(", ")}.</>,
      <><b>{F.length}</b> waste periods, total <b>{fmt.kwh(R.waste)}</b> = <b>{fmt.azn(R.waste * tf)}</b> ({fmt.pct(R.waste / R.total)} of annual use). Top 3: {F.slice(0, 3).map((f) => f.id).join(", ")}.</>,
      <>Найдено <b>{F.length}</b> периодов, всего <b>{fmt.kwh(R.waste)}</b> = <b>{fmt.azn(R.waste * tf)}</b>.</>);
  // 4. metod
  if (has(/nece tap|necə tap|how .*(find|found|detect)|metod|method|cusum|vedre|norma|ekiz|twin|median|sigma|σ|как (наход|ищ)/))
    return L(app, <><b>Eyni şərait → eyni enerji.</b> Hər saat üçün ilin içində ən azı 12 "əkiz" saat tapılır: eyni doluluq (boş / yarımdolu / dolu), temperatur fərqi ±0,75 °C, bina doludursa eyni saat. Onların medianı həmin saatın normasıdır. Fərq (faktiki − norma) gün-gün "vedrəyə" yığılır (CUSUM): hər gün normanın 4%-i bağışlanır, vedrə binanın adi dalğalanmasının 3 mislini keçəndə dövr açılır, 3 normal gündən sonra bağlanır. Qəbul: illik ≥0,02%, normadan ≥8%, dalğalanmadan ≥2 qat. İsraf günləri normaya qarışmasın deyə hesab 5 dəfə təkrarlanır.</>,
      <><b>Same conditions → same energy.</b> For every hour at least 12 "twin" hours are found (same occupancy, ±0.75 °C, same hour when occupied); their median is the norm. The daily difference is accumulated (CUSUM): 4% of the norm is forgiven daily; a period opens when the sum exceeds 3σ + k and closes after 3 normal days. Accepted if ≥0.02% of the year, ≥8% above norm and ≥2σ. Repeated 5 times so waste never enters the norm.</>,
      <><b>Одинаковые условия → одинаковая энергия.</b> Для каждого часа ищутся часы-близнецы (та же заполненность, ±0,75 °C, тот же час); медиана — норма. Превышения накапливаются (CUSUM); период открывается при превышении 3σ + k, закрывается после 3 нормальных дней.</>);
  // 5. süni intellekt
  if (has(/suni|intellekt|\bai\b|\bml\b|xgboost|machine|нейро|ии\b|искусств/))
    return L(app, <>İki qat var. <b>1) Qayda mühərriki</b> binanın normasını hər fayl üçün datadan özü öyrənir və hər rəqəmi gün-gün sübutla verir — əsas cavab budur, çünki pul qərarı izah tələb edir. <b>2) XGBoost modeli</b> ("İsraf necə tapıldı → Süni intellekt") ikinci rəy verir və komandanın "Düzdür / Səhv həyəcan" rəyləri ilə öyrənir; dəqiqliyi azaldan dəyişiklik avtomatik bloklanır. Hesablamada LLM istifadə etmirik: data binadan çıxmır və rəqəm uydurulmur.</>,
      <>Two layers: <b>1) the rule engine</b> learns each building's norm from its own data and proves every number day by day — the main answer, because money decisions need explanations; <b>2) an XGBoost model</b> gives a second opinion and learns from the team's "Correct / False alarm" feedback; changes that lower precision are blocked. No LLM in the calculation: data stays in the building, no invented numbers.</>,
      <>Два слоя: <b>правила</b> учат норму здания из его данных и доказывают каждое число; <b>XGBoost</b> даёт второе мнение и учится на отзывах команды.</>);
  // 6. etibarlılıq
  if (has(/etibar|reliab|dəqiq|deqiq|accura|надёж|надеж|точн/)) {
    const c = { high: 0, mid: 0, low: 0 }; F.forEach((f) => { const r = rel(f); if (r) c[r.level]++; });
    return L(app, <>Etibarlılıq 6 dəlildən yığılır (maks. 10): artığın böyüklüyü (σ və %), gün sayı, oxşar saatların sayı, nəticənin sabitliyi, illik pay. Bu faylda: <b>{c.high}</b> yüksək, <b>{c.mid}</b> orta, <b>{c.low}</b> aşağı. Aşağı — "səhv" yox, "əvvəl yerində yoxlayın" deməkdir. Cavabı bilinən testlərdə gizli israfların ~90%-i tapılıb.</>,
      <>Reliability uses 6 pieces of evidence (max 10). In this file: <b>{c.high}</b> high, <b>{c.mid}</b> medium, <b>{c.low}</b> low. Low means "check on site first", not "wrong". In tests with known answers ~90% of hidden waste was found.</>,
      <>Надёжность (до 10 баллов): <b>{c.high}</b> высокая, <b>{c.mid}</b> средняя, <b>{c.low}</b> низкая.</>);
  }
  // 7. ən böyük
  if (has(/boyuk|biggest|largest|круп|больш|top|en cox|ən çox/)) return <>{line(F[0], 0, true)}{F[1] && line(F[1], 1)}{F[2] && line(F[2], 2)}</>;
  // 8. günün hissəsi
  const partQ = has(/gece|night|ноч/) ? "night" : has(/axsam|evening|вечер/) ? "evening" : has(/seher|early|morning|утр/) ? "early" : has(/hefte|weekend|выходн|qeyri-is|non-work|bayram|holiday|праздн/) ? "nonwork" : has(/is saat|work hour|рабоч/) ? "work" : null;
  if (partQ) {
    const fs = F.filter((f) => f.part === partQ || (partQ === "nonwork" && f.kind === "nonwork"));
    if (!fs.length) return L(app, `${capFirst(pn(app, partQ), app.lang)} hissəsində israf tapılmayıb.`, `No waste found in ${pn(app, partQ)}.`, `Потерь (${pn(app, partQ)}) не найдено.`);
    const sum = fs.reduce((a, f) => a + f.excess, 0);
    return <><b>{capFirst(pn(app, partQ), app.lang)}</b>: {fs.length} {L(app, "dövr", "periods", "периодов")}, {fmt.kwh(sum)} = <b>{fmt.azn(sum * tf)}</b>.{fs.slice(0, 4).map((f, k) => line(f, k + 1))}{t.T[fs[0].type]?.a && <div className="mt-2">{L(app, "Tövsiyə", "Advice", "Совет")}: {t.T[fs[0].type].a}</div>}</>;
  }
  // 9. ay
  const allMonths = ["az", "en", "ru"].flatMap((l) => I18N[l].monthsFull.map((m, i) => [norm(m).slice(0, Math.min(l === "az" ? 4 : 3, m.length)), i]));
  const mi = allMonths.find(([p]) => new RegExp("(^|[^a-zа-я])" + p).test(s));
  if (mi && R.months && R.months[mi[1]]) {
    const m = R.months[mi[1]], mm = String(mi[1] + 1).padStart(2, "0");
    const fs = F.filter((f) => f.start.slice(5, 7) <= mm && f.end.slice(5, 7) >= mm);
    return <><b>{capFirst(t.monthsFull[mi[1]], app.lang)}</b>: {t.actual} {fmt.kwh(m.kwh)}, {t.waste} <b>{fmt.kwh(m.waste)}</b> ({fmt.azn(m.waste * tf)}).{fs.slice(0, 4).map((f, k) => line(f, k + 1))}</>;
  }
  // 10. pul
  if (has(/manat|azn|pul|money|cost|lost|itir|сколько|денег|стоим|потер/))
    return <>{t.k_waste}: <b>{fmt.kwh(R.waste)}</b> = <b>{fmt.azn(R.waste * tf)}</b> ({fmt.pct(R.waste / R.total)} {t.of_total}).<br />{t.avoided}: {fmt.azn(R.avoid * tf)}.</>;
  // 11. nə etməli
  if (has(/ne et|tovsiy|what should|recommend|\bdo\b|что дел|совет|рекомен|hell|solution|cozum/))
    return <><ol className="list-decimal space-y-1 pl-4">{F.slice(0, 4).map((f) => <li key={f.id}><b>{f.id} · {t.T[f.type]?.o}</b>: {t.T[f.type]?.a} <span className="text-muted">({fmt.azn(f.excess * tf)})</span></li>)}</ol><div className="mt-2 text-muted">{L(app, 'Hər qəbzin "İş tapşırığı" düyməsi kimə, nəyi yoxlamalı və qənaəti göstərir. Təkrarlanmanın qarşısı: "Əsas ideya" bölməsi.', 'Each receipt has a "Work order" button. Preventing repeats: see "Main idea".', 'У каждой квитанции есть «Наряд». Предотвращение: «Основная идея».')}</div></>;
  // 12. qənaət / ideya
  if (has(/qenaet|saving|эконом|mirvari|kapsul|capsule|ideya|idea|идея/))
    return L(app, <>Ölçülmüş israf: <b>{fmt.azn(R.waste * tf)}</b>/il; vaxtında tutulsa qarşısı alına bilən: <b>{fmt.azn(R.avoid * tf)}</b>. Bundan əlavə Mirvari sistemi (tavanda kapsul, şitdə şit bloku, Edge Server) ventilyator və nasosları yükə görə yavaşladır, boş otaqda işığı və kondisioneri söndürür. Dəqiq "əvvəl → sonra" rəqəmləri: "Əsas ideya" bölməsi.</>,
      <>Measured waste: <b>{fmt.azn(R.waste * tf)}</b>/yr; avoidable if caught early: <b>{fmt.azn(R.avoid * tf)}</b>. The Mirvari system also slows fans and pumps with the load and switches off empty rooms. Exact before → after: "Main idea".</>,
      <>Измеренные потери: <b>{fmt.azn(R.waste * tf)}</b>/год. Подробно «до → после»: «Основная идея».</>);
  // 13. niyə
  if (has(/niye|nie|why|почему/)) return L(app, 'Hansı qəbz haqqında soruşursunuz? Nömrəsini yazın, məsələn "W-02 niyə?".', 'Which receipt? Type its number, e.g. "why W-02".', 'Какая квитанция? Например «W-02».');
  return L(app, <>Sualı tam başa düşmədim. Belə soruşa bilərsiniz: <i>"ən böyük israf"</i>, <i>"neçə israf tapıldı"</i>, <i>"W-02"</i>, <i>"iyulda nə olub"</i>, <i>"gecə nə baş verir"</i>, <i>"israf necə tapılır"</i>, <i>"nə etməliyik"</i>, <i>"süni intellekt"</i>.</>,
    <>I didn't quite get that. Try: <i>"biggest waste"</i>, <i>"how many wastes"</i>, <i>"W-02"</i>, <i>"July"</i>, <i>"night"</i>, <i>"how is waste found"</i>, <i>"what should we do"</i>, <i>"AI"</i>.</>,
    <>Не понял вопрос. Попробуйте: «самые большие потери», «W-02», «июль», «ночь», «как находятся потери», «что делать», «ИИ».</>);
}
