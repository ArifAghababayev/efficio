# -*- coding: utf-8 -*-
"""Rus dili: yeni bölmələrdəki X(en, az) mətnləri rus dilinə çevrilir (lüğət: dashboard/i18n/ru.json).
DOM-a yazılan hər mətn düyünü RU rejimində lüğətlə tərcümə olunur: tam uyğunluq → uzun fraqmentlər → qısa sözlər."""
import os, sys, json
d = os.path.dirname(os.path.abspath(__file__))
D = json.load(open(os.path.join(d, "../i18n/ru.json"), encoding="utf-8"))
JS = """
const RU_I18N = (() => {
  const P = %s, TK = %s;
  const EX = new Map(Object.entries(P));
  const SUB = Object.entries(P).filter(([k]) => k.length >= 8).sort((a, b) => b[0].length - a[0].length);
  const TOK = TK.map(([k, v]) => [new RegExp("(^|[^A-Za-z])" + k + "(?![A-Za-z])", "g"), v]);
  const LAT = /[A-Za-zƏəĞğİıŞşÇçÖöÜü]/;
  function tr(s) {
    if (!LAT.test(s) || /\\.xlsx|\\.csv|https?:/i.test(s)) return s;
    const t = s.trim(); if (EX.has(t)) return s.replace(t, EX.get(t));
    let o = s;
    for (const [k, v] of SUB) if (o.includes(k)) o = o.split(k).join(v);
    if (LAT.test(o)) for (const [re, v] of TOK) o = o.replace(re, (m, p) => p + v);
    return o;
  }
  function walk(root) {
    if (S.lang !== "ru" || !root) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.parentNode && /^(SCRIPT|STYLE|TEXTAREA|INPUT)$/.test(n.parentNode.nodeName) ? 2 : 1) });
    let n; while ((n = w.nextNode())) { const v = tr(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v; }
  }
  let busy = false;
  const mo = new MutationObserver((ms) => { if (busy || S.lang !== "ru") return; busy = true; try { for (const m of ms) { if (m.type === "characterData") walk(m.target.parentNode); else m.addedNodes.forEach((x) => (x.nodeType === 3 ? walk(x.parentNode) : walk(x))); } } finally { busy = false; } });
  const start = () => { mo.observe(document.body, { childList: true, subtree: true, characterData: true }); walk(document.body); };
  if (document.body) start(); else addEventListener("DOMContentLoaded", start);
  return { tr, walk };
})();
""" % (json.dumps(D["pairs"], ensure_ascii=False), json.dumps(D["tokens"], ensure_ascii=False))
for p in sys.argv[1:]:
    s = open(p, encoding="utf-8").read()
    if "const RU_I18N" in s: continue
    k = s.rindex("</script>"); s = s[:k] + JS + s[k:]
    open(p, "w", encoding="utf-8").write(s)
print("ok")
