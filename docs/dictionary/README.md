
# DSSAT Variable Dictionary

This directory contains the native DSSAT variable dictionary and parsing functions for seasonal simulation analysis.

## Files

- `variables.js`: Dynamic parser for native DSSAT DATA.CDE files.
- `reference.js`: Default reference containing 217 variable definitions extracted from the SUMMARY section of DSSAT v4.8 DATA.CDE, dated May 12, 2026.

## Functionality

- Dynamic matching of native DSSAT variable codes.
- Extraction of scientific descriptions and units.
- Support for user-supplied DATA.CDE files.
- Descriptive variable labels in statistical tables and figures.
- Preservation of original variable codes and numerical values.
- Documentation of dictionary source and version in exported results.

Variable descriptions and units should be verified against the corresponding DSSAT version and crop model.
