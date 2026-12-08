# Efficio — Building Energy Intelligence

Efficio finds energy waste in a building's hourly meter data and turns it into a receipt with an owner, a price in manat and the evidence. Everything runs in the browser: no server, no AI service, and the data never leaves the computer.

Built for the **Energy & AI Hackathon** (BHOS, 11 December 2026, "Söndür, Qazan!").

## Deploy on Vercel (two projects from the same repository)

Vercel puts a Python app and everything next to it into one function, so the website and the AI server
are two Vercel projects:

| Project | Root Directory | What it is |
|---|---|---|
| `efficio` | `./` (repository root) | the website (`vercel.json`: Vite, `npm run build`, output `docs`) |
| `efficio-api` | `ml` | the AI server: `ml/api.py`, set in `ml/pyproject.toml` (`[tool.vercel] entrypoint = "api:app"`) |

1. vercel.com → **Add New → Project** → same repository → **Root Directory: `ml`** → Deploy.
   Check `https://<efficio-api>.vercel.app/api/health` → `{"ok":true,...}`.
2. Website project → **Settings → Environment Variables** → `VITE_ML_API` = `https://<efficio-api>.vercel.app` → **Redeploy**.

Every push redeploys both. On Vercel the AI tab sends uploaded files to the AI server (the page says so);
all other sections still analyse data only in the browser.

## Train the AI with team feedback

1. **İsraf necə tapıldı → Süni intellekt**: under each finding click **Düzdür**, **Səhv həyəcan**, or pick the right cause.
2. **Komanda rəyi → Rəyləri yüklə (JSON)**, then on GitHub: `ml/labels/` → *Add file → Upload files* → commit.
3. The hourly file the labels were made on must be in `ml/train_data/` with the same name
   (ignored by git by default to protect the organisers' data; see `.gitignore`).
4. The **Tune AI** GitHub Action re-tunes the detection settings and commits `ml/tuned.json` when the score improves;
   Vercel redeploys with the new settings. Pull requests that make the AI less precise fail the check.
   One-time: GitHub → Settings → Actions → General → Workflow permissions → **Read and write**.

Locally: `cd ml && python tune.py` (report) · `python tune.py --search --write` (tune).

## Sections (same as the team's Vatora dashboard)

İcmal · İsraf necə tapıldı (16 addım · Gün-gün sübut · Süni intellekt) · İsraf qəbzləri · Optimallaşdırma ·
Avadanlıq (Qruplar · Barmaq izləri · Qrafiklər) · Hesabatlar · Təmizləmə · Data · Ayarlar

The waste engine is the team's rule engine ("same conditions → same energy"), copied unchanged from
`vatora-main/engine/js/` into `src/core/vatora/`. Check numbers: 2025 file 95 164,36 kWh / 7 periods,
`sintetik_test_bina.xlsx` 35 270,09 kWh / 8 periods.

İsraf necə tapıldı, Optimallaşdırma, Təmizləmə and Avadanlıq › Qrafiklər are the teammate's own page code,
generated into `src/legacy/` and shown through `src/legacy/LegacyPage.jsx`. When he updates his dashboard:

```powershell
npm run import:vatora -- D:\path\to\vatora-main\dashboard\index.html
```

If he also changed the engine, copy `engine/js/*.js` into `src/core/vatora/` again (keep the `export { … }` line at the end of each file).

## Run the website with the AI engine (two terminals)

**Terminal 1: the ML engine (Python)**

```powershell
cd efficio\ml
.venv\Scripts\Activate.ps1          # Mac: source .venv/bin/activate
uvicorn api:app --port 8000
```

Check it at http://localhost:8000/docs.

**Terminal 2: the website (React)**

```powershell
cd efficio
npm install                         # first time only
npm run dev
```

Open http://localhost:5173 and sign in. A green dot next to **AI analysis** means the site is
talking to the engine. Uploading a file on the **Data** page sends it to the browser engine *and*
to the XGBoost engine; the XGBoost results appear under **AI analysis**. Everything stays on your
computer. If the engine is off, the rest of the site still works.

To use a server somewhere else, set its address in AI analysis → Model & connection, or build with
`VITE_ML_API=https://your-server npm run build`, and add the site's address to `EFFICIO_ORIGINS`.

## Run it

Needs Node.js 18 or newer.

```bash
npm install
npm run dev        # http://localhost:5173 with hot reload
npm run build      # production build into docs/
npm run preview    # serve the built docs/ on http://localhost:4173
```

`docs/` is the built site, committed with the source. It is fully static, uses relative paths and hash routing, and bundles its fonts, so it works offline and on any static host.

**Deploy to GitHub Pages:** push the repo, then in GitHub go to **Settings → Pages → Build and deployment**, choose **Deploy from a branch**, branch `main`, folder `/docs`. After any code change run `npm run build` and commit `docs/` again.

## Before the demo

- **Team names:** edit `src/content/team.js`. Leave `name` empty to show the role only.
- **Landing page copy:** `src/content/landing.js` (AZ / EN / RU).
- **Tariff, CO₂ factor, COP, boiler efficiency:** Settings page in the app, or the defaults in `DEFAULT_CFG` in `src/store.jsx`.

## Where things live

| Path | What it is |
| --- | --- |
| `src/core/` | Analysis engine, Excel/CSV reader, demo data, translations, exports. **Ported unchanged** from the original single-file app, so results are identical. |
| `src/core/engine.js` | Energy twin (temperature × occupancy × hour), episode detection, cause fingerprints |
| `src/core/solutions.js` | Prevention measures, plan maths, "where & when" analysis |
| `src/core/export.js` | PDF (print) and native `.xlsx` exports |
| `src/store.jsx` | App state; persists to `localStorage` under the original `nebz.*` keys, so saved settings and receipt statuses carry over |
| `src/pages/Landing.jsx` | Public landing page: hero with live numbers, how it works, findings, safety, team, CTA |
| `src/pages/Login.jsx` | Local account (password hashed with SHA-256, stored only in this browser) and demo entry |
| `src/app/` | The app: Overview, Receipts, Solutions, Equipment, Zones, Reports, Data, Settings, Assistant |
| `src/charts.jsx` | SVG/canvas charts and the isometric building |
| `src/ui.jsx` | Shared components: buttons, tabs, panels, modal, reveal-on-scroll, hash router |
| `src/index.css` | Design tokens, texture, motion |

Routes (hash based): `#/` landing, `#/login`, `#/app/<page>/<tab>`, for example `#/app/receipts/1`.

## Design system

"Energy ledger": editorial layout, receipts styled like bills, 1px hairlines and graph-paper grid instead of heavy shadows.

| Token | Hex | Use |
| --- | --- | --- |
| `--bg-primary` | `#F2EEE6` | paper, 60% |
| `--bg-surface` | `#FBF9F5` | panels |
| `--text-primary` | `#14212C` | ink (14.1:1) |
| `--text-muted` | `#56636E` | secondary text (5.3:1) |
| `--accent` | `#0B3B4F` | petrol, 30% (10.4:1) |
| `--signal` | `#F2B705` | volt highlight, 10% |
| `--waste` | `#B83A22` | waste figures (5.0:1) |
| `--ok` | `#1E7A4F` | savings (4.6:1) |

Fonts (bundled via Fontsource, all cover ə, ğ, ı and Cyrillic): **Literata** for headlines and figures, **Onest** for interface text, **JetBrains Mono** for IDs and data labels.

Motion uses `cubic-bezier(0.16, 1, 0.3, 1)` and respects `prefers-reduced-motion`.

## Data input

Drop the hourly consumption Excel/CSV (and optionally the equipment list) on the **Data** page. Columns are recognised automatically: date/time, hour, kWh, outdoor temperature, occupancy, day type. If a column is misread, fix it under **Data → Columns** and recalculate.

Zone occupancy on the **Zones** page is simulated from the building's turnstile count, because the hackathon file has no floor or zone data.
