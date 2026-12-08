"""Efficio ML: shared constants and the data contract.

Every number used to turn kWh and m³ into money and CO2 lives here, so the team changes it
in one place on competition day.
"""

# ── Prices (VAT included) ────────────────────────────────────────────────────
# Electricity, non-household "other": Tariff Council decision No. 19 (29.12.2024).
ELECTRICITY_AZN_PER_KWH = 0.125
# Natural gas, non-household "other sectors": 285 AZN per 1000 m3 (regulator.gov.az).
GAS_AZN_PER_M3 = 0.285

# ── Emission factors ─────────────────────────────────────────────────────────
# Grid electricity: PLACEHOLDER until the Ministry's official figure is confirmed.
GRID_KG_CO2_PER_KWH = 0.45
# Natural gas combustion: ~1.9 kg CO2 per m3 (typical, from ~56 kg CO2/GJ). Confirm.
GAS_KG_CO2_PER_M3 = 1.9

# ── Physical constants ───────────────────────────────────────────────────────
GAS_LHV_KWH_PER_M3 = 9.3   # lower heating value of natural gas, typical
BOILER_EFFICIENCY = 0.90

# ── Building calendar ────────────────────────────────────────────────────────
WORK_START_HOUR = 8         # work hours are 08:00-17:59
WORK_END_HOUR = 18

# ── Data contract ────────────────────────────────────────────────────────────
# Any input file is mapped onto these columns before the ML engine sees it.
# Required: timestamp, kwh. Optional columns improve the model but are not needed.
REQUIRED_COLUMNS = ["timestamp", "kwh"]
OPTIONAL_COLUMNS = ["gas_m3", "outdoor_temp_c", "occupancy", "is_workday"]
