"""Generate explicitly synthetic fixed-width seasonal output for software testing."""
from pathlib import Path
import random
def generate():
    rng=random.Random(138)
    fields=[("RUNNO",7),("TRNO",6),("EXNAME",14),("TNAM",24),("WSTA",8),("SOIL_ID",12),("PDAT",9),("HWAH",9),("NLCM",9),("NICM",9),("NI#M",6)]
    header="".join((("@" + n) if i==0 else n).rjust(w) for i,(n,w) in enumerate(fields))
    rows=["*SYNTHETIC SEASONAL DEMONSTRATION - NOT DSSAT SIMULATION RESULTS",header]
    run=0
    for year in range(2001,2021):
        weather=rng.uniform(-1,1)
        for trno,name,rate,napps,yield_mean,leach in [
            (4,"Low N, 2 splits",80,2,5300,5),(11,"Moderate, 2 splits",120,2,6800,9),
            (18,"Moderate, 3 splits",120,3,7100,7),(25,"High N, 2 splits",200,2,8500,22),
            (41,"High N, 3 splits",200,3,8650,17),(73,"Very high N",280,2,8750,50)]:
            run+=1
            vals=[run,trno,"DEMO0001",name,"DEMO","DEMO000001",f"{year}110",round(yield_mean+weather*700+rng.uniform(-250,250)),round(max(0,leach*(1+weather*.25)+rng.uniform(-1,1)),2),rate,napps]
            rows.append("".join(str(v).rjust(w) for v,(_,w) in zip(vals,fields)))
    return "\n".join(rows)+"\n"
if __name__=="__main__":
    Path(__file__).with_name("synthetic.OSU").write_text(generate(),encoding="latin-1")
