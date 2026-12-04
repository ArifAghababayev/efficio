# -*- coding: utf-8 -*-
"""'İsraf necə tapıldı': hər addımın başında sadə izah kartı (nə edir, misal, giriş → çıxış),
mərhələ rəngi və 16 addımlıq irəliləyiş zolağı. Hesablamaya və xəritəyə toxunmur."""
import sys
paths = sys.argv[1:]

JS = r'''
/* addımın sadə mənası: [ikon, sadə izah, misal, giriş, çıxış] — en / az */
const FL_PH = [[1, 3, "#0B3B4F", ["Preparation", "Hazırlıq"]], [4, 8, "#145A73", ["Comparison", "Müqayisə"]], [9, 13, "#E4572E", ["Finding periods", "Dövr axtarışı"]], [14, 16, "#2E9E6B", ["Result", "Nəticə"]]];
const flPh = (k) => FL_PH.find((p) => k >= p[0] && k <= p[1]);
const FL_IC = {
  file: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>',
  puzzle: '<path d="M4 8h4a2 2 0 1 1 4 0h4v4a2 2 0 1 1 0 4v4H4z"/>',
  broom: '<path d="M14 3l-4 9M6 12h8l2 9H4z"/><path d="M8 16v5M12 16v5"/>',
  clock: '<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/>',
  thermo: '<path d="M10 4a2 2 0 0 1 4 0v10a4 4 0 1 1-4 0z"/><path d="M12 9v7"/>',
  twins: '<circle cx="8" cy="9" r="3"/><circle cx="16" cy="9" r="3"/><path d="M3 20c0-3 2-5 5-5s5 2 5 5M11 20c0-3 2-5 5-5s5 2 5 5"/>',
  median: '<path d="M4 20h16"/><path d="M6 16v-5M10 16V7M14 16v-6M18 16v-3"/><path d="M3 12h18" stroke-dasharray="2 2"/>',
  delta: '<path d="M12 4l8 15H4z"/>',
  wave: '<path d="M3 12c2-5 4-5 6 0s4 5 6 0 4-5 6 0"/>',
  stairs: '<path d="M4 20h4v-4h4v-4h4V8h4"/><path d="M4 6h16" stroke-dasharray="2 2"/>',
  loop: '<path d="M4 12a8 8 0 0 1 14-5l2 2M20 12a8 8 0 0 1-14 5l-2-2"/><path d="M20 4v5h-5M4 20v-5h5"/>',
  check: '<path d="M4 7l2 2 3-4M4 13l2 2 3-4M4 19l2 2 3-4M12 7h8M12 13h8M12 19h8"/>',
  scissor: '<circle cx="6" cy="7" r="3"/><circle cx="6" cy="17" r="3"/><path d="M8 9l12 9M8 15l12-9"/>',
  coin: '<circle cx="12" cy="12" r="8"/><path d="M9 9h5a2 2 0 0 1 0 4h-4a2 2 0 0 0 0 4h5M12 6v2M12 16v2"/>',
  finger: '<path d="M12 4a7 7 0 0 1 7 7v2M5 13v-2a7 7 0 0 1 3-5.7"/><path d="M8 20c1-2 1-5 1-9a3 3 0 0 1 6 0c0 4 0 6-1 9M12 11c0 4 0 6-2 9M16 14c0 3-.5 4-1 6"/>',
  gavel: '<path d="M13 4l6 6M10 7l6 6M11.5 5.5l4.5 4.5-3 3-4.5-4.5z"/><path d="M10 12l-6 6M4 21h9"/>',
};
const FL_INFO = [
  ["file", ["I open the Excel file and recognise which column is date, hour, energy, temperature and people — by content, not by name.", "Excel faylını açıb hansı sütunun tarix, saat, enerji, temperatur və adam sayı olduğunu tanıyıram — adına görə yox, içindəkinə görə."], ["Like a new clerk sorting a stack of papers by what they are, not by their labels.", "Yeni işçinin qovluqdakı kağızları üstündəki yazıya yox, içindəkinə baxıb çeşidləməsi kimi."], ["raw file", "xam fayl"], ["hourly table", "saatlıq cədvəl"]],
  ["puzzle", ["If the file lacks something (work days, work hours, temperature, people), I infer it from how the building itself behaves.", "Faylda nə isə yoxdursa (iş günü, iş saatı, temperatur, adam sayı), onu binanın öz davranışından çıxarıram."], ["No timetable on the door? Watch when the lights go on and you know the office hours.", "Qapıda iş qrafiki yoxdursa, işıqların nə vaxt yandığına baxıb iş saatını bilmək olar."], ["hourly table", "saatlıq cədvəl"], ["complete table", "tam cədvəl"]],
  ["broom", ["I set aside values that are the meter's fault, not the building's: stuck readings, spikes, negatives, unit jumps.", "Binanın yox, sayğacın günahı olan dəyərləri kənara qoyuram: ilişib qalma, sıçrayış, mənfi dəyər, vahid atlaması."], ["If the scale is broken, you don't write its number into your diet log.", "Tərəzi xarabdırsa, onun göstərdiyini çəki dəftərinə yazmırsan."], ["complete table", "tam cədvəl"], ["trusted hours", "etibarlı saatlar"]],
  ["clock", ["I give every hour a name: work hours, early morning, evening, night or non-work day.", "Hər saata ad verirəm: iş saatı, səhər tezdən, axşam, gecə və ya qeyri-iş günü."], ["3 a.m. should never be compared with noon.", "Gecə saat 3-ü günorta 12 ilə müqayisə etmək olmaz."], ["trusted hours", "etibarlı saatlar"], ["hours with a part of day", "hissəsi bilinən saatlar"]],
  ["thermo", ["For each hour I write down what drives energy: temperature, how full the building is, and the day type.", "Hər saat üçün enerjiyə təsir edənləri yazıram: temperatur, binanın nə qədər dolu olduğu və gün tipi."], ["The hour's passport: weather, people, day.", "Saatın pasportu: hava, adam, gün."], ["hours", "saatlar"], ["conditions per hour", "saat-saat şərait"]],
  ["twins", ["For each hour I find other hours in the same conditions: same occupancy, same clock hour, temperature within ±0.75 °C.", "Hər saat üçün eyni şəraitli başqa saatları tapıram: eyni doluluq, eyni saat, temperatur ±0,75 °C fərqlə."], ["To judge if someone eats too much, compare them with people of the same height and weight.", "Kiminsə çox yeyib-yemədiyini bilmək üçün onu eyni boy-çəkidə adamlarla müqayisə edirsən."], ["conditions", "şərait"], ["≥ 12 twin hours", "≥ 12 əkiz saat"]],
  ["median", ["The middle value (median) of the twins becomes that hour's normal energy — its norm.", "Əkizlərin ortadakı dəyəri (median) həmin saatın normal enerjisi, yəni norması olur."], ["Not the class average, but the student in the middle — one genius or one zero doesn't bend it.", "Sinfin ortalaması yox, ortadakı şagirdin balı: bir əlaçı və ya bir sıfır onu əymir."], ["twin hours", "əkiz saatlar"], ["norm (kW)", "norma (kVt)"]],
  ["delta", ["I subtract: actual − norm. Positive means the building used more than it should have.", "Çıxıram: faktiki − norma. Müsbətdirsə, bina lazım olandan çox işlədib."], ["Like comparing the receipt with the budget.", "Çeki büdcə ilə tutuşdurmaq kimi."], ["actual + norm", "faktiki + norma"], ["difference per hour", "saat-saat fərq"]],
  ["wave", ["I measure how much the difference normally wobbles (σ), so a small wobble is never called waste.", "Fərqin normalda nə qədər yelləndiyini (σ) ölçürəm ki, kiçik yellənmə israf sayılmasın."], ["A heartbeat changes a little every minute — that is not an illness.", "Ürək döyüntüsü hər dəqiqə bir az dəyişir — bu, xəstəlik deyil."], ["differences", "fərqlər"], ["noise size σ", "tərəddüd ölçüsü σ"]],
  ["stairs", ["I add up small daily differences (CUSUM). When the pile crosses a limit, a period starts; after 3 quiet days it closes.", "Kiçik gündəlik fərqləri toplayıram (CUSUM). Yığım həddi keçəndə dövr başlayır, 3 sakit gündən sonra bağlanır."], ["Losing 1 manat a day goes unnoticed; 30 manat at the end of the month doesn't.", "Gündə 1 manat itirmək görünmür, ayın sonunda 30 manat isə görünür."], ["daily differences", "gündəlik fərqlər"], ["candidate periods", "namizəd dövrlər"]],
  ["loop", ["I remove the wasteful days from the twin pool and recompute the norm — five times — so waste never hides inside the norm.", "İsraflı günləri əkiz hovuzundan çıxarıb normanı yenidən hesablayıram — beş dəfə — ki, israf normanın içində gizlənməsin."], ["Passing muddy water through a filter several times.", "Bulanıq suyu süzgəcdən bir neçə dəfə keçirmək."], ["candidates", "namizədlər"], ["stable periods", "sabit dövrlər"]],
  ["check", ["Each period must pass three tests: share ≥ 0.02 %, rise ≥ 8 %, daily mean ≥ 2σ.", "Hər dövr üç imtahan verir: payı ≥ 0,02 %, artım ≥ 8 %, gündəlik orta ≥ 2σ."], ["Three judges — one “no” and the period is out.", "Üç hakim — biri “yox” desə, dövr keçmir."], ["stable periods", "sabit dövrlər"], ["accepted periods", "qəbul olunan dövrlər"]],
  ["scissor", ["Overlapping periods are merged and weak edge days are trimmed off.", "Üst-üstə düşən dövrləri birləşdirir, zəif kənar günləri kəsirəm."], ["Cropping a photo so only the subject stays in the frame.", "Şəkli kəsib yalnız əsas obyekti çərçivədə saxlamaq."], ["accepted periods", "qəbul olunan dövrlər"], ["final periods", "son dövrlər"]],
  ["coin", ["Over each period's hours I sum (actual − norm) → kWh, then convert to money at the tariff.", "Hər dövrün saatları üzrə (faktiki − norma) toplayıram → kVt·saat, sonra tariflə pula çevirirəm."], ["Writing the receipt.", "Qəbzi yazmaq."], ["final periods", "son dövrlər"], ["kWh and AZN", "kVt·saat və AZN"]],
  ["finger", ["From the period's shape (when, how long, with what temperature) I name the most likely cause.", "Dövrün formasından (nə vaxt, nə qədər, hansı temperaturda) ən ehtimallı səbəbi deyirəm."], ["A doctor reading symptoms before naming the diagnosis.", "Həkimin simptomlara baxıb diaqnoz qoyması."], ["period shape", "dövrün forması"], ["likely cause", "ehtimal olunan səbəb"]],
  ["gavel", ["I place the worst day next to a normal day with the same weather and people. If the gap remains, the finding stands.", "Ən pis günü eyni havalı, eyni adamlı normal günün yanına qoyuram. Fərq qalırsa, tapıntı qüvvədədir."], ["Evidence in court: show it side by side.", "Məhkəmədə dəlil: yan-yana göstərmək."], ["periods", "dövrlər"], ["proof + total", "sübut + yekun"]],
];
function flIntro(k) {
  const [ic, mean, ex, inp, out] = FL_INFO[k - 1], ph = flPh(k), col = ph[2];
  const rail = FL_STEPS.map((_, j) => { const p = flPh(j + 1); return `<button class="fl-dot${j + 1 === k ? " on" : j + 1 < k ? " past" : ""}" data-go="${j + 1}" style="--c:${p[2]}" title="${j + 1}. ${X(...FL_STEPS[j])}">${j + 1}</button>`; }).join("");
  return `<div class="fl-intro" style="--c:${col}">
    <div class="fl-rail">${rail}</div>
    <div class="fl-hero"><div class="fl-ic"><svg viewBox="0 0 24 24">${FL_IC[ic]}</svg><b>${k}</b></div>
      <div class="fl-ht"><span class="fl-ph">${X(...ph[3])} · ${X("step", "addım")} ${k}/16</span><h3>${X(...FL_STEPS[k - 1])}</h3>
        <p class="fl-mean">${X(...mean)}</p>
        <div class="fl-ex"><i>💡</i>${X(...ex)}</div>
        <div class="fl-io"><span>${X(...inp)}</span><em>→</em><span class="o">${X(...out)}</span></div></div></div>
    <div class="fl-mine">${X("What I did in this file", "Bu faylda nə etdim")}</div></div>`;
}
'''

OLD = '''    panel = `<h3><span class="fl-num">${k}</span>${X(...FL_STEPS[k - 1])}</h3><div class="fl-ds">${st.ds(R)}</div>'''
NEW = '''    panel = `${flIntro(k)}<div class="fl-ds">${st.ds(R)}</div>'''
ANCHOR = '''function pFlow(P) {'''

CSS = '''
.fl-intro{margin:-20px -22px 16px;padding:16px 22px 0;border-radius:var(--r) var(--r) 0 0;background:linear-gradient(135deg,color-mix(in srgb,var(--c) 10%,#fff),#fff 70%);border-bottom:1px solid var(--line)}
.fl-rail{display:flex;gap:4px;flex-wrap:wrap;margin-bottom:16px}
.fl-dot{width:26px;height:26px;border-radius:50%;border:1.5px solid color-mix(in srgb,var(--c) 45%,#fff);background:#fff;color:var(--c);font:700 11px var(--ui);cursor:pointer;padding:0;transition:transform .15s}
.fl-dot:hover{transform:translateY(-2px)}
.fl-dot.past{background:color-mix(in srgb,var(--c) 18%,#fff)}
.fl-dot.on{background:var(--c);color:#fff;border-color:var(--c);box-shadow:0 0 0 4px color-mix(in srgb,var(--c) 22%,transparent)}
.fl-hero{display:flex;gap:18px;align-items:flex-start}
.fl-ic{flex:0 0 74px;height:74px;border-radius:20px;background:var(--c);display:grid;place-items:center;position:relative;box-shadow:0 12px 24px -12px var(--c)}
.fl-ic svg{width:36px;height:36px;fill:none;stroke:#fff;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.fl-ic b{position:absolute;right:-8px;top:-8px;width:26px;height:26px;border-radius:50%;background:var(--volt);color:var(--ink);font:800 12px var(--ui);display:grid;place-items:center;border:2px solid #fff}
.fl-ht{flex:1;min-width:0}
.fl-ph{font:700 10.5px var(--ui);letter-spacing:.12em;text-transform:uppercase;color:var(--c)}
.fl-ht h3{margin:2px 0 6px;font-family:var(--disp);font-size:22px}
.fl-mean{font-size:15px;line-height:1.55;margin:0 0 10px;color:var(--ink)}
.fl-ex{display:flex;gap:8px;align-items:flex-start;font-size:13px;color:var(--ink2);background:rgba(242,183,5,.12);border-left:3px solid var(--volt);padding:8px 12px;border-radius:0 10px 10px 0;margin-bottom:10px}
.fl-ex i{font-style:normal}
.fl-io{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:14px}
.fl-io span{font-size:12px;font-weight:600;padding:5px 11px;border-radius:999px;background:#fff;border:1px solid var(--line);color:var(--ink2)}
.fl-io span.o{background:var(--c);color:#fff;border-color:var(--c)}
.fl-io em{font-style:normal;color:var(--c);font-weight:700}
.fl-mine{display:inline-block;font:700 10.5px var(--ui);letter-spacing:.1em;text-transform:uppercase;color:var(--ink3);padding:6px 0 10px}
@media (max-width:700px){.fl-hero{flex-direction:column}}
'''

for p in paths:
    s = open(p, encoding="utf-8").read()
    if "function flIntro(k)" not in s:  # mənbə (src/flow_page.js) artıq yenilənibsə JS-i təkrar qoyma
        assert s.count(OLD) == 1, p
        s = s.replace(OLD, NEW)
        assert s.count(ANCHOR) == 1
        s = s.replace(ANCHOR, JS + "\n" + ANCHOR)
    if p.endswith(".html"):
        i = s.index("</style>")
        s = s[:i] + CSS + s[i:]
    open(p, "w", encoding="utf-8").write(s)
print("ok")
