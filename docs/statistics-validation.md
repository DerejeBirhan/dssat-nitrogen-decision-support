# Statistical analysis research prototype

This browser-local module is an extension to the existing MCDA application. A single imported seasonal output provides both modules, and the browser performs the computations without transmitting the supplied file.

## Method

Numerical response candidates are recognized from the selected source records. Identifier and date columns are excluded by default. Choose scientifically meaningful responses, confirm column definitions and units against the DSSAT output documentation, and select a single comparable experiment. Missing values are blank, asterisks or -99. Matching uses Year plus chosen environmental keys; duplicate treatment/block records are rejected. Each response uses its own common complete blocks unless the common-sample option is selected.

The default is balanced additive environment-season fixed-block ANOVA: treatment + block. Residual degrees of freedom are (treatments-1)*(blocks-1). The alternative independent one-way model uses the same balanced complete data, and requires the user to acknowledge independence. No model of repeated-year autocorrelation, factorial interaction or random effects is provided. With a single observation per treatment/block, the residual includes unmodeled treatment-by-block interaction. Inference applies to simulations conditionally, not field-validated effects.

Post-hoc tests use pooled-error contrasts: Tukey studentized range, Holm, Bonferroni, Dunnett common-control multivariate t, and Fisher LSD protected by the omnibus F-test. Tukey and Dunnett probabilities use deterministic numerical quadrature. Only Tukey confidence intervals are simultaneous; other displayed intervals are pointwise. Adjustments apply within a response, not across responses. Compact letters represent non-rejection, not equivalence. Dunnett has no all-pair letters. Zero residual variance produces descriptive outputs only.

Plots: mean ± sample SD (not confidence intervals), boxplot, violin, individual matched-season dots, seasonal trends, visual residual diagnostics. Shapiro–Wilk is available in the Python notebook, not this browser prototype. PNG saves use three times the selected canvas dimensions; no physical DPI metadata is asserted.

## Validation before this update

- Existing synthetic MCDA regression: default top treatment T41, score 0.764.
- Synthetic balanced block and independent one-way ANOVA F tests compared with the Python least-squares/SciPy implementation.
- Adjusted p-values and Tukey confidence intervals compared with the Python notebook engine, on both synthetic yield and leaching responses: maximum Tukey adjusted p-value discrepancy 2.3e-14; maximum Dunnett discrepancy approximately 1.3e-6. Across a 60-point Tukey parameter grid (2–12 groups, 2–1000 residual DF), maximum absolute probability discrepancy approximately 2.4e-10 versus SciPy.
- Reproduced omnibus F-tail probability and one Tukey p-value from the user's reported actual CWAM analysis; this is not independent verification of the unprovided raw records.
- Dynamic response recognition, per-response/common matching, duplicate detection, and non-estimable models tested.
- JavaScript syntax and markup ID checks and mock DOM event/canvas/download integration passed. A real browser rendering and downloads still require testing (no executable available in development environment).
- Browser limits are explicit: up to 20 responses per analysis, bounded canvas memory, 40 treatments for all-pairs inference and 20 control comparisons for Dunnett. MCDA calculation limits are unchanged.

## Run numerical regression tests

From project root: `node docs/stat-tests.mjs`. This test uses only the included synthetic example and the reported CWAM summary check; it does not import actual study data.
