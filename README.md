# Stat Tests

A small Flask web app with significance tests for ON/OFF (treatment vs. control) experiments on call queues, plus a generator for ON/OFF benchmark schedules.

## Tools

| Tool | Inputs | What it answers |
|---|---|---|
| Binary simulator without gain estimate | Call volume, OFF conversion rate (CR) | For each ON/OFF split (80/20, 70/30, 60/40, 50/50) and each gain from 2% to 6%, which scenarios would reach significance |
| Binary simulator with gain estimate | Call volume, OFF CR, expected gain | Which ON/OFF splits reach significance for that gain |
| Binary validator | ON and OFF call volume and CR | Whether an existing queue's ON vs. OFF difference is significant (two-proportion z-test, pooled standard error) |
| Continuous simulator without gain estimate | Call volume, revenue per call, standard deviation of revenue per call | Same as the binary simulator, for a continuous metric |
| Continuous simulator with gain estimate | The above plus expected gain | Same as the binary simulator with gain, for a continuous metric |
| Continuous validator | ON and OFF call volume, revenue per call and its standard deviation | Whether the ON vs. OFF difference in means is significant (z-test with unpooled standard error) |
| Benchmark planning generator | Cycle length (minutes), ON %, queue configuration start date, planning start and end dates, file name, cycle type | An Excel file with the ON/OFF schedule for the period |

## Significance rule

- Two-tailed test: significant when p < 0.10. Alternative hypothesis: ON is different from OFF.
- Single-tailed test: significant when p < 0.05. Alternative hypothesis: ON is greater than OFF. An ON result worse than OFF never passes.

Both rules use the same critical value (|z| ≥ 1.645).

## Simulator assumptions

- The binary simulators assume ON CR = OFF CR × (1 + gain).
- The continuous simulators use the same standard deviation for ON and OFF.
- The simulators are normal approximations of the z-test, not a formal power analysis: they show whether the *expected* difference would be significant, not the probability of detecting it.

## Cycle types (benchmark planning generator)

- `BIGEPOCH`: ON and OFF blocks alternate continuously across the whole period.
- `EPOCH`: blocks are cut at midnight, and each day starts with the opposite state of the previous day (odd and even days alternate).

## Input format

- Volumes accept thousand separators (`12,500` or `12.500`). Because of this, volumes cannot have decimals.
- Percentages are typed with the `%` sign, with a comma or a dot as the decimal separator (`3,5%` or `3.5%`).
- Dates use the `yyyy-mm-dd` format.

## Run locally

```bash
pip install -r requirements.txt
flask --app app run
```

Then open http://127.0.0.1:5000.

## Configuration

- `GA_ID` (optional): Google Analytics measurement ID. The tracking tag is only added when this variable is set.

## Deploy on PythonAnywhere

1. Open a Bash console and clone the repository: `git clone https://github.com/<user>/stat-tests.git`.
2. Install the dependencies: `pip install --user -r stat-tests/requirements.txt`.
3. In the **Web** tab, create a web app with *Manual configuration* (Flask) and point *Source code* to the `stat-tests` folder.
4. In the WSGI file, add the project folder to `sys.path` and import the app: `from app import app as application`.
5. Click **Reload**.

The generated Excel files are built in memory and sent to the browser. Nothing is saved on the server.
