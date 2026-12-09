/* Imports the teammate's Vatora pages into the React site.
 *
 *   node tools/import-vatora.mjs path/to/vatora-main/dashboard/index.html
 *
 * Reads his single-file dashboard, takes the page functions listed in PAGES below plus every
 * function, constant and text they use, and writes:
 *   src/legacy/vatora_pages.js   the page code as an ES module (his code, unchanged)
 *   src/legacy/vatora.css        his styles, scoped under .vx so they cannot leak into our pages
 * The engine itself (engine_core.js etc.) is imported from src/core/vatora/, copied from engine/js/.
 * Re-run this whenever he updates his dashboard. Do not edit the generated files by hand.
 * His product name "Vatora" is shown as "Efficio" (set BRAND=Vatora to keep his name).
 */
import fs from "node:fs";
import path from "node:path";
import * as acorn from "acorn";
import * as walk from "acorn-walk";
import postcss from "postcss";
import prefixer from "postcss-prefix-selector";

const PAGES = ["pFlow", "pOptimize", "pClean", "pSchedule", "pReceipts"];
// his helpers our code also uses (the "Həllər" block inside each receipt)
const HELPERS = ["dxFeat", "dxScore", "DX_LIB", "L", "isOpen"];
// provided by the adapter (src/legacy/LegacyPage.jsx) or imported from src/core/vatora/
const PROVIDED = ["S", "render", "$", "Engine", "Detect", "IO", "Check", "Opt", "Ledger", "Reliability",
  "MEM", "LS", "Store", "saveUpload", "boot", "renderLogin", "ingest", "loadDemo", "openChat", "sendSerial", "Demo"];
const IMPORTS = { Engine: "engine_core", Detect: "detect_robust", IO: "io", Opt: "optimize", Ledger: "ledger", Reliability: "reliability" };

const file = process.argv[2];
if (!file) { console.error("usage: node tools/import-vatora.mjs path/to/dashboard/index.html"); process.exit(1); }
const html = fs.readFileSync(file, "utf8");
const scripts = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
const styles = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]);
const src = scripts.sort((a, b) => b.length - a.length)[0];

/* ---------- JS: dependency closure of the page functions ---------- */
const ast = acorn.parse(src, { ecmaVersion: "latest", sourceType: "script" });
const decl = new Map(), order = [];
for (const n of ast.body) {
  const names = n.type === "FunctionDeclaration" ? [n.id.name] : n.type === "VariableDeclaration" ? n.declarations.map((d) => d.id.name) : [];
  for (const nm of names) decl.set(nm, n);
  if (names.length) order.push(n);
}
const refs = (node) => { const s = new Set(); walk.full(node, (x) => { if (x.type === "Identifier") s.add(x.name); }); return s; };
const stop = new Set(PROVIDED), need = new Set(), queue = [...PAGES, ...HELPERS, "RU_I18N", "I18N"];
while (queue.length) {
  const nm = queue.pop();
  if (need.has(nm) || stop.has(nm) || !decl.has(nm)) continue;
  need.add(nm);
  for (const r of refs(decl.get(nm))) if (decl.has(r) && !need.has(r) && !stop.has(r)) queue.push(r);
}
for (const p of PAGES) if (!need.has(p)) throw new Error(`page function ${p} not found in ${file}`);
const nodes = order.filter((n) => (n.type === "FunctionDeclaration" ? need.has(n.id.name) : n.declarations.some((d) => need.has(d.id.name))));
let code = nodes.map((n) => src.slice(n.start, n.end)).join("\n");

// The Russian translator watches the whole page in his app. Here it may only touch his page area.
const ruStart = 'const start = () => { mo.observe(document.body, { childList: true, subtree: true, characterData: true }); walk(document.body); };\n  if (document.body) start(); else addEventListener("DOMContentLoaded", start);\n  return { tr, walk };';
if (!code.includes(ruStart)) throw new Error("RU translator start block changed; update tools/import-vatora.mjs");
code = code.replace(ruStart, 'const observe = (root) => { mo.disconnect(); if (root) { mo.observe(root, { childList: true, subtree: true, characterData: true }); walk(root); } };\n  return { tr, walk, observe };');

// His draggable range sliders, limited to his page area.
const sliderStart = src.indexOf('document.addEventListener("pointerdown"');
const sliderEnd = src.indexOf("}, true);", sliderStart) + "}, true);".length;
let slider = sliderStart > 0 ? src.slice(sliderStart, sliderEnd) : "";
slider = slider.replace(`e.target.closest('input[type="range"]')`, `e.target.closest('.vx input[type="range"]')`);

// our product name in everything his pages display
const BRAND = process.env.BRAND || "Efficio";
code = code.replace(/\bVatora\b/g, BRAND);

// Fix: Metodika reads C.P for display, but optRun stored only the user overrides, so
// pumpShare/T0/... showed NaN. Merge the simulator defaults first (the simulation itself already did).
code = code.replace("const P = Object.assign({ tariff: cfg.tariff || 0.125", "const P = Object.assign({}, Opt.DEF, { tariff: cfg.tariff || 0.125");

const imports = Object.entries(IMPORTS).map(([n, f]) => `import { ${n} } from "../core/vatora/${f}.js";`).join("\n");
const out = `/* eslint-disable */
// AUTO-GENERATED by tools/import-vatora.mjs from ${path.basename(path.dirname(file))}/${path.basename(file)} on ${new Date().toISOString().slice(0, 10)}.
// This is the teammate's page code, unchanged. Do not edit by hand: re-run the tool instead.
${imports}

export const S = { lang: "az", sub: 0, page: "flow", cfg: {} };
let __render = () => {};
export function setRender(fn) { __render = fn; }
function render() { __render(); }
const $ = (s, el = document) => el.querySelector(s);
// same storage keys as his app and ours ("nebz.*"), so receipt statuses are shared
const MEM = {};
const LS = {
  get(k, d) { try { const v = localStorage.getItem("nebz." + k); if (v !== null) return JSON.parse(v); } catch {} return k in MEM ? MEM[k] : d; },
  set(k, v) { MEM[k] = v; try { localStorage.setItem("nebz." + k, JSON.stringify(v)); } catch {} },
};

${code}

let __sliderOn = false;
export function installSlider() {
  if (__sliderOn) return; __sliderOn = true;
  ${slider}
}

export { ${PAGES.join(", ")}, ${HELPERS.filter((h) => h !== "I18N").join(", ")}, RU_I18N, I18N };
`;
fs.writeFileSync("src/legacy/vatora_pages.js", out);

/* ---------- CSS: scope under .vx, drop the app shell, use our fonts ---------- */
const SHELL = /^(html|body|#app|#login|\.side|\.rail|\.navb|main|\.top|\.notice|#fab|#chat|\.subs|\.lang|\.tl|\.lamp|\.chg|\.grid-bg|\.circuit)\b/;
const css = styles.sort((a, b) => a.length - b.length)[0];   // the small one; the big one is embedded fonts
const scoped = postcss([
  {
    postcssPlugin: "vx-clean",
    Rule(rule) {
      if (rule.parent && rule.parent.type === "atrule" && /keyframes/i.test(rule.parent.name)) return;
      const keep = rule.selectors.filter((s) => !SHELL.test(s.trim()) && !/^body::/.test(s.trim()));
      if (!keep.length) { rule.remove(); return; }
      rule.selectors = keep.map((s) => (s.trim() === ":root" ? ".vx" : s.trim() === "*" ? ".vx *" : s));
    },
  },
  prefixer({ prefix: ".vx", transform: (prefix, sel, prefixed) => (sel.startsWith(".vx") ? sel : prefixed) }),
]).process(css, { from: undefined }).css;
const woPrint = `body.wo-printing>*:not(#wo-host){display:none!important}body.wo-printing #wo-host #wo{position:static;background:none;padding:0}body.wo-printing #wo-host .wo{box-shadow:none;max-width:none}\n`;
const fonts = `.vx{--disp:var(--font-display);--ui:var(--font-sans);--mono:var(--font-mono);font-family:var(--ui);color:var(--ink);font-size:14px}\n`;
fs.writeFileSync("src/legacy/vatora.css", "/* AUTO-GENERATED by tools/import-vatora.mjs: teammate's styles scoped under .vx */\n" + scoped + "\n" + fonts + woPrint);

console.log(`pages: ${PAGES.join(", ")}`);
console.log(`code: ${(out.length / 1024).toFixed(0)} KB from ${need.size} declarations · css: ${(scoped.length / 1024).toFixed(0)} KB`);
