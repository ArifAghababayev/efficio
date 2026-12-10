/* "Əsas ideya" (main idea): every saving measure of the idea document, computed as before → after
   for the loaded building. Percentages stated in the document are turned into exact kWh and AZN.
   Every number carries its basis: "measured" (read from the meter file), "model" (calibrated
   hourly model, the same as Optimallaşdırma) or "assumption" (a value from the idea document or a
   stated default that the file cannot confirm). */
import { Opt } from "./vatora/optimize.js";

const sum = (a) => a.reduce((x, y) => x + y, 0);

export const IDEA_DEF = {
  gasPrice: 0.285,     // AZN per m³ — ml/api default; not in the files
  gasKwhPerM3: 9.3,    // lower heating value of natural gas
  Tin: 21,             // winter set-point from the idea document (21–22 °C)
  recup: [0.7, 0.8],   // heat-recovery efficiency (document: 70–80%)
  fc: [16, 18],        // free-cooling outdoor limit (document: 16–18 °C)
  corrLed: 0.5,        // corridor light when empty, plain LED (document: 50%)
  corrDim: [0.15, 0.2],// corridor light when empty, dimming (document: 15–20%)
  setback: [0.3, 0.4], // saving that remains from setback (document: 30–40%)
  /* system self-consumption, scaled to the building: per room (capsule + its share of panel unit and
     corridor capsule-lite) 0.75–1.25 W, plus the edge server with network 80–175 W, all year round */
  selfPerRoomW: [0.75, 1.25], selfEdgeW: [80, 175],
  plugCut: 0.6,        // share of out-of-hours socket load the panel unit can cut (kettles, printers, PCs, chargers; fridges & servers stay)
  pdfNet: [12500, 19000], pdfPayback: [1.5, 2.5], pdfWaste: 95000, pdfSelfPct: [0.0009, 0.002],
  escal: [0.2, 0.3],   // escalator Eco-Creep speed (document: 20–30%)
};

export function computeIdea(R, det, cfg, over = {}) {
  const P = IDEA_DEF, tariff = cfg.tariff || 0.125, co2f = cfg.co2 || 0.45, eff = cfg.boilerEff || 0.9;
  const meta = (det && det.ts && det.ts.meta) || {};
  const area = +over.area > 0 ? +over.area : +meta.area || 18600, areaFile = +meta.area || 18600;
  const staff = +String(meta.staff || "").replace(/\s/g, "").match(/\d+/)?.[0] || null;
  const F = Opt.fromR(R);
  const sim = Opt.simulate(F.rows, F.groups, area, staff, { tariff, co2: co2f, cop: cfg.cop || 3, ...(+over.rooms > 0 ? { rooms: +over.rooms } : {}) });
  const rng = Opt.range(F.rows, F.groups, area, staff, { tariff, co2: co2f, cop: cfg.cop || 3, ...(+over.rooms > 0 ? { rooms: +over.rooms } : {}) });
  const Pm = sim.P, H = sim.hourly, rows = F.rows, n = rows.length, on = H.on;
  const total = R.total, G = sim.groups;
  const grp = (role) => sum((R.groups || []).filter((g) => g.role === role).map((g) => g.kwh));
  const hasEsc = (R.groups || []).some((g) => /eskalator|escalator|эскалатор/i.test(g.name));

  /* ── BEFORE: what the meter shows ── */
  let onK = 0, offK = 0, nightWork = [], nonWork = [];
  rows.forEach((r, i) => {
    if (on[i]) onK += r.kwh; else offK += r.kwh;
    if (r.work && (r.h < 6)) nightWork.push(r.kwh);
    if (!r.work) nonWork.push(r.kwh);
  });
  const med = (a) => { if (!a.length) return 0; const b = a.slice().sort((x, y) => x - y); return b[Math.floor(b.length / 2)]; };
  /* receipts → equipment groups. The engine's table gives sockets/heaters a share only for "hidden heater"
     receipts; out-of-hours receipts (nights, weekends, evenings, all-day base) also run plug loads
     (kettles, printers, PCs, heaters left on), so they get a share too. Assumed split, shown on the page. */
  const SPLIT = {
    allday: { server: 0.25, ahu: 0.2, light: 0.2, heat: 0.35 }, base: { ahu: 0.3, light: 0.3, heat: 0.4 },
    nonwork: { light: 0.3, ahu: 0.3, heat: 0.4 }, night: { heat: 0.4, ahu: 0.3, boiler: 0.3 }, evening: { light: 0.35, ahu: 0.3, heat: 0.35 },
    early: { ahu: 0.5, cool: 0.25, boiler: 0.25 }, hvac: { cool: 0.5, boiler: 0.5 }, chiller: { cool: 1 }, ahu: { ahu: 1 }, heaters: { heat: 1 }, clash: { cool: 0.5, boiler: 0.5 },
  };
  const gW = {}, roles = new Set((R.groups || []).map((g) => g.role));
  for (const f of R.findings || []) {
    const sp = SPLIT[f.type] || { other: 1 };
    const ok = Object.entries(sp).filter(([r]) => roles.has(r)), tot = sum(ok.map(([, v]) => v));
    if (!ok.length) { const r0 = (R.groups || [])[0]?.role || "other"; gW[r0] = (gW[r0] || 0) + f.excess; continue; }
    for (const [r, v] of ok) gW[r] = (gW[r] || 0) + (f.excess * v) / tot;
  }
  const gWaste = (g) => { const same = (R.groups || []).filter((x) => x.role === g.role), k = sum(same.map((x) => x.kwh)) || 1; return (gW[g.role] || 0) * (g.kwh / k); };
  const before = {
    total, azn: total * tariff, co2t: (total * co2f) / 1000, area, areaFile, rooms: Pm.rooms, staff: sim.Nd, window: sim.window, onHours: sim.onHours,
    onK, offK, offPct: offK / total, waste: R.waste, wasteAzn: R.waste * tariff,
    nightKw: med(nightWork), weekendKw: med(nonWork), period: R.period,
    groups: (R.groups || []).map((g) => ({ name: g.name, role: g.role, kwh: g.kwh, waste: Math.min(g.kwh, gWaste(g)) })),
  };

  /* hourly cooling model (same as Optimallaşdırma): the chiller/VRF group is spread over operating
     hours in proportion to cooling degree-hours above the balance temperature */
  const cdh = rows.map((r, i) => (on[i] ? Math.max(0, r.temp - Pm.T0) : 0)), sCdh = sum(cdh) || 1;
  const coolH = cdh.map((c) => (G.cool * c) / sCdh);
  /* room is empty when none of its ~k people is in (same occupancy model as the lighting measure) */
  const kk = sim.Nd / Pm.rooms;
  const roomEmpty = rows.map((r) => (1 - Math.min(1, r.occ / sim.Nd)) ** kk);
  /* the waste measured on the meter (measure 8) is taken out of each group first, so the model
     measures only work on the group's normal energy and nothing is counted twice */
  const normShare = (role) => { const g = before.groups.filter((x) => x.role === role), k = sum(g.map((x) => x.kwh)); return k > 0 ? sum(g.map((x) => x.kwh - x.waste)) / k : 1; };
  const M = [];
  const mk = (o) => {
    const f = o.basis === "measured" || o.group === "all" || o.noNorm ? 1 : normShare(o.group);
    if (f !== 1) {
      o.before *= f; o.save *= f; if (o.lo != null) o.lo *= f; if (o.hi != null) o.hi *= f; o.normF = f;
      for (const k of ["led", "dimLo", "dimHi"]) if (o.extra && k in o.extra) o.extra[k] *= f;
    }
    const s = o.save, lo = o.lo ?? s, hi = o.hi ?? s;
    return { ...o, lo, hi, azn: s * tariff, aznLo: lo * tariff, aznHi: hi * tariff, co2t: (s * co2f) / 1000, after: o.before - s, pct: o.before ? s / o.before : 0 };
  };

  /* 1 · AHU: VFD + VAV by people (0% empty, 10–20% corridors, 35–100% by people, 50% when half leave) */
  const B = sim.measures.B;
  M.push(mk({ id: "ahu", step: "§3 · Addım 1, 3", group: "ahu", basis: "model", before: B.base, save: B.save, lo: rng.B[0], hi: rng.B[1],
    pdf: ["0%", "10–20%", "35–100%", "50%"], extra: { meanFlow: sim.meanFlow, fanPart: sim.fanPart, dcvPart: sim.dcvPart, areaPct: (Pm.Ra * area) / Math.max(1, sim.Vsup), fanMin: Pm.fanMin } }));

  /* 2 · pumps: speed follows the load (VFD) */
  const A = sim.measures.A;
  M.push(mk({ id: "pumps", step: "§3", group: "cool", basis: "model", before: A.base, save: A.save, lo: rng.A[0], hi: rng.A[1], pdf: [], extra: { kwP: sim.kwP } }));

  /* 3 · free cooling: outdoor air at or below 16–18 °C cools the rooms, the chiller stays off */
  const fcAt = (Tl) => sum(rows.map((r, i) => (on[i] && r.temp <= Tl ? coolH[i] : 0)));
  const fcHours = (Tl) => rows.filter((r, i) => on[i] && cdh[i] > 0 && r.temp <= Tl).length;
  const fcLo = fcAt(P.fc[0]), fcHi = fcAt(P.fc[1]), fcMid = (fcLo + fcHi) / 2;
  M.push(mk({ id: "free", step: "§3", group: "cool", basis: "model", before: G.cool, save: fcMid, lo: fcLo, hi: fcHi,
    pdf: ["16–18 °C"], extra: { hLo: fcHours(P.fc[0]), hHi: fcHours(P.fc[1]), hCool: cdh.filter((c) => c > 0).length } }));

  /* 4 · heat recovery 70–80% on the outdoor air in winter (gas, not on the electricity meter) */
  const oaKw = rows.map((r, i) => (on[i] ? (1.2 * 1.006 * (Pm.Rp * r.occ + Pm.Ra * area) / 1000) * Math.max(0, P.Tin - r.temp) : 0));
  const heatTh = sum(oaKw), heatFuel = heatTh / eff;
  const rec = P.recup.map((e) => heatFuel * e), recMid = (rec[0] + rec[1]) / 2;
  const m3 = (k) => k / P.gasKwhPerM3;
  const gas = { before: heatFuel, save: recMid, lo: rec[0], hi: rec[1], m3: m3(recMid), m3Lo: m3(rec[0]), m3Hi: m3(rec[1]),
    azn: m3(recMid) * P.gasPrice, aznLo: m3(rec[0]) * P.gasPrice, aznHi: m3(rec[1]) * P.gasPrice, co2t: (m3(recMid) * 1.9) / 1000, heatTh };
  M.push({ id: "recup", step: "§3", group: "boiler", basis: "assumption", fuel: "gas", pdf: ["70–80%"], ...gas, after: heatFuel - recMid, pct: recMid / Math.max(1, heatFuel) });

  /* 5 · room lights: staged switch-off when the room empties (5–7 min) */
  const C = sim.measures.C;
  M.push(mk({ id: "rooms", step: "Addım 3", group: "light", basis: "model", before: C.base, save: C.save, lo: rng.C[0], hi: rng.C[1], pdf: [] }));

  /* 6 · corridor lights: 100% when someone passes, 50% (plain LED) or 15–20% (dimming) when empty */
  const kwC = sim.kwL * Pm.always;
  const pOcc = roomEmpty.map((e) => 1 - e);
  const corrBefore = kwC * n;
  const corrAfter = (f) => sum(pOcc.map((p) => kwC * (p + (1 - p) * f)));
  const sLed = corrBefore - corrAfter(P.corrLed), sDimLo = corrBefore - corrAfter(P.corrDim[1]), sDimHi = corrBefore - corrAfter(P.corrDim[0]);
  M.push(mk({ id: "corr", step: "Addım 2", group: "light", basis: "assumption", before: corrBefore, save: sLed, lo: sLed, hi: sDimHi,
    pdf: ["50%", "15–20%"], extra: { led: sLed, dimLo: sDimLo, dimHi: sDimHi, emptyPct: 1 - sum(pOcc) / n } }));

  /* 7 · setback in empty rooms: the document says 30–40% of the room's HVAC energy remains saved */
  const roomCool = coolH.map((c, i) => (rows[i].temp <= P.fc[1] ? 0 : c)); // after free cooling, to avoid double counting
  const emptyCool = sum(roomCool.map((c, i) => c * roomEmpty[i]));
  const sb = P.setback.map((f) => emptyCool * f);
  M.push(mk({ id: "setback", step: "Addım 3, 5", group: "cool", basis: "assumption", before: emptyCool, save: (sb[0] + sb[1]) / 2, lo: sb[0], hi: sb[1],
    pdf: ["30–40%", "18–19 / 26 °C", "15–16 / 28 °C"], extra: { emptyPct: sum(on.map((o, i) => (o ? roomEmpty[i] : 0))) / Math.max(1, sim.onHours) } }));

  /* 8 · measured waste, split by the hours it happened in (the engine's day parts):
     "work" = operating hours of work days; everything else = evenings, nights, weekends, holidays */
  const inWork = (f) => f.part === "work";
  const rr = R.rows || [];
  const workK = sum(rr.filter((r) => r.part === "work").map((r) => r.kwh)), offWK = R.total - workK;
  const listOf = (pred) => (R.findings || []).filter(pred).map((f) => ({ id: f.id, type: f.type, part: f.part, excess: f.excess, start: f.start, end: f.end, recurring: f.recurring, days: f.days }));
  const offF = listOf((f) => !inWork(f)), workF = listOf(inWork);
  const offW = sum(offF.map((f) => f.excess)), workW = sum(workF.map((f) => f.excess));
  M.push(mk({ id: "waste", step: "Addım 5 · §5", group: "all", basis: "measured", before: offWK, save: offW, pdf: [], extra: { list: offF, n: offF.length, share: offWK / R.total } }));
  M.push(mk({ id: "wastework", step: "§4 · Sensor Fusion", group: "all", basis: "measured", before: workK, save: workW, pdf: [], extra: { list: workF, n: workF.length, share: workK / R.total } }));

  /* 8b · socket lines out of hours: the panel unit cuts kettle/printer/PC lines to 0 W and sends PCs to sleep.
     Base = the sockets group's normal energy × the share of the building's energy used out of hours. */
  const plugG = before.groups.filter((g) => g.role === "heat"), plugK = sum(plugG.map((g) => g.kwh - g.waste));
  if (plugK > 0) {
    const offShare = offWK / R.total, base = plugK * offShare;
    M.push(mk({ id: "plugs", step: "Addım 5", group: "heat", basis: "assumption", before: base, save: base * P.plugCut, lo: base * 0.5, hi: base * 0.7, pdf: ["0 Vt"], extra: { plugK, offShare, cut: P.plugCut }, noNorm: true }));
  }

  /* 9 · escalators Eco-Creep 20–30% — only if the file has an escalator line */
  M.push({ id: "escal", step: "§3 · Addım 4", group: "light", basis: hasEsc ? "assumption" : "nodata", pdf: ["20–30%"], before: 0, save: 0, lo: 0, hi: 0, azn: 0, aznLo: 0, aznHi: 0, after: 0, pct: 0 });

  /* ── AFTER ── */
  const el = M.filter((m) => m.fuel !== "gas" && m.basis !== "nodata");
  const gross = sum(el.map((m) => m.save)), grossLo = sum(el.map((m) => m.lo)), grossHi = sum(el.map((m) => m.hi));
  const nRooms = Pm.rooms || 660;
  const selfW = [nRooms * P.selfPerRoomW[0] + P.selfEdgeW[0], nRooms * P.selfPerRoomW[1] + P.selfEdgeW[1]];
  const self = selfW.map((w) => (w * 8760) / 1000), selfMid = (self[0] + self[1]) / 2;
  const net = gross - selfMid, netLo = grossLo - self[1], netHi = grossHi - self[0];
  const after = {
    total: total - net, azn: (total - net) * tariff, gross, grossLo, grossHi, net, netLo, netHi,
    netAzn: net * tariff, netAznLo: netLo * tariff, netAznHi: netHi * tariff, pct: net / total,
    gasAzn: gas.azn, gasAznLo: gas.aznLo, gasAznHi: gas.aznHi,
    allAzn: net * tariff + gas.azn, allAznLo: netLo * tariff + gas.aznLo, allAznHi: netHi * tariff + gas.aznHi,
    co2t: (net * co2f) / 1000 + gas.co2t,
    self: { kwh: self, w: selfW, rooms: nRooms, perRoom: (selfMid - ((P.selfEdgeW[0] + P.selfEdgeW[1]) / 2) * 8.76) / nRooms, pct: self.map((k) => k / total), azn: self.map((k) => k * tariff) },
  };
  /* groups after: each measure lowers its own equipment group */
  after.groups = before.groups.map((g) => {
    const s = sum(el.filter((m) => m.group === g.role && m.group !== "all").map((m) => m.save)) + (g.waste || 0);
    return { ...g, after: Math.max(0, g.kwh - s), save: Math.min(g.kwh, s) };
  });
  const pdf = { net: P.pdfNet, payback: P.pdfPayback, invest: [P.pdfNet[0] * P.pdfPayback[0], P.pdfNet[1] * P.pdfPayback[1]], waste: P.pdfWaste };
  return { before, after, measures: M, gas, pdf, P, sim, tariff, hasGroups: F.hasGroups };
}
