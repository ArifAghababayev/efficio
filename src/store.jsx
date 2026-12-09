/* App state. Persists under the same localStorage keys as the original app ("nebz.*"),
   so saved settings, receipt statuses and plans carry over. */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Demo } from "./core/demo.js";
import { Detect } from "./core/vatora/detect_robust.js";
import { Engine } from "./core/vatora/engine_core.js";
import { I18N, SOL } from "./core/i18n.js";
import { makeFmt } from "./core/format.js";
import { createExports } from "./core/export.js";
import { ML } from "./core/ml.js";
import { IO } from "./core/vatora/io.js";

const MEM = {};
export const LS = {
  get(k, d) { try { const v = localStorage.getItem("nebz." + k); if (v !== null) return JSON.parse(v); } catch { /* storage blocked */ } return k in MEM ? MEM[k] : d; },
  set(k, v) { MEM[k] = v; try { localStorage.setItem("nebz." + k, JSON.stringify(v)); } catch { /* storage blocked */ } },
};

/* The uploaded files live in sessionStorage: they survive a reload, and are gone when the tab or the
   browser is closed (then every section shows N/A again). Nothing leaves the computer. */
const SS = {
  get(k) { try { const v = sessionStorage.getItem("efficio." + k); return v ? JSON.parse(v) : null; } catch { return null; } },
  set(k, v) { try { if (v == null) sessionStorage.removeItem("efficio." + k); else sessionStorage.setItem("efficio." + k, JSON.stringify(v)); return true; } catch { return false; } },
};
const toB64 = (buf) => { const b = new Uint8Array(buf); let s = ""; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s); };
const fromB64 = (s) => { const bin = atob(s), b = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i); return b; };
async function saveFiles(files) {
  const out = [];
  for (const f of files) out.push({ name: f.name, type: f.type || "", b64: toB64(await f.arrayBuffer()) });
  return SS.set("files", out);
}
function savedFiles() {
  const a = SS.get("files");
  if (!Array.isArray(a) || !a.length) return null;
  try { return a.map((x) => new File([fromB64(x.b64)], x.name, { type: x.type })); } catch { return null; }
}

export const DEFAULT_CFG = { tariff: 0.125, co2: 0.45, cop: 3.0, boilerEff: 0.9, building: "A binası" };

/* Same steps as the teammate's ingest(): keep a copy of the raw rows (his Təmizləmə page re-runs the
   engine on them) and the reader's notes for the self-check. */
function analyseRows(det, map, cfg) {
  const rows = Detect.build(det.ts, map);
  const raw = rows.map((r) => ({ ...r })); raw.dup = rows.dup || 0; raw.notes = rows.notes || [];
  const R = Engine.analyze(rows, Detect.equipment(det.eq), cfg);
  R.notes = rows.notes || []; R.checkInfo = rows.checkInfo || {};
  return { R, raw, n: rows.length };
}

/* The demo building is analysed once and shared (landing page + app). */
let demoCache = null;
export function analyseDemo(cfg = DEFAULT_CFG) {
  if (demoCache && demoCache.cfgKey === cfg.cop + "|" + cfg.boilerEff) return demoCache;
  const g = Demo.generate();
  const det = Detect.fromSheets(g.sheets);
  const { R, raw } = analyseRows(det, det.map, cfg);
  demoCache = { R, raw, det, sheets: g.sheets, map: det.map, cfgKey: cfg.cop + "|" + cfg.boilerEff };
  return demoCache;
}

const Ctx = createContext(null);

export function AppProvider({ children }) {
  const [lang, setLangState] = useState(() => LS.get("lang", "az"));
  const [cfg, setCfgState] = useState(() => ({ ...DEFAULT_CFG, ...LS.get("cfg", {}) }));
  const [status, setStatus] = useState(() => LS.get("status", {}));
  const [plan, setPlan] = useState(() => LS.get("plan", ["M1", "M3", "M10"]));
  const [costs, setCosts] = useState(() => LS.get("costs", {}));
  const [session, setSession] = useState(() => LS.get("session", null));
  const [data, setData] = useState(null); // { R, det, sheets, map, isDemo, srcName }

  /* ---- Python ML engine (XGBoost). Optional: the site works without it. ---- */
  const [ml, setMl] = useState(() => { const m = SS.get("ml"); return { online: null, busy: false, result: m ? m.result : null, error: "", src: m ? m.src : null, pending: null, startedAt: 0 }; });
  const lastFile = useRef(null);
  const busyRef = useRef(false);
  const runId = useRef(0);
  const checkML = useCallback(async () => {
    /* while an analysis is running the server is busy with it: a slow health answer then is not "offline" */
    if (busyRef.current) return true;
    const online = await ML.health(cfg);
    if (busyRef.current) return true;
    setMl((m) => (m.online === online ? m : { ...m, online }));
    return online;
  }, [cfg]);
  useEffect(() => { checkML(); const id = setInterval(checkML, 20000); return () => clearInterval(id); }, [checkML]);
  const runML = useCallback(async (files) => {
    if (files && files.length) lastFile.current = [...files];
    const f = (files && files.length ? [...files] : null) || lastFile.current;
    const id = ++runId.current, name = f ? f.map((x) => x.name).join(", ") : "sample";
    busyRef.current = true;
    /* a new dataset: the previous result is for other data, so it is not shown while the new one runs */
    setMl((m) => ({ ...m, busy: true, error: "", pending: name, startedAt: Date.now(), result: m.src === name ? m.result : null }));
    try {
      const result = f ? await ML.analyze(f, cfg) : await ML.sample(cfg);
      if (id !== runId.current) return;           // a newer upload replaced this one
      busyRef.current = false;
      setMl({ online: true, busy: false, result, error: "", src: name, pending: null, startedAt: 0 });
      if (f) SS.set("ml", { src: name, result });
    } catch (e) {
      if (id !== runId.current) return;
      busyRef.current = false;
      const online = await ML.health(cfg);
      setMl((m) => ({ ...m, online, busy: false, pending: null, error: e.name === "AbortError" ? "timeout" : e.message || String(e) }));
    }
  }, [cfg]);
  const runMLSample = useCallback(() => { lastFile.current = null; return runML(null); }, [runML]);

  const setLang = useCallback((l) => { setLangState(l); LS.set("lang", l); document.documentElement.lang = l; }, []);

  const loadDemo = useCallback(() => {
    const d = analyseDemo(cfg);
    setData({ ...d, isDemo: true, srcName: "demo" });
  }, [cfg]);

  /* returns null on success or an error message */
  const ingest = useCallback((sheets, mapOverride, srcName) => {
    const det = Detect.fromSheets(sheets);
    if (!det.ts) return I18N[lang].up_err;
    const map = mapOverride || det.map;
    if (Detect.build(det.ts, map).length < 48) return I18N[lang].up_err;
    let nextCfg = cfg;
    if (det.ts.meta && det.ts.meta.name && srcName !== "demo") { nextCfg = { ...cfg, building: det.ts.meta.name }; setCfgState(nextCfg); LS.set("cfg", nextCfg); }
    const { R, raw } = analyseRows(det, map, nextCfg);
    setData({ R, raw, det, sheets, map, isDemo: srcName === "demo", srcName: srcName || data?.srcName || "" });
    return null;
  }, [cfg, lang, data]);

  /* read, analyse and remember the chosen files (the AI run is started separately by the caller) */
  const loadFiles = useCallback(async (files, { persist = true } = {}) => {
    const all = [];
    for (const f of files) all.push(...(await IO.readFile(f)));
    const err = ingest(all, null, [...files].map((f) => f.name).join(", "));
    if (!err) {
      lastFile.current = [...files].filter((f) => /\.(xlsx|xlsm|xls|csv|txt)$/i.test(f.name));
      if (persist) { const ok = await saveFiles(files); if (!ok) SS.set("files", null); }
    }
    return err;
  }, [ingest]);
  const clearFiles = useCallback(() => { SS.set("files", null); SS.set("ml", null); setData(null); setMl((m) => ({ ...m, result: null, src: null, error: "" })); }, []);
  const [restoring, setRestoring] = useState(() => !!SS.get("files"));
  const restored = useRef(false);
  useEffect(() => {
    if (restored.current) return;
    restored.current = true;
    const files = savedFiles();
    if (!files) { setRestoring(false); return; }
    loadFiles(files, { persist: false }).finally(() => setRestoring(false));
  }, [loadFiles]);

  const replaceR = useCallback((R, raw) => setData((d) => (d ? { ...d, R, raw: raw || d.raw } : d)), []);

  const setCfg = useCallback((patch) => {
    setCfgState((c) => {
      const next = { ...c, ...patch };
      LS.set("cfg", next);
      /* COP and boiler efficiency feed the engine's gas estimate: re-run it */
      if (("cop" in patch || "boilerEff" in patch) && data) {
        const { R, raw } = analyseRows(data.det, data.map, next);
        setData((d) => ({ ...d, R, raw }));
      }
      return next;
    });
  }, [data]);

  /* the teammate's receipt page edits statuses itself; this keeps our state in step */
  const replaceStatus = useCallback((next) => { setStatus(next); LS.set("status", next); }, []);
  const toggleStatus = useCallback((f) => {
    setStatus((s) => { const k = f.id + f.start; const next = { ...s, [k]: s[k] === "closed" ? "open" : "closed" }; LS.set("status", next); return next; });
  }, []);
  const togglePlan = useCallback((id) => {
    setPlan((p) => { const next = p.includes(id) ? p.filter((x) => x !== id) : [...p, id]; LS.set("plan", next); return next; });
  }, []);
  const setCost = useCallback((id, v) => {
    setCosts((c) => { const next = { ...c, [id]: Math.max(0, +v || 0) }; LS.set("costs", next); return next; });
  }, []);
  const signIn = useCallback((u) => { const s = { u }; LS.set("session", s); setSession(s); }, []);
  const signOut = useCallback(() => { LS.set("session", null); setSession(null); }, []);

  const value = useMemo(() => {
    const t = I18N[lang], s = SOL[lang], fmt = makeFmt(lang);
    const isOpen = (f) => status[f.id + f.start] !== "closed";
    const exports = () => createExports({ lang, cfg, status, plan, costs, R: data.R, isDemo: data.isDemo });
    return { lang, setLang, t, s, fmt, cfg, setCfg, status, isOpen, toggleStatus, replaceStatus, plan, togglePlan, costs, setCost,
      session, signIn, signOut, data, R: data?.R, loadDemo, ingest, loadFiles, clearFiles, restoring, replaceR, exports, ml, runML, runMLSample, checkML };
  }, [lang, setLang, cfg, setCfg, status, toggleStatus, replaceStatus, plan, togglePlan, costs, setCost, session, signIn, signOut, data, loadDemo, ingest, loadFiles, clearFiles, restoring, replaceR, ml, runML, runMLSample, checkML]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useApp = () => useContext(Ctx);

/* Traffic-light state of the building, same rule as the original app. */
export function lightState(R, isOpen) {
  if (!R) return "g";
  const end = R.period.to;
  if (R.findings.some((f) => f.kind === "work" && isOpen(f) && (Date.parse(end) - Date.parse(f.end)) / 864e5 <= 7)) return "r";
  return R.findings.some(isOpen) ? "y" : "g";
}

export async function hashPw(u, p) {
  const data = new TextEncoder().encode("nebz|" + u.toLowerCase() + "|" + p);
  try {
    if (!(window.crypto && crypto.subtle)) throw 0;
    const b = await crypto.subtle.digest("SHA-256", data);
    return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
  } catch {
    let h1 = 2166136261; for (const c of data) { h1 ^= c; h1 = Math.imul(h1, 16777619) >>> 0; } return "f" + h1.toString(16);
  }
}
