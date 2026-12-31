"""Streamlit GUI for DSSAT seasonal decision analysis."""
from pathlib import Path
import json
import matplotlib.pyplot as plt
import streamlit as st
from src.mcda import read_osu, scenario_labels, default_match_keys, match_records, summarize, score, sensitivity, CONTEXT_COLUMNS
from src.plots import performance, tradeoff, sensitivity_plot, png

st.set_page_config(page_title="DSSAT Nitrogen Decision Support", layout="wide", page_icon="🌽")
st.title("DSSAT nitrogen management decision support")
st.caption("Multi-criteria evaluation of simulated grain yield, nitrogen leaching and performance stability")
st.sidebar.header("Simulation source")
source = st.sidebar.radio("Data source", ["Synthetic demonstration", "Upload DSSAT file"], index=0)
if source == "Synthetic demonstration":
    content = (Path(__file__).parent/"examples"/"synthetic.OSU").read_bytes()
    source_name = "synthetic.OSU"
    st.info("Synthetic demonstration only. Values do not represent measured or DSSAT-simulated data.")
else:
    uploaded = st.sidebar.file_uploader("DSSAT seasonal summary",type=["osu","out"])
    if uploaded is None:
        st.info("Upload a seasonal output containing RUNNO, TRNO, PDAT, HWAH and NLCM.")
        st.stop()
    content = uploaded.getvalue()
    source_name = uploaded.name

@st.cache_data(show_spinner=False)
def parse(content):
    return read_osu(content)
try:
    df = parse(content)
except ValueError as e:
    st.error(str(e)); st.stop()

experiment = st.sidebar.selectbox("Experiment", sorted(df.Experiment.unique()), key=f"exp_{source_name}")
scope = df[df.Experiment.eq(experiment)].copy()
labels = scenario_labels(scope)
if len(labels) < 2:
    st.warning("This experiment has fewer than two management treatments."); st.stop()
# Reset selections when a different file/experiment is chosen.
key = f"{source_name}_{experiment}_{','.join(map(str,labels))}"
selected = st.sidebar.multiselect("Management scenarios", options=list(labels), default=list(labels), format_func=lambda x: labels[x], key=f"tr_{key}")
if len(selected) < 2:
    st.warning("Select at least two treatments."); st.stop()

scope_selected = scope[scope.TRNO.isin(selected)].copy()
with st.sidebar.expander("Environment / season matching", expanded=False):
    available = [x for x in CONTEXT_COLUMNS if x in scope_selected and scope_selected[x].astype(str).str.strip().ne("").all()]
    extras = st.multiselect("Additional matching fields (Year is always included)", available, default=[x for x in default_match_keys(scope_selected)[1:] if x in available], key=f"match_{key}")
    st.caption("Use common weather, soil or other comparable context identifiers from your experiment. Do not match on a management variable when it is the intended contrast.")
    # Optional filter of compatible context before matching.
    filter_cols = st.multiselect("Filter context fields", available, key=f"filters_{key}")
    for col in filter_cols:
        values = sorted(scope_selected[col].dropna().unique().tolist())
        keep = st.multiselect(f"Keep {col}", values, default=values, key=f"filter_{key}_{col}")
        scope_selected = scope_selected[scope_selected[col].isin(keep)]
    omitted = [x for x in default_match_keys(scope_selected)[1:] if x not in extras]
    if omitted:
        st.warning("Varying context not matched: "+", ".join(omitted)+". Verify that these are intentional treatment differences.")
try:
    matched, audit = match_records(scope_selected, selected, ["Year", *extras])
    summary = summarize(matched)
except ValueError as e:
    st.error(str(e))
    with st.expander("Inspect parsed seasonal records"):
        st.dataframe(scope_selected, hide_index=True)
    st.stop()

st.sidebar.header("Criterion weights")
st.sidebar.caption("Each pair sums to 100%. Change the first weight to adjust its complement.")
A = st.sidebar.slider("Mean yield (A)",0,100,70,5)/100
st.sidebar.write(f"Yield stability (B): {1-A:.0%}")
X = st.sidebar.slider("Mean leaching (X)",0,100,70,5)/100
st.sidebar.write(f"Leaching stability (Y): {1-X:.0%}")
C = st.sidebar.slider("Yield objective (C)",0,100,50,5)/100
st.sidebar.write(f"Leaching objective (Z): {1-C:.0%}")
with st.sidebar.expander("Advanced settings"):
    epsilon = st.number_input("Inverse variance epsilon",min_value=1e-12,value=1e-6,format="%.2e",step=1e-6)
    st.caption("Small positive constant in raw variance units; near-zero variance can dominate stability.")

try:
    results = score(summary,A,X,C,epsilon)
except ValueError as e:
    st.error(str(e)); st.stop()

top = results[results.Rank.eq(1)]
cols = st.columns(4)
cols[0].metric("Management scenarios",len(results))
cols[1].metric("Common environment-seasons",audit["common_environment_seasons"])
cols[2].metric("Highest score",f"{results.BNMP_Score.max():.3f}")
cols[3].metric("Top treatment(s)", ", ".join(f"T{i}" for i in top.TRNO))
st.markdown("**Highest-ranked under selected weights:** " + " · ".join(top.Scenario))
if audit["common_years"] < 10:
    st.warning("Fewer than ten common years: stability estimates may be uncertain.")
if audit["missing_response_records"] or audit["unmatched_valid_records"]:
    st.warning(f"Excluded {audit['missing_response_records']} missing-response records and {audit['unmatched_valid_records']} valid but unmatched records. See data audit.")
if (summary[["Variance_Yield","Variance_Leaching"]]==0).any().any():
    st.warning("Zero variance detected; evaluate sensitivity to epsilon before interpreting stability.")
if len(extras)>0:
    st.caption("Variance is calculated across matched environment-season observations, not necessarily years alone.")
tabs = st.tabs(["Performance", "Yield–leaching trade-off", "Weight sensitivity", "Data and downloads"])
with tabs[0]:
    axis_options = ["TRNO","Scenario"]
    for field in ("Mean_N_Rate","Mean_N_Applications"):
        if field in results and results[field].notna().any():
            axis_options.append(field)
    axis = st.selectbox("Horizontal-axis labels",axis_options,format_func=lambda v: {"TRNO":"Treatment ID","Scenario":"Treatment name","Mean_N_Rate":"Treatment and mean N rate","Mean_N_Applications":"Treatment and mean application count"}[v])
    specs=[("Yield_Index","#87CEEB","Yield performance index"),("Leaching_Index","#F08080","Leaching performance index"),("BNMP_Score","#90EE90","Overall BNMP score")]
    cols=st.columns(3)
    for col,(field,color,title) in zip(cols,specs):
        with col:
            st.subheader(title)
            fig=performance(results,field,color,title,axis)
            st.pyplot(fig)
            st.download_button("Download PNG",png(fig),f"{field}.png","image/png",key=f"png_{field}")
            plt.close(fig)
    st.subheader("Management scenario ranking")
    visible=["Rank","Scenario","Observations","Mean_N_Rate","Mean_N_Applications","Mean_Yield","CV_Yield","Mean_Leaching","CV_Leaching","Yield_Index","Leaching_Index","BNMP_Score"]
    st.dataframe(results[[x for x in visible if x in results]].round(3),hide_index=True,use_container_width=True)
with tabs[1]:
    fig=tradeoff(results)
    st.pyplot(fig)
    st.download_button("Download PNG",png(fig),"yield_leaching_tradeoff.png","image/png")
    plt.close(fig)
    st.caption("Descriptive trade-off plot: higher yield and lower leaching are desirable. Color indicates the selected MCDA score.")
with tabs[2]:
    st.subheader("Vary the production versus environmental objective weight")
    sens=sensitivity(summary,A,X,epsilon)
    fig=sensitivity_plot(sens); st.pyplot(fig)
    st.download_button("Download PNG",png(fig),"weight_sensitivity.png","image/png"); plt.close(fig)
    winners=sens[sens.Rank.eq(1)].groupby("TRNO").size().rename("Grid_points_ranked_first").reset_index()
    st.dataframe(winners,hide_index=True)
    st.caption("21 equally spaced C values, holding within-objective weights fixed. Ties count for every tied scenario; these counts are not probabilities.")
    st.download_button("Download sensitivity CSV",sens.to_csv(index=False).encode(),"sensitivity.csv","text/csv")
with tabs[3]:
    st.subheader("Import and comparison audit")
    settings={"source_file":source_name,"experiment":experiment,"treatments":selected,"weights":{"A":A,"B":1-A,"X":X,"Y":1-X,"C":C,"Z":1-C},"epsilon":epsilon,**audit}
    st.json(settings)
    for name,frame in [("matched_seasons",matched),("scenario_statistics",summary),("mcda_results",results)]:
        st.download_button(f"Download {name.replace('_',' ')} CSV",frame.to_csv(index=False).encode(),f"{name}.csv","text/csv")
    st.download_button("Download analysis settings JSON",json.dumps(settings,indent=2).encode(),"settings.json","application/json")
    with st.expander("Preview all parsed records in experiment"):
        st.dataframe(scope.head(100),hide_index=True)
    with st.expander("Preview matched seasonal records"):
        st.dataframe(matched.head(100),hide_index=True)

st.caption("Scores are relative to the selected scenarios and matching rules. NLCM is model-reported seasonal nitrogen leached; confirm its interpretation for your model. Rankings are conditional decision-support results, not independently field-validated recommendations.")
