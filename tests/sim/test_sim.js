/* Simulyasiya testləri: node tests/sim/test_sim.js FIXTURES_DIR
   1. Sızma yoxdur: proqnoz dövrünün datası dəyişdirilsə, öyrənmə nəticəsi və proqnoz eyni qalır.
   2. trainEnd verilməsə əsas qaydanın nəticəsi dəyişmir (2025: 95 164,36; sintetik: 35 270,09).
   3. Sintetik bina (məlum həqiqət): ikinci yarıdakı bütün israflar xəbərdarlıqla tutulur, yalançı xəbərdarlıq yoxdur. */
const fs = require("fs"), path = require("path"), assert = require("assert");
const load = (f, n) => new Function(fs.readFileSync(path.join(__dirname, "../../engine/js", f), "utf8") + "; return " + n + ";")();
const Engine = load("engine_core.js", "Engine"), Sim = load("simulate.js", "Sim"), runSim = require("./run_sim.js");
const dir = process.argv[2] || path.join(__dirname, "fixtures"), cfg = { cop: 3, boilerEff: 0.9 }, TE = "2025-07-01";
let ok = 0; const pass = (m) => { ok++; console.log("✓", m); };
for (const [f, expect] of [["r2025.json", 95164.36], ["rsint.json", 35270.09]]) {
  const p = path.join(dir, f); if (!fs.existsSync(p)) { console.log("– yoxdur:", f); continue; }
  const raw = JSON.parse(fs.readFileSync(p, "utf8")), clone = () => raw.map((r) => ({ ...r }));
  assert.strictEqual(Math.round(Engine.analyze(clone(), null, cfg).waste * 100) / 100, expect); pass(`${f}: trainEnd-siz nəticə dəyişmir (${expect})`);
  const A = Engine.analyze(clone(), null, { ...cfg, trainEnd: TE });
  const tampered = clone().map((r) => (new Date(r.ts).toISOString().slice(0, 10) >= TE ? { ...r, kwh: r.kwh * (1.5 + Math.random()) } : r));
  const B = Engine.analyze(tampered, null, { ...cfg, trainEnd: TE });
  assert.deepStrictEqual(A.findings.map((x) => [x.id, x.start, x.end, Math.round(x.excess)]), B.findings.map((x) => [x.id, x.start, x.end, Math.round(x.excess)]));
  const ea = A.rows.filter((r, i) => !A.inTrain[i]).map((r) => r.exp.toFixed(6)), eb = B.rows.filter((r, i) => !B.inTrain[i]).map((r) => r.exp.toFixed(6));
  assert.deepStrictEqual(ea, eb); pass(`${f}: sızma yoxdur — gələcək data dəyişəndə öyrənmə və proqnoz eynidir`);
}
const sp = path.join(dir, "rsint.json");
if (fs.existsSync(sp)) {
  const r = runSim(sp, TE, path.join(__dirname, "../../data/sintetik_heqiqet.csv"));
  assert.strictEqual(r.validation.hits, r.validation.total); assert.strictEqual(r.validation.falseAlerts.length, 0);
  pass(`sintetik: ${r.validation.hits}/${r.validation.total} israf tutuldu, orta gecikmə ${r.validation.meanLag.toFixed(1)} gün, yalançı xəbərdarlıq 0`);
}
console.log(`${ok} test keçdi`);
