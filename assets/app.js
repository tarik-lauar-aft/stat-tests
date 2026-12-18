/* Stat Tests: page logic. Calculations live in stats.js. */
(function () {
  "use strict";

  var TEST_TYPE = { name: "testType", label: "Test type", type: "select", options: [["Two-Tailed", "Two-tailed (p < 0.10)"], ["Single-Tailed", "Single-tailed, ON > OFF (p < 0.05)"]] };

  var TOOLS = [
    {
      id: "binary-simulator", title: "Binary simulator without gain estimate", kind: "sim",
      desc: "Checks a new queue's viability without a gain estimate. Lists which ON/OFF splits (80/20 to 50/50) and which gains (2% to 6%) would reach significance.",
      fields: [{ name: "calls", label: "Call volume", ph: "e.g. 20,000" }, { name: "cr", label: "Conversion rate (CR)", ph: "e.g. 5%" }, TEST_TYPE],
      run: function (v) { return Stats.simulateBinary(v); }
    },
    {
      id: "binary-simulator-gain", title: "Binary simulator with gain estimate", kind: "sim",
      desc: "Checks a new queue's viability for an expected gain. Lists which ON/OFF splits would reach significance.",
      fields: [{ name: "calls", label: "Call volume", ph: "e.g. 20,000" }, { name: "cr", label: "Conversion rate (CR)", ph: "e.g. 5%" }, { name: "gain", label: "Estimated gain", ph: "e.g. 4%" }, TEST_TYPE],
      run: function (v) { return Stats.simulateBinary(v); }
    },
    {
      id: "binary-validator", title: "Binary validator", kind: "val",
      desc: "Checks whether an existing queue still holds statistical significance. Two-proportion z-test with pooled standard error.",
      fields: [{ name: "onCalls", label: "ON call volume", ph: "e.g. 80,000" }, { name: "onCr", label: "ON conversion rate", ph: "e.g. 5.4%" }, { name: "offCalls", label: "OFF call volume", ph: "e.g. 20,000" }, { name: "offCr", label: "OFF conversion rate", ph: "e.g. 5%" }, TEST_TYPE],
      run: function (v) { return Stats.validateBinary(v); }
    },
    {
      id: "continuous-simulator", title: "Continuous simulator without gain estimate", kind: "sim",
      desc: "Same as the binary simulator, for a continuous metric such as revenue per call.",
      fields: [{ name: "calls", label: "Call volume", ph: "e.g. 20,000" }, { name: "revCall", label: "Revenue per call", ph: "e.g. 50" }, { name: "stdRevCall", label: "Std dev of revenue per call", ph: "e.g. 120" }, TEST_TYPE],
      run: function (v) { return Stats.simulateContinuous(v); }
    },
    {
      id: "continuous-simulator-gain", title: "Continuous simulator with gain estimate", kind: "sim",
      desc: "Same as the binary simulator with gain, for a continuous metric such as revenue per call.",
      fields: [{ name: "calls", label: "Call volume", ph: "e.g. 20,000" }, { name: "revCall", label: "Revenue per call", ph: "e.g. 50" }, { name: "stdRevCall", label: "Std dev of revenue per call", ph: "e.g. 120" }, { name: "gain", label: "Estimated gain", ph: "e.g. 4%" }, TEST_TYPE],
      run: function (v) { return Stats.simulateContinuous(v); }
    },
    {
      id: "continuous-validator", title: "Continuous validator", kind: "val",
      desc: "Checks whether an existing queue still holds statistical significance on a continuous metric. z-test for the difference in means, unpooled standard error.",
      fields: [{ name: "onCalls", label: "ON call volume", ph: "e.g. 80,000" }, { name: "onRevCall", label: "ON revenue per call", ph: "e.g. 51.3" }, { name: "onStdRevCall", label: "ON std dev of revenue per call", ph: "e.g. 100" }, { name: "offCalls", label: "OFF call volume", ph: "e.g. 20,000" }, { name: "offRevCall", label: "OFF revenue per call", ph: "e.g. 50" }, { name: "offStdRevCall", label: "OFF std dev of revenue per call", ph: "e.g. 105" }, TEST_TYPE],
      run: function (v) { return Stats.validateContinuous(v); }
    },
    {
      id: "benchmark-planning", title: "Benchmark planning generator", kind: "bmk",
      desc: "Generates the ON/OFF schedule for a period and downloads it as an Excel file. The end date is not included: the schedule covers blocks that start before 00:00 of that day.",
      fields: [
        { name: "cycleMinutes", label: "Cycle duration (minutes)", ph: "e.g. 60" },
        { name: "onPct", label: "ON share of the cycle", ph: "e.g. 80%" },
        { name: "configStart", label: "Queue configuration start date", type: "date" },
        { name: "planStart", label: "Planning start date", type: "date" },
        { name: "planEnd", label: "Planning end date (not included)", type: "date" },
        { name: "fileName", label: "File name (without extension)", ph: "e.g. queue_plan_jan" },
        { name: "cycleType", label: "Cycle type", type: "select", options: [["BIGEPOCH", "BIGEPOCH (continuous)"], ["EPOCH", "EPOCH (cut at midnight)"]] }
      ],
      run: function (v) { return Stats.benchmarkPlanning(v); }
    }
  ];

  var $ = function (id) { return document.getElementById(id); };
  function el(tag, attrs, text) {
    var e = document.createElement(tag);
    for (var k in (attrs || {})) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    return e;
  }

  // ---------- Home ----------
  var list = $("tool-list");
  TOOLS.forEach(function (t) {
    var a = el("a", { href: "#" + t.id, class: "tool-card" });
    a.appendChild(el("strong", null, t.title));
    a.appendChild(el("span", null, t.desc));
    list.appendChild(a);
  });

  // ---------- Tool view ----------
  var current = null;
  function showTool(t) {
    current = t;
    $("tool-title").textContent = t.title;
    $("tool-desc").textContent = t.desc;
    document.title = t.title + " · Stat Tests";
    var form = $("tool-form");
    form.innerHTML = "";
    $("result").innerHTML = "";
    t.fields.forEach(function (f) {
      var id = "f-" + f.name;
      var row = el("div", { class: "field" });
      row.appendChild(el("label", { for: id }, f.label));
      var input;
      if (f.type === "select") {
        input = el("select", { id: id, name: f.name });
        f.options.forEach(function (o) { input.appendChild(el("option", { value: o[0] }, o[1])); });
      } else {
        input = el("input", { id: id, name: f.name, type: f.type || "text", inputmode: f.type ? "" : "decimal" });
        if (f.ph) input.setAttribute("placeholder", f.ph);
      }
      row.appendChild(input);
      form.appendChild(row);
    });
    var actions = el("div", { class: "actions" });
    actions.appendChild(el("button", { type: "submit" }, t.kind === "bmk" ? "Generate planning" : "Run test"));
    actions.appendChild(el("button", { type: "reset", class: "secondary" }, "Clear"));
    form.appendChild(actions);
    var first = form.querySelector("input");
    if (first) first.focus();
  }

  $("tool-form").addEventListener("reset", function () { $("result").innerHTML = ""; });
  $("tool-form").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var values = {};
    current.fields.forEach(function (f) { values[f.name] = $("f-" + f.name).value; });
    var out = $("result");
    out.innerHTML = "";
    var r;
    try { r = current.run(values); } catch (e) { r = { ok: false, error: "Unexpected error: " + e.message }; }
    if (!r.ok) { out.appendChild(el("p", { class: "error" }, r.error)); return; }
    if (current.kind === "sim") renderSim(out, r);
    else if (current.kind === "val") renderVal(out, r);
    else renderBmk(out, r, values.fileName);
  });

  function table(columns, rows) {
    var tb = el("table");
    var tr = el("tr");
    columns.forEach(function (c) { tr.appendChild(el("th", null, c)); });
    var thead = el("thead"); thead.appendChild(tr); tb.appendChild(thead);
    var tbody = el("tbody");
    rows.forEach(function (r) {
      var row = el("tr");
      r.forEach(function (v) { row.appendChild(el("td", null, String(v))); });
      tbody.appendChild(row);
    });
    tb.appendChild(tbody);
    return tb;
  }

  function renderSim(out, r) {
    out.appendChild(el("h2", null, r.summary));
    if (r.rows.length) out.appendChild(table(r.columns, r.rows.map(function (x) { return [x.scenario, x.se, x.z, x.p]; })));
    else out.appendChild(el("p", { class: "muted" }, "No scenario reaches significance with these inputs."));
  }

  function renderVal(out, r) {
    var box = el("div", { class: "verdict " + (r.pass ? "pass" : "fail") });
    box.appendChild(el("strong", null, r.pass ? "Significant" : "Not significant"));
    box.appendChild(el("span", null, "p-value " + r.p + " · z " + Stats.round(r.z, 3)));
    out.appendChild(box);
    out.appendChild(el("p", null, r.summary));
  }

  function renderBmk(out, r, fileName) {
    if (!r.rows.length) { out.appendChild(el("p", { class: "error" }, "No block starts inside the planning period.")); return; }
    var name = String(fileName || "").trim().replace(/[^A-Za-z0-9 _-]+/g, "_").replace(/_+/g, "_").replace(/^[_ ]+|[_ ]+$/g, "") || "benchmark_planning";
    out.appendChild(el("h2", null, r.rows.length + " blocks (" + r.cycleType + ") from " + r.rows[0].startText + " to " + r.rows[r.rows.length - 1].endText + "."));
    var btn = el("button", { type: "button" }, "Download " + name + ".xlsx");
    btn.addEventListener("click", function () { downloadXlsx(r, name); });
    out.appendChild(btn);
    out.appendChild(el("h3", null, "Sample (first 20 rows)"));
    out.appendChild(table(r.columns, r.rows.slice(0, 20).map(function (x) { return [x.startText, x.endText, x.benchmark ? "TRUE" : "FALSE", x.onOff]; })));
    downloadXlsx(r, name);
  }

  // Dates go in as Excel serial numbers with a date format, so the browser's time zone cannot shift them.
  function serial(t) { return t / 86400000 + 25569; }
  function downloadXlsx(r, name) {
    if (typeof XLSX === "undefined") { alertBox("The Excel library did not load. Check your connection and try again."); return; }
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
  function alertBox(msg) { $("result").appendChild(el("p", { class: "error" }, msg)); }

  // ---------- Routing (#tool-id) ----------
  function route() {
    var id = location.hash.replace(/^#/, "");
    var t = TOOLS.filter(function (x) { return x.id === id; })[0];
    $("home").hidden = !!t;
    $("tool").hidden = !t;
    if (t) showTool(t);
    else { current = null; document.title = "Stat Tests"; }
    window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", route);
  route();
})();
