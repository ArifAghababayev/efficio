"""Efficio dashboard: upload hourly data, see where energy is wasted, why, and what it costs.

Run:  streamlit run app.py
"""
from __future__ import annotations

import io
from pathlib import Path

import numpy as np
import pandas as pd
import plotly.graph_objects as go
import streamlit as st

import config as C
import ml_engine as M

HERE = Path(__file__).parent
SAMPLE = HERE / "data" / "synthetic.csv"
SAMPLE_LABELS = HERE / "data" / "synthetic_labels.csv"

# Efficio palette (validated: actual vs waste pass lightness, chroma and colour-blind checks)
ACTUAL, WASTE, EXPECTED, INK, MUTED, GRID = "#0B76A0", "#B83A22", "#7A848C", "#14212C", "#5B6670", "#E4DED3"
CONF_ICON = {"high": "high confidence", "medium": "medium confidence", "low": "low confidence: inspect first"}

st.set_page_config(page_title="Efficio · Energy waste detector", page_icon="⚡", layout="wide")
st.markdown("""
<style>
  .block-container {padding-top: 1.6rem; max-width: 1400px;}
  h1, h2, h3 {letter-spacing: -0.01em;}
  [data-testid="stMetricValue"] {font-size: 1.7rem;}
  .kicker {color:#5B6670; font-size:.8rem; text-transform:uppercase; letter-spacing:.08em; margin-bottom:-.4rem;}
  .card {border:1px solid #E4DED3; border-radius:12px; padding:1rem 1.1rem; background:#FBF9F5; margin-bottom:.8rem;}
  .card h4 {margin:.1rem 0 .3rem 0; font-size:1.05rem;}
  .tag {display:inline-block; padding:.05rem .5rem; border-radius:999px; font-size:.75rem; border:1px solid #D8D1C4; margin-right:.3rem; color:#14212C;}
  .money {font-weight:600; color:#14212C;}
</style>""", unsafe_allow_html=True)


# ─────────────────────────────── data ────────────────────────────────────────
@st.cache_data(show_spinner=False)
def ensure_sample() -> bytes:
    if not SAMPLE.exists():
        import generate_data as G
        df, labels, events = G.generate(days=90)
        SAMPLE.parent.mkdir(exist_ok=True)
        df.to_csv(SAMPLE, index=False)
        labels.to_csv(SAMPLE_LABELS, index=False)
        events.to_csv(HERE / "data" / "synthetic_events.csv", index=False)
    return SAMPLE.read_bytes()


@st.cache_data(show_spinner=False)
def run(raw: bytes, name: str, prices: tuple):
    df, info = M.load_dataset(io.BytesIO(raw), name=name)
    res = M.analyze(df, M.Prices(*prices), info=info)
    return res


with st.sidebar:
    st.markdown("### ⚡ Efficio")
    st.caption("Detect energy waste with data · calculate the savings")
    source = st.radio("Data", ["Sample building (synthetic)", "Upload my file"], index=0)
    labels_df = None
    if source == "Upload my file":
        up = st.file_uploader("Hourly CSV or Excel", type=["csv", "xlsx", "xls"],
                              help="Needs a time column (or date + hour) and electricity in kWh. Gas, temperature, "
                                   "occupancy and workday columns are used when present. AZ / EN / RU headers are recognised.")
        if up is None:
            st.info("Upload a file to start, or switch to the sample building.")
            st.stop()
        raw, name = up.getvalue(), up.name
    else:
        raw, name = ensure_sample(), "synthetic.csv"
        if SAMPLE_LABELS.exists():
            labels_df = pd.read_csv(SAMPLE_LABELS)

    st.markdown("#### Prices & emission factors")
    e_price = st.number_input("Electricity, AZN per kWh", 0.0, 2.0, C.ELECTRICITY_AZN_PER_KWH, 0.005, format="%.3f",
                              help="Default: Tariff Council, non-household 'other consumers' rate")
    g_price = st.number_input("Natural gas, AZN per m³", 0.0, 2.0, C.GAS_AZN_PER_M3, 0.005, format="%.3f",
                              help="Default: non-household 'other sectors' rate, 285 AZN per 1000 m³")
    e_co2 = st.number_input("Grid CO₂, kg per kWh", 0.0, 1.5, C.GRID_KG_CO2_PER_KWH, 0.01,
                            help="Placeholder until the official Azerbaijani grid factor is confirmed")
    g_co2 = st.number_input("Gas CO₂, kg per m³", 0.0, 3.0, C.GAS_KG_CO2_PER_M3, 0.05)

try:
    with st.spinner("Training the energy twin and scanning every hour…"):
        res = run(raw, name, (e_price, g_price, e_co2, g_co2))
except ValueError as e:
    st.error(f"Could not read this file: {e}")
    st.stop()

d, F, S, Q, info = res.data, res.findings, res.summary, res.quality, res.info
has_gas = "waste_m3" in d

# ─────────────────────────────── header + KPIs ───────────────────────────────
st.title("Where is this building wasting energy?")
st.markdown(f"<div class='kicker' style='margin:-.6rem 0 1rem 0'>{name} · {info.period[0]:%d %b %Y} – {info.period[1]:%d %b %Y} · {info.rows:,} hours</div>",
            unsafe_allow_html=True)

def kpi(col, label, value, sub, help=None):
    col.metric(label, value, help=help)
    col.caption(sub)


k = st.columns(5)
pct = S["waste_kwh"] / max(S["total_kwh"], 1)
kpi(k[0], "Total waste detected", f"{S['waste_kwh']:,.0f} kWh", f"{pct:.1%} of electricity",
            help="Energy used above what the energy twin expects for the same hour, weather and occupancy")
if has_gas:
    kpi(k[1], "Gas waste", f"{S['waste_m3']:,.0f} m³", f"{S['waste_m3'] / max(S['total_m3'], 1):.1%} of gas")
else:
    kpi(k[1], "Findings", f"{len(F)}", f"{(F['confidence'] == 'high').sum() if len(F) else 0} high confidence")
kpi(k[2], "Cost of waste", f"{S['waste_azn']:,.0f} AZN", f"in {S['period_days']:.0f} days")
kpi(k[3], "Potential savings", f"{S['annual_potential_azn']:,.0f} AZN/yr",
            f"{S['potential_azn']:,.0f} AZN preventable in this period",
            help="Waste × how much of it each fix typically removes, scaled to 12 months")
kpi(k[4], "CO₂ avoidable", f"{S['annual_potential_co2_t']:,.1f} t/yr", f"{S['waste_co2_t']:.1f} t wasted in period")

if not Q["passes_ashrae"]:
    st.warning(f"The baseline model is weaker than ASHRAE Guideline 14 allows (CV(RMSE) {Q['cv_rmse_pct']} %, "
               f"NMBE {Q['nmbe_pct']} %). Treat the numbers as indicative.")

tab1, tab2, tab3, tab4 = st.tabs(["📈 Baseline vs actual", "🧭 Root causes", "🛠 Actions", "🔬 Model & data"])


# ─────────────────────────────── tab 1: time series ──────────────────────────
def series_chart(df: pd.DataFrame, actual: str, expected: str, waste: str, unit: str, findings: pd.DataFrame, height=430):
    base = df[actual] - df[waste]
    fig = go.Figure()
    fig.add_trace(go.Scatter(x=df["timestamp"], y=base, line=dict(width=0), hoverinfo="skip", showlegend=False))
    fig.add_trace(go.Scatter(x=df["timestamp"], y=df[actual], fill="tonexty", fillcolor="rgba(184,58,34,0.35)",
                             line=dict(width=0), name="Waste", hoverinfo="skip"))
    fig.add_trace(go.Scattergl(x=df["timestamp"], y=df[expected], name="Expected (energy twin)",
                               line=dict(color=EXPECTED, width=1.5, dash="dot"),
                               hovertemplate="%{y:,.1f} " + unit + "<extra>expected</extra>"))
    fig.add_trace(go.Scattergl(x=df["timestamp"], y=df[actual], name="Actual",
                               line=dict(color=ACTUAL, width=2), customdata=np.c_[df[waste]],
                               hovertemplate="%{y:,.1f} " + unit + " · waste %{customdata[0]:,.1f}<extra>actual</extra>"))
    for _, f in findings.iterrows():
        if f["cause"] in ("baseload_drift", "weekend_left_on"):   # long patterns would shade everything
            continue
        fig.add_vrect(x0=f["start"], x1=f["end"] + pd.Timedelta(hours=1), fillcolor=WASTE, opacity=0.07, line_width=0,
                      annotation_text=f["id"], annotation_position="top left",
                      annotation=dict(font=dict(size=10, color=MUTED)))
    fig.update_layout(height=height, margin=dict(l=10, r=10, t=30, b=10), hovermode="x unified",
                      plot_bgcolor="white", paper_bgcolor="rgba(0,0,0,0)", font=dict(color=INK),
                      legend=dict(orientation="h", y=1.08, x=0), yaxis_title=unit)
    fig.update_xaxes(showgrid=False, rangeslider=dict(visible=True, thickness=0.06),
                     rangeselector=dict(buttons=[dict(count=7, label="1w", step="day", stepmode="backward"),
                                                 dict(count=1, label="1m", step="month", stepmode="backward"),
                                                 dict(step="all", label="all")]))
    fig.update_yaxes(gridcolor=GRID, zeroline=False, rangemode="tozero")
    return fig


with tab1:
    c1, c2 = st.columns([3, 1])
    span_days = S["period_days"]
    gran = c2.radio("Resolution", ["Hourly", "Daily"], index=1 if span_days > 60 else 0, horizontal=True)
    pick = c1.selectbox("Focus on a finding", ["Whole period"] + [f"{r.id} · {r.title}" for r in F.itertuples()] if len(F) else ["Whole period"])
    view = d
    shown = F
    if pick != "Whole period":
        f = F[F["id"] == pick.split(" · ")[0]].iloc[0]
        pad = pd.Timedelta(days=2 if f["hours"] < 200 else 0)
        view = d[(d["timestamp"] >= f["start"] - pad) & (d["timestamp"] <= f["end"] + pad)]
        shown = F[F["id"] == f["id"]]
        gran = "Hourly" if (f["end"] - f["start"]).days < 45 else gran
    if gran == "Daily":
        cols = ["kwh", "expected_kwh", "waste_kwh"] + (["gas_m3", "expected_m3", "waste_m3"] if has_gas else [])
        view = view.set_index("timestamp")[cols].resample("D").sum().reset_index()
        shown = shown.assign(start=shown["start"].dt.normalize(), end=shown["end"].dt.normalize() + pd.Timedelta(hours=23))
    unit = "kWh per day" if gran == "Daily" else "kWh per hour"
    st.plotly_chart(series_chart(view, "kwh", "expected_kwh", "waste_kwh", unit, shown), config={"displaylogo": False})
    st.caption("Blue = metered. Dotted grey = what the XGBoost energy twin expects for the same hour, weather and "
               "occupancy. Red area = consumption attributed to a finding. Shaded bands mark findings.")
    if has_gas:
        with st.expander("Gas consumption"):
            st.plotly_chart(series_chart(view, "gas_m3", "expected_m3", "waste_m3", unit.replace("kWh", "m³"), shown, 320),
                            width="stretch")

# ─────────────────────────────── tab 2: root causes ──────────────────────────
with tab2:
    if F.empty:
        st.success("No waste above normal noise was found. 🎉")
    else:
        by = (F.groupby("title").agg(azn=("waste_azn", "sum"), kwh=("waste_kwh", "sum"), m3=("waste_m3", "sum"),
                                     potential=("potential_azn", "sum"), n=("id", "count"))
              .sort_values("azn"))
        left, right = st.columns([3, 2])
        fig = go.Figure(go.Bar(x=by["azn"], y=by.index, orientation="h", marker=dict(color=WASTE, cornerradius=4),
                               text=[f"{v:,.0f} AZN" for v in by["azn"]], textposition="outside", cliponaxis=False,
                               customdata=np.c_[by["kwh"], by["m3"], by["n"]],
                               hovertemplate="%{y}<br>%{x:,.0f} AZN · %{customdata[0]:,.0f} kWh · %{customdata[1]:,.0f} m³"
                                             "<br>%{customdata[2]} finding(s)<extra></extra>"))
        fig.update_layout(height=max(260, 60 * len(by)), margin=dict(l=10, r=80, t=10, b=10), plot_bgcolor="white",
                          paper_bgcolor="rgba(0,0,0,0)", font=dict(color=INK), xaxis_title="Cost of waste in period (AZN)")
        fig.update_xaxes(gridcolor=GRID)
        left.markdown("##### Cost of waste by root cause")
        left.plotly_chart(fig, config={"displaylogo": False})
        right.markdown("##### Share of waste")
        tbl = by.sort_values("azn", ascending=False).assign(share=lambda x: x["azn"] / x["azn"].sum())
        right.dataframe(tbl[["n", "kwh", "m3", "azn", "share"]].rename_axis("Root cause").rename(columns={
            "n": "Findings", "kwh": "kWh", "m3": "Gas m³", "azn": "AZN", "share": "Share"}),
            column_config={"Share": st.column_config.ProgressColumn(format="percent", min_value=0, max_value=1),
                           "kWh": st.column_config.NumberColumn(format="%.0f"),
                           "Gas m³": st.column_config.NumberColumn(format="%.0f"),
                           "AZN": st.column_config.NumberColumn(format="%.0f")}, width="stretch")
        st.markdown("##### Every finding")
        st.dataframe(F[["id", "title", "start", "end", "hours", "waste_kwh", "waste_m3", "waste_azn", "confidence", "drivers"]]
                     .rename(columns={"title": "Root cause", "waste_kwh": "kWh", "waste_m3": "Gas m³", "waste_azn": "AZN",
                                      "drivers": "SHAP drivers"}),
                     column_config={"kWh": st.column_config.NumberColumn(format="%.0f"),
                                    "Gas m³": st.column_config.NumberColumn(format="%.0f"),
                                    "AZN": st.column_config.NumberColumn(format="%.0f")},
                     hide_index=True, width="stretch")

# ─────────────────────────────── tab 3: actions ──────────────────────────────
with tab3:
    if F.empty:
        st.info("Nothing to act on.")
    else:
        st.markdown("Ranked by money you can stop losing. Every action needs a person to confirm it before anything changes in the building.")
        acts = (F.groupby(["cause", "title", "owner", "action"], as_index=False)
                .agg(potential=("potential_azn", "sum"), azn=("waste_azn", "sum"), kwh=("waste_kwh", "sum"),
                     m3=("waste_m3", "sum"), n=("id", "count"), ids=("id", lambda s: ", ".join(s)),
                     conf=("confidence", lambda s: s.mode().iloc[0]), evidence=("evidence", "first"))
                .sort_values("potential", ascending=False))
        k_year = 365 / max(S["period_days"], 1)
        for rank, a in enumerate(acts.itertuples(), 1):
            yearly = f" · about <span class='money'>{a.potential * k_year:,.0f} AZN/yr</span>" if S["period_days"] < 330 else ""
            st.markdown(f"""<div class='card'>
              <div class='kicker'>#{rank} · {a.owner}</div>
              <h4>{a.action}</h4>
              <div><span class='tag'>{a.title}</span><span class='tag'>{CONF_ICON[a.conf]}</span><span class='tag'>{a.ids}</span></div>
              <p style='margin:.5rem 0 .2rem 0'>Saves <span class='money'>{a.potential:,.0f} AZN</span> of the {a.azn:,.0f} AZN
              lost in this period ({a.kwh:,.0f} kWh{f', {a.m3:,.0f} m³ gas' if a.m3 else ''}){yearly}.</p>
              <p style='margin:0; color:{MUTED}; font-size:.9rem'>Evidence: {a.evidence}</p></div>""", unsafe_allow_html=True)
        st.download_button("⬇ Download findings (CSV)", F.drop(columns=["hours_mask"]).to_csv(index=False).encode(),
                           "efficio_findings.csv", "text/csv")

# ─────────────────────────────── tab 4: model & data ─────────────────────────
with tab4:
    a, b = st.columns(2)
    a.markdown("##### Energy twin accuracy (out-of-sample)")
    a.markdown(f"- CV(RMSE): **{Q['cv_rmse_pct']} %** (ASHRAE G14 hourly limit 30 %)\n"
               f"- NMBE: **{Q['nmbe_pct']} %** (limit ±10 %)\n"
               f"- Verdict: **{'passes' if Q['passes_ashrae'] else 'fails'}** · {Q['test_hours']:,} clean hours scored")
    if res.gas_quality:
        a.markdown(f"- Gas twin: CV(RMSE) **{res.gas_quality['cv_rmse_pct']} %**, NMBE **{res.gas_quality['nmbe_pct']} %**")
    a.caption("Each day is predicted by an XGBoost model that never saw that day (5-fold, by day), "
              "so the twin cannot memorise a waste event and call it normal.")
    b.markdown("##### How your file was read")
    b.markdown(f"- Header found on row **{info.header_row + 1}**\n- Workday flag from **{info.workday_source}**\n"
               f"- Gap hours filled: **{info.gaps_filled}**")
    b.dataframe(pd.DataFrame({"field": list(info.columns), "your column": list(info.columns.values())}),
                hide_index=True, width="stretch")
    if labels_df is not None:
        ev = M.evaluate(res, labels_df)
        st.markdown("##### Score against the injected ground truth (sample building only)")
        e = st.columns(4)
        e[0].metric("Hour precision", f"{ev['hour_precision']:.0%}")
        e[1].metric("Hour recall", f"{ev['hour_recall']:.0%}")
        e[2].metric("Injected kWh found", f"{ev['kwh_ratio']:.0%}")
        e[3].metric("Recall by type", " · ".join(f"{v:.0%}" for v in ev["recall_by_type"].values()),
                    " / ".join(ev["recall_by_type"]))
    with st.expander("Hourly results table"):
        st.dataframe(d.drop(columns=[], errors="ignore"), width="stretch", height=360)
        st.download_button("⬇ Download hourly results (CSV)", d.to_csv(index=False).encode(), "efficio_hourly.csv", "text/csv")
