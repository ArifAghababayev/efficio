# Efficio ML

Python side of Efficio: synthetic data, the XGBoost waste-detection engine, and the service
that feeds the dashboard.

## Layout

```
efficio/                      React dashboard (unchanged)
└── ml/
    ├── README.md
    ├── requirements.txt      pinned, tested on Python 3.13
    ├── config.py             tariffs, CO2 factors, gas constants, data contract
    ├── generate_data.py      Step 2: synthetic building with injected waste
    ├── ml_engine.py          Step 3: energy twin, waste detectors, root cause, savings
    ├── app.py                Step 4: Streamlit dashboard (upload, charts, KPIs, actions)
    ├── api.py                FastAPI server the React website calls (uvicorn api:app --port 8000)
    ├── .streamlit/config.toml  Efficio colours for the dashboard
    └── data/                 generated files; put the real hackathon file here too
```

## Setup (once)

```bash
cd efficio/ml
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt -r requirements-dashboard.txt
```

## Run it (3 commands)

```bash
python generate_data.py --plot                                          # 1. make a test building
python ml_engine.py data/synthetic.csv --labels data/synthetic_labels.csv  # 2. detect + score
streamlit run app.py                                                    # 3. open http://localhost:8501
```

In the dashboard, pick **Upload my file** and drop in the organisers' Excel as it is: the
engine finds the header row (row 10 in their file) and reads the Azerbaijani column names.
The CLI works on it too: `python ml_engine.py path/to/Dataset_2025_ENERGY_AI_HACKATHON_v2.xlsx`.

## How the engine works (`ml_engine.py`)

1. **Load**: CSV or Excel, header row found automatically, AZ / EN / RU column names mapped
   onto the data contract, date + hour combined, gaps of up to 3 h filled.
2. **Energy twin**: XGBoost predicts each hour's kWh (and gas m³) from hour, workday,
   temperature, heating/cooling degree-hours, 3-day temperature and occupancy. It is trained
   twice (second time on clean hours only) and predicts **out-of-fold**: every day is predicted
   by a model that never saw it, so a waste event cannot be learned as "normal".
3. **Detectors**
   - *Baseload drift*: off-hours load vs a ramp/step change point, fitted jointly with a
     piecewise temperature response so seasons are not mistaken for drift.
   - *Weekend left on*: non-workdays vs workday nights at the same temperature (a physics
     rule, because waste that happens every weekend hides inside any learned baseline).
   - *Episodes*: hours whose residual is above 3.5 robust σ for that hour type, grouped into events.
4. **Root cause**: fingerprint rules (time of day, occupancy, temperature, whether gas moved
   too, whether the excess is growing) give one of 10 causes with a confidence level and the
   evidence. SHAP on a residual model lists the conditions that drive each finding.
5. **Savings**: kWh × 0.125 AZN, m³ × 0.285 AZN, CO₂ at 0.45 kg/kWh (placeholder) and
   1.9 kg/m³; preventable share per cause; annualised. All editable in the sidebar.

### Measured accuracy (against the injected ground truth)

| Data | Twin CV(RMSE) | Precision (hours) | Injected kWh found | Recall drift / HVAC / peak |
| --- | --- | --- | --- | --- |
| 30 days | 6.6 % | 99 % | 90 % | 100 / 100 / 50 % |
| 365 days | 4.0 % | 100 % | 97 % | 96 / 100 / 80 % |
| Organisers' file | 12.5 % (NMBE −0.1 %) | no labels | 43,176 kWh flagged (3.6 %) | — |

ASHRAE Guideline 14 allows 30 % CV(RMSE) and ±10 % NMBE for hourly models.

## Generate data

```bash
python generate_data.py --plot                         # 30 days from 6 Jan 2025
python generate_data.py --days 365 --start 2025-01-01  # a full year
python generate_data.py --seed 7                        # a different random building
```

Writes to `data/`:

| File | What it is | Read by the ML engine? |
| --- | --- | --- |
| `synthetic.csv` | hourly `timestamp, kwh, gas_m3, outdoor_temp_c, occupancy, is_workday` | Yes |
| `synthetic_labels.csv` | per hour: `label` (normal / waste type), injected `waste_kwh`, `waste_m3` | **No**, only for scoring |
| `synthetic_events.csv` | one row per injected event: type, start, end, kWh, m³, cause, fix | **No**, only for scoring |
| `synthetic_check.png` | chart of the data with injected waste highlighted (`--plot`) | No |

## Injected waste

| Type | What happens | Electricity | Gas |
| --- | --- | --- | --- |
| `baseload_drift` | From day 10, off-hours load (22:00–06:00 and weekends) creeps up to +18 kW | yes | no |
| `hvac_idle` | Air handlers stuck on overnight in an empty building (3 nights per 30 days) | +70 kW | heating of ventilation air |
| `peak_surge` | Portable electric heaters at 10:00–14:00 on the coldest workdays | +50–70 kW | no |

## Swapping in the real dataset

Put the organisers' file in `data/`. The engine maps its columns onto the contract in
`config.py`: only `timestamp` and `kwh` are required; gas, temperature, occupancy and
workday flags improve results when present.
