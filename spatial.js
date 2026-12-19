"use strict";

(() => {
  const { random, TAU, clamp } = Lumen;
  const maxRows = 1500;
  // The importer accepts segmented cell tables, never code, images or sequence files.
  function parseTable(raw) {
    const text = raw.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").trim();
    if (text.length > 2000000) throw new Error("Select a table smaller than 2 MB.");
    const delimiter = text.split("\n", 1)[0].includes("\t") ? "\t" : ",";
    const rows = [];
    let record = [], field = "", quoted = false;
    for (let i = 0; i <= text.length; i++) {
      const char = text[i] ?? "\n";
      if (char === '"') {
        if (quoted && text[i + 1] === '"') { field += '"'; i++; }
        else quoted = !quoted;
      } else if (!quoted && (char === delimiter || char === "\n")) {
        record.push(field.trim());
        field = "";
        if (record.length > 256) throw new Error("Limit this view to 256 columns.");
        if (char === "\n") {
          if (record.some(x => x)) rows.push(record);
          if (rows.length > maxRows + 1) throw new Error("Select a region of up to 1,500 rows.");
          record = [];
        }
      } else field += char;
    }
    if (quoted || rows.length < 4) throw new Error("Expected a header and at least three cells. Check the quotation marks.");
    const heading = rows.shift(), keys = heading.map(h => h.toLowerCase().replace(/[\s_-]/g, ""));
    const col = (...aliases) => keys.findIndex(k => aliases.includes(k));
    const x = col("x", "centroidx", "xcentroid", "pxlcolinfullres");
    const y = col("y", "centroidy", "ycentroid", "pxlrowinfullres");
    const z = col("z", "centroidz", "zcentroid");
    const type = col("type", "celltype", "class", "annotation", "phenotype", "cluster");
    if (x < 0 || y < 0) throw new Error("Add numeric x and y columns to the cell table.");
    const numeric = v => !!v && Number.isFinite(Number(v)) && Math.abs(Number(v)) <= 1e12;
    const markers = heading.map((name, i) => ({ name, i })).filter(m =>
      ![x, y, z, type].includes(m.i) && !["id", "cellid", "index"].includes(keys[m.i]) &&
      rows.every(r => numeric(r[m.i])));
    if (type < 0 && !markers.length) throw new Error("Include a cell type or at least one numeric marker column.");
    const points = rows.map((row, i) => {
      if (row.length !== heading.length || !numeric(row[x]) || !numeric(row[y]) || (z >= 0 && !numeric(row[z]))) {
        throw new Error(`Check the coordinates and column count on data row ${i + 1}.`);
      }
      return { x: +row[x], y: +row[y], z: z < 0 ? 0 : +row[z], type: row[type] || "Unassigned",
        values: markers.map(m => +row[m.i]) };
    });
    return { points, markers: markers.map(m => m.name), hasType: type >= 0 };
  }
  function assignTypes(table, idx) {
    if (idx < 0) return table.points;
    const sorted = table.points.map(p => p.values[idx]).sort((a, b) => a - b);
    const threshold = sorted[Math.floor(sorted.length / 2)];
    return table.points.map(p => ({ ...p, type: p.values[idx] > threshold ? "Above median" : "At or below median" }));
  }
  function sample(name, world) {
    if (name === "game") return world.agents.filter(c => c.type !== "endo" && !c.blood).map(a =>
      ({ x: a.pos[0], y: a.pos[1], z: a.pos[2], type: Lumen.roles[a.type].name }));
    const rand = random(39081), points = [];
    for (let i = 0; i < 320; i++) {
      const a = TAU * rand(), u = rand();
      let r = 41 * Math.sqrt(rand()), type = "Stroma", cx = 50, cy = 50;
      if (name === "ring") {
        if (u < 0.38) { type = "Lymphocyte"; r = 30 + rand() * 16; }
        else if (r < 27) type = "Epithelium";
      } else if (name === "follicle") {
        if (u < 0.6) {
          type = i % 2 ? "B cell" : "T cell";
          r *= 0.32; cx += i % 2 ? 7 : -9;
        }
      } else if (name === "senescent") {
        if (u < 0.36) {
          type = "Senescent"; r *= 0.22;
          cx += i % 3 * 22 - 22; cy += i % 3 === 1 ? 17 : -10;
        }
      } else if (u < 0.4) {
        type = i % 4 ? "Myeloid" : "Lymphocyte";
        r *= 0.41; cx = 65; cy = 58;
      }
      points.push({ x: cx + r * Math.cos(a), y: cy + r * Math.sin(a), z: 0, type });
    }
    return points;
  }
  function circle(points, a, b, c) {
    const A = points[a], B = points[b], C = points[c];
    const bx = B.x - A.x, by = B.y - A.y, cx = C.x - A.x, cy = C.y - A.y;
    const det = 2 * (bx * cy - by * cx);
    if (Math.abs(det) < 1e-14) return null;
    const m = bx * bx + by * by, n = cx * cx + cy * cy;
    const dx = (cy * m - by * n) / det, dy = (bx * n - cx * m) / det;
    return { vertices: [a, b, c], x: A.x + dx, y: A.y + dy, r2: dx * dx + dy * dy };
  }
  const sides = ([a, b, c]) => [[a, b], [b, c], [c, a]];
  const pair = (a, b) => Math.min(a, b) * (maxRows + 4) + Math.max(a, b);
  function triangulate(points) {
    const n = points.length;
    const all = [...points, { x: -1024, y: -512 }, { x: 1024, y: -512 }, { x: 0, y: 1024 }];
    let triangles = [circle(all, n, n + 1, n + 2)];
    for (let i = 0; i < n; i++) {
      const p = all[i], border = new Map(), keep = [];
      for (const t of triangles) {
        if ((p.x - t.x) ** 2 + (p.y - t.y) ** 2 > t.r2 + 1e-13) { keep.push(t); continue; }
        for (const [a, b] of sides(t.vertices)) {
          const k = pair(a, b);
          if (border.has(k)) border.delete(k); else border.set(k, [a, b]);
        }
      }
      for (const [a, b] of border.values()) {
        const tri = circle(all, a, b, i);
        if (tri) keep.push(tri);
      }
      triangles = keep;
    }
    const faces = triangles.filter(t => t.vertices.every(v => v < n)).map(t => t.vertices);
    const unique = new Map();
    for (const t of faces) for (const e of sides(t)) unique.set(pair(...e), e);
    if (!faces.length) {
      const order = all.slice(0, n).map((_, i) => i).sort((a, b) => all[a].x - all[b].x || all[a].y - all[b].y);
      for (let i = 1; i < order.length; i++) unique.set(i, [order[i - 1], order[i]]);
    }
    const edges = Array.from(unique.values(), ([a, b]) => ({
      a, b, d: Math.hypot(all[a].x - all[b].x, all[a].y - all[b].y)
    })).sort((a, b) => a.d - b.d);
    return { edges, faces };
  }

  // Edge-length filtration of the planar Delaunay complex. Union-find pairs H0;
  // reducing triangle boundaries over F2 pairs newly born cycles with their deaths.
  function persistence(n, edges, faces) {
    const parent = Array.from({ length: n }, (_, i) => i), deaths = [], cycles = [];
    function root(i) {
      while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; }
      return i;
    }
    const index = new Map();
    edges.forEach(({ a, b, d }, i) => {
      index.set(pair(a, b), i);
      const u = root(a), v = root(b);
      if (u !== v) { parent[u] = v; deaths.push(d); }
    });
    if (deaths.length !== n - 1) throw new Error("Degenerate triangulation. Use distinct, well-separated positions.");
    const columns = faces.map(t => sides(t).map(e => index.get(pair(...e))).sort((a, b) => a - b))
      .sort((a, b) => a[2] - b[2]);
    const reduced = new Map();
    for (const column of columns) {
      const current = new Set(column), end = edges[column[2]].d;
      while (current.size) {
        const pivot = Math.max(...current);
        const old = reduced.get(pivot);
        if (!old) {
          reduced.set(pivot, current);
          if (end > edges[pivot].d + 1e-12) cycles.push([edges[pivot].d, end]);
          break;
        }
        for (const i of old) { if (current.has(i)) current.delete(i); else current.add(i); }
      }
    }
    return { deaths, cycles };
  }
  function geometry(input) {
    if (input.length < 3 || input.length > maxRows) throw new Error("Provide 3 to 1,500 cells.");
    const xs = input.map(p => p.x), ys = input.map(p => p.y), zs = input.map(p => p.z || 0);
    const x0 = Math.min(...xs), y0 = Math.min(...ys), z0 = Math.min(...zs);
    const w = Math.max(...xs) - x0, h = Math.max(...ys) - y0, span = Math.max(w, h);
    if (!span || new Set(input.map(p => `${p.x},${p.y}`)).size !== input.length) {
      throw new Error("Some XY coordinates coincide. Select one section or aggregate duplicate locations.");
    }
    const points = input.map(p => ({ ...p, x: (p.x - x0) / span, y: (p.y - y0) / span, z: ((p.z || 0) - z0) / span }));
    const { edges, faces } = triangulate(points);
    const persistenceData = persistence(points.length, edges, faces);
    return { points, edges, faces, ...persistenceData, span, area: w * h / (span * span),
      bounds: [w / span, h / span, (Math.max(...zs) - z0) / span] };
  }

  function transport(points, type) {
    // Equal-weight empirical W1, integrated over 32 evenly spaced projection angles.
    const a = points.filter(p => p.type === type), b = points.filter(p => p.type !== type);
    if (!a.length || !b.length) return null;
    let sum = 0;
    for (let k = 0; k < 32; k++) {
      const t = Math.PI * k / 32, project = p => p.x * Math.cos(t) + p.y * Math.sin(t);
      const x = a.map(project).sort((l, r) => l - r), y = b.map(project).sort((l, r) => l - r);
      let i = 0, j = 0, last = 0;
      while (i < x.length && j < y.length) {
        const left = (i + 1) / x.length, right = (j + 1) / y.length, next = Math.min(left, right);
        sum += Math.abs(x[i] - y[j]) * (next - last);
        if (next === left) i++;
        if (next === right) j++;
        last = next;
      }
    }
    return sum / 32;
  }
  function neighbors(g, r) {
    const { points, edges, cycles, deaths, area } = g;
    const n = points.length, adjacency = points.map(() => []), counts = new Map();
    let same = 0, count = 0, pairs = 0;
    for (const { a, b, d } of edges) {
      if (d > r) break;
      adjacency[a].push(b);
      adjacency[b].push(a);
      count++;
      same += +(points[a].type === points[b].type);
    }
    for (let i = 0; i < n; i++) {
      const p = points[i];
      counts.set(p.type, (counts.get(p.type) || 0) + 1);
      for (let j = 0; j < i; j++) {
        if ((p.x - points[j].x) ** 2 + (p.y - points[j].y) ** 2 <= r * r) pairs++;
      }
    }
    const expected = [...counts.values()].reduce((s, v) => s + v * (v - 1), 0) / (n * (n - 1));
    return {
      adjacency, count, expected, same: count ? same / count : null,
      L: area > 0 ? Math.sqrt(2 * area * pairs / (Math.PI * n * (n - 1))) - r : null,
      components: n - deaths.filter(d => d <= r).length,
      loops: cycles.filter(([a, b]) => a <= r && r < b).length
    };
  }

  // One graph convolution (self and neighborhood means), six tanh units, binary readout.
  // Only geometry enters messages; target labels are used in the training loss, never as features.
  function graphProbe(points, adjacency, type) {
    const rand = random(87231), y = points.map(p => +(p.type === type));
    const groups = [[], []];
    y.forEach((label, i) => groups[label].push(i));
    if (groups.some(g => g.length < 5)) return null;
    const train = [], test = [];
    for (const group of groups) {
      for (let k = group.length - 1; k > 0; k--) {
        const j = Math.floor(rand() * (k + 1));
        [group[k], group[j]] = [group[j], group[k]];
      }
      group.forEach((i, j) => (j % 5 ? train : test).push(i));
    }
    const features = points.map((p, i) => {
      const ids = adjacency[i], n = ids.length;
      if (!n) return [0, 0, 0];
      const gaps = ids.map(j => Math.hypot(points[j].x - p.x, points[j].y - p.y));
      return [n / 6, Math.min(...gaps) * 24, gaps.reduce((s, v) => s + v, 0) * 12 / n];
    });
    const x = features.map((f, i) => [1, ...f, ...f.map((_, k) =>
      adjacency[i].reduce((s, j) => s + features[j][k], 0) / (adjacency[i].length || 1))]);
    const weights = Array.from({ length: 6 }, () => x[0].map(() => rand() - 0.5));
    const out = weights.map(() => rand() - 0.5);
    const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0);
    const hidden = i => weights.map(row => Math.tanh(dot(row, x[i])));
    const sizes = [0, 0];
    for (const i of train) sizes[y[i]]++;
    for (let epoch = 0; epoch < 100; epoch++) {
      const grad = weights.map(row => row.map(() => 0)), go = out.map(() => 0);
      for (const i of train) {
        const h = hidden(i);
        const d = (1 / (1 + Math.exp(-dot(h, out))) - y[i]) / (2 * sizes[y[i]]);
        for (let j = 0; j < h.length; j++) {
          go[j] += d * h[j];
          const delta = d * out[j] * (1 - h[j] * h[j]);
          for (let k = 0; k < x[i].length; k++) grad[j][k] += delta * x[i][k];
        }
      }
      for (let j = 0; j < weights.length; j++) {
        out[j] -= 0.65 * go[j];
        for (let k = 0; k < weights[j].length; k++) weights[j][k] -= 0.65 * grad[j][k];
      }
    }
    const scores = [0, 1].map(label => {
      const ids = test.filter(i => y[i] === label);
      return ids.filter(i => +(dot(hidden(i), out) > 0) === label).length / ids.length;
    });
    return { balanced: (scores[0] + scores[1]) / 2, heldOut: test.length };
  }
  Lumen.spatial = { parseTable, assignTypes, geometry, transport, neighbors, graphProbe, sample };
})();
