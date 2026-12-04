
const fs = require("fs");
const src = fs.readFileSync(require("path").join(__dirname, "../../engine/js/engine_core.js"), "utf8");
const Engine = new Function(src + "; return Engine;")();
const rows = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const R = Engine.analyze(rows, null, { cop: 3, boilerEff: 0.9 });
console.log(JSON.stringify({ total: R.total, waste: R.waste, avoid: R.avoid, ms: R.quality.ms, TC: R.TC, TH: R.TH, excl: R.quality.excludedDays, mape: R.quality.mape,
  f: R.findings.map(f => [f.id, f.part, f.type, f.start, f.end, Math.round(f.excess*100)/100, Math.round(f.avoidable*10)/10, f.recurring, f.peak.day, f.twin && f.twin.day]) }));
