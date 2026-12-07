"""Python ↔ JS paritet testi: eyni sətirlərdə hər iki tətbiq eyni qənaəti verməlidir."""
import json, subprocess, sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "../../engine/python"))
import optimize as o
ds, eq = sys.argv[1], (sys.argv[2] if len(sys.argv) > 2 else None)
rows, meta = o.load(ds); g = o.load_groups(eq) if eq else {}
js = os.path.join(os.path.dirname(__file__), "../../engine/js/optimize.js")
ok = True
for P in ({}, {"fanBase": "cav"}, {"pumpShare": 0.25, "pumpMin": 0.4, "lightFrac": 0.8, "fanMin": 0.25}):
    py = o.simulate(rows, g, meta.get("area", 18600), meta.get("staff"), P)
    tmp = "/tmp/vatora_opt_parity.json"
    json.dump(dict(rows=rows, g=g, area=meta.get("area", 18600), staff=meta.get("staff"), P=P), open(tmp, "w"))
    code = f"const O=require('{js}');const a=require('{tmp}');const r=O.simulate(a.rows,a.g,a.area,a.staff,a.P);console.log(JSON.stringify(Object.fromEntries(Object.entries(r.measures).map(([k,m])=>[k,m.save]))))"
    out = subprocess.run(["node", "-e", code], capture_output=True, text=True)
    if out.returncode: print(out.stderr[:800]); sys.exit(1)
    j = json.loads(out.stdout)
    for k in "ABC":
        d = abs(j[k] - py["measures"][k]["save"])
        ok &= d < 1e-6
        print(P or "default", k, round(py["measures"][k]["save"], 2), round(j[k], 2), "OK" if d < 1e-6 else "FƏRQ")
print("PARİTET:", "OK" if ok else "XƏTA"); sys.exit(0 if ok else 1)
