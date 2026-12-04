# -*- coding: utf-8 -*-
"""Sürüşdürmə zolaqları (range) sürüşdürülə bilsin: hər hərəkətdə səhifə yenidən qurulsa da sürüşdürmə itmir."""
import sys
path = sys.argv[1]
html = open(path, encoding="utf-8").read()
def rep(old, new, cnt=1):
    global html
    n = html.count(old); assert n == cnt, (n, old[:80]); html = html.replace(old, new)
rep('input[type=range]{accent-color:var(--petrol);width:220px}', 'input[type=range]{accent-color:var(--petrol);width:220px;touch-action:none;cursor:pointer}')
rep('''function pData(P) {''', '''/* Sürüşdürmə: range elementi hər dəyişiklikdə yenidən yaradıldığı üçün brauzerin öz sürüşdürməsi qırılır.
   Ona görə barmaq/siçan hərəkəti sənəd səviyyəsində izlənir və dəyər hər dəfə ən təzə elementə yazılır. */
document.addEventListener("pointerdown", (e) => {
  const el = e.target && e.target.closest && e.target.closest('input[type="range"]');
  if (!el || !el.id || e.button > 0) return;
  e.preventDefault();
  const id = el.id, min = +el.min || 0, max = +el.max || 100, step = +el.step || 1, rect = el.getBoundingClientRect(), pad = 8;
  const set = (x) => {
    const f = Math.min(1, Math.max(0, (x - rect.left - pad) / Math.max(1, rect.width - 2 * pad)));
    const v = Math.min(max, Math.max(min, Math.round((min + f * (max - min)) / step) * step));
    const cur = document.getElementById(id) || el;
    if (+cur.value !== v) { cur.value = v; cur.dispatchEvent(new Event("input", { bubbles: true })); }
    const now = document.getElementById(id); if (now) now.focus({ preventScroll: true });
  };
  set(e.clientX);
  const mv = (ev) => set(ev.clientX), up = () => { removeEventListener("pointermove", mv); removeEventListener("pointerup", up); removeEventListener("pointercancel", up); };
  addEventListener("pointermove", mv); addEventListener("pointerup", up); addEventListener("pointercancel", up);
}, true);
function pData(P) {''')
open(path, "w", encoding="utf-8").write(html)
print("ok")
