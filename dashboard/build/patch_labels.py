# -*- coding: utf-8 -*-
"""Xəritə düymələrində uzun adlar kəsilmir: lazım olanda iki sətrə bölünür."""
import sys
OLD = '''      <text x="${x - 63}" y="${y + 4}" font-size="12" font-weight="600" fill="${on ? "#fff" : "var(--ink)"}">${t.length > 25 ? t.slice(0, 24) + "…" : t}</text><title>${t}</title></g>`; };'''
NEW = '''      ${flLabel(t, x - 63, y, on ? "#fff" : "var(--ink)")}<title>${t}</title></g>`; };'''
FN = '''/* addım adı: qısadırsa bir sətir, uzundursa söz sərhədində iki sətir */
function flLabel(t, x, y, col) {
  if (t.length <= 19) return `<text x="${x}" y="${y + 4}" font-size="12" font-weight="600" fill="${col}">${t}</text>`;
  const w = t.split(" "); let a = "", i = 0;
  while (i < w.length && (a + " " + w[i]).trim().length <= Math.max(10, Math.ceil(t.length / 2) + 2)) a = (a + " " + w[i++]).trim();
  if (!a) a = w[i++]; const b = w.slice(i).join(" ");
  return `<text x="${x}" y="${y - 3}" font-size="11.5" font-weight="600" fill="${col}">${a}<tspan x="${x}" dy="14">${b}</tspan></text>`;
}
function pFlow(P) {'''
for p in sys.argv[1:]:
    s = open(p, encoding="utf-8").read()
    if "function flLabel(" in s:  # artıq tətbiq olunub
        continue
    assert s.count(OLD) == 1 and s.count("function pFlow(P) {") == 1, p
    s = s.replace(OLD, NEW).replace("function pFlow(P) {", FN)
    open(p, "w", encoding="utf-8").write(s)
print("ok")
