"""Pure, testable DSSAT seasonal parsing and MCDA calculations."""
import calendar
import re
import numpy as np
import pandas as pd

REQUIRED = {"RUNNO", "TRNO", "PDAT", "HWAH", "NLCM"}
OPTIONAL_NUMERIC = ("NICM", "NI#M", "IRCM", "ETCM", "PRCM", "NUCM")
CONTEXT_COLUMNS = ("WSTA", "SOIL_ID", "FNAM", "CR", "MODEL", "R#", "O#", "C#")
EPSILON = 1e-6

def planting_year(value, pivot=50):
    s = str(value).strip()
    if not s.isdigit():
        raise ValueError(f"Invalid PDAT: {value!r}")
    if len(s) <= 5:
        s = s.zfill(5)
        yy = int(s[:2])
        year = (1900 if yy >= pivot else 2000) + yy
        doy = int(s[2:])
    elif len(s) == 7:
        year, doy = int(s[:4]), int(s[4:])
    else:
        raise ValueError(f"Invalid PDAT length: {value!r}")
    if not 1 <= year <= 9999 or not 1 <= doy <= 365 + calendar.isleap(year):
        raise ValueError(f"Invalid planting date: {value!r}")
    return year

def read_osu(content: bytes):
    """Read fixed-width DSSAT seasonal records; never silently guess columns."""
    rows, fields = [], []
    section = "Unspecified experiment"
    for lineno, line in enumerate(content.decode("latin-1").splitlines(), 1):
        stripped = line.lstrip()
        if stripped.startswith("*"):
            section = stripped.strip("* ").strip() or section
            fields = []
        elif stripped.startswith("@"):
            fields, start = [], 0
            for match in re.finditer(r"\S+", line):
                name = match.group().lstrip("@").rstrip(".").upper()
                if name:
                    fields.append((name, start, match.end()))
                    start = match.end()
            names = [name for name, _, _ in fields]
            if not REQUIRED.issubset(names):
                fields = []
            elif len(names) != len(set(names)):
                raise ValueError(f"Duplicate field names in header on line {lineno}.")
        elif fields and re.match(r"^\s*\d", line):
            row = {n: line[a:b].strip() for n, a, b in fields}
            row["_Section"] = section
            row["_Source_line"] = lineno
            rows.append(row)
    if not rows:
        raise ValueError("No compatible seasonal records. Required columns: " + ", ".join(sorted(REQUIRED)))
    df = pd.DataFrame(rows)
    for col in ("RUNNO", "TRNO", "HWAH", "NLCM", *OPTIONAL_NUMERIC):
        if col not in df:
            continue
        raw = df[col].fillna("").astype(str).str.strip()
        missing = raw.str.fullmatch(r"\s*|\*+|-99(?:\.0+)?")
        values = pd.to_numeric(raw.mask(missing), errors="coerce")
        bad = ~missing & (values.isna() | ~np.isfinite(values))
        if bad.any():
            line = df.loc[bad, "_Source_line"].iloc[0]
            raise ValueError(f"Invalid {col} on line {line}; verify fixed-width alignment.")
        df[col] = values
    for col in ("RUNNO", "TRNO"):
        if df[col].isna().any() or (df[col] % 1 != 0).any() or (df[col] < 0).any():
            raise ValueError(f"Invalid integer identifier: {col}.")
        df[col] = df[col].astype(int)
    if (df[["HWAH", "NLCM"]] < 0).any().any():
        raise ValueError("Negative yield or nitrogen leaching detected; inspect missing-value codes.")
    df["Year"] = df["PDAT"].apply(planting_year)
    if "EXNAME" in df:
        exp = df["EXNAME"].fillna("").astype(str).str.strip()
        df["Experiment"] = exp.where(exp.ne(""), df["_Section"])
    else:
        df["Experiment"] = df["_Section"]
    return df

def scenario_labels(df):
    """IDs remain authoritative even for duplicate or absent names."""
    out = {}
    for trno, g in df.groupby("TRNO", sort=True):
        names = sorted({str(x).strip() for x in g.get("TNAM", pd.Series(dtype=str)).dropna() if str(x).strip()})
        label = names[0] if len(names) == 1 else (" / ".join(names[:2]) + (" …" if len(names) > 2 else ""))
        out[int(trno)] = f"T{trno}" + (f": {label}" if label else "")
    return out

def default_match_keys(df):
    # Match calendar year plus available varying environmental context.
    return ["Year"] + [c for c in ("WSTA", "SOIL_ID", "CR", "MODEL") if c in df and df[c].replace("", np.nan).nunique() > 1]

def match_records(df, treatments, keys):
    """Common complete environment-season keys; no silent replicate pooling."""
    ids = list(dict.fromkeys(int(x) for x in treatments))
    keys = list(dict.fromkeys(keys))
    if len(ids) < 2 or "Year" not in keys:
        raise ValueError("Select at least two treatments and include Year in matching keys.")
    if any(k not in df for k in keys) or "TRNO" in keys or "RUNNO" in keys:
        raise ValueError("Invalid matching columns.")
    selected = df[df.TRNO.isin(ids)].copy()
    if selected["Experiment"].nunique() != 1:
        raise ValueError("Select one experiment before comparing treatments.")
    if set(selected.TRNO.unique()) != set(ids):
        raise ValueError("At least one selected treatment is absent.")
    # Avoid missing context being silently matched.
    for k in keys:
        if selected[k].isna().any() or selected[k].astype(str).str.strip().eq("").any():
            raise ValueError(f"Missing matching key: {k}. Filter or choose compatible records.")
    if selected.duplicated(["TRNO", *keys]).any():
        raise ValueError("Duplicate treatment/environment-season keys. Filter a compatible subset or add a matching context column; run number is not a cross-treatment match key.")
    valid = selected.dropna(subset=["HWAH", "NLCM"]).copy()
    keysets = [set(valid.loc[valid.TRNO.eq(t), keys].itertuples(index=False, name=None)) for t in ids]
    common = set.intersection(*keysets)
    if len(common) < 2:
        raise ValueError("Fewer than two complete common environment-season observations.")
    keep = valid[keys].apply(tuple, axis=1).isin(common)
    matched = valid.loc[keep].copy().sort_values(["TRNO", *keys])
    audit = {
        "selected_records": len(selected),
        "missing_response_records": len(selected)-len(valid),
        "unmatched_valid_records": len(valid)-len(matched),
        "matched_records": len(matched),
        "common_environment_seasons": len(common),
        "common_years": int(matched.Year.nunique()),
        "matching_keys": keys,
        "years": sorted(int(y) for y in matched.Year.unique())
    }
    return matched, audit

def summarize(df):
    out = df.groupby("TRNO", sort=True).agg(
        Observations=("Year", "size"), Years=("Year", "nunique"),
        Mean_Yield=("HWAH", "mean"), Variance_Yield=("HWAH", "var"), SD_Yield=("HWAH", "std"),
        Mean_Leaching=("NLCM", "mean"), Variance_Leaching=("NLCM", "var"), SD_Leaching=("NLCM", "std")
    ).reset_index()
    out["Scenario"] = out.TRNO.map(scenario_labels(df))
    for field, name in [("NICM", "N_Rate"), ("NI#M", "N_Applications"), ("IRCM", "Irrigation"), ("ETCM", "ET"), ("PRCM", "Rainfall"), ("NUCM", "N_Uptake")]:
        if field in df:
            g = df.groupby("TRNO")[field]
            out[f"Mean_{name}"] = out.TRNO.map(g.mean())
            if field in ("NICM", "NI#M"):
                out[f"Min_{name}"] = out.TRNO.map(g.min())
                out[f"Max_{name}"] = out.TRNO.map(g.max())
    for measure in ("Yield", "Leaching"):
        out[f"CV_{measure}"] = 100 * out[f"SD_{measure}"] / out[f"Mean_{measure}"].replace(0, np.nan)
    return out

def normalize(values, reverse=False):
    a = np.asarray(values, dtype=float)
    if len(a) == 0 or not np.isfinite(a).all():
        raise ValueError("Normalization requires finite, nonempty values.")
    lo, hi = a.min(), a.max()
    if hi == lo:
        return np.full(a.shape, 0.5)
    out = (a-lo)/(hi-lo)
    return 1-out if reverse else out

def score(summary, A=.7, X=.7, C=.5, epsilon=EPSILON):
    if not all(np.isfinite(w) and 0 <= w <= 1 for w in (A,X,C)):
        raise ValueError("Weights must be finite and between 0 and 1.")
    if not np.isfinite(epsilon) or epsilon <= 0:
        raise ValueError("Epsilon must be positive and finite.")
    out = summary.copy()
    for metric in ("Yield", "Leaching"):
        if (out[f"Variance_{metric}"] < 0).any():
            raise ValueError("Variance cannot be negative.")
        with np.errstate(divide="ignore", over="ignore", invalid="ignore"):
            out[f"Reliability_{metric}"] = 1/(out[f"Variance_{metric}"]+epsilon)
        out[f"Norm_Mean_{metric}"] = normalize(out[f"Mean_{metric}"], reverse=metric=="Leaching")
        out[f"Norm_Reliability_{metric}"] = normalize(out[f"Reliability_{metric}"])
    out["Yield_Index"] = A*out.Norm_Mean_Yield + (1-A)*out.Norm_Reliability_Yield
    out["Leaching_Index"] = X*out.Norm_Mean_Leaching + (1-X)*out.Norm_Reliability_Leaching
    out["BNMP_Score"] = C*out.Yield_Index + (1-C)*out.Leaching_Index
    out["Efficiency_Ratio"] = out.Mean_Yield / out.Mean_Leaching.where(out.Mean_Leaching>0)
    out["Rank"] = out.BNMP_Score.round(12).rank(ascending=False, method="min").astype(int)
    return out.sort_values(["Rank", "TRNO"]).reset_index(drop=True)

def sensitivity(summary, A, X, epsilon=EPSILON, steps=21):
    """Ranking variation when changing yield-vs-leaching objective weight C."""
    frames = []
    for C in np.linspace(0, 1, steps):
        f = score(summary, A, X, float(C), epsilon)[["TRNO","Scenario","BNMP_Score","Rank"]]
        f.insert(0, "C", C)
        frames.append(f)
    return pd.concat(frames, ignore_index=True)
