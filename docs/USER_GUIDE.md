# DSSAT Seasonal Analysis and Decision Support: User Guide

**Version 2.0 | Research software | Under development**  
Developed by Dereje Ademe Birhan, Ph.D.  
Documentation date: December 31, 2026

[Open the application](https://derejebirhan.github.io/dssat-seasonal-analysis-decision-support/) · [Source repository](https://github.com/DerejeBirhan/dssat-seasonal-analysis-decision-support)

## 1. Purpose

The application provides browser-based statistical analysis, visualization and nitrogen management multi-criteria decision analysis (MCDA) of DSSAT seasonal simulation outputs. It compares existing simulated management scenarios, rather than running DSSAT, calibrating crop models or generating new fertilizer treatments.

Two modules share the same imported dataset, experiment, treatment selection and environment-matching settings:

| Module | Main purpose |
|---|---|
| Statistical analysis & visualization | Compare selected numerical responses across treatments using descriptive statistics, ANOVA, post-hoc comparisons and graphs. |
| Nitrogen management (MCDA) | Rank selected scenarios by crop yield, nitrogen leaching and stability under user-defined priorities. |

No Python, R, DSSAT installation or ChatGPT subscription is needed to use the hosted interface. A modern browser with JavaScript enabled is required. DSSAT or previously generated seasonal outputs are needed for real analyses. Imported simulation and dictionary files are processed locally in the browser; the application does not upload them to a server. Internet access is normally needed to load the hosted application and its synthetic example.

## 2. Quick start

1. Open the application using the link above.
2. Under **Simulation input**, click **Browse files** and select a compatible DSSAT seasonal output (.OSU), or click **Try synthetic example** to practice.
3. Select the desired **Experiment** and check the treatments to compare.
4. Review **Environment matching**. Use matching identifiers that represent comparable simulated seasons.
5. Optionally choose the DATA.CDE file from the DSSAT installation that produced the simulation.
6. Select **Statistical analysis & visualization** or **Nitrogen management (MCDA)**.
7. Set the analysis options and run the analysis.
8. Review the matching audit, results, and scientific limitations before exporting tables and figures.

The included demonstration is synthetic. Its outputs are not a real DSSAT simulation or a field recommendation.

## 3. Prepare and import simulation outputs

### 3.1 Input files

Use a native fixed-width DSSAT seasonal summary (.OSU). A compatible seasonal summary .OUT file can also be accepted. Daily time-series outputs, arbitrary CSV files and experimental input files are not supported as substitutes.

The fixed-width header and column alignment must be preserved. Do not reformat the output by splitting on spaces: treatment names and other fields may contain spaces.

| Native field | Purpose |
|---|---|
| RUNNO | Simulation run identifier. |
| TRNO | Numeric treatment identifier. |
| PDAT | Planting date used to derive Year. |
| EXNAME | Experiment identifier, when available; otherwise the section title is used. |
| TNAM | Full treatment name, when provided. |
| WSTA, SOIL_ID, CR, MODEL | Candidate environmental and crop/model identifiers. |
| HWAH | Harvested dry matter yield (kg/ha); needed for MCDA. |
| NLCM | Seasonal nitrogen leaching (kg N/ha); needed for MCDA. |
| NICM | Optional cumulative simulated inorganic nitrogen application (kg N/ha). |

RUNNO, TRNO and PDAT are required for file parsing. Other eligible numeric columns can be selected for statistical analysis even if MCDA-specific response fields are absent. Not every numeric field is an appropriate statistical response. Verify definitions, missing values and units against the source files.

### 3.2 Experiment and treatment selection

After the file is read, the application displays its name and record count. Select one experiment. Use the treatment checkboxes, or **Select all**, to define the comparison set.

Treatment identifiers and descriptions come from TRNO and TNAM. For example, T1 may be shown with RAINFED LOW NITROGEN in the list, whereas a graph may display only T1. Names differ between experiments. The application does not infer treatment details, fertilizer rates, dates or irrigation schedules from names. Review the original DSSAT input files for those details.

### 3.3 Environment matching

Open **Environment matching** in the sidebar. Year, derived from PDAT, is required. Additional available environmental identifiers can be selected, such as WSTA, SOIL_ID, CR and MODEL. Some additional fields are offered when present in the file; use them only if they correctly identify comparable observations across treatments.

The application retains complete keys shared by every selected treatment. At least two treatments and two complete common keys are required. Duplicate treatment/key records are not averaged automatically. Missing responses (blank, asterisks or the -99 sentinel) are excluded from matching. The MCDA module requires both yield and leaching for each retained row.

**Example:** Six treatments simulated across the same 30 seasons form 30 matched blocks and 180 records if no data are excluded. Check this against the expected number of runs.

Avoid using shared years alone when pooling different sites, crop rotations or replications. RUNNO is not a common environmental identifier. Choose comparable treatments and ensure that the selected keys represent the intended study design. A matched block need not be equivalent to a calendar year when several environments are included.

## 4. Native DSSAT variable dictionary

The default dictionary contains 217 codes from the SUMMARY section of the supplied DSSAT v4.8 DATA.CDE, dated May 12, 2026. The variable picker searches the actual eligible numeric fields present in the selected records, not all 217 dictionary entries.

- Under **DSSAT variable dictionary (optional)**, choose the DATA.CDE from the same DSSAT installation that generated the seasonal file, if available.
- Review the dictionary status for the source, version, definition count and any conflicts or skipped rows.
- The custom dictionary replaces the bundled reference for the browser session. Click **Use bundled reference** to restore the bundled definitions.
- A failed dictionary import retains the previous dictionary. Re-run statistical analysis after changing dictionaries.

Recognized variables receive long descriptions and known units in the picker, tables and figures. Unknown or ambiguous definitions fall back to the original code; units are not guessed. Leaf area index uses the standard ratio convention (m² m⁻²) for LAIX and LAIH when identified as such and the native unit is not explicit; this convention is flagged. Dictionary labels do not convert numeric values.

Verify the dictionary against the DSSAT version, crop model and output context. The bundled dictionary is a convenience, not proof that every crop or version has identical definitions. The MCDA criteria retain their own fixed yield and leaching definitions.

## 5. Statistical analysis and visualization

### 5.1 Select response variables

1. Click **Statistical analysis & visualization**.
2. Click **Choose response variables…**.
3. Search by DSSAT code or description, for example HWAH, LAIX, NLCM or nitrogen.
4. Check the desired responses. **Select visible** selects matching search results if the total remains within the limit; **Clear all** clears the draft selection.
5. Click **Apply selection** to confirm.

Up to 20 responses can be selected in a run. The picker reports the number of available numeric records; the final sample may be smaller after matching. Select **Use identical complete blocks across selected responses** to compare responses using the same complete sample. Otherwise, matching is performed separately for each response.

### 5.2 Select an ANOVA model

| Model | Appropriate use |
|---|---|
| Additive environment-season block ANOVA (default) | Treatments simulated in the same independent, comparable environmental blocks; accounts for additive block effects. |
| One-way ANOVA (independent, balanced) | Observations are genuinely independent and the matched balanced dataset is appropriate. Requires the independence confirmation checkbox. |

For shared weather years, the block model is generally the more appropriate starting point. The one-way model still uses complete, balanced matched data, not an unbalanced sample.

These models assume independent residuals (or independent blocks in the block model), appropriate error distributions and constant variance. The additive block model does not separately estimate treatment-by-block interaction when there is a single observation per cell. Serial dependence between years is not modeled. Factorial ANOVA, mixed-effects models, repeated-measures models, split-plot designs and unbalanced ANOVA are not provided.

### 5.3 Select a post-hoc test

| Available method | Intended comparison |
|---|---|
| Tukey HSD | All pairs of treatment means, controlling family-wise error. |
| Holm-adjusted t comparisons | All pairs, step-down adjustment of pooled-error t-test p-values. |
| Bonferroni-adjusted t comparisons | All pairs, conservative multiplicity adjustment. |
| Dunnett (vs control) | Compare each non-control treatment with a prespecified control; select **Control treatment**. |
| Protected Fisher LSD | Unadjusted pairwise tests gated by a significant omnibus treatment F-test; limited multiplicity protection. |
| None (ANOVA only) | No pairwise inference. |

Choose a significance level (α = 0.05, 0.01 or 0.10). Prefer a test and α chosen before examining the results. Multiplicity adjustments are within each response, not across multiple response variables. Tukey and Dunnett probabilities use numerical approximations. Only Tukey intervals are simultaneous; the other shown pairwise confidence intervals are pointwise and unadjusted.

### 5.4 Select graphs

| Graph type | Interpretation |
|---|---|
| Bar (mean ± sample SD) | Treatment mean with standard deviation across retained seasons; SD describes variability, not confidence in the mean. |
| Boxplot | Median, quartiles, 1.5-IQR whisker rule and points beyond the whiskers. |
| Violin (distribution) | Smoothed distribution, mean marker and observed range. |
| Dot plot (simulated seasons) | Individual retained seasonal values and treatment mean. |
| Seasonal trends | Treatment values by year when Year is the only key, or by ordered matched block otherwise. |
| Model diagnostics (visual) | Residual versus fitted plot, normal Q–Q plot and residuals by ordered block. |

Enable **Display significance letters** for applicable treatment comparison plots. Select the minimum plot width (400–1800 px) and height (240–1000 px). The actual width can expand for numerous treatments.

Click **Run statistical analysis**. Change options and re-run to refresh results. The current bar chart supports sample SD only. Selectable SE and confidence interval error bars, rounded axis intervals and refined zero-baseline formatting are proposed enhancements, not current controls.

### 5.5 Interpret statistical output

Each response has its own results section:

- **Matching audit:** retained blocks and records, and missing-response count. Check for exclusions and whether results for different responses use different samples.
- **Descriptive statistics:** treatment ID, description, N, mean, sample variance, sample SD, CV (%) and applicable grouping letters. CV is reported only for positive means.
- **ANOVA:** source, degrees of freedom (DF), sum of squares (SS), mean square (MS), F statistic and p-value. A treatment p-value below α indicates evidence against equality of all treatment means under the selected model.
- **Post-hoc comparisons:** expand the section to view treatment pairs, signed mean differences, standard errors, raw and adjusted p-values, confidence intervals and rejection decisions.

Shared grouping letters indicate that the corresponding comparison was not rejected; they do not establish equality or practical equivalence. Treatments without a shared letter differ significantly under the specified comparison procedure. Dunnett comparisons do not generate all-pair grouping letters. If residual variance is numerically zero, inference is not estimable and descriptive outputs are retained.

Inspect diagnostic plots for departures from model assumptions, including variance patterns and potential serial dependence. Plots are exploratory checks; the browser does not compute a formal Shapiro–Wilk test. Do not use a non-significant test or an apparently straight Q–Q plot as proof that assumptions hold.

### 5.6 Example from a maize seasonal analysis

The screenshot below illustrates the current browser output from a user-tested six-treatment maize seasonal simulation. The native dictionary supplies the variable description and units; treatment codes remain concise and letters are displayed above the error bars. For this example, T4 is in group a, T6 in b, T3 and T5 in c, and T1 and T2 in d. This is an illustration of the interface, not independent validation of the raw data or a fertilizer recommendation.

![Browser result: harvested dry matter yield in kg/ha, mean ± sample SD and post-hoc grouping letters for T1–T6](user-guide-yield.webp)

## 6. Nitrogen management decision analysis (MCDA)

Switch to **Nitrogen management (MCDA)**. Select at least two comparable treatments with complete HWAH and NLCM observations in shared environments. Under **Decision weights**, adjust the three sliders.

| Weight pair | Default | Purpose |
|---|---|---|
| Mean yield / Yield reliability | 70% / 30% | Balance production level and yield stability. |
| Low mean leaching / Leaching reliability | 70% / 30% | Favor lower nitrogen loss and its stability. |
| Yield / Environment | 50% / 50% | Balance production and environmental objectives. |

Each pair adds to 100%. Click **Run analysis**; the weights update the ranking. Use **Reset weights** to return to the defaults.

### 6.1 Calculation framework

1. Calculate mean yield, mean N leaching and their sample variances on the common complete matched data.
2. Calculate stability as inverse variance: 1 / (sample variance + 0.000001).
3. Min–max normalize mean yield and both stability measures across selected treatments. Reverse-normalize mean N leaching so lower loss receives a higher score. A constant criterion receives 0.5 for all treatments.
4. Calculate the yield and leaching indices using their respective weights.
5. Combine the indices using the overall yield/environment weight pair. Rank scenarios from highest to lowest score.

Stability here is an inverse-variance proxy, not a probability of reliable performance. Near-zero variance can strongly influence normalized stability. Scores depend on the selected treatment set, matching keys and weights; they are not absolute performance measures transferable between analyses.

### 6.2 Read the results

- **Highest-ranked scenario** and **Decision score** summarize the leading treatment(s) for the current settings.
- **Matched seasons** indicates the number of common environment-season keys.
- **Yield performance** and **Leaching performance** show weighted indices from 0 to 1. A higher leaching performance index is desirable; it is not a larger amount of N loss.
- **Overall decision score** shows the ranked composite scores; ties share rank.
- **Weight sensitivity** varies the overall yield priority from 0 to 100% at 5-percentage-point increments while holding the other two weight pairs fixed. Examine whether the preferred scenario changes.
- **Treatment statistics and rankings** shows the underlying means, variances, available nitrogen rates and composite indices.

A high agricultural yield does not necessarily produce the highest overall decision score. Record the rationale for selected weights and explore sensitivity. Rankings identify preferred options among simulated scenarios; they do not generate a new fertilizer schedule, establish causality or constitute field-validated fertilizer prescriptions.

## 7. Export and reproduce results

| Action | Saved output |
|---|---|
| Statistical **Export tables CSV** | DSSAT_statistical_results.csv, including audit, descriptive, ANOVA and post-hoc rows where available. |
| Statistical **Save PNG** | Individual figure (filename includes the response code and graph type). |
| MCDA **Export results CSV** | DSSAT_MCDA_results.csv, including rankings, statistics, weights and matching settings. |
| MCDA **Save PNG** | DSSAT_overall_score.png, the overall ranking figure. |

Statistical CSV files preserve original response codes, native dictionary descriptions, units and dictionary source/version information. Statistical PNGs are rendered at three times the displayed canvas dimensions (pixel dimensions, not a specified print DPI). A result table can contain different row types; filter by the Table and Response columns in spreadsheet software.

For reproducibility, archive the original .OSU, the corresponding DATA.CDE, DSSAT version and crop model, selected experiment/treatments and matching keys, analysis options, exported tables and figures, and the application commit or release. Record any analytical decisions separately. The app does not create a persistent analysis project, so retain these files before closing or reloading the browser.

## 8. Troubleshooting

| Problem | What to check |
|---|---|
| File not visible in the picker | Choose the actual seasonal output folder and check the file extension (.OSU or compatible .OUT). |
| No compatible records | Verify native fixed-width summary formatting and RUNNO, TRNO, PDAT fields. |
| MCDA will not run | Confirm HWAH and NLCM are present and valid; use the statistical tab for other eligible variables. |
| Duplicate or missing environment keys | Examine repeated rows and choose valid shared environment/replication identifiers or a compatible subset of source data. Do not add arbitrary keys simply to suppress the error. |
| Too few complete blocks | Check missing responses, comparability of keys and treatment scope; at least two shared complete keys are required. |
| Variable is absent | Check selected treatments and original header; identifier/date columns, nonnumeric or entirely missing fields are excluded. |
| Variable name or unit is missing | Load the matching native DATA.CDE and review the model-specific documentation. |
| One-way ANOVA will not run | Confirm independent observations only if scientifically justified; otherwise choose the block model or analyze outside the app. |
| Significance letters absent | Enable the display option, select an all-pair post-hoc procedure and re-run. Dunnett, ANOVA only, non-estimable analyses and certain complex groupings do not provide letters. |
| Analysis is too large | Reduce selected responses, treatments, graph types or plot dimensions. Browser limits include 20 responses, 100 treatments for statistical visualization, 40 treatments for all-pair comparisons and 20 control comparisons for Dunnett. |
| Website seems outdated | Refresh the page after deployment (Ctrl+F5 on Windows) and reload the inputs. |
| Download not visible | Check the browser Downloads folder and download permissions. |

## 9. Validation status and responsible use

This is a research software prototype. Synthetic regression checks and selected numerical comparisons with Python/SciPy have been completed; the web interface has also been user-tested with actual maize seasonal output. Neither these tests nor the illustrative figure establish general scientific validity. Broader independent numerical validation and testing with actual outputs from additional crops and DSSAT versions remain necessary.

Simulated seasons are not necessarily independent field replications. Inference is conditional on simulated scenarios and model assumptions; use independent field observations and appropriate experimental or longitudinal models when drawing real-world conclusions.

For more detail, see [statistical methods and validation](statistics-validation.md), [dictionary documentation](dictionary/README.md), and the [repository README](../README.md). The project is under development; report reproducible problems via [GitHub Issues](https://github.com/DerejeBirhan/dssat-seasonal-analysis-decision-support/issues) using only data authorized for public sharing. Include the DSSAT version, response code, matching design, application commit and error message where possible.
