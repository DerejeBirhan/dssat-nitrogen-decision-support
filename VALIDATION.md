# Development validation
- All 9 unittest cases passed using the explicitly synthetic fixture.
- All notebook code cells executed sequentially, including PNG and CSV exports.
- Streamlit 1.69.0 AppTest: initial demonstration opened without errors; default weighting ranked T41 first (0.764), pure mean-yield weighting ranked T73 first (1.000); selecting three treatments updated the GUI's scenario count to 3 without errors.
- Test results apply to the synthetic fixed-width test fixture only. A real DSSAT file was not supplied; actual .OSU format compatibility and scientific agreement with the previous R implementation remain to be checked before public deployment.

## Browser implementation
- Browser engine passed synthetic tests, including the default score (T41, 0.764275), pure mean-yield ranking (T73), duplicate records, malformed inputs and all-constant criteria.
- The synthetic example ran successfully in the browser. Actual DSSAT file compatibility in the web version has not yet been independently verified.
