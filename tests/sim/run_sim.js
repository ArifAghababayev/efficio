/* Node-da simulyasiya: node tests/sim/run_sim.js ROWS.json TRAIN_END [truth.csv]
   ROWS.json — oxuyucunun çıxışı (engine/python/... dump və ya brauzer Detect). truth.csv (ixtiyari) — məlum israflar:
   ad,bas,son,hisse,kwh. Verilməsə "həqiqət" = tam il analizi (Vatora-nın öz nəticəsi). */
const fs = require("fs"), path = require("path");
const load = (f) => new Function(fs.readFileSync(path.join(__dirname, "../../engine/js", f), "utf8") + "; return " + (f === "simulate.js" ? "Sim" : "Engine") + ";")();
const Engine = load("engine_core.js"), Sim = load("simulate.js");
const PART = { "iş saatları": "work", gecə: "night", "səhər tezdən": "early", axşam: "evening", "qeyri-iş günü": "nonwork", "bütün gün": "all" };
function main(file, te, truthCsv, step = process.env.STEP === undefined ? "ui" : +process.env.STEP) {
  const raw = JSON.parse(fs.readFileSync(file, "utf8")), clone = () => raw.map((r) => ({ ...r }));
  const cfg = { cop: 3, boilerEff: 0.9 };
  const t0 = Date.now(), R = Engine.analyze(clone(), null, { ...cfg, trainEnd: te });
  if (step === "ui") { const td = new Set(R.rows.filter((r, i) => !R.inTrain[i]).map((r) => r.day)).size; step = Math.max(30, Math.ceil(td / 6)); }   // dashboard ilə eyni
  const segs = step ? Sim.plan(R, step).map((s, k) => ({ start: s, R: k ? Engine.analyze(clone(), null, { ...cfg, trainEnd: s }) : R })) : null;
  const sim = Sim.run(R, {}, segs), ms = Date.now() - t0;
  const full = Engine.analyze(clone(), null, cfg);
  let truth, truthSrc;
  if (truthCsv) {
    truthSrc = "known";
    truth = fs.readFileSync(truthCsv, "utf8").trim().split("\n").slice(1).map((l) => { const c = l.split(","); return { name: c[0], start: c[1], end: c[2], part: PART[c[3]] || c[3], kwh: +c[4] }; });
  } else { truthSrc = "full-year"; truth = full.findings.map((f) => ({ name: f.id + " " + f.type, start: f.start, end: f.end, part: f.part, kwh: f.excess })); }
  const bad = new Set(full.findings.flatMap((f) => f.idx.map((i) => full.rows[i].day)));
  const V = Sim.validate(sim, truth), acc = Sim.accuracy(sim.daily, bad), accL = Sim.accuracy(sim.daily, bad, "live");
  return { file: path.basename(file), trainEnd: te, ms, trainDays: sim.train.days, testDays: sim.test.days, trainFindings: sim.train.findings.length, trainWaste: Math.round(sim.train.waste), covered: Math.round(sim.test.covered * 100),
    rules: sim.rules.map((r) => `${r.id}:${r.type}/${r.mode}`), savings: Object.fromEntries(Object.entries(sim.savings).map(([k, v]) => [k, Math.round(v)])),
    retrains: sim.retrains, accLive: accL && +(accL.cv * 100).toFixed(1), accuracy: acc && { days: acc.days, cv: +(acc.cv * 100).toFixed(1), nmbe: +(acc.nmbe * 100).toFixed(1), inBand: +(acc.inBand * 100).toFixed(0) },
    alerts: sim.alerts.map((a) => `${a.id} ${a.part} ${a.start}→det ${a.detect} (lag ${a.lag}) →${a.end} ${a.type} ${Math.round(a.excess)}kWh avoid ${Math.round(a.avoidable)} ${a.known ? "known" : "NEW"}`),
    validation: { truthSrc, hits: V.hits, total: V.total, meanLag: V.meanLag, falseAlerts: V.falseAlerts, rows: V.rows.map((r) => `${r.name} ${r.part} ${r.start}..${r.end} → ${r.alert || "—"} lag ${r.lag}`) } };
}
if (require.main === module) console.log(JSON.stringify(main(process.argv[2], process.argv[3], process.argv[4]), null, 1));
module.exports = main;
