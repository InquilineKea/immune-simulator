"use strict";

(() => {
  const { analysis, spatial, clamp, mix, V } = Lumen;
  const $ = id => document.getElementById(id);
  const colors = ["#89f4df", "#ffa775", "#9bbcff", "#f7df83", "#ef90b3", "#ade089", "#c7a6fb"];
  const fmt = (v, k = 2) => Number.isFinite(v) ? v.toFixed(k) : "\u2014";
  const pct = (v, k = 1) => Number.isFinite(v) ? fmt(100 * v, k) + "%" : "\u2014";
  const legend = labels => `<div class="legend">${labels.map((l, i) =>
    `<span style="--ink:${colors[i]}">${l}</span>`).join("")}</div>`;
  function chart(id, h, desc) {
    return `<canvas id="${id}" class="plot" role="img" aria-label="${desc}" width="1120" height="${2 * h}"></canvas>`;
  }
  function context(id) {
    const el = $(id), ctx = el.getContext("2d");
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.clearRect(0, 0, 560, el.height / 2);
    ctx.lineWidth = 1;
    ctx.font = '12px Menlo, Consolas, monospace';
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#c4d5df";
    return ctx;
  }
  function line(ctx, x0, y0, x1, y1, color = "#b4e7eb29") {
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.strokeStyle = color;
    ctx.stroke();
  }
  function traces(id, series, xMax, yMax, xLabel, cursor = null) {
    const ctx = context(id), h = $(id).height / 2, bottom = h - 32;
    const x = t => 52 + 485 * t / xMax, y = v => bottom - (bottom - 12) * v / yMax;
    ctx.textAlign = "right";
    for (let i = 0; i <= 4; i++) {
      const v = i * yMax / 4;
      line(ctx, 52, y(v), 537, y(v));
      ctx.fillText(fmt(v, yMax < 1 ? 2 : yMax <= 10 ? 1 : 0), 44, y(v) + 4);
    }
    ctx.textAlign = "center";
    for (let i = 0; i <= 5; i++) ctx.fillText(fmt(xMax * i / 5, 0), x(xMax * i / 5), bottom + 17);
    ctx.textAlign = "right";
    ctx.fillText(xLabel, 539, h - 1);
    if (cursor != null) line(ctx, x(cursor), 8, x(cursor), bottom, "#f3fcff99");
    ctx.lineWidth = 2.2;
    series.forEach((values, i) => {
      ctx.strokeStyle = colors[i];
      ctx.beginPath();
      values.forEach((v, j) => ctx.lineTo(x(xMax * j / (values.length - 1)), y(v)));
      ctx.stroke();
      if (cursor == null) return;
      ctx.fillStyle = colors[i];
      ctx.beginPath();
      ctx.arc(x(cursor), y(values[Math.round(cursor * (values.length - 1) / xMax)]), 4, 0, 2 * Math.PI);
      ctx.fill();
    });
  }
  function metrics(items) {
    return `<dl class="stats">${items.map(([name, value]) =>
      `<div><dt>${name}</dt><dd>${value}</dd></div>`).join("")}</dl>`;
  }
  function sliders(object, specs, changed) {
    $("sliders").innerHTML = specs.map(([id, title, min, max, step]) =>
      `<label class="slide"><span>${title}<output id="display-${id}">${object[id]}</output></span>
        <input type="range" id="lab-${id}" min="${min}" max="${max}" step="${step}" value="${object[id]}"></label>`).join("");
    for (const [id] of specs) {
      $("lab-" + id).oninput = e => {
        object[id] = e.target.valueAsNumber;
        $("display-" + id).textContent = object[id];
        changed(id);
      };
    }
  }
  function layout(graphs, widgets, more) {
    $("study").innerHTML = `<div class="labGrid"><div class="figures">${graphs}</div>
      <div class="settings">${widgets}</div></div>${more || ""}`;
  }
  function heatmap(model) {
    const W = 152, H = 85, data = new Float64Array(W * H);
    const xMin = Math.min(-3, Math.floor(Math.min(...model.eigen) - 0.1)), xMax = 1, extent = 1.6;
    const x = i => mix(xMin, xMax, i / (W - 1)), y = j => extent * (1 - 2 * j / (H - 1));
    for (let j = 0; j <= (H - 1) / 2; j++) {
      for (let i = 0; i < W; i++) {
        data[i + W * j] = data[i + W * (H - 1 - j)] = model.sigma(x(i), y(j));
      }
    }
    const sx = 479 / W, sy = 232 / H, left = 52, top = 12;
    const screen = r => left + sx * (0.5 + (W - 1) * (r - xMin) / (xMax - xMin));
    const palette = [[13, 28, 49], [19, 72, 109], [16, 142, 152], [119, 220, 185], [255, 212, 119]];
    function paint(epsilon) {
      const ctx = context("plane");
      for (let i = 0; i < W; i++) {
        for (let j = 0; j < H; j++) {
          const id = j * W + i, value = data[id];
          const u = clamp((0.5 - Math.log10(Math.max(1e-8, value))) / 2.8) * 3.999;
          const k = Math.floor(u);
          const rgb = palette[k].map((v, c) => Math.round(mix(v, palette[k + 1][c], u - k)));
          const edge = (i && (value <= epsilon) !== (data[id - 1] <= epsilon)) ||
            (j && (value <= epsilon) !== (data[id - W] <= epsilon));
          ctx.fillStyle = edge ? "#ffffff" : `rgb(${rgb.join(",")})`;
          ctx.fillRect(left + i * sx, top + j * sy, sx + 0.5, sy + 0.5);
        }
      }
      const y0 = top + H * sy / 2;
      line(ctx, left, y0, left + W * sx, y0, "#fff6");
      line(ctx, screen(0), top, screen(0), top + H * sy, "#f9a486");
      ctx.fillStyle = "#d6e7f2";
      ctx.textAlign = "center";
      for (let i = xMin; i <= xMax; i++) ctx.fillText(String(i), screen(i), 262);
      ctx.fillText("Re z", 296, 278);
      ctx.textAlign = "right";
      for (const s of [-1, 0, 1]) ctx.fillText(String(s), 43, y0 - s * 116 / extent + 4);
      ctx.fillText("Im z", 44, 22);
      ctx.lineWidth = 2;
      for (const lambda of model.eigen) {
        const cx = screen(lambda);
        line(ctx, cx - 4, y0 - 4, cx + 4, y0 + 4, "#102032");
        line(ctx, cx - 4, y0 + 4, cx + 4, y0 - 4, "#102032");
      }
    }
    $("plane").onpointermove = e => {
      const b = e.currentTarget.getBoundingClientRect();
      const r = x(clamp(((e.clientX - b.left) * 560 / b.width - left) / sx, 0, W - 1));
      const s = y(clamp(((e.clientY - b.top) * 287 / b.height - top) / sy, 0, H - 1));
      $("spectralPoint").textContent = `z = ${fmt(r)} ${s >= 0 ? "+" : "-"} ${fmt(Math.abs(s))}i    \u03c3min = ${fmt(model.sigma(r, s), 4)}`;
    };
    return paint;
  }

  function signaling(save) {
    const settings = { input: 0, coupling: 1.4, spill: 0.8, resolution: 1, epsilon: 0.1 };
    layout(`<h3>Jacobian pseudospectrum</h3>
      ${chart("plane", 287, "Complex plane showing the smallest singular value and eigenvalues")}
      <div class="scale"><span>Low gain</span><i></i><span>High gain</span></div>
      <div class="dataCode" id="spectralPoint"></div>
      <h3>Nonlinear pulse response</h3>${legend(["JAK\u2013STAT", "Inflammasome", "Resolution"])}
      ${chart("response", 160, "Deviation from the pre-pulse equilibrium versus model time")}`,
    `<div id="signalStats"></div><div id="sliders"></div>
      <p>White: selected &epsilon; boundary. Crosses: eigenvalues. Coral: Re&nbsp;z&nbsp;=&nbsp;0. Hover to inspect a point.</p>
      <button class="small glass" id="saveLab">Export response CSV</button>`,
    `<details><summary>Equilibrium, Jacobian and assumptions</summary>
      <p>This is a separate seven-node model, not a fit to the game. Tonic drive sets a steady state. Couplings feed forward through tanh; all nodes have linear and cubic loss. Resolution also damps the inflammasome. The triangular Jacobian is stable by construction. Change coupling to explore transient growth without changing that guarantee.</p>
      <div class="formula">dx/dt = b u + W tanh(x) &minus; &Lambda;x &minus; 0.08x&sup3; &minus; resolution &middot; x<sub>6</sub>x<sub>7</sub> e<sub>7</sub></div>
      <p>Heat map: log resolvent 2-norm. Membership: &sigma;<sub>min</sub>(zI &minus; J) &le; &epsilon;. Linear gain is the largest sampled norm of exp(tJ) over 0&ndash;20, not the stimulus-specific response. A +0.35 pulse lasts 0.5 model time. The three lines are changes from equilibrium. Recovery is sustained return to 5% of peak displacement within the window; collateral activity is the positive inflammasome area.</p>
      <div id="matrix"></div></details>`);
    let model, paint, timer;
    function refresh() {
      model = analysis.responses(settings);
      paint = heatmap(model);
      paint(settings.epsilon);
      const signals = [3, 6, 5].map(i => model.samples.map(s => s.change[i]));
      traces("response", signals, 20, Math.ceil(Math.max(...signals.flat()) * 20) / 20, "time");
      $("spectralPoint").textContent = `Max Re \u03bb = ${fmt(model.alpha)}   /   ${model.amp > 1.001 ? "Stable with transient gain" : "Stable; no sampled gain"}`;
      $("signalStats").innerHTML = metrics([["Peak linear gain", `${fmt(model.amp)}&times;`],
        ["Peak STAT change", fmt(model.peak, 3)], ["Collateral area", fmt(model.area, 3)],
        ["Recovery time", model.recovery > 19.5 ? "&gt;19.5" : fmt(model.recovery, 1)]]);
      $("matrix").innerHTML = `<table><caption>Equilibrium and partial derivatives, columns in row order</caption><tbody>${
        model.J.map((row, i) => `<tr><th>${i + 1}. ${analysis.names[i]}<br>x* = ${fmt(model.state[i], 3)}</th>` +
          row.map(v => `<td>${Math.abs(v) < 1e-6 ? "0" : fmt(v)}</td>`).join("") + "</tr>").join("")}</tbody></table>`;
    }
    sliders(settings, [
      ["input", "Tonic drive", 0, 1, 0.05], ["coupling", "Feed-forward gain", 0, 2.6, 0.05],
      ["spill", "Inflammatory coupling", 0, 2, 0.05], ["resolution", "Resolution strength", 0, 2.5, 0.05],
      ["epsilon", "Contour \u03b5", 0.01, 0.7, 0.01]
    ], id => {
      if (id === "epsilon") { paint(settings.epsilon); return; }
      clearTimeout(timer);
      timer = setTimeout(refresh, 65);
    });
    $("saveLab").onclick = () => save("immune-simulator-signaling.csv", [["time", "linear_gain", ...analysis.names].join(","),
      ...model.samples.map(s => [s.t, s.envelope, ...s.change].join(","))].join("\n"));
    refresh();
    return () => clearTimeout(timer);
  }

  function repertoire(save) {
    const cfg = { age: 65, supply: 1, repeat: 0.65, expansion: 1 };
    let history;
    layout(`<h3>Immune repertoire diversity</h3>${legend(["Hill 1", "Hill 2"])}
      ${chart("diversity", 171, "Effective clone counts across a simulated lifespan")}
      <h3>Response to antigen space</h3>${legend(["Familiar", "Held-out novelty"])}
      ${chart("coverage", 171, "Familiar and held-out responses across the lifespan")}
      <h3>Ranked clonotypes</h3>${legend(["Selected age", "Age 20"])}
      ${chart("ranking", 140, "Percent of mass in each of the top 100 clones at two ages")}`,
    `<div id="years"></div><div id="sliders"></div><div id="repertoireStats"></div>
      <p id="cloneState"></p><button class="small glass" id="saveLab">Export lifespan CSV</button>`,
    `<details><summary>What counts as novelty?</summary>
      <p>This is one seeded cohort, not clinical data or a forecast. Declining thymic export adds new clonotypes, exposure expands responsive clones, and all cells compete for a fixed pool. Repeated stimulation builds memory and exhaustion; age adds senescence. Each age is a checkpoint in the same history.</p>
      <p>Four regions of a 64-bin ring are never presented. Their mean activity estimates response to novelty. Coverage is the fraction of bins above 0.009 weighted activity. H is Shannon entropy in nats. Hill numbers of orders 0, 1 and 2 are richness, exp(H) and inverse Simpson concentration. Redundancy here means 1 &minus; Hill 1 / richness.</p></details>`);
    function render(id) {
      if (id !== "age") history = analysis.cohort(cfg);
      const a = history[cfg.age], b = history[20];
      $("years").innerHTML = `<h2>${a.age} years</h2><p>Illustrative age &middot; synthetic cohort</p>`;
      const diversities = ["D1", "D2"].map(k => history.map(r => r[k]));
      traces("diversity", diversities, 100, Math.ceil(Math.max(...diversities.flat()) / 100) * 100, "age", a.age);
      const responses = ["known", "novel"].map(k => history.map(r => r[k]));
      traces("coverage", responses, 100, Math.ceil(Math.max(...responses.flat()) * 20) / 20, "age", a.age);
      const ranks = [a, b].map(c => Array.from({ length: 100 }, (_, i) => 100 * (c.ranks[i] || 0)));
      traces("ranking", ranks, 99, Math.ceil(Math.max(...ranks.flat()) * 10) / 10, "rank index");
      $("repertoireStats").innerHTML = metrics([["Richness / H", `${a.D0} / ${fmt(a.H)}`], ["Hill 1 / 2", `${fmt(a.D1, 0)} / ${fmt(a.D2, 0)}`],
        ["Redundancy", pct(a.redundancy)], ["Coverage", pct(a.coverage)],
        ["Familiar", fmt(a.known, 4)], ["Novel", fmt(a.novel, 4)]]);
      $("cloneState").textContent = `New clones: ${a.output}. Mass-weighted states: memory ${pct(a.memory)}, exhaustion ${pct(a.exhaustion)}, senescence ${pct(a.senescence)}.`;
    }
    sliders(cfg, [["age", "Age", 0, 100, 1], ["supply", "Thymic supply", 0, 2, 0.1],
      ["repeat", "Repeat exposure fraction", 0, 1, 0.05], ["expansion", "Expansion strength", 0, 2, 0.05]], render);
    $("saveLab").onclick = () => {
      const keys = ["age", "output", "D0", "H", "D1", "D2", "redundancy", "coverage", "known", "novel", "exhaustion", "memory", "senescence"];
      save("immune-simulator-repertoire.csv", [keys.join(","), ...history.map(a => keys.map(k => a[k]).join(","))].join("\n"));
    };
    render();
  }

  function atlas(save, world) {
    layout(`<h3>Cellular neighborhoods</h3>
      ${chart("atlasPlot", 345, "Cells and XY Delaunay contacts within the distance cutoff")}
      <div id="cellReadout" class="dataCode"></div><div class="legend" id="atlasLegend"></div>
      <h3>Persistent topology</h3>${legend(["Components", "Loops"])}
      ${chart("barcode", 135, "Connected components and cycles across Delaunay filtration scales")}`,
    `<label>Section<select id="section">
       <option value="game">Current 3D tissue</option><option value="ring">Exclusion ring</option>
       <option value="follicle">Lymphoid-like focus</option><option value="inflamed">Inflammatory niche</option>
       <option value="senescent">Senescent clusters</option>
     </select></label>
     <label class="filePicker">Import cell table<input type="file" id="tableFile" accept=".csv,.tsv,.txt"></label>
     <p id="fileStatus" role="status">Local CSV / TSV: x, y, optional z, type or numeric markers. Up to 1,500 cells.</p>
     <label id="markerLabel" hidden>Group by<select id="marker"></select></label>
     <label>Population<select id="group"></select></label>
     <div id="sliders"></div><div id="spatialStats"></div>
     <button class="small glass" id="probe">Run graph classifier</button><p id="probeResult"></p>
     <button class="small glass" id="saveLab">Export geometry JSON</button>`,
    `<details><summary>Spatial analysis assumptions</summary>
      <p>The first section is the current extravascular cell snapshot. Other example sections are synthetic. For 3D points, drag the view to orbit. All geometry statistics use the XY projection, not a 3D triangulation. Distances are in original coordinate units; the cutoff is a percentage of the larger XY span. Marker splits use the upper median.</p>
      <p>Contacts are Delaunay edges under the cutoff. Same-type contact is compared to random label assignment. Components and loops are Betti numbers of the edge-length filtration, filling each triangle at its longest edge. L(r) &minus; r uses all pairs, a bounding rectangle and no edge correction. Sliced W1 compares the selected population with all others using 32 directions.</p>
      <p>The small graph neural network classifies the selected type versus the rest from geometry alone. It aggregates local degree and distance features, with a class-balanced training loss and held-out nodes from the same section. This transductive demonstration is not an independent validation, significance test or diagnosis.</p></details>`);
    const canvas = $("atlasPlot");
    const settings = { cutoff: 17 };
    let table, file, g, stats, classes, colorsByType, r, sw, selected, screen, dead = false;
    let yaw = 0, pitch = 0, drag;
    function draw() {
      const ctx = context("atlasPlot"), extent = Math.max(...g.bounds);
      const basis = V.basis(yaw, pitch);
      screen = g.points.map((p, i) => {
        const v = [p.x, p.y, p.z].map((d, j) => (d - g.bounds[j] / 2) / extent);
        const z = V.dot(v, basis.forward), scale = 288 / (1 + 0.31 * z);
        return { i, x: 280 + V.dot(v, basis.right) * scale, y: 170 - V.dot(v, basis.up) * scale, z };
      });
      const active = new Set([selected, ...(stats.adjacency[selected] || [])]);
      for (const e of g.edges) {
        if (e.d > r) break;
        const a = screen[e.a], b = screen[e.b];
        const highlighted = selected === a.i || selected === b.i;
        line(ctx, a.x, a.y, b.x, b.y, highlighted ? "#fff" : "#a5d8d452");
      }
      const size = clamp(86 / Math.sqrt(g.points.length), 2, 9);
      for (const p of screen.slice().sort((a, b) => b.z - a.z)) {
        ctx.fillStyle = colorsByType.get(g.points[p.i].type);
        ctx.beginPath();
        ctx.arc(p.x, p.y, size * (1 - p.z * 0.36), 0, Math.PI * 2);
        ctx.fill();
        if (active.has(p.i)) {
          ctx.strokeStyle = "#fff";
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }
      ctx.fillStyle = "#bdcdd2";
      ctx.fillText(g.bounds[2] ? "XYZ / drag to orbit" : "XY plane", 12, 20);
      if (selected == null) {
        $("cellReadout").textContent = `${g.points.length} cells  /  ${stats.count} contacts  /  Select a cell to inspect`;
      } else {
        const p = g.points[selected], adjacent = stats.adjacency[selected];
        const same = adjacent.filter(j => g.points[j].type === p.type).length;
        $("cellReadout").textContent = `#${selected + 1} ${p.type}  /  ${adjacent.length} contacts, ${same} same type`;
      }
    }
    function analyze() {
      selected = null;
      r = settings.cutoff / 100;
      stats = spatial.neighbors(g, r);
      sw = spatial.transport(g.points, $("group").value);
      $("spatialStats").innerHTML = metrics([["Components", stats.components], ["Loops", stats.loops],
        ["Same type", pct(stats.same)], ["Random labels", pct(stats.expected)], ["L(r) \u2212 r", fmt(stats.L == null ? null : stats.L * g.span)],
        ["Sliced W1", fmt(sw == null ? null : sw * g.span)]]);
      $("probeResult").textContent = "";
      const counts = [[], []];
      for (let i = 0; i <= 70; i++) {
        const t = i / 100;
        counts[0].push(g.points.length - g.deaths.filter(d => d <= t).length);
        counts[1].push(g.cycles.filter(([a, b]) => a <= t && t < b).length);
      }
      traces("barcode", counts, 70, g.points.length, "% span", settings.cutoff);
      draw();
    }
    function section(next) {
      const marker = next.hasType ? -1 : 0;
      const graph = spatial.geometry(spatial.assignTypes(next, marker));
      table = next;
      g = graph;
      yaw = pitch = 0;
      $("markerLabel").hidden = !table.markers.length;
      $("marker").replaceChildren(...(next.hasType ? [new Option("Cell type", "-1")] : []),
        ...next.markers.map((name, i) => new Option(name, String(i))));
      updateGroups();
    }
    function updateGroups() {
      classes = [...new Set(g.points.map(p => p.type))];
      colorsByType = new Map(classes.map((c, i) => [c, colors[i % colors.length]]));
      $("group").replaceChildren(...classes.map(t => new Option(t, t)));
      $("atlasLegend").replaceChildren(...classes.slice(0, 8).map(type => {
        const label = document.createElement("span");
        label.textContent = type;
        label.style.setProperty("--ink", colorsByType.get(type));
        return label;
      }));
      if (classes.length > 8) $("atlasLegend").append(`+${classes.length - 8} more`);
      analyze();
    }
    function switchData() {
      const source = $("section").value;
      if (source === "upload") section(file);
      else section({ points: spatial.sample(source, world), markers: [], hasType: true });
    }
    $("section").onchange = switchData;
    $("marker").onchange = () => {
      const typed = spatial.assignTypes(table, +$("marker").value);
      g.points.forEach((p, i) => { p.type = typed[i].type; });
      updateGroups();
    };
    $("group").onchange = analyze;
    $("tableFile").onchange = async e => {
      const f = e.target.files[0];
      if (!f) return;
      try {
        if (f.size > 2000000) throw new Error("Select a table smaller than 2 MB.");
        const raw = await f.text();
        if (dead) return;
        const parsed = spatial.parseTable(raw);
        section(parsed);
        file = parsed;
        const select = $("section");
        if (!select.querySelector('[value="upload"]')) select.add(new Option("My cell table", "upload"));
        select.value = "upload";
        $("fileStatus").textContent = `Read ${file.points.length} cells locally. No upload.`;
      } catch (error) {
        if (!dead) $("fileStatus").textContent = error.message;
      }
      e.target.value = "";
    };
    function identify(e) {
      const b = canvas.getBoundingClientRect();
      const x = (e.clientX - b.left) * 560 / b.width, y = (e.clientY - b.top) * 345 / b.height;
      let gap = 20;
      selected = null;
      for (const p of screen) {
        const d = Math.hypot(p.x - x, p.y - y);
        if (d < gap) { gap = d; selected = p.i; }
      }
      draw();
    }
    canvas.onpointerdown = e => {
      canvas.setPointerCapture(e.pointerId);
      drag = [e.clientX, e.clientY, yaw, pitch];
      identify(e);
    };
    canvas.onpointermove = e => {
      if (!drag) return;
      if (!g.bounds[2]) { identify(e); return; }
      yaw = drag[2] + (e.clientX - drag[0]) * 0.013;
      pitch = clamp(drag[3] + (e.clientY - drag[1]) * 0.013, -1.54, 1.54);
      draw();
    };
    canvas.onlostpointercapture = () => { drag = null; };
    $("probe").onclick = () => {
      const score = spatial.graphProbe(g.points, stats.adjacency, $("group").value);
      $("probeResult").textContent = score
        ? `Balanced accuracy ${pct(score.balanced)} on ${score.heldOut} held-out cells from this same section.`
        : "Select a group with at least five cells in each class.";
    };
    $("saveLab").onclick = () => save("immune-simulator-geometry.json", JSON.stringify({
      projection: "XY", cutoff: r * g.span, scale: g.span, population: $("group").value, slicedW1: sw == null ? null : sw * g.span,
      H0Deaths: g.deaths.map(d => d * g.span), H1: g.cycles.map(c => c.map(d => d * g.span)),
      contacts: stats.adjacency, zeroBased: true, sameType: stats.same, expected: stats.expected
    }), "application/json");
    sliders(settings, [["cutoff", "Contact cutoff, % span", 1, 70, 1]], analyze);
    switchData();
    return () => { dead = true; };
  }

  Lumen.openLab = (body, world, save) => {
    body.innerHTML = `<nav class="labTabs" aria-label="Analysis tools">
      <button data-lab="signals">Pseudospectrum</button><button data-lab="aging">Repertoire</button>
      <button data-lab="atlas">Spatial atlas</button></nav><section id="study"></section>`;
    let cleanup;
    const tabs = body.querySelectorAll("[data-lab]");
    function load(key) {
      cleanup?.();
      tabs.forEach(t => t.setAttribute("aria-pressed", String(t.dataset.lab === key)));
      cleanup = { signals: signaling, aging: repertoire, atlas }[key](save, world);
    }
    for (const b of tabs) b.onclick = () => load(b.dataset.lab);
    load("signals");
    return () => cleanup?.();
  };
})();
