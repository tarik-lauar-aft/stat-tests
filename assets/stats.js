/*
 * Stat Tests: calculation logic (no DOM).
 * Ported from the original Flask app (app.py, commit 06c9c77). Works in the browser (window.Stats) and in Node (module.exports).
 */
(function (root) {
  "use strict";

  // ---------- Normal distribution ----------
  // Complementary error function, Numerical Recipes erfcc (fractional error < 1.2e-7).
  function erfc(x) {
    var z = Math.abs(x);
    var t = 1 / (1 + 0.5 * z);
    var r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 +
      t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 +
      t * (-0.82215223 + t * 0.17087277)))))))));
    return x >= 0 ? r : 2 - r;
  }
  // Standard normal CDF
  function normCdf(z) { return 0.5 * erfc(-z / Math.SQRT2); }

  // Python-style round half to even (matches Python's round() for typical values)
  function round(x, d) {
    var m = Math.pow(10, d || 0);
    var v = x * m;
    var f = Math.floor(v);
    var diff = v - f;
    var r;
    if (Math.abs(diff - 0.5) < 1e-9) r = (f % 2 === 0) ? f : f + 1;
    else r = Math.round(v);
    return r / m;
  }

  // ---------- Input parsing (same rules as the Flask app) ----------
  // Volumes: thousand separators "," and "." are removed, so "12.500" and "12,500" are 12500.
  function parseVolume(s) {
    s = String(s == null ? "" : s).trim();
    if (!s) return 0;
    var v = parseFloat(s.replace(/,/g, "").replace(/\./g, ""));
    return isFinite(v) ? v : NaN;
  }
  // Percentages: "%" removed, decimal comma accepted. Returns the number as typed ("3,5%" -> 3.5).
  function parsePercentText(s) {
    s = String(s == null ? "" : s).trim();
    if (!s) return { text: "", value: 0 };
    var t = s.replace(/%/g, "").replace(/,/g, ".").trim();
    var v = parseFloat(t);
    return { text: t, value: isFinite(v) ? v : NaN };
  }
  // Plain decimals (revenue/call, std dev): decimal comma accepted.
  function parseDecimal(s) {
    s = String(s == null ? "" : s).trim();
    if (!s) return 0;
    var v = parseFloat(s.replace(/,/g, "."));
    return isFinite(v) ? v : NaN;
  }

  // ---------- Common settings ----------
  // Two-tailed: significant when p <= 0.10. Single-tailed: p <= 0.05. Same critical value (|z| >= 1.645).
  // p is rounded to 3 decimals before the comparison, so a p of 0.100 counts as significant in the two-tailed test.
  function testSettings(testType) {
    var two = testType !== "Single-Tailed";
    return { ttype: two ? 2 : 1, alpha: two ? 0.1 : 0.05, label: two ? "two-tailed" : "single-tailed" };
  }

  // Direction of the expected effect.
  // "increase": the metric should go up with ON (sales, revenue). Single-tailed H1: ON > OFF.
  // "decrease": the metric should go down with ON (cancellations, ARPU loss). Single-tailed H1: ON < OFF.
  function direction(d) { return d === "decrease" ? -1 : 1; }

  var SPLITS = [0.8, 0.7, 0.6, 0.5];
  var SPLIT_LABELS = ["80% ON / 20% OFF", "70% ON / 30% OFF", "60% ON / 40% OFF", "50% ON / 50% OFF"];
  // Sensitivity grid: gains from 1% to 6% in steps of 0.5% (sign set by the direction)
  var GRID_GAINS = [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6];

  function invalid(msg) { return { ok: false, error: msg }; }
  function thousands(n) { return String(Math.trunc(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
  function testText(s) { return s.label + ", p ≤ " + s.alpha; }

  // ---------- Simulators ----------
  // kind: "binary" (base = conversion rate, 0-1) or "continuous" (base = revenue per call, std = its std dev)
  // factor: ON = OFF x factor (1.03 for +3%, 0.97 for -3%)
  function scenarioZ(kind, calls, split, base, std, factor) {
    var se;
    if (kind === "binary") {
      var off = 1 - split;
      var psp = (calls * split * (base * factor) + (calls * off) * base) / calls;
      se = Math.sqrt(psp * (1 - psp) * ((1 / (calls * split)) + (1 / (calls * off))));
    } else {
      var on = calls * split;
      var offCalls = calls - on;
      se = Math.sqrt((std * std) / on + (std * std) / offCalls);
    }
    // The simulated effect always goes in the expected direction, so |z| is the z in that direction.
    var z = Math.abs((base * factor) - base) / se;
    return { se: se, z: z };
  }

  function readBase(kind, input) {
    var calls = parseVolume(input.calls);
    var base, std = 0, baseText;
    if (kind === "binary") {
      base = parsePercentText(input.cr).value / 100;
      baseText = round(base * 100, 2) + "% CR";
    } else {
      base = parseDecimal(input.revCall);
      std = parseDecimal(input.stdRevCall);
      baseText = round(base, 2) + " rev/call";
    }
    if (!(calls > 0) || !(base > 0) || (kind === "continuous" && !(std > 0))) {
      return invalid(kind === "binary"
        ? "Fill in call volume and CR with positive numbers."
        : "Fill in call volume, revenue/call and std dev with positive numbers.");
    }
    if (kind === "binary" && base >= 1) return invalid("CR must be below 100%.");
    return { ok: true, calls: calls, base: base, std: std, baseText: baseText };
  }

  function signed(g, sign) { return (sign < 0 ? "−" : "+") + g + "%"; }

  // Without a gain estimate: sensitivity table, rows = ON share, columns = gain from 1% to 6% (or -1% to -6%)
  function sensitivity(kind, input) {
    var b = readBase(kind, input);
    if (!b.ok) return b;
    var s = testSettings(input.testType);
    var sign = direction(input.direction);
    var seDigits = kind === "binary" ? 5 : 3;
    var rows = [], count = 0;
    for (var x = 0; x < SPLITS.length; x++) {
      var cells = [];
      for (var y = 0; y < GRID_GAINS.length; y++) {
        var r = scenarioZ(kind, b.calls, SPLITS[x], b.base, b.std, 1 + sign * GRID_GAINS[y] / 100);
        var pv = round((1 - normCdf(r.z)) * s.ttype, 3);
        var sig = pv <= s.alpha;
        if (sig) count++;
        cells.push({ gain: sign * GRID_GAINS[y], p: pv, z: round(r.z, 3), se: round(r.se, seDigits), significant: sig });
      }
      rows.push({ split: SPLITS[x], label: SPLIT_LABELS[x], cells: cells });
    }
    var total = SPLITS.length * GRID_GAINS.length;
    var summary = count + " of " + total + " scenarios are significant (" + testText(s) + ") for " +
      thousands(b.calls) + " calls and " + b.baseText + ".";
    return {
      ok: true, type: "grid", summary: summary, alpha: s.alpha, seDigits: seDigits,
      gainLabels: GRID_GAINS.map(function (g) { return signed(g, sign); }),
      rows: rows
    };
  }

  // With a gain estimate: one row per ON share for the gain informed
  function simulateWithGain(kind, input) {
    var b = readBase(kind, input);
    if (!b.ok) return b;
    var s = testSettings(input.testType);
    var sign = direction(input.direction);
    var g = parsePercentText(String(input.gain || "").replace(/^\s*[-+]/, ""));
    if (!(g.value > 0)) return invalid("Fill in the estimated gain with a positive number. Use the direction field for decreases.");
    if (kind === "binary" && sign < 0 && g.value >= 100) return invalid("A decrease must be smaller than 100%.");
    var factor = 1 + sign * g.value / 100;
    var seDigits = kind === "binary" ? 5 : 3;
    var gainLabel = (sign < 0 ? "−" : "+") + g.text + "%";
    var rows = [];
    for (var x = 0; x < SPLITS.length; x++) {
      var r = scenarioZ(kind, b.calls, SPLITS[x], b.base, b.std, factor);
      var pv = round((1 - normCdf(r.z)) * s.ttype, 3);
      rows.push({ scenario: SPLIT_LABELS[x], se: round(r.se, seDigits), z: round(r.z, 3), p: pv, significant: pv <= s.alpha });
    }
    var count = rows.filter(function (r) { return r.significant; }).length;
    var summary = count + " of " + rows.length + " scenarios are significant (" + testText(s) + ") for " +
      thousands(b.calls) + " calls, " + b.baseText + " and an expected gain of " + gainLabel + ".";
    return { ok: true, type: "list", summary: summary, alpha: s.alpha, columns: ["ON share", "Standard error", "z-score", "p-value"], rows: rows };
  }

  // ---------- Validators ----------
  function pValue(z, ttype, sign) {
    // Two-tailed: H1 ON != OFF.
    // Single-tailed: H1 in the expected direction (ON > OFF for increase, ON < OFF for decrease);
    // a result in the opposite direction never passes.
    return ttype === 2 ? round(2 * (1 - normCdf(Math.abs(z))), 3) : round(1 - normCdf(sign * z), 3);
  }

  function validationResult(z, s, sign) {
    var pv = pValue(z, s.ttype, sign);
    var pass = pv <= s.alpha;
    return {
      ok: true, p: pv, z: z, pass: pass,
      summary: (pass ? "Passes" : "Fails") + " the " + s.label + " test (p ≤ " + s.alpha + ")."
    };
  }

  function validateBinary(input) {
    var s = testSettings(input.testType);
    var onCalls = parseVolume(input.onCalls), offCalls = parseVolume(input.offCalls);
    var onCr = parsePercentText(input.onCr).value / 100, offCr = parsePercentText(input.offCr).value / 100;
    if (!(onCalls > 0) || !(offCalls > 0) || !(onCr > 0) || !(offCr > 0)) {
      return invalid("Fill in all fields with positive numbers.");
    }
    var psp = ((onCalls * onCr) + (offCalls * offCr)) / (onCalls + offCalls);
    var se = Math.sqrt(psp * (1 - psp) * ((1 / onCalls) + (1 / offCalls)));
    return validationResult((onCr - offCr) / se, s, direction(input.direction));
  }

  function validateContinuous(input) {
    var s = testSettings(input.testType);
    var onCalls = parseVolume(input.onCalls), offCalls = parseVolume(input.offCalls);
    var onRev = parseDecimal(input.onRevCall), offRev = parseDecimal(input.offRevCall);
    var onStd = parseDecimal(input.onStdRevCall), offStd = parseDecimal(input.offStdRevCall);
    if (!(onCalls > 0) || !(offCalls > 0) || !(onRev > 0) || !(offRev > 0) || !(onStd > 0) || !(offStd > 0)) {
      return invalid("Fill in all fields with positive numbers.");
    }
    var se = Math.sqrt((onStd * onStd) / onCalls + (offStd * offStd) / offCalls);
    return validationResult((onRev - offRev) / se, s, direction(input.direction));
  }

  // ---------- Period comparison: before/after and difference-in-differences ----------
  // groups: 1 (one group, simple difference between periods) or 2 (ON and OFF: difference-in-differences).
  // periods: 2 (pre, post) or 3 (pre, during, post). With 3 periods there are three comparisons:
  // during vs pre, post vs pre and post vs during, each a separate z-test (no multiple-comparison correction).
  // Cells are treated as independent samples; the variance of each cell mean is p(1-p)/n (binary) or sd^2/n (continuous).
  var PERIODS = { 2: ["Pre", "Post"], 3: ["Pre", "During", "Post"] };
  var GROUP_KEYS = { 1: ["all"], 2: ["on", "off"] };
  var PAIRS = { 2: [["Post", "Pre"]], 3: [["During", "Pre"], ["Post", "Pre"], ["Post", "During"]] };

  function periodCompare(kind, input) {
    var s = testSettings(input.testType);
    var sign = direction(input.direction);
    var nGroups = String(input.groups) === "1" ? 1 : 2;
    var nPeriods = String(input.periods) === "3" ? 3 : 2;
    var periods = PERIODS[nPeriods], groups = GROUP_KEYS[nGroups];
    var cells = {};
    for (var gi = 0; gi < groups.length; gi++) {
      for (var pi = 0; pi < periods.length; pi++) {
        var k = groups[gi] + periods[pi];
        var n = parseVolume(input[k + "Calls"]);
        var cell;
        if (kind === "binary") {
          var p = parsePercentText(input[k + "Cr"]).value / 100;
          if (!(n > 0) || !(p > 0) || !(p < 1)) return invalid("Fill in volume and conversion rate for every cell with positive numbers. The conversion rate must be below 100%.");
          cell = { n: n, mean: p, variance: p * (1 - p) / n };
        } else {
          var raw = String(input[k + "Mean"] == null ? "" : input[k + "Mean"]).trim();
          var m = parseDecimal(raw), sd = parseDecimal(input[k + "Std"]);
          if (!(n > 0) || raw === "" || !isFinite(m) || !(sd > 0)) return invalid("Fill in volume, mean and std dev for every cell. Volume and std dev must be positive; the mean can be negative.");
          cell = { n: n, mean: m, sd: sd, variance: sd * sd / n };
        }
        cells[k] = cell;
      }
    }
    var comparisons = PAIRS[nPeriods].map(function (pair) {
      var later = pair[0], earlier = pair[1];
      var est, variance;
      if (nGroups === 1) {
        est = cells["all" + later].mean - cells["all" + earlier].mean;
        variance = cells["all" + later].variance + cells["all" + earlier].variance;
      } else {
        est = (cells["on" + later].mean - cells["on" + earlier].mean) - (cells["off" + later].mean - cells["off" + earlier].mean);
        variance = cells["on" + later].variance + cells["on" + earlier].variance + cells["off" + later].variance + cells["off" + earlier].variance;
      }
      var se = Math.sqrt(variance);
      var z = est / se;
      var pv = pValue(z, s.ttype, sign);
      return { label: later + " vs " + earlier.toLowerCase(), later: later, earlier: earlier, estimate: est, se: se, z: z, p: pv, pass: pv <= s.alpha };
    });
    var passed = comparisons.filter(function (c) { return c.pass; }).length;
    var what = nGroups === 2 ? "diff-in-diff" : "before/after";
    var summary = comparisons.length === 1
      ? (comparisons[0].pass ? "Passes" : "Fails") + " the " + s.label + " test (p ≤ " + s.alpha + ")."
      : passed + " of " + comparisons.length + " " + what + " comparisons pass the " + s.label + " test (p ≤ " + s.alpha + "). Each comparison is tested on its own, with no correction for multiple comparisons.";
    var first = comparisons[0];
    return {
      ok: true, kind: what, groups: groups, periods: periods, cells: cells, comparisons: comparisons,
      unit: kind === "binary" ? "pp" : "", alpha: s.alpha, summary: summary,
      // single-comparison shortcuts (kept for the two-period case)
      p: first.p, z: first.z, se: first.se, estimate: first.estimate, pass: first.pass
    };
  }

  // ---------- Benchmark planning generator ----------
  // Dates are handled as UTC "wall clock" values so the browser's time zone and DST never shift them.
  var SEC = 1000, MIN = 60 * SEC;

  function parseDate(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || "").trim());
    if (!m) return null;
    var t = Date.UTC(+m[1], +m[2] - 1, +m[3]);
    var d = new Date(t);
    if (d.getUTCFullYear() !== +m[1] || d.getUTCMonth() !== +m[2] - 1 || d.getUTCDate() !== +m[3]) return null;
    return t;
  }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function fmt(t) {
    var d = new Date(t);
    return d.getUTCFullYear() + "-" + pad(d.getUTCMonth() + 1) + "-" + pad(d.getUTCDate()) + " " +
      pad(d.getUTCHours()) + ":" + pad(d.getUTCMinutes()) + ":" + pad(d.getUTCSeconds());
  }
  function day(t) { return new Date(t).getUTCDate(); }
  function dayEnd(t) {
    var d = new Date(t);
    return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 23, 59, 59);
  }

  function benchmarkPlanning(input) {
    var interval = parseDecimal(input.cycleMinutes);
    var pcOn = parsePercentText(input.onPct).value / 100;
    var configStart = parseDate(input.configStart);
    var planStart = parseDate(input.planStart);
    var planEnd = parseDate(input.planEnd);
    var cycleType = input.cycleType === "EPOCH" ? "EPOCH" : "BIGEPOCH";

    if (!(interval > 0)) return invalid("Fill in the cycle duration with a positive number of minutes.");
    if (!(pcOn > 0 && pcOn < 1)) return invalid("ON % must be greater than 0% and smaller than 100%.");
    if (configStart === null || planStart === null || planEnd === null) return invalid("Use the yyyy-mm-dd format for all dates.");
    if (!(planEnd > planStart)) return invalid("The planning end date must be after the start date.");

    var offPc = 1 - pcOn;
    // Block lengths are rounded to whole seconds (the schedule is written to the second).
    var onLen = Math.round(interval * pcOn * 60) * SEC;
    var offLen = Math.round(interval * offPc * 60) * SEC;
    if (onLen < 2 * SEC || offLen < 2 * SEC) return invalid("ON and OFF blocks must last at least 2 seconds.");

    var starts = [], ends = [], flags = [];
    function push(a, b, f) { starts.push(a); ends.push(b); flags.push(f); }

    var endLoop = planEnd;
    var dtstart = configStart;
    var dtend = dtstart + onLen - SEC;
    var bmk = 1;
    push(dtstart, dtend, bmk);

    var guard = 0, MAX = 2000000;
    if (cycleType === "BIGEPOCH") {
      while (dtstart < endLoop) {
        if (++guard > MAX) return invalid("The period is too long for this cycle duration.");
        dtstart = dtend + SEC;
        if (bmk === 1) { dtend = dtstart + offLen - SEC; bmk = 0; }
        else { dtend = dtstart + onLen - SEC; bmk = 1; }
        push(dtstart, dtend, bmk);
      }
    } else {
      // EPOCH: blocks are cut at midnight; odd days continue with OFF after the cut, even days with ON.
      while (dtstart < endLoop) {
        if (++guard > MAX) return invalid("The period is too long for this cycle duration.");
        dtstart = dtend + SEC;
        if (bmk === 1) {
          dtend = dtstart + offLen - SEC;
          bmk = 0;
          if (day(dtstart) !== day(dtend) || dtend === dayEnd(dtstart)) {
            dtend = dayEnd(dtstart);
            bmk = 0;
            push(dtstart, dtend, bmk);
            dtstart = dtend + SEC;
            if (day(dtstart - SEC) % 2 !== 0) { dtend = dtstart + offLen - SEC; bmk = 0; }
            else { dtend = dtstart + onLen - SEC; bmk = 1; }
          }
        } else {
          dtend = dtstart + onLen - SEC;
          bmk = 1;
          if (day(dtstart) !== day(dtend) || dtend === dayEnd(dtstart)) {
            dtend = dayEnd(dtstart);
            bmk = 1;
            push(dtstart, dtend, bmk);
            dtstart = dtend + SEC;
            if (day(dtstart - SEC) % 2 !== 0) { dtend = dtstart + offLen - SEC; bmk = 0; }
            else { dtend = dtstart + onLen - SEC; bmk = 1; }
          }
        }
        push(dtstart, dtend, bmk);
      }
    }

    var rows = [];
    for (var i = 0; i < starts.length; i++) {
      if (starts[i] >= planStart && starts[i] < planEnd) {
        rows.push({ start: starts[i], end: ends[i], startText: fmt(starts[i]), endText: fmt(ends[i]), benchmark: flags[i] === 1, onOff: flags[i] });
      }
    }
    return { ok: true, cycleType: cycleType, rows: rows, columns: ["DtStart", "DtEnd", "Benchmark", "On_Off"] };
  }

  var api = {
    normCdf: normCdf, round: round,
    parseVolume: parseVolume, parsePercentText: parsePercentText, parseDecimal: parseDecimal,
    sensitivityBinary: function (i) { return sensitivity("binary", i); },
    sensitivityContinuous: function (i) { return sensitivity("continuous", i); },
    simulateBinaryWithGain: function (i) { return simulateWithGain("binary", i); },
    simulateContinuousWithGain: function (i) { return simulateWithGain("continuous", i); },
    validateBinary: validateBinary, validateContinuous: validateContinuous,
    validateDidBinary: function (i) { return periodCompare("binary", i); },
    validateDidContinuous: function (i) { return periodCompare("continuous", i); },
    benchmarkPlanning: benchmarkPlanning
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Stats = api;
})(this);
