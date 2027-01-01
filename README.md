
# DSSAT Seasonal Analysis and Decision Support

**Version 2.0 | Research Software | Under Development**

Developed by Dereje Ademe Birhan, Ph.D.

## Overview

DSSAT Seasonal Analysis and Decision Support is an interactive post-simulation research tool designed to facilitate statistical analysis, visualization, and agricultural management decisions directly from DSSAT seasonal simulation outputs.

The application integrates statistical analysis and multi-criteria decision analysis (MCDA), allowing researchers to evaluate crop productivity, environmental performance, seasonal variability, and management trade-offs without modifying the underlying code.

## Native DSSAT variable dictionary

The application integrates the native DSSAT DATA.CDE
variable dictionary to provide:

- Automatic recognition of DSSAT variable codes.
- Full scientific variable descriptions and measurement units.
- Searchable and dynamic response variable selection.
- Descriptive variable labels in statistical tables and figures.
- Support for user-supplied DATA.CDE files.
- Compatibility with different crop models and DSSAT versions
  through version-specific dictionaries.
- Preservation of original DSSAT variable codes and numerical values.

The default reference contains 217 variable definitions
extracted from the SUMMARY section of DSSAT v4.8 DATA.CDE.

## Online application

[**Open DSSAT Seasonal Analysis and Decision Support**](https://derejebirhan.github.io/dssat-seasonal-analysis-decision-support/)

The web application operates directly in the browser without requiring Python, R, software installation, or a ChatGPT subscription. Simulation data are processed locally within the browser rather than uploaded to a server by the application.

## User documentation

- [Illustrated User Guide](docs/USER_GUIDE.md)
- [Download PDF User Manual](docs/DSSAT_Complete_User_Guide.pdf)
- [MCDA Conceptual Framework](docs/MCDA_Framework.png)

## Key features

### 1. Dynamic DSSAT data processing

- Direct import of compatible DSSAT seasonal output (.OSU) files.
- Automatic identification of experiments and treatment IDs.
- Extraction of treatment descriptions from the TNAM column.
- Dynamic identification of eligible numerical response variables.
- Flexible treatment selection.
- Matching of comparable environmental seasons.
- Preservation of original treatment identifiers.

### 2. Statistical analysis

- User-defined response variable selection.
- Descriptive statistics.
- One-way analysis of variance (ANOVA).
- Matched-season block ANOVA.
- User-selectable post-hoc comparisons:
  - Tukey's HSD.
  - Dunnett's test.
  - Holm-adjusted pairwise comparisons.
  - Bonferroni-adjusted pairwise comparisons.
  - Fisher's LSD.
- Statistical grouping letters for supported comparisons.
- User-defined significance level.

The matched-season block ANOVA is intended for comparisons in which the same management treatments are simulated across common environmental seasons.

### 3. Scientific visualization

- User-selectable response variables and graph types.
- Mean and error bar plots.
- Boxplots.
- Violin plots.
- Statistical significance grouping letters.
- Short treatment identifiers with corresponding treatment descriptions.
- Export of supported figures in PNG format.
- Export of statistical results in CSV format.

### 4. Nitrogen management decision support

The multi-criteria decision analysis module evaluates management scenarios by integrating:

- Crop yield maximization.
- Nitrogen leaching minimization.
- Yield stability.
- Nitrogen leaching stability.
- Stakeholder-defined decision weights.
- Management scenario ranking.
- Sensitivity analysis.

The framework supports the identification of conditional best nitrogen management practices (BNMPs) under different production and environmental priorities.

## Application workflow

1. Open the online application.
2. Import a compatible DSSAT seasonal output (.OSU) file or load the synthetic demonstration.
3. Select an experiment.
4. Select management treatments.
5. Choose comparable environment-season matching fields.
6. Select the statistical analysis or nitrogen management decision-support module.
7. Configure analysis settings.
8. Run the analysis.
9. Visualize and export results.

## Scientific methodology

### Statistical analysis

The statistical module allows users to select the response variable, analysis method, post-hoc comparison procedure, significance level, and visualization type.

For matched-season block ANOVA, management treatments are compared across complete common environmental seasons using an additive treatment and block model.

One-way ANOVA assumes independent observations and should be selected only when appropriate for the simulation structure.

Statistical grouping letters summarize supported pairwise comparisons. Treatments sharing a letter are not significantly different under the selected comparison procedure and significance level.

Users are responsible for evaluating model assumptions, environmental comparability, and the appropriateness of statistical inference from simulated observations.

### Multi-criteria decision analysis

The nitrogen management MCDA module requires the following native DSSAT fields:

| Variable | Description |
|---|---|
| RUNNO | Simulation run number |
| TRNO | Treatment number |
| PDAT | Planting date |
| HWAH | Harvested dry matter yield (kg/ha) |
| NLCM | Seasonal nitrogen leached (kg N/ha) |

Optional fields include:

| Variable | Description |
|---|---|
| EXNAME | Experiment name or identifier |
| TNAM | Treatment description |
| NICM | Cumulative simulated inorganic nitrogen applied |
| NI#M | Number of simulated nitrogen applications |

Variable definitions are available in the [DSSAT Guide, Volume 3](https://dssat.net/wp-content/uploads/2011/10/DSSAT-vol3.pdf#page=59).

The decision-support methodology consists of the following steps:

1. Match selected management scenarios across complete common environment-season keys.

2. Calculate mean yield, mean nitrogen leaching, and their sample variances.

3. Estimate stability using inverse variance:

   R = 1 / (variance + epsilon)

   The default epsilon is 1e-6 in the corresponding raw variance units.

4. Apply min-max normalization to mean yield and the two stability criteria. Reverse-normalize mean nitrogen leaching because lower values are preferred. Constant criteria receive a neutral score of 0.5.

5. Calculate the yield performance index:

   YI = A × normalized mean yield + (1 − A) × normalized yield stability

6. Calculate the environmental performance index:

   EI = X × reverse-normalized mean nitrogen leaching + (1 − X) × normalized leaching stability

7. Calculate the overall BNMP score:

   BNMP = C × YI + (1 − C) × EI

8. Rank management scenarios in descending order of overall decision score.

9. Evaluate ranking sensitivity to changes in the relative importance of crop productivity and environmental performance.

The weights A, X, and C range from zero to one and are adjustable by the user.

## Repository organization

| File or directory | Description |
|---|---|
| docs/ | GitHub Pages browser application |
| docs/index.html | Web application entry point |
| docs/app.js | Application interface and workflow |
| docs/engine.js | DSSAT parsing and MCDA calculation engine |
| docs/statistics.js | Statistical calculation engine |
| docs/stat-ui.js | Statistical analysis interface |
| docs/stat-plots.js | Statistical visualization functions |
| docs/style.css | Application styling |
| docs/stat-tests.mjs | Statistical engine tests |
| docs/statistics-validation.md | Statistical validation documentation |
| examples/ | Synthetic demonstration data and generator |
| src/ | Original Python calculation and plotting modules |
| tests/ | Python validation tests |
| 01_DSSAT_Nitrogen_Management_MCDA.ipynb | Original MCDA research notebook |
| app.py | Original Streamlit MCDA application |
| requirements.txt | Python dependencies |
| VALIDATION.md | Original MCDA validation documentation |
| test.mjs | Browser MCDA engine tests |

## Local browser application

From the repository root, run:

```bash
python -m http.server 8000 --directory docs
```

Open the following address in a browser:

http://localhost:8000

## Python research implementation

The original Python implementation is retained for reproducibility, methodological evaluation, and further research development.

Install the required Python dependencies:

```bash
python -m pip install -r requirements.txt
```

Open the following notebook in JupyterLab or Jupyter Notebook:

```text
01_DSSAT_Nitrogen_Management_MCDA.ipynb
```

Alternatively, launch the original Streamlit MCDA interface:

```bash
python -m streamlit run app.py
```

The browser application contains the expanded Version 2.0 statistical functionality. The original Python notebook and Streamlit interface are retained primarily for the MCDA workflow.

## Validation and testing

The application is being evaluated using synthetic datasets and native DSSAT seasonal simulation outputs.

The original MCDA tests evaluate:

- Fixed-width data parsing.
- Nonconsecutive treatment identifiers.
- Environmental-season matching.
- Duplicate observations.
- Missing values.
- Normalization.
- Zero variance.
- Decision score extremes.
- Treatment ranking.
- Sensitivity analysis.
- Figure export.

Run the Python tests:

```bash
python -m unittest discover -s tests -v
```

Run the browser MCDA tests:

```bash
node test.mjs
```

Run the browser statistical engine tests:

```bash
node docs/stat-tests.mjs
```

Refer to VALIDATION.md and docs/statistics-validation.md for additional validation details.

## Limitations

- Compatibility across all DSSAT crop models, versions, and seasonal output structures has not yet been established.
- The statistical analysis must reflect the structure and dependence of the simulated observations.
- Statistical significance among simulated management scenarios does not independently establish field-level significance.
- Complete treatment and environmental-season combinations are required for the matched-season analysis.
- Treatment descriptions are limited to the information available in the original DSSAT output.
- Inverse variance represents a stability metric rather than a probability of reliability.
- MCDA rankings depend on the selected treatments, normalization ranges, matching criteria, and decision weights.
- Sensitivity analysis evaluates decision weight sensitivity rather than probabilistic model uncertainty.
- Decision-support outputs should not be interpreted as field-validated fertilizer prescriptions without further evaluation.
- The application remains a research software prototype under development.

## Intended applications

- Crop modeling research.
- DSSAT post-simulation analysis.
- Agronomic management scenario evaluation.
- Sustainable nutrient management.
- Environmental impact assessment.
- Agricultural decision support.
- Research and academic training.

## Version history

### Version 2.0

December 2026

- Integrated statistical analysis and visualization.
- Added dynamic response variable selection.
- Introduced selectable ANOVA and post-hoc comparison procedures.
- Added statistical grouping letters.
- Added multiple scientific visualization options.
- Improved treatment description extraction and display.
- Expanded the browser application beyond nitrogen management optimization.

### Version 1.0

December 2026

- Introduced DSSAT seasonal output processing.
- Implemented nitrogen management MCDA.
- Added treatment ranking and decision weight sensitivity analysis.
- Developed Python, Streamlit, and browser-based implementations.

## Developer and maintainer

**Dereje Ademe Birhan, Ph.D.**

Postdoctoral Associate

University of Florida

Institute of Food and Agricultural Sciences (UF/IFAS)

Everglades Research and Education Center (EREC)

[GitHub Profile](https://github.com/DerejeBirhan)

## License

A formal software license has not yet been assigned. Licensing will be determined following review of software ownership and applicable institutional requirements.

## Disclaimer

This research software is an independently developed DSSAT post-simulation analysis tool. It is not an official component of the DSSAT software distribution.
