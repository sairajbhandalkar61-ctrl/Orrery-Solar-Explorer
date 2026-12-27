# Orrery · full project research
Open report.html for the study. The package mirrors the relevant folders in the website so that the calculations use the same source modules as the application.

## Verification
From the research/atlas directory run node check.mjs with Node.js 22 or newer. The included reference positions suffice for the offline check. The script regenerates statistics.json, comparison.csv, missions.json, trajectories.csv and ../../js/residuals.js. It verifies the interpolation used by the application against the independently calculated residual errors at all 4,800 dates. Each row marked anchor=1 was used to construct corrections. Analyze only rows marked 0 when estimating interpolation quality.

After check.mjs run node weights.mjs. This fits eight strengths on earlier dates, writes blend.json, blend.csv and ../../js/blend.js, and compares the website's weighted position function with direct calculations on the 1,592 later test dates. This analysis was designed after observing the first results. The report explains the chronological split and its limitations.

For a fresh download from JPL run python fetch.py in that directory with Python 3.10+. Its eight raw files are cached. The compressed orbital table uses geometric Sun-centered positions in AU and TDB days. Sources and exact request URLs are included in horizons.json. JPL releases can change.

For the orbit replay evaluation, js/trajectories.js contains all eleven original stored time series. For each track, leave out odd samples, interpolate halfway across the two original intervals, and compare the reconstruction with the omitted sample. The original step in days is in missions.json.

Run python survey.py to rebuild the SDSS slice. Large FITS downloads are needed. The supplied slice.json can be used directly without internet. The three columns in each list are right ascension and declination in degrees, then dimensionless redshift. Credit the Sloan Digital Sky Survey and astroML. The report links to both source catalogs.

For galaxy encounter checks run node encounter.mjs from this same directory. For the pulsar experiment extract ../Orrery-study.zip separately and follow its README. To measure actual browser cadence, open Research → Performance after exploring several views. Save the session CSV before reloading the website.

These are engineering tests. The main report describes the limits of the astronomy models, exploratory findings and a proposed user study.

For the second schedule, run node offset.mjs after weights.mjs. This reads midmonth.json and uses the existing anchors and strengths without any additional fitting. The outputs are offset.json and offset.csv. To fetch this second set from NASA/JPL use python fetch_later.py. The cached data have a separate filename for each planet.
