"""Publication-ready PNG figures."""
from io import BytesIO
import matplotlib.pyplot as plt
import numpy as np

def style():
    plt.rcParams.update({"font.family":"serif","font.serif":["Times New Roman","Liberation Serif","DejaVu Serif"],"font.size":11,"axes.spines.top":False,"axes.spines.right":False})

def performance(results, column, color, ylabel, axis="TRNO"):
    style()
    ranked = results.sort_values(["Rank","TRNO"]) if column == "BNMP_Score" else results.sort_values("TRNO")
    fig, ax = plt.subplots(figsize=(max(6,min(16, len(ranked)*.72)),4.7))
    labels = [f"T{t}" for t in ranked.TRNO]
    if axis == "Scenario":
        labels = ranked.Scenario.tolist()
    elif axis in ranked and axis != "TRNO":
        labels = [f"T{t}: {v:g}" if np.isfinite(v) else f"T{t}: NA" for t,v in zip(ranked.TRNO,ranked[axis])]
    bars = ax.bar(range(len(ranked)), ranked[column], color=color, edgecolor="#36454f", linewidth=.6)
    for bar, rank in zip(bars, ranked.Rank):
        if rank == 1:
            bar.set_edgecolor("#ad2727"); bar.set_linewidth(2)
    ax.set(xticks=range(len(labels)), xticklabels=labels,ylabel=ylabel,ylim=(0,1.05),xlabel={"TRNO":"Treatment","Scenario":"Management scenario","Mean_N_Rate":"Treatment: mean N rate (kg N/ha)","Mean_N_Applications":"Treatment: mean N applications"}.get(axis,axis))
    ax.tick_params(axis="x",labelrotation=35)
    ax.grid(axis="y",alpha=.2); ax.set_axisbelow(True)
    fig.tight_layout()
    return fig

def tradeoff(results):
    style()
    fig, ax = plt.subplots(figsize=(7,5))
    s = ax.scatter(results.Mean_Leaching, results.Mean_Yield,c=results.BNMP_Score,cmap="YlGn",vmin=0,vmax=1,s=95,edgecolor="#26332d")
    for r in results.itertuples():
        ax.annotate(f"T{r.TRNO}",(r.Mean_Leaching,r.Mean_Yield),xytext=(5,5),textcoords="offset points")
    ax.set(xlabel="Mean seasonal N leached (kg N/ha)",ylabel="Mean harvested dry-matter yield (kg/ha)")
    ax.grid(alpha=.18); fig.colorbar(s,ax=ax,label="Overall score"); fig.tight_layout()
    return fig

def sensitivity_plot(sens):
    style()
    fig,ax=plt.subplots(figsize=(8,4.8))
    for treatment,g in sens.groupby("TRNO"):
        ax.plot(g.C,g.BNMP_Score,label=f"T{treatment}")
    ax.set(xlabel="Yield objective weight (C)",ylabel="Overall score",ylim=(0,1.05))
    ax.grid(alpha=.2); ax.legend(ncol=2,frameon=False); fig.tight_layout()
    return fig

def png(fig):
    b=BytesIO(); fig.savefig(b,format="png",dpi=300,bbox_inches="tight"); return b.getvalue()
