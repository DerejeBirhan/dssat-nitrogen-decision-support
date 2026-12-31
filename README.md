# DSSAT nitrogen management decision support

Initial research software prototype for multi-criteria decision analysis (MCDA) of DSSAT seasonal simulation outputs. Project proposed by Dereje Ademe Birhan, Ph.D. The application identifies arbitrary treatment IDs and names, compares shared environmental seasons, normalizes production and environmental criteria, and ranks management scenarios under stakeholder-defined weights.

## Browser application (GitHub Pages)

Expected public address after deployment: https://derejebirhan.github.io/dssat-nitrogen-decision-support/

The browser app is a dependency-free HTML/CSS/JavaScript implementation of the Python calculation engine. The supplied .OSU file is processed entirely in the browser; no simulation data are uploaded to a server by the application. There is no ChatGPT dependency.

To enable hosting in a public GitHub repository, upload the contents of this project (preserving the folders), then go to Settings > Pages. Select Deploy from a branch, main, and /docs, and save. The included docs/index.html is the entry point.

To use the website: select a compatible .OSU file or the synthetic demonstration; choose an experiment and comparable treatments; adjust the weights; run the analysis. Export the CSV or ranked-score PNG. The demonstration is synthetic.

For local web testing, run `python -m http.server 8000 --directory docs` from the repository root and visit http://localhost:8000.

## Repository organization

- docs/: browser application and synthetic demonstration
- src/: Python calculation and plotting modules
- examples/: synthetic example and generator
- tests/: Python tests
- 01_DSSAT_Nitrogen_Management_MCDA.ipynb: scientific validation notebook
- app.py: optional Streamlit interface
- test.mjs: browser-engine tests (run `node test.mjs`)

## Run the notebook first

Extract the ZIP and open its root folder in JupyterLab/Notebook. Open **01_DSSAT_Nitrogen_Management_MCDA.ipynb** and run each cell in order. The notebook initially uses a synthetic fixed-width seasonal output; change the input path to your own .OSU file. Dependencies for notebook calculations: pandas, numpy, matplotlib. The example is deliberately synthetic, not a real DSSAT run.

## Run the GUI
From the extracted project root:
```bash
python -m pip install -r requirements.txt
python -m streamlit run app.py
```
Choose the synthetic demonstration or upload a native DSSAT seasonal summary (.OSU or compatible .OUT). Select an experiment, treatments and matching environment-season fields, then adjust the criterion weights. No modification of code or hard-coded names/IDs is needed in the GUI. Download tables, settings and PNG figures.

In GitHub Codespaces, run the same commands and open the forwarded Streamlit port. For Streamlit Community Cloud, use app.py as the entry file; publish only material authorized for release. This package does not itself create or deploy a GitHub repository.

## Scientific method
Required native fields: RUNNO, TRNO, PDAT, HWAH (harvested dry matter yield, kg/ha) and NLCM (seasonal nitrogen leached, kg N/ha). EXNAME/TNAM, NICM and NI#M are optional; NICM and NI#M summarize the **simulated** applied inorganic N and number of applications, not exact split proportions or application dates. Definitions: [DSSAT guide, volume 3](https://dssat.net/wp-content/uploads/2011/10/DSSAT-vol3.pdf#page=59).

1. Match all selected scenarios on common complete environment-season keys (Year plus selected weather/soil/crop/model or other compatible identifiers). Duplicate treatment/key observations are rejected. The audit reports excluded records. Sample variance uses n−1. Multi-environment variability is not necessarily interannual variance.
2. For each scenario calculate mean yield, mean leached N and their sample variances. Stability R = 1/(variance + epsilon), where epsilon defaults to 1e−6 in the raw variance units.
3. Min–max normalize mean yield and both stability criteria (larger is better). Reverse-normalize mean N leached (smaller is better). A constant criterion receives the same neutral 0.5 for all scenarios.
4. Yield index = A × normalized mean yield + (1−A) × normalized yield stability. Leaching index = X × reversed normalized mean leaching + (1−X) × normalized leaching stability.
5. Overall BNMP score = C × yield index + (1−C) × leaching index. Rank descending; scores equal to 12 decimal places share a rank. Efficiency ratio is dry-matter yield / leached N, undefined at zero leaching.
6. The sensitivity panel varies C on a 21-point grid, holding the other two weights and epsilon fixed. This is sensitivity to outcome importance, not a probabilistic uncertainty analysis.

## Limitations and validation
- Synthetic tests only so far. The fixed-width parser follows right-aligned header endpoints used in the author's earlier script; confirm parsed rows against actual DSSAT versions/crop outputs before relying on results. Unsupported headers, duplicate scenario/environment-season keys, malformed fields and missing required variables raise errors. Two-digit dates use a 1950–2049 pivot.
- The tool preserves treatment IDs even when treatment names or nitrogen rates coincide. It does not infer the detailed management schedule from names or aggregate N applied.
- Choose matching keys and study scope carefully. A treatment-year is not sufficient for unrelated sites, crop rotations, or replications. Filter or add compatible environmental identifiers; do not treat run number as a cross-treatment environmental identifier. Ensure comparable crop/yield definitions. Cross-treatment rankings are relative to the selected set, not transferable absolute performance measures.
- Inverse variance is a stability proxy, not a probability of reliability. A constant variance criterion contributes equally; near-zero variance can dominate. Validate epsilon sensitivity and consider alternative stability metrics before making scientific claims.
- Outputs are conditional rankings, not field-validated fertilizer prescriptions. No license is asserted for this development prototype; choose one only after reviewing ownership and permissions.

## Tests
```bash
python -m unittest discover -s tests -v
```
Tests use only synthetic data; they check parsing, nonconsecutive IDs, matched seasons, duplicates, dates, normalization, score extremes, zero variance, ties, multilocation keys, sensitivity and PNG export.
