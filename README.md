# Stat Tests

Significance tests for ON/OFF (treatment vs. control) experiments on call queues, plus a generator for ON/OFF benchmark schedules.

**Live:** https://tariklruiz.github.io/stat-tests/

Everything runs in the browser, in plain JavaScript. There is no server: the numbers you type never leave the page.

## Tools

| Tool | Inputs | What it answers |
|---|---|---|
| Binary simulator without gain estimate | Call volume, conversion rate (CR) | For each ON/OFF split (80/20, 70/30, 60/40, 50/50) and each gain from 2% to 6%, which scenarios would reach significance |
| Binary simulator with gain estimate | Call volume, CR, expected gain | Which ON/OFF splits reach significance for that gain |
| Binary validator | ON and OFF call volume and CR | Whether an existing queue's ON vs. OFF difference is significant (two-proportion z-test, pooled standard error) |
| Continuous simulator without gain estimate | Call volume, revenue per call, standard deviation of revenue per call | Same as the binary simulator, for a continuous metric |
| Continuous simulator with gain estimate | The above plus expected gain | Same as the binary simulator with gain, for a continuous metric |
| Continuous validator | ON and OFF call volume, revenue per call and its standard deviation | Whether the ON vs. OFF difference in means is significant (z-test, unpooled standard error) |
| Benchmark planning generator | Cycle length (minutes), ON %, queue configuration start date, planning start and end dates, file name, cycle type | An Excel file with the ON/OFF schedule for the period |

## Significance rule

- Two-tailed test: significant when p < 0.10. Alternative hypothesis: ON is different from OFF.
- Single-tailed test: significant when p < 0.05. Alternative hypothesis: ON is greater than OFF. An ON result worse than OFF never passes.

Both rules use the same critical value (|z| ≥ 1.645).

## Simulator assumptions

- The binary simulators assume ON CR = OFF CR × (1 + gain).
- The continuous simulators use the same standard deviation for ON and OFF.
- The simulators are normal approximations of the z-test, not a formal power analysis: they show whether the *expected* difference would be significant, not the probability of detecting it.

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
