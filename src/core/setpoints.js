/* set-points from the idea document, °C — editable on the page (kept in this browser) */
export const SP_DEF = {
  winter: { comfort: "21–22", setback: "18–19", night: "15–16", deep: "12–14" },
  summer: { comfort: "23–24", setback: "26", night: "28", deep: "30–32" },
};
export function loadSP() { try { const v = JSON.parse(localStorage.getItem("efficio.sp")); if (v && v.winter && v.summer) return { winter: { ...SP_DEF.winter, ...v.winter }, summer: { ...SP_DEF.summer, ...v.summer } }; } catch { /* none */ } return SP_DEF; }
