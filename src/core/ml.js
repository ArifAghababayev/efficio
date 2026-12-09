/* Client for the Python ML engine (ml/api.py).
   - opened from this computer (npm run dev / preview): the engine on this computer, http://localhost:8000
   - deployed on Vercel: the same address, /api/* (api/index.py)
   - VITE_ML_API at build time, or AI › Model & connection, overrides both. */
const LOCAL = typeof location !== "undefined" && ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
const DEFAULT_API = import.meta.env.VITE_ML_API ?? (LOCAL ? "http://localhost:8000" : "");

/* is the engine on this computer (data stays here) or on a server? */
export function isRemote(cfg) {
  const b = apiBase(cfg);
  return !/^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:|\/|$)/.test(b);
}

export function apiBase(cfg) {
  return ((cfg && cfg.mlApi) || DEFAULT_API).replace(/\/+$/, "");
}

const priceForm = (cfg) => ({
  elec_azn_per_kwh: cfg.tariff,
  gas_azn_per_m3: cfg.gasPrice ?? 0.285,
  elec_kg_co2_per_kwh: cfg.co2,
  gas_kg_co2_per_m3: 1.9,
});

async function call(url, opts = {}, timeout = 120000) {
  const ctl = new AbortController();
  const id = setTimeout(() => ctl.abort(), timeout);
  try {
    const r = await fetch(url, { ...opts, signal: ctl.signal });
    if (!r.ok) {
      let msg = r.status + " " + r.statusText;
      try { const j = await r.json(); if (j.detail) msg = typeof j.detail === "string" ? j.detail : JSON.stringify(j.detail); } catch { /* not json */ }
      throw new Error(msg);
    }
    return await r.json();
  } finally { clearTimeout(id); }
}

export const ML = {
  async health(cfg) {
    /* a server that has been idle may need ~10-20 s to start (Vercel cold start) */
    try { const j = await call(apiBase(cfg) + "/api/health", {}, isRemote(cfg) ? 25000 : 3000); return !!j.ok; } catch { return false; }
  },
  /* one or more files: the server finds the hourly data and the optional equipment table itself */
  analyze(files, cfg) {
    const fd = new FormData();
    for (const f of [].concat(files)) fd.append("files", f, f.name);
    for (const [k, v] of Object.entries(priceForm(cfg))) fd.append(k, String(v));
    return call(apiBase(cfg) + "/api/analyze", { method: "POST", body: fd }, 300000);
  },
  sample(cfg) {
    const q = new URLSearchParams(Object.entries(priceForm(cfg)).map(([k, v]) => [k, String(v)]));
    return call(apiBase(cfg) + "/api/sample?" + q);
  },
};
