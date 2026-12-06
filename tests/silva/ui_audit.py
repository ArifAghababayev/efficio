# -*- coding: utf-8 -*-
"""Dashboardun hər səhifəsini, alt bölməsini, axın addımını və qəbzini faylla açır; brauzer xətalarını,
ekranda NaN/undefined/Infinity mətnini toplayır; tapıntıları və özünü yoxlamanı JSON-a yazır.
    python tests/silva/ui_audit.py dashboard/index.html FAYL.xlsx out.json"""
import asyncio, sys, json, re
from playwright.async_api import async_playwright
HTML, F, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
BAD = re.compile(r"\bNaN\b|undefined|Infinity|\[object Object\]|null kV")
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={"width": 1440, "height": 1000})
        errs, cons = [], []
        pg.on("pageerror", lambda e: errs.append(str(e)[:300]))
        pg.on("console", lambda m: cons.append(m.text[:200]) if m.type == "error" else None)
        await pg.goto("file://" + HTML); await pg.click("button.demo"); await pg.wait_for_timeout(1000)
        await pg.click('.navb[data-p="data"]'); await pg.set_input_files("#file", [F]); await pg.wait_for_timeout(12000)
        info = await pg.evaluate("""() => ({ name: S.det && S.det.name, findings: S.R.findings.map(f => ({ id: f.id, part: f.part, type: f.type, start: f.start, end: f.end, kwh: f.excess, recurring: f.recurring })),
          total: S.R.total, waste: S.R.waste, check: S.check ? { level: S.check.level, items: (S.check.items || []).map(i => [i.key, i.level, i.msg || ""]) } : null,
          cleaning: S.R.cleaning.checks.map(c => [c.key, c.n, Math.round(c.kwh)]), period: S.R.period, rows: S.R.rows.length })""")
        report = {"file": F, "info": info, "views": [], "errors": errs, "console": cons}
        pages = await pg.evaluate("PAGES.map(([k, s]) => [k, s.length])")
        async def visit(label, js, wait=700):
            n0 = len(errs)
            try: await pg.evaluate(js)
            except Exception as e: errs.append(f"{label}: {e}"[:300])
            await pg.wait_for_timeout(wait)
            txt = await pg.inner_text("main")
            bad = sorted(set(BAD.findall(txt)))
            report["views"].append({"view": label, "new_errors": errs[n0:], "bad_text": bad, "chars": len(txt)})
        for k, ns in pages + [["settings", 0]]:
            for s in range(max(1, ns)):
                await visit(f"{k}/{s}", f"S.page='{k}'; S.sub={s}; S.zoom=null; render()", 9000 if k == "sim" else 700)
        nsteps = await pg.evaluate("typeof FL_STEPS !== 'undefined' ? FL_STEPS.length : 0")
        for k in range(nsteps + 1):
            await visit(f"flow/step{k}", f"S.page='flow'; S.sub=0; S.flowStep={k}; render()", 400)
        ids = [f["id"] for f in info["findings"]]
        for fid in ids:   # Kumbara: hər qəbz
            await visit(f"bank/{fid}", f"S.page='flow'; S.sub=1; BANK.id='{fid}'; BANK.i=null; render()", 300)
        for fid in ids:   # iş tapşırığı
            await visit(f"wo/{fid}", f"S.page='receipts'; S.sub=0; render(); workOrder(S.R.findings.find(x=>x.id==='{fid}')); document.getElementById('wo') ? 0 : (()=>{{throw new Error('wo yoxdur')}})(); document.getElementById('wo').remove()", 200)
        await visit("unknown-page", "S.page='sim'; S.sub=0; render()", 300)
        for fid in ids:
            await visit(f"receipt/{fid}", f"S.page='receipts'; S.sub=0; S.zoom='{fid}'; render()", 400)
        for lang in ["en", "ru", "az"]:
            for k in ["overview", "receipts", "flow"]:
                await visit(f"{lang}/{k}", f"S.lang='{lang}'; S.page='{k}'; S.sub=0; S.zoom=null; render()", 9000 if k == "sim" else 600)
        report["errors"], report["console"] = errs, cons
        json.dump(report, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        bad = [v for v in report["views"] if v["new_errors"] or v["bad_text"]]
        print(f"görünüş {len(report['views'])} · xəta {len(errs)} · konsol {len(cons)} · problemli görünüş {len(bad)}")
        for v in bad: print("  ", v["view"], v["new_errors"][:2], v["bad_text"])
        await b.close()
asyncio.run(main())
