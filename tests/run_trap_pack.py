# -*- coding: utf-8 -*-
"""
Test paketini həm Python, həm JS (brauzer) mühərriki ilə işə salır və cədvəl çıxarır.
Hökm:
  KEÇDİ        — nəticə gözlənilən kimidir (və ya gözlənilən xəta düzgün göstərilib)
  XƏBƏRDARLIQ — nəticə fərqlidir, AMMA özünü yoxlama bunu bildirib (səs çıxarıb)
  SƏSSİZ SƏHV — nəticə səhvdir və yoxlama "ok" deyir  ← qəbul olunmur
İstifadə: python tests/run_trap_pack.py [--no-js]
"""
import os, sys, json, time, asyncio
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "engine", "python"))
import vatora_detect as V, core_rule as C, selfcheck as SC

PACK = os.path.join(HERE, "trap_pack")
JSDEMO = os.environ.get("VATORA_DEMO", os.path.join(HERE, "..", "engine", "js", "demo.html"))
EXPECTED = 35270.09   # baza faylın cavabı (01_baza.xlsx)


def verdict(exp, w, level, err):
    k = exp["kind"]
    loud = level in ("warn", "err") or err is not None
    if k == "flag":
        return "KEÇDİ" if (level == "err" or err is not None) else "SƏSSİZ SƏHV"
    if err is not None:
        return "XƏBƏRDARLIQ"
    dev = abs(w - EXPECTED) / EXPECTED
    tol = 0.03 if k in ("same", "same_or_flag") else exp.get("tol", 0.1)
    if dev <= tol and level != "err":
        return "KEÇDİ"
    return "XƏBƏRDARLIQ" if loud else "SƏSSİZ SƏHV"


def run_py(path):
    t = time.time()
    try:
        d, q = V.load_dataset(path)
        dd, fi = C.detect(d)
        r = SC.run(dd, fi)
        return dict(waste=round(sum(f["kwh"] for f in fi), 2), n=len(fi), level=r["level"], err=None,
                    flags=[f"{k}:{lv}" for k, lv, _ in r["checks"] if lv in ("warn", "err")], sec=round(time.time() - t, 1))
    except Exception as e:  # noqa
        return dict(waste=None, n=None, level="err", err=str(e)[:120], flags=[], sec=round(time.time() - t, 1))


async def run_js(files):
    from playwright.async_api import async_playwright
    out = {}
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page()
        await pg.goto("file://" + os.path.abspath(JSDEMO))
        for f in files:
            await pg.evaluate("window.R = null; window.SC = null; window.ERR = null;")
            await pg.set_input_files("#f", [os.path.join(PACK, f)])
            for _ in range(120):
                await pg.wait_for_timeout(250)
                st = await pg.evaluate("JSON.stringify({r: !!window.SC, e: window.ERR})")
                st = json.loads(st)
                if st["r"] or st["e"]:
                    break
            res = json.loads(await pg.evaluate("""JSON.stringify(window.SC ? {waste: Math.round(R.waste*100)/100, n: R.findings.length, level: SC.level,
                flags: SC.checks.filter(c => c.lv==='warn'||c.lv==='err').map(c => c.k+':'+c.lv), err: null} : {waste: null, n: null, level: 'err', flags: [], err: String(window.ERR || 'cavab yoxdur')})"""))
            out[f] = res
        await b.close()
    return out


def main():
    man = json.load(open(os.path.join(PACK, "manifest.json"), encoding="utf-8"))
    files = [m["file"] for m in man]
    js = {} if "--no-js" in sys.argv else asyncio.run(run_js(files))
    rows, silent = [], 0
    for m in man:
        py = run_py(os.path.join(PACK, m["file"]))
        vp = verdict(m["expect"], py["waste"] or 0, py["level"], py["err"])
        j = js.get(m["file"])
        vj = verdict(m["expect"], (j or {}).get("waste") or 0, (j or {}).get("level"), (j or {}).get("err")) if j else "—"
        silent += (vp == "SƏSSİZ SƏHV") + (vj == "SƏSSİZ SƏHV")
        rows.append(dict(file=m["file"], desc=m["desc"], expect=m["expect"]["kind"], py=py, js=j, v_py=vp, v_js=vj))
        print(f"{m['file'][:34]:34s} PY {str(py['waste']):>10s} {py['level']:4s} {vp:12s} | JS {str((j or {}).get('waste')):>10s} {(j or {}).get('level', '—'):4s} {vj:12s} {py['err'] or ''}")
    json.dump(rows, open(os.path.join(HERE, "trap_results.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"\nSəssiz səhv sayı: {silent}")
    return silent


if __name__ == "__main__":
    sys.exit(1 if main() else 0)
