/* Kumbara sübutu: hər tapıntı üçün gün-gün qəpiklərin cəmi qəbzin kVt·saatına bərabərdir.
   node tests/ledger/test_ledger.js ROWS.json [...]  (verilməsə: tests/sim/fixtures/rsint.json) */
const fs = require("fs"), path = require("path"), assert = require("assert");
const load = (f, n) => new Function(fs.readFileSync(path.join(__dirname, "../../engine/js", f), "utf8") + "; return " + n + ";")();
const Engine = load("engine_core.js", "Engine"), Ledger = load("ledger.js", "Ledger");
const files = process.argv.slice(2).length ? process.argv.slice(2) : [path.join(__dirname, "../sim/fixtures/rsint.json")];
let n = 0;
for (const file of files) {
  const R = Engine.analyze(JSON.parse(fs.readFileSync(file, "utf8")), null, { cop: 3, boilerEff: 0.9 });
  for (const f of R.findings) {
    const L = Ledger.build(R, f);
    assert.ok(Math.abs(L.diff) < 1e-6, `${path.basename(file)} ${f.id}: Σ qəpik ${L.coins} ≠ ${f.excess}`);
    assert.ok(L.days.some((d) => d.hours), f.id);
    if (!f.recurring && L.cusum) assert.ok(L.days.some((d) => d.S !== null && d.S > L.cusum.h), `${f.id}: CUSUM həddi keçilmədi`);
    n++;
  }
  console.log(`✓ ${path.basename(file)}: ${R.findings.length} tapıntı — hər birində gün-gün qəpiklərin cəmi = qəbz (fərq < 0,000001 kVt·saat)`);
}
console.log(`${n} tapıntı yoxlandı`);
