# Gaugeback · Public measurement studies

Snapshot checked 13 December 2026. The NIST/SEMATECH e-Handbook publishes these three datasets. Each CSV retains the numeric fields and row order from its source. Headers were normalized and trailing decimal points on integer IDs were removed. We cross-checked every data row with the corresponding handbook table. Analysis files add the original file name, the one-based data row, and Gaugeback calculations. The raw CSV files do not fit the shop-import template. Open Public data in Gaugeback to explore them directly.

These studies do not contain customer approval, documented Gaugeback use, industrial pilot outcomes or evidence of savings. NIST has not evaluated or endorsed this application.

## Optical calibration · 18 controls

- [LINEWID.DAT](https://www.itl.nist.gov/div898/handbook/datasets/LINEWID.DAT)
- [Reference table and published finding](https://www.itl.nist.gov/div898/handbook/mpc/section3/mpc371.htm)
- [Control limits](https://www.itl.nist.gov/div898/handbook/mpc/section3/mpc37.htm) and [R implementation](https://www.itl.nist.gov/div898/handbook/mpc/section3/mpc371.r)

Three reference positions (L lower, M middle and U upper) were measured on each of six days. Widths are in micrometres. Following the published R code, use (measured − 0.2357) / 0.9870 − reference. This sign convention is the reverse of the general definition on the control-limits page. The absolute comparison is the same. The two-sided bound uses 0.06203 × 2.497575 / 0.9870, approximately 0.156965 µm. Calculations precede display rounding.

The check reproduces three excursions on day 4, records 10–12, with no other excursions. This tests a published example with known settings. It cannot identify a cause or link this optical study to any of the pins below.

## Steel-pin diameters · 180 observations

- [MACHINE.DAT](https://www.itl.nist.gov/div898/handbook/datasets/MACHINE.DAT)
- [Study design, pin specification and table](https://www.itl.nist.gov/div898/handbook/ppc/section5/ppc521.htm)

Machine, study day, morning (1) or afternoon (2), sample number and diameter are published. The source describes a micrometer but gives no individual tool ID. Pin limits of 0.125 ± 0.003 inches are 3.0988–3.2512 mm. Each tenth of a thousandth of an inch is 2,540 nm. Use inclusive limits. Twenty observations fall outside the specification before any change. The other 160 enter the numerical exercise without implying acceptance or shipment.

The bundled analysis is a hypothetical constant +25 µm reading error with zero extra margin. Subtract 0.025 mm from every originally in-range reading. This brings 27 below the lower limit and leaves 133 inside. The 20 other rows retain their original values and a blank simulated diameter. There is no documented calibration incident in this file. Machine is a production machine, never an inferred gauge. In the app, a zero offset is the starting point and the slider changes only the simulation. Positive errors mean high readings.

## Wafer probes · 300 published summaries

- [MPC61.DAT](https://www.itl.nist.gov/div898/handbook/datasets/MPC61.DAT)
- [Study design and table](https://www.itl.nist.gov/div898/handbook/mpc/section6/mpc6311.htm)

Each summary reports the average and standard deviation of six resistivity measurements in Ω·cm. The source includes run, wafer, probe, month, day, operator and temperature. The temperature column is kept as published. No year has been assigned. Probe 2362 has 60 rows across two runs. No probe is labelled faulty.

There are 252 distinct combinations of run, wafer, probe, month and day. Of them, 48 occur twice. Dropping repeat keys would discard 48 summaries. The analysis marks both members in each pair. The file name plus source record number locates one entry in this snapshot. It does not establish a shop reading identifier. Resistivity never enters the dimensional engine.

## Verify the normalized source CSV files

SHA-256 digests use UTF-8, comma separators, a header and a final LF.

| File | SHA-256 |
|---|---|
| LINEWID.csv | 51ff5af23baf1b45c4f13f793e11a233b0264a73c96ea2680480069d587b0038 |
| MACHINE.csv | 76252ab89c9ad9cbfb16e0d9129ff07f4934caa9c73d52f0867e7f8c1f002bdb |
| MPC61.csv | da6e96b88812482da4cacda7b22b4125f9b3bac73ebe139b695260a6fea9060d |

In the Gaugeback source bundle, run `node --test tests/studies.test.js` to verify the snapshots and derived checks. Use `node build.js` with Node and zip installed to regenerate the CSV package.

