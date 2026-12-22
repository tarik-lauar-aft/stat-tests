/* Stat Tests: page logic. Calculations live in stats.js. */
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

  // Icons: Lucide (ISC license, https://lucide.dev), inlined so nothing is loaded from outside
  var ICONS = {
      "grid": "<rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\" /><path d=\"M3 9h18\" /><path d=\"M3 15h18\" /><path d=\"M9 3v18\" /><path d=\"M15 3v18\" />",
      "target": "<circle cx=\"12\" cy=\"12\" r=\"10\" /><circle cx=\"12\" cy=\"12\" r=\"6\" /><circle cx=\"12\" cy=\"12\" r=\"2\" />",
      "check-badge": "<path d=\"M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76\" /><path d=\"m16 9-5.5 5.5L8 12\" />",
      "periods": "<path d=\"M6 5h12\" /><path d=\"M4 12h10\" /><path d=\"M12 19h8\" />",
      "schedule": "<rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\" /><path d=\"M16 2v3\" /><path d=\"M3 9h18\" /><path d=\"M8 2v3\" /><path d=\"M17 13h-6\" /><path d=\"M13 17H7\" /><path d=\"M7 13h.01\" /><path d=\"M17 17h.01\" />",
      "binary": "<rect x=\"14\" y=\"14\" width=\"4\" height=\"6\" rx=\"2\" /><rect x=\"6\" y=\"4\" width=\"4\" height=\"6\" rx=\"2\" /><path d=\"M6 20h4\" /><path d=\"M14 10h4\" /><path d=\"M6 14h2v6\" /><path d=\"M14 4h2v6\" />",
      "continuous": "<path d=\"M3 3v16a2 2 0 0 0 2 2h16\" /><path d=\"M7 16c.5-2 1.5-7 4-7 2 0 2 3 4 3 2.5 0 4.5-5 5-7\" />",
      "planning": "<path d=\"M8 2v3\" /><path d=\"M16 2v3\" /><rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\" /><path d=\"M3 9h18\" /><path d=\"M8 13h.01\" /><path d=\"M12 13h.01\" /><path d=\"M16 13h.01\" /><path d=\"M8 17h.01\" /><path d=\"M12 17h.01\" /><path d=\"M16 17h.01\" />",
      "book": "<path d=\"M12 5v16\" /><path d=\"M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z\" />",
      "yes": "<circle cx=\"12\" cy=\"12\" r=\"10\" /><path d=\"m16 9-5.5 5.5L8 12\" />",
      "no": "<circle cx=\"12\" cy=\"12\" r=\"10\" /><path d=\"m15 9-6 6\" /><path d=\"m9 9 6 6\" />",
      "download": "<path d=\"M12 15V3\" /><path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4\" /><path d=\"m7 10 5 5 5-5\" />"
  };
  function icon(name, cls) {
    var span = document.createElement("span");
    span.className = "icon" + (cls ? " " + cls : "");
    span.setAttribute("aria-hidden", "true");
    span.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">' + ICONS[name] + "</svg>";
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
    document.title = t.title + " – Stat Tests";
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
    if (methods) document.title = "How significance is decided – Stat Tests";
    else if (!t) document.title = "Stat Tests";
    var target = methods && parts[1] ? document.getElementById("m-" + parts[1]) : null;
    Array.prototype.forEach.call(document.querySelectorAll(".methods section"), function (sec) { sec.classList.toggle("current", sec === target); });
    if (target) target.scrollIntoView({ block: "start" });
    else window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", route);
  route();
})();
