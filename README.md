# Gaugeback

A micrometer comes back from calibration reading 25 µm high. Which earlier measurements need a second look? Which records still need someone to find the original inspection sheet?

Gaugeback helps a quality engineer answer both questions. It runs a selected error scenario over an inspection log, keeps missing gauge IDs in a separate queue and compares the result against an archived review by reading ID. Your inspection files are processed on your device. The [hosted demo](https://gaugeback.vercel.app) also offers an optional server check for built-in examples.

See the [backend and workstation guide](BACKEND.md) for the private inbox, API, storage limits and recovery instructions. With Node.js 24 installed, run `npm run workstation` from the extracted repository to keep encrypted case revisions on this computer.

## Practice with moulded caps

Watch the [captioned 90-second demo](https://gaugeback.vercel.app/demo.html) or [open the case directly](https://gaugeback.vercel.app/workspace.html?open=closures). See [the field guide](FIELDWORK.md) for the worked example, interview prompts and supervised replay protocol.

For the current offline build, [check the version and SHA-256](https://gaugeback.vercel.app/release.html). The current workspace opens Moulded caps by default. The checked-in dist folder is a legacy snapshot. With Node 24, run `npm ci --ignore-scripts`, then `npm run build` for the current public-demo folder or `npm run workstation` for loopback-only access. Run `npm test` for verification. The deployment compiles both workspaces from source. The legacy static package can be rebuilt with `node build.js` and zip.

The importer accepts a visible, values-only Excel .xlsx worksheet with headings in the first row, up to 8 MB compressed and 24 MB of supported XML. Store all identifiers as text. Use plain measurements and ISO or Excel calendar dates. In the standard review, choose mm or inches for all three dimensions. Standard exports use mm. For multiple characteristics, mixed units and per-reading error bounds, choose **Import file → Review several characteristics or units**. Use the profile CSV headings exactly, with ISO dates, a unique ID per reading, mm or in per row and three signed scenario fields in µm (margin must be nonnegative). Every row is included in that separate evaluation. Export the profile results before closing the dialog. Remove formulas, hidden rows, merges and external links. Compare the preview with your source. The independent archive still uses CSV.

The certificate helper can read short text PDFs on the hosted example or the installed local workstation. The disconnected HTML supports pasting printed text. Use one line each for `Gauge ID: MC-07` and `As-found error: +0.025 mm`. The helper requires an exact gauge match and a signed value, plus human review before applying the error. No OCR, table interpretation, authentication or automatic selection of a date window. Use synthetic examples online and keep all shop records offline.

## Company collaboration

Read the [team setup and recovery guide](TEAMS.md) for factory permissions, sharing approved counts, automated backups and signed audit exports. Members can [sign in here](https://gaugeback.vercel.app/teams.html).

## Try it without installing anything

1. [Open the practice case](https://gaugeback.vercel.app/workspace.html?open=closures) with the supplied synthetic data. The website is for practice only.
2. Follow the [sample report](https://gaugeback.vercel.app/report.html) and [worked calculation](https://gaugeback.vercel.app/method.html).
3. For a supervised, authorised evaluation of one historical case, keep the offline copy on an approved disconnected computer. Never transfer the source records.

## One check you can reproduce

In the cap example, use MC-07, 2–5 November 2026, a +25 µm reading error, a 2 µm margin and drift from zero. Of the 120 synthetic measurements only 90 are in scope.

| Result | Initially | After simulated link |
| --- | ---: | ---: |
| Flagged for review | 4 | 6 |
| Within limits across this scenario | 80 | 84 |
| Missing a gauge ID | 6 | 0 |
| Outside the selected scope | 30 | 30 |

Confirm the practice register entry for QC-18, then compare with the practice archive. The two sets of six flags differ at C052 and C053. A reviewer must investigate those differences.

## Public measurement studies

| Study | Records | What you can check |
| --- | ---: | --- |
| Optical calibration | 18 | All three reference widths fall outside the control limits on day four. |
| Steel pin diameters | 180 | A hypothetical +25 µm error moves 27 of 160 initially in-range readings below the lower limit. |
| Silicon wafer probes | 300 | Keeping one summary per run, wafer, probe and calendar day would discard 48 summaries. |

See [sources, formulas and limitations](STUDIES.md). These public examples check calculations and record handling. They provide no evidence of customer deployment or time saved.

## Build and test

Use Node.js 24.x and the `zip` command for the full build. Run the following in the repository root. The tests use temporary data and require no production secrets.

```sh
npm ci --ignore-scripts
node build.js
npm run build
npm test
```

To serve the built site locally with Python 3, run `python3 -m http.server 8000 --bind 127.0.0.1 --directory dist` and open [localhost](http://127.0.0.1:8000/).

Edit `src/`, then rebuild to refresh `dist/`. The same [calculation engine](src/engine.js) powers the browser and command-line tool. [Tests](tests/) cover the replay, archived comparison, import checks, dashboard and study results. Inter is bundled under the [SIL Open Font License](src/OFL.txt).

**Keep private files outside the repository.** Use only authorized de-identified copies. The web workspace reads local files into memory. Exported cases and reports can contain identifying information. Keep them under the shop's control.

## Review an inspection log

Choose a CSV, a plain XLSX worksheet or a saved JSON case. The file stays in memory until you export the case. Set inclusive dates, gauge, signed reading error and scenario margin. Use Evidence queue to recover missing IDs only from verified records. Sheet links affect all originally blank IDs for that sheet, regardless of date. Exports are plain editable files. They are not authenticated or tamper-evident.

Use the following column names.

```csv
id,date,lot,gauge,sheet,reading_mm,lower_mm,upper_mm
```
 Use ISO calendar dates, decimal millimetres up to 6 decimals, unique IDs and a single nonnegative accepted value per record. A blank gauge requires a sheet. Groups must use consistent sheet IDs. Split instruments or measurement ranges needing different error assumptions. New CSV imports and restored JSON cases retain only the eight inspection columns. Case exports include the processed inspection data and evidence history, which may identify people or products. Remove sensitive fields before import. Keep older cases private as they can include the full original CSV.

### Run a batch review

```sh
node dist/gaugeback.cjs measurements.csv MX-204 25 2 2026-11-01 2026-11-20 drift > results.csv
```

The script outputs a JSON summary to stderr. Error inputs are signed micrometres with up to 3 decimals. Omit dates to analyze all rows. The default drift mode covers zero to the specified offset. Constant mode uses the offset alone. Add the extra margin to both ends. Compare range endpoints against inclusive specification limits. Calculations use integer nanometres. A real calibration result does not establish historical bounds. Quality engineers must independently evaluate data coverage, scope, uncertainty, sampling and disposition.

The optional drill excludes incomplete and mixed-gauge sheets, holds out each original sheet once, and scores priorities only after masking. It splits sheets cyclically by first in-window record into min(5, max(1, floor(number of sheets / 4))) folds. For each potential flag we add (linked target rows in lot + 1)/(linked rows in lot + 2) to that sheet's priority. Ties use flag count, sheet size, then sheet ID. No ID is inferred. Budgets use ceil per fold. Comparators are the same ordering without lot weights, file order, and expected random sampling. An evaluation on synthetic data is not field validation.

The shaft example is generated deterministically and has lot-specific gauges. The ring example uses Montgomery's first 25 samples as documented in qcc (https://luca-scr.github.io/qcc/reference/pistonrings.html), numeric observations via https://gist.github.com/praveenn77/fbdf87ec2d716e5fa949ee4bbcfa5a63 and limits from https://support.minitab.com/en-us/datasets/capability-data-sets/piston-ring-diameters/. The gauge ID, dates and failure are simulated.

## Comparing an archived review

For an approved, closed investigation, replay the agreed input and scenario first. Use Compare with a separate CSV containing exactly id,review. One row per original target reading in the same scope, including unchanged readings. Values are flag (investigation requested), unchanged (reviewed with no flag), or unknown (undecided). Do not use final release decisions as labels. IDs are case sensitive after trimming. The four-row practice exercise is independent of the active workspace.

Each original row is assigned to exactly one category in order of precedence, missing from the import, outside the dates, assigned to another tool, unlinked, unknown in the archive, or directly comparable. Additional visible rows are unlinked or extra. Agreement on a subset cannot establish completeness or performance. Investigate every discrepancy with the reviewer. Only compare elapsed work on equivalent complete tasks, including preparation, retrieval and checks. Keep the detailed ID file local. Even a summary without IDs may be sensitive. The reference is transient and is omitted from saved cases and reports.

## Instrument attribution stress test

Run `node tests/probe-control.js`. NIST/SEMATECH e-Handbook section 2.6.3.1.1 publishes 300 row summaries with run, wafer and probe IDs. The balanced design has five wafers and five probes, two runs and six rows per combination per run. Source https://itl.nist.gov/div898/handbook/mpc/section6/mpc6311.htm

The drill uses only those three published fields. Each row stands in for a separate sheet and each wafer for a lot. Synthetic equal weights make every row a candidate. The code never converts resistivity into length. For each of 100 fixed-seed shuffles, call the existing five-fold drill for each probe at a 20% budget. Sum correct assignments across probes. Each probe search opens 60 sheets in total. There are 300 target assignments across the five searches. Sheet IDs follow shuffled position. File order identifies exactly 60 per shuffle because every row belongs to one probe. The lot rule finds 28.08 on average (20 to 37). In a balanced design, more target uses in the visible subset can mean fewer in the hidden subset. This adverse case is an internal simulation. It cannot estimate factory performance or imply NIST endorsement.

New imported data starts in file order. The synthetic shaft case uses lot weighting to demonstrate it. Choose an order in Evidence queue, test alternatives on known assignments and reserve separate cases for evaluation. No order identifies or clears a missing gauge.

## CSV format check

Use Import CSV to confirm the eight mappings and date format before loading an inspection CSV. Try the practice CSV for a synthetic walk-through. The default date format for real files is ISO. Choose day-first or month-first explicitly for slash-separated dates. Export as comma-separated text, one reading per row, with millimetres and absolute limits. Only the gauge or sheet field can be marked absent, and every record must supply at least one of the two. Column guesses are editable. Check them against the source.

Checks cover every data record and show the first four record positions per issue type. The numbers exclude the header and blank lines. No invalid rows are filtered out to produce a partial import. Unused columns stay out of case exports. A local counts-only summary omits values, identifiers, filenames and dates. It still needs the shop's permission before sharing. The format check cannot verify that the export includes every use of a tool or that a gauge matches the record. The CLI and comparison CSV retain their strict original schemas.

## Public demo

Vercel serves static assets from `public-demo/` and runs the Node.js functions under `api/`. The `node prepare-demo.cjs` build adds the feedback form, inbox page and server checks. Rebuild and commit the updated `dist/` files after changes to the app. The public build reads a fixed list of files from that snapshot. It excludes the source archive, command-line script, tests and project files. Anyone with the URL can inspect the HTML, JavaScript and bundled examples sent to their browser.

Use `/shop` for the steel pin simulation and `/lab` for the optical calibration example. Use the supplied examples for feedback. Keep confidential shop records in an approved offline environment.
