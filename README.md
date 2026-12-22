# Afiniti Queue Significance Suite

Significance tests for ON/OFF (treatment vs. control) experiments on call queues, plus a generator for ON/OFF benchmark schedules.

**Live:** served by GitHub Pages at `https://<owner>.github.io/stat-tests/`, where `<owner>` is the account that holds this copy of the repository.

The rules behind each result are on the site's methods page (`#methods`), and every tool links to its section.

Everything runs in the browser, in plain JavaScript. There is no server: the numbers you type never leave the page.

## Tools

| Tool | Inputs | What it answers |
|---|---|---|
| Binary simulator without gain estimate | Call volume, conversion rate (CR), expected effect | Three sensitivity tables (p-value, z-score, standard error): rows are the ON share (80%, 70%, 60%, 50%), columns are the gain from 1% to 6% in steps of 0.5% (or -1% to -6% for a decrease). p-value cells are green when significant and red when not |
| Binary simulator with gain estimate | Call volume, CR, expected gain (negative for a decrease) | The p-value of each ON share for that gain, in green when significant and red when not |
| Binary validator | ON and OFF call volume and CR | Whether an existing queue's ON vs. OFF difference is significant (two-proportion z-test, pooled standard error) |
| Continuous simulator without gain estimate | Call volume, revenue per call, standard deviation of revenue per call, expected effect | Same sensitivity tables as the binary simulator, for a continuous metric |
| Continuous simulator with gain estimate | The above plus expected gain | Same as the binary simulator with gain, for a continuous metric |
| Continuous validator | ON and OFF call volume, revenue per call and its standard deviation | Whether the ON vs. OFF difference in means is significant (z-test, unpooled standard error) |
| Benchmark planning generator | Cycle length (minutes), ON %, queue configuration start date, planning start and end dates, file name, cycle type | An Excel file with the ON/OFF schedule for the period |

## Expected effect

Only the simulators without a gain estimate ask for the expected effect of ON. The simulators with a gain estimate take it from the sign of the gain typed (−4 for a decrease). The validators are always two-tailed and do not use it. The period comparison and the benchmark generator do not use it:

- **Increase**: the metric should go up (sales, revenue). Simulated gains are positive (+1% to +6%).
- **Decrease**: the metric should go down (cancellations, ARPU loss in retention). Simulated gains are negative (-1% to -6%).

## Significance rule

- Two-tailed test (simulators and validators): significant when p ≤ 0.10. Alternative hypothesis: ON is different from OFF. The expected effect only changes the sign of the simulated gain.
- Single-tailed test (simulators only): significant when p ≤ 0.05, testing the direction of the gain, which is set by the hypothesis before any data.
- Validators: always two-tailed, p ≤ 0.10. The result is already known, so a single-tailed test would pick its side after seeing the data, which doubles the false-positive rate. A single-tailed test at 0.05 on the observed side gives the same decisions as the two-tailed test at 0.10.

Both rules use the same critical value (|z| ≥ 1.645). The two-tailed test is the default because the gain is a continuous value that can be negative. The p-value is rounded to 3 decimals before the comparison, so p = 0.100 counts as significant in the two-tailed test.

## Simulator assumptions

- The simulators assume ON = OFF × (1 + gain), with a negative gain for a decrease.
- The continuous simulators use the same standard deviation for ON and OFF.
- The simulators are normal approximations of the z-test, not a formal power analysis: they show whether the *expected* difference would be significant, not the probability of detecting it.

## Period comparison (hidden)

The binary and continuous period comparison tools are hidden on the site but their code is kept (`comparePeriodsBinary` and `comparePeriodsContinuous` in `assets/stats.js`, and the tools marked `hidden: true` in `assets/app.js`). To show them again, remove `hidden: true` from both tools in `assets/app.js`, and the `hidden` attribute from the `m-periods` section and the period comparison entry in `index.html`.


- Always two-tailed at p ≤ 0.05 (|z| ≥ 1.96), with no expected direction or single-tailed option. This is a different test from the ON/OFF tests, so it uses the standard 0.05 and not their 0.10: the test shows whether the difference between periods is significant, whichever way the metric moved.
- Each estimate is the change between two periods (for example post − pre) for the same metric.
- Pre and post gives one comparison. Pre, during and post gives three: during vs pre, post vs pre and post vs during. Each is tested on its own, with no correction for multiple comparisons.
- There is no control group, so this is not a diff-in-diff: changes caused by anything else between the periods (seasonality, call mix) are not removed.
- The periods are treated as independent samples. Standard error = √(variance of the later mean + variance of the earlier mean): p(1 − p)/n for a binary metric, sd²/n for a continuous one. If the same customers appear in both periods, this standard error is only an approximation.

## Benchmark planning generator

- `BIGEPOCH`: ON and OFF blocks alternate continuously across the whole period.
- `EPOCH`: blocks are cut at midnight. On odd days of the month the next day starts with OFF; on even days it starts with ON.
- The schedule starts at 00:00 of the queue configuration start date with an ON block. The file keeps only the blocks that start between the planning start date (included) and the planning end date (not included).
- Block lengths are rounded to whole seconds.

## Input format

- Volumes accept thousand separators (`12,500` or `12.500`). Because of this, volumes cannot have decimals.
- Percentage fields show a fixed `%` sign, so only the number is typed (`3,5` or `3.5`). A `%` typed anyway is removed.
- Dates use the browser's date picker.

## Files

| File | Purpose |
|---|---|
| `index.html` | The page |
| `assets/stats.js` | All calculations (no DOM, also runs in Node) |
| `assets/app.js` | Forms, results and the Excel download |
| `assets/style.css` | Styles |
| `assets/vendor/` | SheetJS library and its license |
| `assets/fonts/` | Onest variable font (SIL Open Font License, `OFL.txt`), served from the repo |

The Afiniti logo (assets/afiniti-logo.png) comes from the Afiniti Presentation Deck Template 2026. Icons are from the Afiniti Iconography Pack 2026 (outline style), inlined in `assets/app.js` and recolored to follow the text color.

The Excel file is built with [SheetJS](https://sheetjs.com/) (`xlsx` 0.18.5, Apache-2.0), bundled in `assets/vendor/` so the site does not depend on an external CDN.

## Fonts

Text uses PolySans when it is installed on the computer viewing the page (PolySans Neutral for regular text, PolySans Median for bold); the site never downloads or distributes it, because it is a commercial font. Everywhere else, and always for numbers, the site uses Onest (SIL Open Font License, bundled in `assets/fonts/`), which has tabular figures and the ≤ ≥ − × signs. No font or script is loaded from third parties.

## Run locally

Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
```

## History

Until commit `06c9c77` this was a Flask app (Python, pandas, scipy) hosted on PythonAnywhere. It was ported to JavaScript so it can run on GitHub Pages. On the same inputs, the JavaScript version returns the same p-values, z-scores, standard errors, scenarios and schedules as the Flask version.
