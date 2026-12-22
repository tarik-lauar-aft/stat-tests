/* Afiniti Queue Significance Suite: page logic. Calculations live in stats.js. */
(function () {
  "use strict";

  // ---------- Shared fields ----------
  var TEST_TYPE = {
    name: "testType", label: "Test type", type: "select",
    options: [["Two-Tailed", "Two-tailed, p\u00a0≤\u00a00.10"], ["Single-Tailed", "Single-tailed in the direction of the gain, p\u00a0≤\u00a00.05"]]
  };
  var DIRECTION = {
    name: "direction", label: "Expected effect of ON", type: "select",
    options: [["increase", "Increase (sales, revenue)"], ["decrease", "Decrease (cancellations, ARPU loss)"]],
    help: "Sets the sign of the gains in the table: +1% to +6% or −1% to −6%."
  };
  function num(name, label, ph) { return { name: name, label: label, ph: ph }; }
  // Percentage field: the % sign is shown inside the box, so only the number is typed
  function pct(name, label, ph) { return { name: name, label: label, ph: ph, pct: true }; }
  // Signed percentage: accepts a minus sign, so it uses the text keyboard on phones (the decimal pad has no minus key)
  var SIGNED_GAIN = { name: "gain", label: "Expected gain", ph: "4 or −4", pct: true, signed: true,
    help: "Positive for an increase (sales, revenue), negative for a decrease (cancellations, ARPU loss)." };
  var PERIODS_FIELD = { name: "periods", label: "Periods", type: "select", layout: true,
    options: [["2", "Pre and post"], ["3", "Pre, during and post"]] };

  var GROUPS = [
    { id: "binary", icon: "binary", title: "Binary metrics", note: "Conversion, retention, any yes/no outcome" },
    { id: "continuous", icon: "continuous", title: "Continuous metrics", note: "Revenue per call, ARPU, handle time" },
    { id: "planning", icon: "planning", title: "Planning", note: "Scheduling a test before it starts" }
  ];

  // Tools with hidden: true stay in the code but are not shown on the site (index, routes, methods page).
  // To show one again, remove its hidden flag and the hidden attribute of its methods section in index.html.
  var TOOLS = [
    {
      id: "binary-simulator", icon: "grid", blurb: "Which ON share and gain would reach significance, as a heat map.", ref: "simulators", group: "binary", short: "Simulator without gain estimate",
      title: "Binary simulator without gain estimate", kind: "sim",
      desc: "Is a new queue viable? Sensitivity tables of p-value, z-score and standard error, by ON share (80% to 50%) and gain (1% to 6%, in steps of 0.5%).",
      fields: [num("calls", "Call volume", "20,000"), pct("cr", "Conversion rate, current (OFF)", "5"), DIRECTION, TEST_TYPE],
      run: function (v) { return Stats.sensitivityBinary(v); }
    },
    {
      id: "binary-simulator-gain", icon: "target", blurb: "The p-value for each ON share, for the gain you expect.", ref: "simulators", group: "binary", short: "Simulator with gain estimate",
      title: "Binary simulator with gain estimate", kind: "sim",
      desc: "Is a new queue viable for the gain you expect? The p-value for each ON share, 80% to 50%.",
      fields: [num("calls", "Call volume", "20,000"), pct("cr", "Conversion rate, current (OFF)", "5"), SIGNED_GAIN, TEST_TYPE],
      run: function (v) { return Stats.simulateBinaryWithGain(v); }
    },
    {
      id: "binary-validator", icon: "check-badge", blurb: "Does a running queue still hold? Two-proportion z-test.", ref: "validators", group: "binary", short: "Validator",
      title: "Binary validator", kind: "val",
      desc: "Does an existing queue still hold significance? Two-proportion z-test with pooled standard error, two-tailed, p\u00a0≤\u00a00.10.",
      fields: [num("onCalls", "ON call volume", "80,000"), pct("onCr", "ON conversion rate", "5.4"), num("offCalls", "OFF call volume", "20,000"), pct("offCr", "OFF conversion rate", "5")],
      run: function (v) { return Stats.validateBinary(v); }
    },
    {
      id: "binary-periods", hidden: true, icon: "periods", blurb: "Is the change between pre, during and post significant?", ref: "periods", group: "binary", short: "Period comparison",
      title: "Binary period comparison", kind: "did",
      desc: "Is the difference in conversion rate between periods significant, in either direction? Two-tailed test, p\u00a0≤\u00a00.05. Compares pre with post, or pre, during and post. There is no control group, so changes caused by anything else between the periods are not removed.",
      cells: [["Calls", "Calls", "20,000"], ["Cr", "Conversion rate", "5", true]],
      fields: [PERIODS_FIELD],
      run: function (v) { return Stats.comparePeriodsBinary(v); }
    },
    {
      id: "continuous-simulator", icon: "grid", blurb: "The same heat map, for revenue per call or any average.", ref: "simulators", group: "continuous", short: "Simulator without gain estimate",
      title: "Continuous simulator without gain estimate", kind: "sim",
      desc: "Is a new queue viable? Sensitivity tables of p-value, z-score and standard error, by ON share (80% to 50%) and gain (1% to 6%, in steps of 0.5%).",
      fields: [num("calls", "Call volume", "20,000"), num("revCall", "Revenue per call, current (OFF)", "50"), num("stdRevCall", "Std dev of revenue per call", "120"), DIRECTION, TEST_TYPE],
      run: function (v) { return Stats.sensitivityContinuous(v); }
    },
    {
      id: "continuous-simulator-gain", icon: "target", blurb: "The p-value for each ON share, for the gain you expect.", ref: "simulators", group: "continuous", short: "Simulator with gain estimate",
      title: "Continuous simulator with gain estimate", kind: "sim",
      desc: "Is a new queue viable for the gain you expect? The p-value for each ON share, 80% to 50%.",
      fields: [num("calls", "Call volume", "20,000"), num("revCall", "Revenue per call, current (OFF)", "50"), num("stdRevCall", "Std dev of revenue per call", "120"), SIGNED_GAIN, TEST_TYPE],
      run: function (v) { return Stats.simulateContinuousWithGain(v); }
    },
    {
      id: "continuous-validator", icon: "check-badge", blurb: "Does a running queue still hold? z-test for two means.", ref: "validators", group: "continuous", short: "Validator",
      title: "Continuous validator", kind: "val",
      desc: "Does an existing queue still hold significance? z-test for the difference in means with unpooled standard error, two-tailed, p\u00a0≤\u00a00.10.",
      fields: [num("onCalls", "ON call volume", "80,000"), num("onRevCall", "ON revenue per call", "51.3"), num("onStdRevCall", "ON std dev of revenue per call", "100"), num("offCalls", "OFF call volume", "20,000"), num("offRevCall", "OFF revenue per call", "50"), num("offStdRevCall", "OFF std dev of revenue per call", "105")],
      run: function (v) { return Stats.validateContinuous(v); }
    },
    {
      id: "continuous-periods", hidden: true, icon: "periods", blurb: "Is the change in the mean between periods significant?", ref: "periods", group: "continuous", short: "Period comparison",
      title: "Continuous period comparison", kind: "did",
      desc: "Is the difference in the mean between periods significant, in either direction? Two-tailed test, p\u00a0≤\u00a00.05. Compares pre with post, or pre, during and post. Means can be negative (delta ARPU, for example). There is no control group, so changes caused by anything else between the periods are not removed.",
      cells: [["Calls", "Calls", "20,000"], ["Mean", "Mean", "50"], ["Std", "Std dev", "120"]],
      fields: [PERIODS_FIELD],
      run: function (v) { return Stats.comparePeriodsContinuous(v); }
    },
    {
      id: "benchmark-planning", icon: "schedule", blurb: "The ON/OFF schedule for a period, ready as an Excel file.", ref: "benchmark", group: "planning", short: "Benchmark schedule generator",
      title: "Benchmark schedule generator", kind: "bmk",
      desc: "The ON/OFF schedule for a period, as an Excel file. The end date is not included.",
      fields: [
        num("cycleMinutes", "Cycle length in minutes", "60"),
        pct("onPct", "ON share of the cycle", "80"),
        { name: "configStart", label: "Queue configuration start date", type: "date" },
        { name: "planStart", label: "First day of the schedule", type: "date" },
        { name: "planEnd", label: "End date (not included)", type: "date" },
        { name: "fileName", label: "File name", ph: "queue_plan_jan", text: true },
        { name: "cycleType", label: "Cycle type", type: "select", options: [["BIGEPOCH", "BIGEPOCH: alternates continuously"], ["EPOCH", "EPOCH: cut at midnight"]] }
      ],
      run: function (v) { return Stats.benchmarkPlanning(v); }
    }
  ];

  // Icons: Afiniti Iconography Pack 2026 (outline style), inlined so nothing is loaded from outside.
  // Strokes follow the text color (currentColor); their width is set in style.css.
  var ICONS = {
      "grid": "<svg aria-hidden=\"true\" focusable=\"false\" viewBox=\"0 0 156 127.97\" xmlns=\"http://www.w3.org/2000/svg\"><g><g><ellipse cx=\"49.09\" cy=\"80.62\" rx=\"7\" ry=\"7.25\" stroke=\"currentColor\" stroke-width=\"5.99988\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" stroke-miterlimit=\"4\" fill=\"none\"/><ellipse cx=\"24.09\" cy=\"55.12\" rx=\"7\" ry=\"7.25\" stroke=\"currentColor\" stroke-width=\"5.99988\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" stroke-miterlimit=\"4\" fill=\"none\"/><line x1=\"29.17\" y1=\"60.81\" x2=\"43.09\" y2=\"76.63\" stroke=\"currentColor\" stroke-width=\"5.99988\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" stroke-miterlimit=\"4\" fill=\"none\"/><g><ellipse cx=\"79.09\" cy=\"56.62\" rx=\"7\" ry=\"7.25\" stroke=\"currentColor\" stroke-width=\"5.99988\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" stroke-miterlimit=\"4\" fill=\"none\"/><ellipse cx=\"134.09\" cy=\"37.62\" rx=\"7\" ry=\"7.25\" stroke=\"currentColor\" stroke-width=\"5.99988\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" stroke-miterlimit=\"4\" fill=\"none\"/><ellipse cx=\"106.09\" cy=\"72.12\" rx=\"7\" ry=\"7.25\" stroke=\"currentColor\" stroke-width=\"5.99988\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" stroke-miterlimit=\"4\" fill=\"none\"/><g><g><rect x=\"3\" y=\"3\" width=\"150\" height=\"109\" stroke=\"currentColor\" stroke-width=\"5.99988\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" stroke-miterlimit=\"4\" fill=\"none\"/><rect x=\"57.71\" y=\"112.6\" width=\"41.28\" height=\"11\" stroke=\"currentColor\" stroke-width=\"5.99988\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" stroke-miterlimit=\"4\" fill=\"none\"/></g><line x1=\"47.27\" y1=\"124.97\" x2=\"107.97\" y2=\"124.78\" stroke=\"currentColor\" stroke-width=\"5.99988\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" stroke-miterlimit=\"4\" fill=\"none\"/></g><line x1=\"74.45\" y1=\"61\" x2=\"54.24\" y2=\"77.09\" stroke=\"currentColor\" stroke-width=\"5.99988\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" stroke-miterlimit=\"4\" fill=\"none\"/><line x1=\"103.03\" y1=\"68.86\" x2=\"83.74\" y2=\"58.46\" stroke=\"currentColor\" stroke-width=\"5.99988\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" stroke-miterlimit=\"4\" fill=\"none\"/><line x1=\"129.34\" y1=\"43.58\" x2=\"110.26\" y2=\"66.39\" stroke=\"currentColor\" stroke-width=\"5.99988\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" stroke-miterlimit=\"4\" fill=\"none\"/></g></g></g></svg>",
      "target": "<svg aria-hidden=\"true\" focusable=\"false\" viewBox=\"0 0 156 156\" xmlns=\"http://www.w3.org/2000/svg\"><g><g><circle cx=\"78\" cy=\"78\" r=\"75\" stroke=\"currentColor\" stroke-width=\"5.99995\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" fill=\"none\"/><circle cx=\"78\" cy=\"79\" r=\"50\" stroke=\"currentColor\" stroke-width=\"5.99995\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" fill=\"none\"/><circle cx=\"79\" cy=\"78\" r=\"25\" stroke=\"currentColor\" stroke-width=\"5.99995\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" fill=\"none\"/></g></g></svg>",
      "check-badge": "<svg aria-hidden=\"true\" focusable=\"false\" viewBox=\"0 0 126.67 156\" xmlns=\"http://www.w3.org/2000/svg\"><g><path d=\"M63.93 3C63.93 3 39.3 20.71 3 23.4L3.21 75.41C3.27 91.55 7.87 107.43 16.9 120.81 25.76 133.95 40.24 147.12 63.79 152.99 63.79 152.99 105.84 144.92 119.89 101.82 122.53 93.71 123.71 85.19 123.69 76.66L123.57 24.05C123.57 24.05 82.3 15.42 63.93 3Z\" stroke=\"currentColor\" stroke-width=\"6\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" stroke-miterlimit=\"4\" fill=\"none\"/><path d=\"M29.12 81.91 55.54 103.98 95.41 61.1\" stroke=\"currentColor\" stroke-width=\"6\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" stroke-miterlimit=\"4\" fill=\"none\"/></g></svg>",
      "periods": "<svg aria-hidden=\"true\" focusable=\"false\" viewBox=\"0 0 156 156\" xmlns=\"http://www.w3.org/2000/svg\"><g><g><circle cx=\"78\" cy=\"78\" r=\"75\" stroke=\"currentColor\" stroke-width=\"5.99995\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" fill=\"none\"/><path d=\"M73.74 28.74 75.1 81.02 116.14 98.93\" stroke=\"currentColor\" stroke-width=\"5.99995\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" fill=\"none\"/></g></g></svg>",
      "schedule": "<svg aria-hidden=\"true\" focusable=\"false\" viewBox=\"0 0 167.76 138.13\" xmlns=\"http://www.w3.org/2000/svg\"><g><g><rect x=\"3\" y=\"15.98\" width=\"161.76\" height=\"119.15\" stroke=\"currentColor\" stroke-width=\"5.99987\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" stroke-miterlimit=\"4\" fill=\"none\"/><line x1=\"38.96\" y1=\"0\" x2=\"38.96\" y2=\"29.94\" stroke=\"currentColor\" stroke-width=\"5.99987\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" stroke-miterlimit=\"4\" fill=\"none\"/><line x1=\"84.06\" y1=\"0\" x2=\"84.06\" y2=\"29.94\" stroke=\"currentColor\" stroke-width=\"5.99987\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" stroke-miterlimit=\"4\" fill=\"none\"/><line x1=\"129.03\" y1=\"0\" x2=\"129.03\" y2=\"29.94\" stroke=\"currentColor\" stroke-width=\"5.99987\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" stroke-miterlimit=\"4\" fill=\"none\"/><line x1=\"18.23\" y1=\"74.95\" x2=\"48.16\" y2=\"74.95\" stroke=\"currentColor\" stroke-width=\"5.99987\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" stroke-miterlimit=\"4\" fill=\"none\"/><line x1=\"69.03\" y1=\"74.95\" x2=\"98.96\" y2=\"74.95\" stroke=\"currentColor\" stroke-width=\"5.99987\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" stroke-miterlimit=\"4\" fill=\"none\"/><line x1=\"119.83\" y1=\"74.95\" x2=\"149.77\" y2=\"74.95\" stroke=\"currentColor\" stroke-width=\"5.99987\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" stroke-miterlimit=\"4\" fill=\"none\"/><line x1=\"18.11\" y1=\"92.93\" x2=\"48.05\" y2=\"92.93\" stroke=\"currentColor\" stroke-width=\"5.99987\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" stroke-miterlimit=\"4\" fill=\"none\"/><line x1=\"68.91\" y1=\"92.93\" x2=\"98.85\" y2=\"92.93\" stroke=\"currentColor\" stroke-width=\"5.99987\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" stroke-miterlimit=\"4\" fill=\"none\"/><line x1=\"119.72\" y1=\"92.93\" x2=\"149.65\" y2=\"92.93\" stroke=\"currentColor\" stroke-width=\"5.99987\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" stroke-miterlimit=\"4\" fill=\"none\"/><line x1=\"18.11\" y1=\"111.11\" x2=\"48.05\" y2=\"111.11\" stroke=\"currentColor\" stroke-width=\"5.99987\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" stroke-miterlimit=\"4\" fill=\"none\"/><line x1=\"68.91\" y1=\"111.11\" x2=\"98.85\" y2=\"111.11\" stroke=\"currentColor\" stroke-width=\"5.99987\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" stroke-miterlimit=\"4\" fill=\"none\"/><line x1=\"119.72\" y1=\"111.11\" x2=\"149.65\" y2=\"111.11\" stroke=\"currentColor\" stroke-width=\"5.99987\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" stroke-miterlimit=\"4\" fill=\"none\"/><line x1=\"5.77\" y1=\"51.44\" x2=\"161.8\" y2=\"51.44\" stroke=\"currentColor\" stroke-width=\"5.99987\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" stroke-miterlimit=\"4\" fill=\"none\"/></g></g></svg>",
      "binary": "<svg aria-hidden=\"true\" focusable=\"false\" viewBox=\"0 0 156.12 96.11\" xmlns=\"http://www.w3.org/2000/svg\"><g><g><g><path d=\"M119.31 78.36 133.66 74.82 121.37 67.72 109.07 60.63 109.07 74.82 109.07 89.02 119.31 78.36Z\" stroke=\"currentColor\" stroke-width=\"6.00009\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" stroke-miterlimit=\"4\" fill=\"none\"/><line x1=\"128.69\" y1=\"94.61\" x2=\"119.31\" y2=\"78.36\" stroke=\"currentColor\" stroke-width=\"6.00009\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" stroke-miterlimit=\"4\" fill=\"none\"/></g><path d=\"M109.07 68.69 3 68.69 3 3 153.12 3 153.12 68.69 123.25 68.69\" stroke=\"currentColor\" stroke-width=\"6.00009\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" stroke-miterlimit=\"4\" fill=\"none\"/><line x1=\"78.06\" y1=\"68.49\" x2=\"78.06\" y2=\"2.8\" stroke=\"currentColor\" stroke-width=\"6.00009\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" stroke-miterlimit=\"4\" fill=\"none\"/><g><line x1=\"23.51\" y1=\"53.79\" x2=\"59.47\" y2=\"17.83\" stroke=\"currentColor\" stroke-width=\"6.00009\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" stroke-miterlimit=\"4\" fill=\"none\"/><line x1=\"23.51\" y1=\"17.83\" x2=\"59.47\" y2=\"53.79\" stroke=\"currentColor\" stroke-width=\"6.00009\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" stroke-miterlimit=\"4\" fill=\"none\"/></g><path d=\"M95.68 40.45 106.1 51.26 136.3 20.36\" stroke=\"currentColor\" stroke-width=\"6.00009\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" stroke-miterlimit=\"4\" fill=\"none\"/></g></g></svg>",
      "continuous": "<svg aria-hidden=\"true\" focusable=\"false\" viewBox=\"0 0 155.01 156.63\" xmlns=\"http://www.w3.org/2000/svg\"><g><g><g><path d=\"M1.91 91.67 49.16 57.09 93.39 71.7 107.49 31.53 126.14 35.16 149.39 4.79\" stroke=\"currentColor\" stroke-width=\"5.99992\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" fill=\"none\"/><path d=\"M127.17 3.1 151.92 3 152.01 28.23\" stroke=\"currentColor\" stroke-width=\"5.99992\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" fill=\"none\"/></g><rect x=\"3\" y=\"110.63\" width=\"26\" height=\"43\" stroke=\"currentColor\" stroke-width=\"5.99992\" stroke-linecap=\"butt\" fill=\"none\"/><rect x=\"43\" y=\"81.63\" width=\"26\" height=\"72\" stroke=\"currentColor\" stroke-width=\"5.99992\" stroke-linecap=\"butt\" fill=\"none\"/><rect x=\"84\" y=\"90.63\" width=\"26\" height=\"63\" stroke=\"currentColor\" stroke-width=\"5.99992\" stroke-linecap=\"butt\" fill=\"none\"/><rect x=\"126\" y=\"50.63\" width=\"26\" height=\"103\" stroke=\"currentColor\" stroke-width=\"5.99992\" stroke-linecap=\"butt\" fill=\"none\"/></g></g></svg>",
      "planning": "<svg aria-hidden=\"true\" focusable=\"false\" viewBox=\"0 0 155.52 155.89\" xmlns=\"http://www.w3.org/2000/svg\"><g><g><g><path d=\"M35.66 134.34 35.66 3.27 152.52 3 151.67 133.72C151.64 136.96 150.99 140.19 149.59 143.11 147.33 147.84 142.67 153.14 133.15 152.68 133.15 152.68 117.04 153.56 117.37 133.27L3.01 134.11C3.01 134.11 3.08 134.71 3.3 135.69 5.6 145.83 14.77 152.94 25.17 152.89L134.3 152.89\" stroke=\"currentColor\" stroke-width=\"5.99988\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" stroke-miterlimit=\"4\" fill=\"none\"/><g><line x1=\"69.84\" y1=\"32.03\" x2=\"119.64\" y2=\"31.47\" stroke=\"currentColor\" stroke-width=\"5.99988\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" stroke-miterlimit=\"4\" fill=\"none\"/><line x1=\"69.84\" y1=\"52.03\" x2=\"119.64\" y2=\"51.47\" stroke=\"currentColor\" stroke-width=\"5.99988\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" stroke-miterlimit=\"4\" fill=\"none\"/></g></g><circle cx=\"66.75\" cy=\"89.16\" r=\"7.5\" stroke=\"currentColor\" stroke-width=\"5.99988\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" stroke-miterlimit=\"4\" fill=\"none\"/><circle cx=\"122.75\" cy=\"88.66\" r=\"7.5\" stroke=\"currentColor\" stroke-width=\"5.99988\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" stroke-miterlimit=\"4\" fill=\"none\"/><path d=\"M65.01 79.86 64.81 69.14 123.38 68.64 123.77 80.26\" stroke=\"currentColor\" stroke-width=\"5.99988\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" stroke-miterlimit=\"4\" fill=\"none\"/></g></g></svg>",
      "book": "<svg aria-hidden=\"true\" focusable=\"false\" viewBox=\"0 0 107 155\" xmlns=\"http://www.w3.org/2000/svg\"><g><g><path d=\"M3 135.74 3 19.26C3 10.28 10.28 3 19.26 3L98.85 3C101.7 3 104 5.31 104 8.15L104 120.97 103.6 122.28C96.39 136.25 100.75 142.38 104 152L104 152C104 152 19.26 152 19.26 152 10.28 152 3 144.72 3 135.74Z\" stroke=\"currentColor\" stroke-width=\"5.99994\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" stroke-miterlimit=\"4\" fill=\"none\"/><path d=\"M4.97 139.96 4.97 135.96C4.97 127.79 11.59 121.17 19.76 121.17L103.97 121.17C103.97 121.17 103.54 121.92 103.54 121.92 98.27 131 98.44 142.25 103.97 151.17L103.97 151.17C103.97 151.17 16.18 151.17 16.18 151.17 9.99 151.17 4.97 146.15 4.97 139.96Z\" stroke=\"currentColor\" stroke-width=\"5.99994\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" stroke-miterlimit=\"4\" fill=\"none\"/><line x1=\"17.97\" y1=\"4.48\" x2=\"18.52\" y2=\"119.84\" stroke=\"currentColor\" stroke-width=\"5.99994\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" stroke-miterlimit=\"4\" fill=\"none\"/></g></g></svg>",
      "yes": "<svg aria-hidden=\"true\" focusable=\"false\" viewBox=\"0 0 156.12 146.19\" xmlns=\"http://www.w3.org/2000/svg\"><g><g><rect x=\"3\" y=\"46.75\" width=\"32.96\" height=\"96.44\" stroke=\"currentColor\" stroke-width=\"6.00009\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" stroke-miterlimit=\"4\" fill=\"none\"/><path d=\"M38.99 56.88C38.99 56.88 74.66 46.12 89.77 9.18 92.08 3.54 99.32 1.22 104.67 4.54 109.03 7.25 112.78 12.93 112.43 24.56 112.43 24.56 110.42 49.15 91.33 59.8L139.13 60.33C143.7 60.38 148.09 62.49 150.44 66.18 152.92 70.08 153.59 75.97 146.36 83.94 146.36 83.94 160.55 92.31 147.81 104.19 147.81 104.19 159.31 114.44 145.12 125.02 145.12 125.02 153.4 139.17 137.08 143.14L59.06 143.04C59.06 143.04 39.78 142.99 36.35 133.33\" stroke=\"currentColor\" stroke-width=\"6.00009\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" stroke-miterlimit=\"4\" fill=\"none\"/><line x1=\"148.18\" y1=\"83.17\" x2=\"120.16\" y2=\"83.53\" stroke=\"currentColor\" stroke-width=\"6.00009\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" stroke-miterlimit=\"4\" fill=\"none\"/><line x1=\"147.11\" y1=\"104.75\" x2=\"119.08\" y2=\"105.11\" stroke=\"currentColor\" stroke-width=\"6.00009\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" stroke-miterlimit=\"4\" fill=\"none\"/><line x1=\"147.47\" y1=\"125.66\" x2=\"119.44\" y2=\"126.01\" stroke=\"currentColor\" stroke-width=\"6.00009\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" stroke-miterlimit=\"4\" fill=\"none\"/></g></g></svg>",
      "no": "<svg aria-hidden=\"true\" focusable=\"false\" viewBox=\"0 0 156.12 146.19\" xmlns=\"http://www.w3.org/2000/svg\"><g><g><rect x=\"3\" y=\"3\" width=\"32.96\" height=\"96.44\" stroke=\"currentColor\" stroke-width=\"6.00009\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" stroke-miterlimit=\"4\" fill=\"none\" transform=\"matrix(-1 1.22465e-16 -1.22465e-16 -1 38.96 102.44)\"/><path d=\"M38.99 89.31C38.99 89.31 74.66 100.07 89.77 137.01 92.08 142.65 99.32 144.97 104.67 141.65 109.03 138.94 112.78 133.26 112.43 121.63 112.43 121.63 110.42 97.04 91.33 86.39L139.13 85.86C143.7 85.81 148.09 83.7 150.44 80.01 152.92 76.11 153.59 70.22 146.36 62.25 146.36 62.25 160.55 53.88 147.81 42 147.81 42 159.31 31.75 145.12 21.17 145.12 21.17 153.4 7.02 137.08 3.05L59.06 3.15C59.06 3.15 39.78 3.2 36.35 12.86\" stroke=\"currentColor\" stroke-width=\"6.00009\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" stroke-miterlimit=\"4\" fill=\"none\"/><line x1=\"148.18\" y1=\"63.02\" x2=\"120.16\" y2=\"62.67\" stroke=\"currentColor\" stroke-width=\"6.00009\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" stroke-miterlimit=\"4\" fill=\"none\"/><line x1=\"147.11\" y1=\"41.44\" x2=\"119.08\" y2=\"41.08\" stroke=\"currentColor\" stroke-width=\"6.00009\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" stroke-miterlimit=\"4\" fill=\"none\"/><line x1=\"147.47\" y1=\"20.53\" x2=\"119.44\" y2=\"20.18\" stroke=\"currentColor\" stroke-width=\"6.00009\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" stroke-miterlimit=\"4\" fill=\"none\"/></g></g></svg>",
      "download": "<svg aria-hidden=\"true\" focusable=\"false\" viewBox=\"0 0 132.02 114.09\" xmlns=\"http://www.w3.org/2000/svg\"><g><g><path d=\"M3 83.98 3 111.08 129.02 111.09 129.02 84.02\" stroke=\"currentColor\" stroke-width=\"5.99998\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" stroke-miterlimit=\"4\" fill=\"none\"/><g><path d=\"M89.12 69.92 66.03 93.01 43.02 70\" stroke=\"currentColor\" stroke-width=\"5.99998\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" stroke-miterlimit=\"4\" fill=\"none\"/><line x1=\"66.07\" y1=\"91.67\" x2=\"66.07\" y2=\"0\" stroke=\"currentColor\" stroke-width=\"5.99998\" stroke-linecap=\"butt\" stroke-linejoin=\"round\" stroke-miterlimit=\"4\" fill=\"none\"/></g></g></g></svg>"
  };
  function icon(name, cls) {
    var span = document.createElement("span");
    span.className = "icon" + (cls ? " " + cls : "");
    span.setAttribute("aria-hidden", "true");
    span.innerHTML = ICONS[name];
    return span;
  }

  var $ = function (id) { return document.getElementById(id); };
  function el(tag, attrs, text) {
    var e = document.createElement(tag);
    for (var k in (attrs || {})) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    return e;
  }
  function fmt(x, d) { return Number(x).toFixed(d); }
  function minus(t) { return String(t).replace(/^-/, "−"); }

  // ---------- Home: index grouped by metric type ----------
  var index = $("tool-index");
  heroExample();
  GROUPS.forEach(function (g) {
    var sec = el("section", { class: "group" });
    var head = el("div", { class: "group-head" });
    var h2 = el("h2"); h2.appendChild(icon(g.icon, "group-icon")); h2.appendChild(document.createTextNode(g.title));
    head.appendChild(h2);
    if (g.note) head.appendChild(el("p", null, g.note));
    sec.appendChild(head);
    var ul = el("ul", { class: "entries" });
    TOOLS.filter(function (t) { return t.group === g.id && !t.hidden; }).forEach(function (t) {
      var li = el("li");
      var a = el("a", { href: "#" + t.id });
      a.appendChild(icon(t.icon, "tile"));
      var txt = el("span", { class: "entry-text" });
      txt.appendChild(el("strong", null, t.short));
      txt.appendChild(el("span", { class: "entry-blurb" }, t.blurb || t.desc));
      a.appendChild(txt);
      li.appendChild(a);
      ul.appendChild(li);
    });
    sec.appendChild(ul);
    index.appendChild(sec);
  });

  // ---------- Home: live example (real numbers, same heat map as the simulator) ----------
  function heroExample() {
    var fig = $("hero-example");
    var r = Stats.sensitivityBinary({ calls: "150000", cr: "3.2", direction: "increase", testType: "Two-Tailed" });
    if (!r.ok) return;
    var keep = [0, 2, 4, 6, 8, 10]; // +1%, +2%, ..., +6% to keep the example compact
    var head = ["ON share"].concat(keep.map(function (i) { return r.gainLabels[i]; }));
    var rows = r.rows.map(function (row) {
      return [row.label.replace(" / ", " · ").split(" · ")[0]].concat(keep.map(function (i) { var c = row.cells[i]; return sigCell(fmt(c.p, 3), c.significant); }));
    });
    fig.appendChild(table(head, rows, { cls: "heat" }));
    fig.appendChild(el("figcaption", null, "p-values for 150,000 calls at 3.2% conversion. Green cells reach significance (two-tailed, p\u00a0≤\u00a00.10)."));
  }

  // ---------- Tool view ----------
  var current = null;

  // Text input; with isPct the box shows a fixed % sign and any % typed is removed
  function textInput(id, name, ph, isPct, numeric) {
    var input = el("input", { id: id, name: name, type: "text" });
    if (numeric) input.setAttribute("inputmode", "decimal");
    if (ph) input.setAttribute("placeholder", ph);
    if (!isPct) return input;
    input.addEventListener("input", function () {
      if (input.value.indexOf("%") !== -1) input.value = input.value.replace(/%/g, "");
    });
    var wrap = el("span", { class: "pct" });
    wrap.appendChild(input);
    wrap.appendChild(el("span", { class: "pct-sign", "aria-hidden": "true" }, "%"));
    return wrap;
  }

  function inputFor(f, id) {
    var input;
    if (f.type === "select") {
      input = el("select", { id: id, name: f.name });
      f.options.forEach(function (o) { input.appendChild(el("option", { value: o[0] }, o[1])); });
    } else if (f.type) {
      input = el("input", { id: id, name: f.name, type: f.type });
    } else {
      input = textInput(id, f.name, f.ph, f.pct, !f.text && !f.signed);
    }
    return input;
  }

  // Period comparison input grid: one column per period, each cell with its own inputs
  var PERIOD_LABELS = { Pre: "Pre", During: "During", Post: "Post" };
  function layout(form) {
    var p = form.querySelector("#f-periods");
    return { periods: p ? p.value : "2" };
  }
  function cellKeys(t, lay) {
    return { groups: [["", "Values"]], periods: lay.periods === "3" ? ["Pre", "During", "Post"] : ["Pre", "Post"] };
  }
  function didGrid(t, lay) {
    var k = cellKeys(t, lay);
    var tb = el("table", { class: "did-input", id: "did-grid" });
    var hr = el("tr");
    k.periods.forEach(function (per) { hr.appendChild(el("th", { scope: "col" }, PERIOD_LABELS[per])); });
    var thead = el("thead"); thead.appendChild(hr); tb.appendChild(thead);
    var tbody = el("tbody");
    k.groups.forEach(function (g) {
      var tr = el("tr");
      k.periods.forEach(function (per) {
        var td = el("td");
        t.cells.forEach(function (c) {
          var name = g[0] + per + c[0];
          var id = "f-" + name;
          td.appendChild(el("label", { for: id }, c[1]));
          var box = textInput(id, name, c[2], c[3], true);
          (box.tagName === "INPUT" ? box : box.querySelector("input")).setAttribute("aria-label", per + " period, " + c[1].toLowerCase() + (c[3] ? ", in percent" : ""));
          td.appendChild(box);
        });
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
    tb.appendChild(tbody);
    return tb;
  }
  // Values typed in the grid are remembered while the tool is open, so switching the number of periods back does not lose them.
  var gridMemory = {};
  function rebuildGrid(t) {
    var form = $("tool-form");
    var old = $("did-grid");
    if (old) Array.prototype.forEach.call(old.querySelectorAll("input"), function (i) { gridMemory[i.name] = i.value; });
    var grid = didGrid(t, layout(form));
    Array.prototype.forEach.call(grid.querySelectorAll("input"), function (i) { if (gridMemory[i.name] != null) i.value = gridMemory[i.name]; });
    if (old) old.replaceWith(grid);
    else form.querySelector(".actions").before(grid);
    $("result").innerHTML = "";
  }

  function fieldNames(t) {
    var names = t.fields.map(function (f) { return f.name; });
    if (t.cells) {
      var k = cellKeys(t, layout($("tool-form")));
      k.groups.forEach(function (g) { k.periods.forEach(function (p) { t.cells.forEach(function (c) { names.push(g[0] + p + c[0]); }); }); });
    }
    return names;
  }

  function showTool(t) {
    current = t;
    gridMemory = {};
    var group = GROUPS.filter(function (g) { return g.id === t.group; })[0];
    $("tool-group").textContent = "/ " + group.title;
    $("tool-title").textContent = "";
    $("tool-title").appendChild(icon(t.icon, "tile tile-lg"));
    $("tool-title").appendChild(document.createTextNode(t.title));
    $("tool-desc").textContent = t.desc;
    $("tool-ref").setAttribute("href", "#methods/" + t.ref);
    $("tool-ref").textContent = t.kind === "bmk" ? "How the schedule is built" : "How this test decides significance";
    document.title = t.title + " – Afiniti Queue Significance Suite";
    var form = $("tool-form");
    form.innerHTML = "";
    $("result").innerHTML = "";
    var layoutFields = t.fields.filter(function (f) { return f.layout; });
    var otherFields = t.fields.filter(function (f) { return !f.layout; });
    function addField(f) {
      var id = "f-" + f.name;
      var row = el("div", { class: "field" + (f.wide ? " wide" : "") });
      var lab = el("label", { for: id }, f.label);
      if (f.pct) lab.appendChild(el("span", { class: "sr-only" }, ", in percent"));
      row.appendChild(lab);
      var box = el("div");
      box.appendChild(inputFor(f, id));
      if (f.help) box.appendChild(el("p", { class: "help" }, f.help));
      row.appendChild(box);
      form.appendChild(row);
    }
    layoutFields.forEach(addField);
    if (t.cells) form.appendChild(el("div", { id: "did-slot" }));
    otherFields.forEach(addField);
    var actions = el("div", { class: "actions" });
    actions.appendChild(el("button", { type: "submit" }, t.kind === "bmk" ? "Generate schedule" : "Run test"));
    actions.appendChild(el("button", { type: "reset", class: "quiet" }, "Clear"));
    form.appendChild(actions);
    if (t.cells) {
      $("did-slot").replaceWith(didGrid(t, layout(form)));
      layoutFields.forEach(function (f) { $("f-" + f.name).addEventListener("change", function () { rebuildGrid(t); }); });
    }
  }

  $("tool-form").addEventListener("reset", function () {
    $("result").innerHTML = "";
    gridMemory = {};
    if (current && current.cells) setTimeout(function () { var g = $("did-grid"); if (g) g.remove(); rebuildGrid(current); }, 0);
  });
  $("tool-form").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var values = {};
    fieldNames(current).forEach(function (n) { values[n] = $("f-" + n).value; });
    var out = $("result");
    out.innerHTML = "";
    var r;
    try { r = current.run(values); } catch (e) { r = { ok: false, error: "Unexpected error: " + e.message }; }
    if (!r.ok) { out.appendChild(el("p", { class: "error" }, r.error)); return; }
    if (current.kind === "sim") renderSim(out, r);
    else if (current.kind === "val") renderVal(out, r);
    else if (current.kind === "did") renderDid(out, r);
    else renderBmk(out, r, values.fileName);
    out.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  });

  // ---------- Tables (booktabs style) ----------
  function table(columns, rows, opts) {
    opts = opts || {};
    var tb = el("table", { class: "book" + (opts.cls ? " " + opts.cls : "") });
    if (opts.caption) tb.appendChild(el("caption", null, opts.caption));
    var tr = el("tr");
    columns.forEach(function (c, i) { tr.appendChild(el("th", { scope: "col", class: i === 0 ? "label" : "" }, c)); });
    var thead = el("thead"); thead.appendChild(tr); tb.appendChild(thead);
    var tbody = el("tbody");
    rows.forEach(function (r) {
      var row = el("tr");
      r.forEach(function (v, i) {
        var cell = (v && typeof v === "object") ? v : { text: v };
        var node = i === 0 ? el("th", { scope: "row", class: "label" }, String(cell.text)) : el("td", null, String(cell.text));
        if (cell.cls) node.className += (node.className ? " " : "") + cell.cls;
        row.appendChild(node);
      });
      tbody.appendChild(row);
    });
    tb.appendChild(tbody);
    var wrap = el("div", { class: "table-wrap" });
    wrap.appendChild(tb);
    return wrap;
  }
  function sigCell(text, significant) { return { text: text, cls: significant ? "sig" : "nsig" }; }

  function legend(alpha) {
    var p = el("p", { class: "legend" });
    p.appendChild(el("span", { class: "key sig" }, "p\u00a0≤\u00a0" + alpha));
    p.appendChild(document.createTextNode(" significant  "));
    p.appendChild(el("span", { class: "key nsig" }, "p > " + alpha));
    p.appendChild(document.createTextNode(" not significant"));
    return p;
  }

  // ---------- Simulators ----------
  function renderSim(out, r) {
    out.appendChild(el("p", { class: "summary" }, r.summary));
    if (r.type === "grid") {
      var head = ["ON share"].concat(r.gainLabels);
      function grid(value, colored) {
        return r.rows.map(function (row) {
          return [row.label].concat(row.cells.map(function (c) { return colored ? sigCell(value(c), c.significant) : value(c); }));
        });
      }
      out.appendChild(table(head, grid(function (c) { return fmt(c.p, 3); }, true), { caption: "p-value", cls: "grid heat" }));
      out.appendChild(legend(r.alpha));
      out.appendChild(table(head, grid(function (c) { return fmt(c.z, 3); }, false), { caption: "z-score", cls: "grid" }));
      out.appendChild(table(head, grid(function (c) { return fmt(c.se, r.seDigits); }, false), { caption: "Standard error", cls: "grid" }));
    } else {
      out.appendChild(table(r.columns, r.rows.map(function (x) {
        return [x.scenario, x.se, fmt(x.z, 3), sigCell(fmt(x.p, 3), x.significant)];
      })));
      out.appendChild(legend(r.alpha));
    }
  }

  // ---------- Validators ----------
  // The answer first: status, then the p-value large, then the rule it was judged by
  function verdict(out, r) {
    var v = el("div", { class: "verdict " + (r.pass ? "sig" : "nsig") });
    var st = el("span", { class: "status" });
    st.appendChild(icon(r.pass ? "yes" : "no"));
    st.appendChild(document.createTextNode(r.pass ? "Significant" : "Not significant"));
    v.appendChild(st);
    var big = el("p", { class: "pvalue" });
    big.appendChild(el("span", { class: "p-label" }, "p ="));
    big.appendChild(document.createTextNode(" " + fmt(r.p, 3)));
    v.appendChild(big);
    v.appendChild(el("p", { class: "rule" }, r.summary));
    out.appendChild(v);
  }

  function renderVal(out, r) {
    verdict(out, r);
    out.appendChild(table(["Statistic", "Value"], [["p-value", fmt(r.p, 3)], ["z-score", minus(fmt(r.z, 3))]], { cls: "narrow" }));
  }

  function renderDid(out, r) {
    var pct = r.unit === "pp";
    function v(x) { return (x < 0 ? "−" : "") + (pct ? fmt(Math.abs(x) * 100, 2) + "%" : fmt(Math.abs(x), 2)); }
    function d(x) { return (x >= 0 ? "+" : "−") + (pct ? fmt(Math.abs(x) * 100, 2) + " pp" : fmt(Math.abs(x), 2)); }
    function seText(x) { return pct ? fmt(x * 100, 3) + " pp" : fmt(x, 3); }
    if (r.comparisons.length === 1) verdict(out, r);
    else out.appendChild(el("p", { class: "summary" }, r.summary));

    out.appendChild(table(["Period", pct ? "Conversion rate" : "Mean", "Calls"], r.periods.map(function (p) {
      return [p, v(r.cells[p].mean), String(Math.trunc(r.cells[p].n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",")];
    }), { cls: "narrow" }));

    out.appendChild(table(["Comparison", "Change", "Standard error", "z-score", "p-value"], r.comparisons.map(function (c) {
      return [c.label, d(c.estimate), seText(c.se), minus(fmt(c.z, 3)), sigCell(fmt(c.p, 3), c.pass)];
    })));
    out.appendChild(legend(r.alpha));
  }

  // ---------- Benchmark schedule ----------
  function renderBmk(out, r, fileName) {
    if (!r.rows.length) { out.appendChild(el("p", { class: "error" }, "No block starts inside the schedule period. Check the dates.")); return; }
    var name = String(fileName || "").trim().replace(/[^A-Za-z0-9 _-]+/g, "_").replace(/_+/g, "_").replace(/^[_ ]+|[_ ]+$/g, "") || "benchmark_schedule";
    out.appendChild(el("p", { class: "summary" }, r.rows.length + " blocks (" + r.cycleType + "), from " + r.rows[0].startText + " to " + r.rows[r.rows.length - 1].endText + ". The download started; use the button if it did not."));
    var btn = el("button", { type: "button", class: "with-icon" });
    btn.appendChild(icon("download"));
    btn.appendChild(document.createTextNode("Download " + name + ".xlsx"));
    btn.addEventListener("click", function () { downloadXlsx(r, name); });
    out.appendChild(btn);
    out.appendChild(table(r.columns, r.rows.slice(0, 20).map(function (x) {
      return [x.startText, x.endText, x.benchmark ? "TRUE" : "FALSE", x.onOff];
    }), { caption: "First 20 blocks" }));
    downloadXlsx(r, name);
  }

  // Dates go in as Excel serial numbers with a date format, so the browser's time zone cannot shift them.
  function serial(t) { return t / 86400000 + 25569; }
  function downloadXlsx(r, name) {
    if (typeof XLSX === "undefined") { $("result").appendChild(el("p", { class: "error" }, "The Excel library did not load. Reload the page and try again.")); return; }
    var aoa = [r.columns];
    r.rows.forEach(function (x) { aoa.push([serial(x.start), serial(x.end), x.benchmark, x.onOff]); });
    var ws = XLSX.utils.aoa_to_sheet(aoa);
    for (var i = 1; i < aoa.length; i++) {
      ["A", "B"].forEach(function (c) { var cell = ws[c + (i + 1)]; cell.t = "n"; cell.z = "yyyy-mm-dd hh:mm:ss"; });
    }
    ws["!cols"] = [{ wch: 20 }, { wch: 20 }, { wch: 11 }, { wch: 7 }];
    var wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Sheet1");
    XLSX.writeFile(wb, name + ".xlsx");
  }

  // ---------- Source link ----------
  // On GitHub Pages (<owner>.github.io/<repo>/) the repository is github.com/<owner>/<repo>,
  // so each copy of the site links to its own repository without hard-coding an account.
  (function () {
    var m = /^([a-z0-9-]+)\.github\.io$/i.exec(location.hostname);
    var repo = location.pathname.split("/").filter(Boolean)[0];
    var link = $("source-link");
    if (m && repo) link.href = "https://github.com/" + m[1] + "/" + repo;
    else link.parentNode.hidden = true;
  })();

  // ---------- Routing (#tool-id) ----------
  // Routes: #<tool-id>, #methods, #methods/<section>; anything else shows the index
  function route() {
    var id = location.hash.replace(/^#/, "");
    var parts = id.split("/");
    var t = TOOLS.filter(function (x) { return x.id === id && !x.hidden; })[0];
    var methods = parts[0] === "methods";
    $("home").hidden = !!t || methods;
    $("tool").hidden = !t;
    $("methods").hidden = !methods;
    if (t) showTool(t);
    else current = null;
    if (methods) document.title = "How significance is decided – Afiniti Queue Significance Suite";
    else if (!t) document.title = "Afiniti Queue Significance Suite";
    var target = methods && parts[1] ? document.getElementById("m-" + parts[1]) : null;
    Array.prototype.forEach.call(document.querySelectorAll(".methods section"), function (sec) { sec.classList.toggle("current", sec === target); });
    if (target) target.scrollIntoView({ block: "start" });
    else window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", route);
  route();
})();
