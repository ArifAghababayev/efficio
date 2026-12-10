/* Rooms and zones of the building, kept in this browser. Building totals (room count, floor area) feed the
   whole "Əsas ideya" model; each zone re-classifies part of the building (a 24/7 server room saves nothing,
   an event-only hall saves more, an office open until 21:00 saves less) and so moves the "after" figures. */
import { useEffect, useState } from "react";

const KZ = "efficio.zones", KB = "efficio.bldg", EV = "efficio:zones";
const read = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } };
const write = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } window.dispatchEvent(new Event(EV)); };

export const loadZones = () => { const v = read(KZ, []); return Array.isArray(v) ? v : []; };
export const saveZones = (z) => write(KZ, z);
export const loadBldg = () => { const v = read(KB, null); return v && typeof v === "object" ? v : {}; };
export const saveBldg = (b) => write(KB, b && (b.rooms || b.area) ? b : null);

export function useZones() {
  const [s, set] = useState(() => ({ zones: loadZones(), bldg: loadBldg() }));
  useEffect(() => {
    const h = () => set({ zones: loadZones(), bldg: loadBldg() });
    window.addEventListener(EV, h); window.addEventListener("storage", h);
    return () => { window.removeEventListener(EV, h); window.removeEventListener("storage", h); };
  }, []);
  return s;
}

export const TYPES = ["office", "corridor", "sanitary", "hall", "server"];
/* devices per zone type, with their own year-round use (W) */
export const DEVICES = {
  office: [["capStd", 0.7], ["panel", 0.27]],
  corridor: [["capLite", 0.45], ["panel", 0.07]],
  sanitary: [["capMini", 0.4], ["panel", 0.07]],
  hall: [["capPro", 2.5], ["sat", 0.9], ["panel", 0.27]],
  server: [["panel", 0.27]],
};
/* energy per m² of this zone type compared with the building average */
const LOAD = { office: 1, corridor: 0.5, sanitary: 0.35, hall: 0.3, server: 3 };
export const DEF_CAP = { office: 8, corridor: 0, sanitary: 4, hall: 85, server: 2 };
export const DEF_AREA = { office: 24, corridor: 60, sanitary: 12, hall: 150, server: 20 };

const toMin = (t) => { const [h, m] = String(t || "0:0").split(":").map(Number); return (h || 0) * 60 + (m || 0); };
export const fmtT = (m) => { m = ((m % 1440) + 1440) % 1440; return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* everything the system fills in for one zone. base = the idea before zones (I.base) */
export function deriveZone(z, base, sp) {
  const open = z.sched === "std" ? 480 : toMin(z.from), close = z.sched === "std" ? 1080 : toMin(z.to);
  const dayH = z.sched === "always" ? 24 : z.sched === "event" ? 0 : Math.max(1, ((close - open + 1440) % 1440 || 1440) / 60);
  const weekH = z.sched === "always" ? 168 : z.sched === "event" ? 8 : dayH * 5;
  const count = Math.max(1, Math.round(+z.count || 1));
  const area1 = +z.area > 0 ? +z.area : DEF_AREA[z.type];
  const area = area1 * count;
  const cap = +z.cap || DEF_CAP[z.type];
  let lf = LOAD[z.type];
  if (z.type === "hall") lf *= clamp(cap / Math.max(1, area1 * 0.6), 0.5, 2);       // a fuller hall needs more air
  if (z.type !== "server") lf *= clamp(weekH / 50, 0.4, 2.5);                       // longer hours use more
  const kwh = base.perM2 * area * lf;
  const devs = DEVICES[z.type];
  const ownW = devs.reduce((a, [, w]) => a + w, 0) * count, own = (ownW * 8760) / 1000;
  /* saving share: the building's own measures, scaled by the zone's hours (std office = building average) */
  const hrsF = z.type === "server" ? 0 : clamp(50 / Math.max(8, weekH), 0.5, 1.4);
  const sav = { office: base.pct * hrsF, corridor: Math.max(base.pctCorr, 0.2), sanitary: Math.max(base.pctRooms, 0.3), hall: Math.max(base.pct, 0.35) * (z.sched === "event" ? 1.3 : hrsF), server: 0 }[z.type];
  const gross = kwh * Math.min(0.8, sav), net = Math.max(0, gross - own);
  /* what the building average would have saved on the same area — the difference moves "after" */
  const delta = net - kwh * base.pct;
  const rules = [];
  if (z.type === "server") rules.push(["untouch"]);
  else if (z.sched === "event") rules.push(["prep"], ["deep", `${sp.winter.deep} / ${sp.summer.deep} °C`]);
  else if (z.sched === "always") rules.push(["occ"]);
  else rules.push(["start", fmtT(open - 45)], ["purge", fmtT(open - 15)], ["stage", fmtT(close + 15)], ["night", `${fmtT(close + 30)} → ${sp.winter.night} / ${sp.summer.night} °C`]);
  return { devs, ownW, own, kwh, sav, gross, net, delta, rules, weekH, cap, count, area1, area, open, close };
}

/* apply the zones to a computed idea: "after" moves by the sum of the zones' differences */
export function applyZones(I, zones, sp) {
  const M = Object.fromEntries(I.measures.map((m) => [m.id, m]));
  const pctOf = (id) => (M[id] && M[id].before > 0 ? M[id].save / M[id].before : 0);
  const base = { pct: I.after.pct, perM2: I.before.total / Math.max(1, I.before.area), pctCorr: pctOf("corr"), pctRooms: pctOf("rooms"),
    net: I.after.net, after: I.after.total, rooms: I.after.self.rooms, area: I.before.area };
  const D = zones.map((z) => ({ z, d: deriveZone(z, base, sp) }));
  /* zones cannot cover more than the building: scale down if they do */
  const zArea = D.reduce((a, x) => a + x.d.area, 0), over = zArea > base.area ? base.area / zArea : 1;
  const delta = D.reduce((a, x) => a + x.d.delta, 0) * over;
  const zRooms = D.reduce((a, x) => a + x.d.count, 0);
  const A = I.after, tar = I.tariff, co2f = A.net ? (A.co2t - I.gas.co2t) * 1000 / A.net : 0.45;
  const net = A.net + delta, netLo = A.netLo + delta, netHi = A.netHi + delta;
  const after = { ...A, net, netLo, netHi, total: I.before.total - net, azn: (I.before.total - net) * tar, netAzn: net * tar, netAznLo: netLo * tar, netAznHi: netHi * tar,
    pct: net / I.before.total, allAzn: net * tar + A.gasAzn, allAznLo: netLo * tar + A.gasAznLo, allAznHi: netHi * tar + A.gasAznHi, co2t: (net * co2f) / 1000 + I.gas.co2t };
  return { ...I, after: zones.length ? after : A, base, zones: { list: D, delta, area: zArea, rooms: zRooms, over } };
}
