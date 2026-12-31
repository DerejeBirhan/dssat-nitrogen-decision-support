# Native DSSAT seasonal variable dictionary

The browser statistical module reads definitions from the `*SUMMARY` section of DSSAT's native DATA.CDE. Use the optional dictionary upload next to the simulation file input to select the DATA.CDE from the same DSSAT installation used to produce the seasonal output. The file is parsed locally, without a network request or server upload.

## Files

- variables.js: fixed-column SUMMARY parser, native description and explicit-unit extraction, active-dictionary state, and display-label helpers.
- reference.js: the SUMMARY section from the supplied DSSAT v4.8 DATA.CDE (2026-05-12), containing 217 native codes. The remaining CDE sections are not included because they describe other output contexts.

The source format is documented in DSSAT's public source repository: https://github.com/DSSAT/dssat-csm-os/blob/develop/Data/DATA.CDE

## Lookup rules

The uploaded dictionary replaces the bundled reference for the current browser session. Exact codes take precedence over unambiguous synonyms. Conflicting definitions, unknown variables, and ambiguous units are not guessed or silently supplemented from a different version. Invalid dictionary uploads leave the previous dictionary active. Reset restores the bundled reference.

Some definitions include units inside parentheses, some supply explicit trailing units, and others provide none or use truncated notation. The parser extracts recognizable explicit units and normalizes familiar notation without converting numeric values. For LAIX and LAIH only, the standard leaf-area ratio convention (m² m⁻²) is shown when the native description identifies leaf area index, and is flagged as a convention rather than a unit explicitly printed in DATA.CDE. Other unspecified units are left blank. The native description is preserved in CSV exports.

DSSAT codes may have crop- or version-specific meanings. Match the dictionary to the simulation and verify interpretations against the crop model. Only the statistical analysis module uses dynamic dictionary descriptions; the existing nitrogen MCDA calculation and criteria remain unchanged.

## Output metadata

Statistical CSV exports include Response (native .OSU code), Response_name, Response_unit, Dictionary_source, Dictionary_version, Native_description, Native_unit, and Unit_basis. No numerical analysis or original response code is altered. A new dictionary invalidates previous statistical results so they cannot be exported with mismatched metadata.
