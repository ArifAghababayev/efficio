/* Etibarlılıq hədlərinin yoxlanması: məlum həqiqətli fayllarda yalançı tapıntılar aşağı, real olanlar orta/yüksək olmalıdır.
   node tests/reliability/calibrate.js ROWS.json heqiqet.csv [...] */
const fs = require("fs"), path = require("path");
const load = (f, n) => new Function(fs.readFileSync(path.join(__dirname, "../../engine/js", f), "utf8") + "; return " + n + ";")();
const Engine = load("engine_core.js", "Engine"), Rel = load("reliability.js", "Reliability");
const PART = { "iş saatları": "work", gecə: "night", "səhər tezdən": "early", axşam: "evening", "qeyri-iş günü": "nonwork", "bütün gün": "all" };
const args = process.argv.slice(2), tab = { true: { high: 0, mid: 0, low: 0 }, false: { high: 0, mid: 0, low: 0 } };
for (let a = 0; a < args.length; a += 2) {
  const R = Engine.analyze(JSON.parse(fs.readFileSync(args[a], "utf8")), null, { cop: 3, boilerEff: 0.9 });
  const T = fs.readFileSync(args[a + 1], "utf8").trim().split("\n").slice(1).map((l) => { const c = l.split(","); return { s: c[1], e: c[2], p: PART[c[3]] || c[3] }; });
  for (const f of R.findings) {
    const real = T.some((t) => t.p === f.part && f.start <= t.e && f.end >= t.s), r = Rel.rate(R, f);
    tab[real][r.level]++;
    console.log(path.basename(args[a]), f.id, f.part, f.start, f.end, Math.round(f.excess), real ? "REAL " : "YALAN", r.level, r.score, r.ev.map((e) => e.k + ":" + e.p).join(" "));
  }
}
console.log("real:", tab.true, " yalançı:", tab.false);
