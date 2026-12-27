# Orrery research kit

Open paper.html in a browser. It contains the study draft, tables, chart and references. Use Print to save a PDF if needed. This is exploratory work. Validate the results and review the literature before submitting any manuscript.

## Reproduce in a fresh directory

The recorded run used Python 3.12.16 and NumPy 2.3.5. Copy experiment.py and verify.py to a new folder. In a VS Code terminal there, run

    python -m pip install numpy==2.3.5
    python experiment.py
    python verify.py

The first run downloads the pinned NASA archive. The program stops if its SHA-256 fingerprint differs. To use a local copy, run

    python experiment.py 3PC_ProfileData_20250718.tgz

Use a new directory because running these scripts regenerates the output files. To check the bundled numbers offline, run python verify.py alongside the included JSON and CSV files. No API key is needed.

## Files

- experiment.py reads the fitted gamma-ray intensity from NASA, computes all allocations and measures 64 offsets per profile.
- verify.py uses NumPy periodic interpolation to check every peak-loss row from rounded profiles and performs a denser sweep for J0908-4913.
- profiles.json has 236 min-max normalized Fermi LAT profile fits rounded to seven decimals. Treat the entries as uniformly spaced phase bin centers. These are fitted intensities, not photon arrival events.
- results.csv has 236 × 4 × 4 rows. Each row lists pulsar ID, source bin count, normalized width fraction at 80%, target mean frames, allocation rule, actual frames, mean peak loss, miss rate, mean intensity error and stress-test peak loss. A value of 0.05 is 5%. The miss threshold is peak loss greater than 0.2.
- summary.json has mean loss, miss rate, mean error and stress loss in that order for each method. The frame arrays use sorted pulsar names from profiles.json. Effect fields use fractions. Multiply differences by 100 to get percentage points.
- offset-check.csv contains the verification sweep, 8,192 midpoint offsets at each of 13 frame counts.
- paper.html contains the draft, reference links and study limitations.

The display labels Equal frames, By width, Check cuts and Check both correspond to uniform, adaptive, guarded and checked respectively. For every budget the total count is identical. The test concerns sampled maxima of fitted curves. It does not establish a new property of a star or a perceptual benefit.

## Source

NASA Fermi Science Support Center, Third Fermi LAT Gamma-ray Pulsar Catalog
https://fermi.gsfc.nasa.gov/ssc/data/access/lat/3rd_PSR_catalog/

D. A. Smith et al. 2023, ApJ 958, 191
https://doi.org/10.3847/1538-4357/acee67

