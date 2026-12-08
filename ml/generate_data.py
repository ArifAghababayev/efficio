"""Generate realistic hourly electricity + gas data for an office building in Baku,
with three kinds of hidden energy waste injected on purpose.

Outputs (in data/):
  synthetic.csv              the dataset the ML engine reads (same columns as a real file)
  synthetic_labels.csv       hourly ground truth: which hours carry injected waste, and how much
  synthetic_events.csv       one row per injected waste event: type, period, kWh, m3
  synthetic_check.png        optional verification chart (--plot)

The labels are never read by the ML engine. They exist only to prove the detector works.

Usage:
  python generate_data.py                          # 30 days from 6 Jan 2025
  python generate_data.py --days 365 --start 2025-01-01 --plot
"""
from __future__ import annotations

import argparse
from dataclasses import dataclass
from pathlib import Path

import numpy as np
import pandas as pd

import config as C

# Baku monthly mean outdoor temperature, °C (approximate climate normals).
BAKU_MONTHLY_MEAN_C = [4.4, 4.6, 7.4, 12.9, 18.7, 23.8, 26.9, 26.6, 22.0, 16.3, 10.9, 6.9]


# ─────────────────────────────── building model ───────────────────────────────
@dataclass
class Building:
    """Physical parameters of the simulated building (about 18 600 m² of offices)."""
    staff: int = 1150                 # people on a normal workday
    base_kw: float = 38.0             # servers, security lighting, fridges: always on
    ahu_kw: float = 70.0              # air handling units (fans), on 07:00-19:00 workdays
    pumps_kw: float = 18.0            # heating circulation pumps, on when heating is needed
    plug_kw_per_person: float = 0.12  # lighting, PCs, plug loads per person present
    chiller_kw_per_k: float = 9.0     # cooling electricity per °C above 18 °C (occupied hours)
    envelope_kw_per_k: float = 22.0   # fabric heat loss
    vent_kw_per_k: float = 12.0       # ventilation heat loss while AHUs run
    setpoint_occupied_c: float = 21.0
    setpoint_setback_c: float = 16.0  # nights and weekends


def outdoor_temperature(ts: pd.DatetimeIndex, rng: np.random.Generator) -> np.ndarray:
    """Seasonal normal + slow weather fronts (AR(1) per day) + daily cycle peaking at 15:00."""
    days = ts.normalize().unique()
    front = np.zeros(len(days))
    for i in range(1, len(days)):
        front[i] = 0.8 * front[i - 1] + rng.normal(0, 1.6)
    front_by_day = pd.Series(front, index=days)
    # interpolate the monthly normals by day of year so there are no steps at month ends
    doy = ts.dayofyear.to_numpy()
    mid_month = np.array([15, 46, 74, 105, 135, 166, 196, 227, 258, 288, 319, 349])
    seasonal = np.interp(doy, np.r_[mid_month - 365, mid_month, mid_month + 365], BAKU_MONTHLY_MEAN_C * 3)
    daily = 3.5 * np.cos(2 * np.pi * (ts.hour.to_numpy() - 15) / 24)
    return seasonal + front_by_day.reindex(ts.normalize()).to_numpy() + daily + rng.normal(0, 0.4, len(ts))


def occupancy(ts: pd.DatetimeIndex, workday: np.ndarray, b: Building, rng: np.random.Generator) -> np.ndarray:
    """People in the building: arrival ramp 07-09, departure ramp 17-20, a duty crew otherwise."""
    h = ts.hour.to_numpy()
    profile = np.select(
        [h < 7, h == 7, h == 8, (h >= 9) & (h <= 16), h == 17, h == 18, h == 19],
        [0.004, 0.12, 0.55, 1.0, 0.80, 0.45, 0.14], default=0.01)
    attendance = rng.normal(0.95, 0.04, len(ts)).clip(0.8, 1.05)
    people = np.where(workday, b.staff * profile * attendance, rng.integers(2, 7, len(ts)))
    return np.round(people).astype(int)


def simulate_normal(ts, temp, occ, workday, b: Building, rng):
    """Electricity (kW = kWh per hour) and gas (m3/h) for a building with NO waste."""
    h = ts.hour.to_numpy()
    ahu_on = workday & (h >= 7) & (h < 19)
    occupied = workday & (h >= 8) & (h < 18)

    elec = (b.base_kw
            + b.ahu_kw * ahu_on
            + b.pumps_kw * (temp < 14)
            + b.plug_kw_per_person * occ
            + b.chiller_kw_per_k * np.maximum(temp - 18, 0) * occupied)

    setpoint = np.where(ahu_on, b.setpoint_occupied_c, b.setpoint_setback_c)
    heat_kw = (b.envelope_kw_per_k * np.maximum(setpoint - temp, 0)
               + b.vent_kw_per_k * np.maximum(setpoint - temp, 0) * ahu_on)
    gas = heat_kw / (C.BOILER_EFFICIENCY * C.GAS_LHV_KWH_PER_M3)

    elec = elec * rng.normal(1, 0.03, len(ts))      # metering and behaviour noise
    gas = gas * rng.normal(1, 0.04, len(ts))
    return elec.clip(min=0), gas.clip(min=0)


# ─────────────────────────────── waste injection ──────────────────────────────
def inject_waste(df: pd.DataFrame, b: Building, rng: np.random.Generator):
    """Adds three kinds of waste. Returns hourly labels and an event list."""
    n_days = df["timestamp"].dt.normalize().nunique()
    day0 = df["timestamp"].dt.normalize().min()
    day_idx = (df["timestamp"].dt.normalize() - day0).dt.days.to_numpy()
    h = df["timestamp"].dt.hour.to_numpy()
    workday = df["is_workday"].to_numpy()
    labels = pd.DataFrame({"timestamp": df["timestamp"], "label": "normal", "waste_kwh": 0.0, "waste_m3": 0.0})
    events = []

    def add(mask, kwh, m3, label):
        """Adds waste on the masked hours; returns (kWh, m3) added by THIS event only."""
        kwh = np.broadcast_to(kwh, len(df))[mask]
        m3 = np.broadcast_to(m3, len(df))[mask]
        labels.loc[mask, "label"] = label
        labels.loc[mask, "waste_kwh"] += kwh
        labels.loc[mask, "waste_m3"] += m3
        df.loc[mask, "kwh"] += kwh
        df.loc[mask, "gas_m3"] += m3
        return float(kwh.sum()), float(m3.sum())

    def record(etype, mask, added, cause, action):
        ts_ = labels.loc[mask, "timestamp"]
        events.append({"event_id": f"E{len(events) + 1:02d}", "type": etype,
                       "start": ts_.min(), "end": ts_.max(), "hours": int(mask.sum()),
                       "waste_kwh": round(added[0], 1), "waste_m3": round(added[1], 1),
                       "root_cause": cause, "fix": action})

    # 1) BASELOAD DRIFT: from 1/3 of the period onward, off-hours load creeps up to +18 kW.
    #    Typical cause: equipment added or no longer switched off at night and on weekends.
    start = n_days // 3
    off_hours = (~workday) | (h < 6) | (h >= 22)
    ramp = np.clip((day_idx - start) / max(1, n_days - start), 0, 1) * 18.0
    mask = (day_idx >= start) & off_hours
    added = add(mask, ramp * rng.normal(1, 0.05, len(df)), 0.0, "baseload_drift")
    record("baseload_drift", mask, added, "Off-hours base load creeping up: equipment left on nights and weekends",
           "Audit what runs after 22:00; shutdown checklist; smart plugs on non-critical loads")

    # 2) HVAC IDLE RUN: air handlers stuck ON overnight in an empty building (BMS schedule
    #    override not reset). Burns fan electricity AND gas to heat ventilation air.
    nights = sorted(rng.choice(np.arange(3, n_days - 2), size=max(3, n_days // 30), replace=False))
    for d in nights:
        mask = ((day_idx == d) & (h >= 19)) | ((day_idx == d + 1) & (h < 7))
        temp = df["outdoor_temp_c"].to_numpy()
        vent_heat = b.vent_kw_per_k * np.maximum(b.setpoint_occupied_c - temp, 0)
        added = add(mask, b.ahu_kw * rng.normal(1, 0.03, len(df)), vent_heat / (C.BOILER_EFFICIENCY * C.GAS_LHV_KWH_PER_M3), "hvac_idle")
        record("hvac_idle", mask, added, "Air handlers left running all night in an empty building (schedule override)",
               "Reset BMS override; alarm when AHUs run with fewer than 20 people inside")

    # 3) PEAK-HOUR SURGE: on the coldest workdays, staff switch on portable electric heaters
    #    10:00-14:00, during the building's own peak. Inefficient (COP 1 vs gas boiler) and
    #    raises the peak demand.
    daily_t = df.groupby(day_idx)["outdoor_temp_c"].mean()
    work_days = np.unique(day_idx[workday])
    coldest = sorted(daily_t.loc[work_days].nsmallest(min(5, max(2, len(work_days) // 5))).index)
    for d in coldest:
        mask = (day_idx == d) & (h >= 10) & (h < 14)
        surge = rng.uniform(50, 70)  # about +20 % at peak: visible to a model, easy to miss by eye
        added = add(mask, surge * rng.normal(1, 0.05, len(df)), 0.0, "peak_surge")
        record("peak_surge", mask, added, "Portable electric heaters switched on at peak hours on cold days",
               "Fix comfort complaints at the boiler/AHU; ban portable heaters; peak-hour alert")
    return labels, pd.DataFrame(events)


# ─────────────────────────────── main ─────────────────────────────────────────
def generate(days: int = 30, start: str = "2025-01-06", seed: int = 42, holidays: list[str] | None = None):
    rng = np.random.default_rng(seed)
    b = Building()
    ts = pd.date_range(start, periods=days * 24, freq="h")
    hol = set(pd.to_datetime(holidays or []).normalize())
    workday = (ts.dayofweek < 5) & ~ts.normalize().isin(hol)
    temp = outdoor_temperature(ts, rng)
    occ = occupancy(ts, workday, b, rng)
    elec, gas = simulate_normal(ts, temp, occ, workday, b, rng)

    df = pd.DataFrame({"timestamp": ts, "kwh": elec, "gas_m3": gas, "outdoor_temp_c": temp,
                       "occupancy": occ, "is_workday": workday})
    labels, events = inject_waste(df, b, rng)
    df["kwh"] = df["kwh"].round(2)
    df["gas_m3"] = df["gas_m3"].round(2)
    df["outdoor_temp_c"] = df["outdoor_temp_c"].round(1)
    labels[["waste_kwh", "waste_m3"]] = labels[["waste_kwh", "waste_m3"]].round(2)
    return df, labels, events


def plot(df: pd.DataFrame, labels: pd.DataFrame, path: Path) -> None:
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    colors = {"baseload_drift": "#A8436E", "hvac_idle": "#6E5BC7", "peak_surge": "#E4572E"}
    fig, ax = plt.subplots(3, 1, figsize=(14, 9), sharex=True, gridspec_kw={"height_ratios": [3, 2, 1.2]})
    clean = df["kwh"] - labels["waste_kwh"]
    ax[0].plot(df["timestamp"], clean, color="#A9B8C4", lw=0.9, label="Without waste (ground truth)")
    ax[0].plot(df["timestamp"], df["kwh"], color="#0B3B4F", lw=0.9, label="Metered electricity")
    for lab, c in colors.items():
        m = labels["label"] == lab
        ax[0].scatter(df["timestamp"][m], df["kwh"][m], s=5, color=c, label=f"Injected: {lab}", zorder=3)
    ax[0].set_ylabel("kWh per hour"); ax[0].legend(loc="upper right", fontsize=8, ncol=2)
    ax[1].plot(df["timestamp"], df["gas_m3"] - labels["waste_m3"], color="#A9B8C4", lw=0.9)
    ax[1].plot(df["timestamp"], df["gas_m3"], color="#B83A22", lw=0.9)
    ax[1].set_ylabel("Gas m³ per hour")
    ax[2].plot(df["timestamp"], df["outdoor_temp_c"], color="#145A73", lw=0.9)
    ax[2].set_ylabel("Outdoor °C")
    for a in ax:
        for d in df.loc[~df["is_workday"], "timestamp"].dt.normalize().unique():
            a.axvspan(d, d + pd.Timedelta(days=1), color="#F2B705", alpha=0.08, lw=0)
    ax[0].set_title("Synthetic building: weekends shaded, injected waste highlighted")
    fig.tight_layout(); fig.savefig(path, dpi=110); plt.close(fig)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--days", type=int, default=30)
    ap.add_argument("--start", default="2025-01-06", help="first day, YYYY-MM-DD")
    ap.add_argument("--seed", type=int, default=42, help="same seed = same dataset")
    ap.add_argument("--holidays", nargs="*", default=[], help="extra non-working days, YYYY-MM-DD")
    ap.add_argument("--out", default="data", help="output folder")
    ap.add_argument("--plot", action="store_true", help="also save a verification chart")
    args = ap.parse_args()
    if args.days < 14:
        ap.error("use at least 14 days: the baseline needs several normal weeks to learn from")

    out = Path(args.out); out.mkdir(parents=True, exist_ok=True)
    df, labels, events = generate(args.days, args.start, args.seed, args.holidays)
    df.to_csv(out / "synthetic.csv", index=False)
    labels.to_csv(out / "synthetic_labels.csv", index=False)
    events.to_csv(out / "synthetic_events.csv", index=False)

    total_kwh, total_m3 = df["kwh"].sum(), df["gas_m3"].sum()
    w_kwh, w_m3 = labels["waste_kwh"].sum(), labels["waste_m3"].sum()
    print(f"Wrote {len(df):,} hourly rows to {out / 'synthetic.csv'}  "
          f"({df['timestamp'].min():%Y-%m-%d} to {df['timestamp'].max():%Y-%m-%d}, "
          f"{df['is_workday'].sum() // 24} workdays)")
    print(f"Electricity {total_kwh:,.0f} kWh, of which injected waste {w_kwh:,.0f} kWh ({w_kwh / total_kwh:.1%})")
    print(f"Gas         {total_m3:,.0f} m3,  of which injected waste {w_m3:,.0f} m3 ({w_m3 / max(total_m3, 1):.1%})")
    print(f"Waste value {w_kwh * C.ELECTRICITY_AZN_PER_KWH + w_m3 * C.GAS_AZN_PER_M3:,.0f} AZN\n")
    print(events[["event_id", "type", "start", "end", "hours", "waste_kwh", "waste_m3"]].to_string(index=False))
    if args.plot:
        plot(df, labels, out / "synthetic_check.png")
        print(f"\nChart: {out / 'synthetic_check.png'}")


if __name__ == "__main__":
    main()
