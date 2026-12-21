# Stat Tests

Significance tests for ON/OFF (treatment vs. control) experiments on call queues, plus a generator for ON/OFF benchmark schedules.

**Live:** https://tariklruiz.github.io/stat-tests/

Everything runs in the browser, in plain JavaScript. There is no server: the numbers you type never leave the page.

## Tools

| Tool | Inputs | What it answers |
|---|---|---|
| Binary simulator without gain estimate | Call volume, conversion rate (CR), expected effect | Three sensitivity tables (p-value, z-score, standard error): rows are the ON share (80%, 70%, 60%, 50%), columns are the gain from 1% to 6% in steps of 0.5% (or -1% to -6% for a decrease). p-value cells are green when significant and red when not |
| Binary simulator with gain estimate | Call volume, CR, expected effect, expected gain | The p-value of each ON share for that gain, in green when significant and red when not |
| Binary validator | ON and OFF call volume and CR, expected effect | Whether an existing queue's ON vs. OFF difference is significant (two-proportion z-test, pooled standard error) |
| Binary diff-in-diff | Volume and CR for ON and OFF, in a pre and a post period; expected effect | Whether ON changed more than OFF between the two periods |
| Continuous simulator without gain estimate | Call volume, revenue per call, standard deviation of revenue per call, expected effect | Same sensitivity tables as the binary simulator, for a continuous metric |
| Continuous simulator with gain estimate | The above plus expected gain | Same as the binary simulator with gain, for a continuous metric |
| Continuous validator | ON and OFF call volume, revenue per call and its standard deviation, expected effect | Whether the ON vs. OFF difference in means is significant (z-test, unpooled standard error) |
| Continuous diff-in-diff | Volume, mean and standard deviation for ON and OFF, in a pre and a post period; expected effect | Same as the binary diff-in-diff, for a continuous metric. Means can be negative |
| Benchmark planning generator | Cycle length (minutes), ON %, queue configuration start date, planning start and end dates, file name, cycle type | An Excel file with the ON/OFF schedule for the period |

## Expected effect

Every tool except the benchmark generator asks for the expected effect of ON:

- **Increase**: the metric should go up (sales, revenue). Simulated gains are positive (+1% to +6%).
- **Decrease**: the metric should go down (cancellations, ARPU loss in retention). Simulated gains are negative (-1% to -6%).

## Significance rule

- Two-tailed test: significant when p ≤ 0.10. Alternative hypothesis: ON is different from OFF. The expected effect only changes the sign of the simulated gain.
- Single-tailed test: significant when p ≤ 0.05. Alternative hypothesis in the expected direction: ON > OFF for an increase, ON < OFF for a decrease. A result in the opposite direction never passes.

Both rules use the same critical value (|z| ≥ 1.645). The two-tailed test is the default because the gain is a continuous value that can be negative. The p-value is rounded to 3 decimals before the comparison, so p = 0.100 counts as significant in the two-tailed test.

## Simulator assumptions

- The simulators assume ON = OFF × (1 + gain), with a negative gain for a decrease.
- The continuous simulators use the same standard deviation for ON and OFF.
- The simulators are normal approximations of the z-test, not a formal power analysis: they show whether the *expected* difference would be significant, not the probability of detecting it.

## Diff-in-diff

- Estimate = (ON post − ON pre) − (OFF post − OFF pre).
- The four cells (ON pre, ON post, OFF pre, OFF post) are treated as independent samples. Standard error = √(sum of each cell's variance of the mean): p(1 − p)/n for a binary metric, sd²/n for a continuous one.
- z = estimate / standard error, with the same tails, thresholds and expected-effect rule as the other tests.
- If the same customers or calls appear in both periods, the cells are not independent and this standard error is only an approximation.

## Benchmark planning generator

- `BIGEPOCH`: ON and OFF blocks alternate continuously across the whole period.
- `EPOCH`: blocks are cut at midnight. On odd days of the month the next day starts with OFF; on even days it starts with ON.
- The schedule starts at 00:00 of the queue configuration start date with an ON block. The file keeps only the blocks that start between the planning start date (included) and the planning end date (not included).
- Block lengths are rounded to whole seconds.

## Input format

- Volumes accept thousand separators (`12,500` or `12.500`). Because of this, volumes cannot have decimals.
- Percentages accept a comma or a dot as the decimal separator (`3,5%` or `3.5%`). The `%` sign is optional.
- Dates use the browser's date picker.

## Files

| File | Purpose |
|---|---|
| `index.html` | The page |
| `assets/stats.js` | All calculations (no DOM, also runs in Node) |
| `assets/app.js` | Forms, results and the Excel download |
| `assets/style.css` | Styles |
| `assets/vendor/` | SheetJS library and its license |

The Excel file is built with [SheetJS](https://sheetjs.com/) (`xlsx` 0.18.5, Apache-2.0), bundled in `assets/vendor/` so the site does not depend on an external CDN.

## Run locally

Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
```

## History

Until commit `06c9c77` this was a Flask app (Python, pandas, scipy) hosted on PythonAnywhere. It was ported to JavaScript so it can run on GitHub Pages. On the same inputs, the JavaScript version returns the same p-values, z-scores, standard errors, scenarios and schedules as the Flask version.
