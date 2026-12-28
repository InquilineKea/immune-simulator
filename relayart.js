"use strict";

Lumen.relayArt = (() => {
  const { V, random, TAU, smooth, clamp, meshes, markers } = Lumen;
  const { add, sub, mul, mad, dist, dot, unit, cross, toward, direction } = V;
  const zero = [0, 0, 0], yAxis = [0, 1, 0], zAxis = [0, 0, 1];
  const gold = "ffcd6c", mint = "75ffe0", pink = "ff81a0", sky = "83dfff";
  const colors = { amber: gold, blue: sky, mint };
  const casts = {
    helper: ["helper", "helper", "cd8", "frc", "treg", "tmem", "helper", "dc1", "pdc", "dc2"],
    cleanup: ["neutrophil", "mono", "macro", "th1", "treg", "trm", "fibro", "gamma"],
    nk: ["cd8", "nk", "pdc", "host", "trm", "host", "macro", "dc1"],
    allergy: ["ilc2", "eos", "mast", "baso", "th2", "mait", "host"],
    thymus: ["thymocyte", "ctec", "thymocyte", "dc1", "sp4", "sp8", "progenitor", "treg"],
    arrival: ["helper", "ssm", "bcell", "frc", "tmem", "helper", "dc2", "bmem", "cd8", "treg"],
    wound: ["neutrophil", "mono", "macro", "fibro", "treg", "host", "gamma", "trm", "platelet"],
    virus: ["cilia", "pdc", "dc1", "cd8", "nk", "macro", "host", "mait", "ilc1"],
    checkpoint: ["host", "tumor", "cd8", "treg", "macro", "nk", "fibro", "trm", "pdltumor"]
  };
  function plane(n) {
    const x = unit(cross(n, Math.abs(n[1]) > 0.93 ? zAxis : yAxis)), y = cross(n, x);
    return angle => add(mul(x, Math.cos(angle)), mul(y, Math.sin(angle)));
  }
  // A peripheral lattice leaves the center open for close contacts. The
  // follicle has its own curved network instead of another vessel wall.
  function lattice(follicle) {
    const s = new meshes.Surface(), rand = random(follicle ? 941 : 232);
    const cols = follicle ? 11 : 16, rows = follicle ? 7 : 13, knots = [];
    for (let row = 0; row < rows; row++) {
      for (let j = 0; j < cols; j++) {
        const a = TAU * (j + 0.48 * (row % 2) + 0.44 * rand()) / cols;
        const r = 0.84 + 0.32 * rand();
        const p = follicle ? [26 + 26 * r * Math.cos(a), 19 * r * Math.sin(a), -18 - row * 8 - rand() * 4] :
          [54 * r * Math.cos(a), 31 * r * Math.sin(a), 38 - row * 11 - 6 * rand()];
        knots.push(p);
        s.orb(p, 0.35 + 0.58 * rand(), 6, 0.9);
      }
    }
    function link(a, b, width) {
      const bend = mul(direction(rand), 1 + 4 * rand()), offset = direction(rand);
      const path = t => mad(mad(toward(a, b, t), bend, Math.sin(t * Math.PI)), offset, 0.39 * Math.sin(t * TAU));
      s.tube(path, 9, t => width * (0.38 + 0.8 * Math.abs(2 * t - 1) ** 4), 6, false, rand());
      if (rand() < 0.46) s.tube(t => mad(path(t), offset, Math.sin(t * Math.PI) * 0.47), 8, 0.057, 4, false, 1);
    }
    for (const [i, p] of knots.entries()) {
      link(p, knots[i % cols === cols - 1 ? i - cols + 1 : i + 1], 0.18 + 0.49 * rand());
      if (i >= cols) link(p, knots[i - cols], 0.12 + 0.52 * rand());
      if (i > cols && i % cols && rand() < 0.73) link(p, knots[i - cols - 1], 0.28);
    }
    return s.finish();
  }
  function landscape(id) {
    const rand = random(4310), bodies = [], dust = [], types = casts[id];
    const node = id === "helper" || id === "arrival";
    const follicle = ["bcell", "bcell", "bmem", "fdc", "bcell", "tfh"];
    for (let i = 0; i < (node ? 212 : 146); i++) {
      const a = i * 2.4, r = 0.39 + 0.58 * rand(), z = 27 - rand() * 113;
      const b = node && i > 135;
      const pos = b ? [26 + r * 25 * Math.sin(a), r * 19 * Math.cos(a), -20 - rand() * 49] :
        [43 * r * Math.cos(a), 29 * r * Math.sin(a), z];
      const set = b ? follicle : types;
      const type = set[Math.floor(rand() * set.length)];
      const radius = (1.54 + 1.2 * rand()) * (cellsBranch(type) ? 0.85 : 1);
      if (bodies.some(o => dist(o.pos, pos) < o.radius + radius + 1.2)) continue;
      bodies.push({ pos, type, radius, drift: direction(rand), phase: rand() * TAU });
    }
    for (let i = 0; i < 1900; i++) {
      dust.push({ p: [rand() * 114 - 57, rand() * 60 - 30, 38 - 146 * rand()], phase: rand() * TAU, size: 0.13 + 0.81 * rand() ** 3 });
    }
    return { bodies, dust };
  }
  function cellsBranch(type) { return markers.cells[type].shape === 2; }
  function obscures(cam, end, p, radius) {
    const ray = sub(end, cam.eye);
    return dist(p, mad(cam.eye, ray, clamp(dot(sub(p, cam.eye), ray) / (dot(ray, ray) || 1)))) < radius;
  }
  function blocksContact(cam, w, p, radius) {
    return obscures(cam, w.pilot.pos, p, radius) || obscures(cam, w.target.pos, p, radius) ||
      (w.showFates && obscures(cam, w.actors.memory.pos, p, radius));
  }
  // Node connective anatomy in one mesh: the capsule is a curved shell plate,
  // the afferent vessel enters beneath it into the subcapsular sinus, and the
  // efferent vessel leaves the medulla.
  function nodeAnatomy() {
    const s = new meshes.Surface(), rand = random(511);
    const afferent = t => mad(toward([38, 28, 26], [19, 12.5, 8], t), [5, 1, -4], Math.sin(t * Math.PI) * 0.42);
    const efferent = t => mad(toward([7, -5, -62], [27, -11, -85], t), [3, -4, 2], Math.sin(t * Math.PI) * 0.3);
    s.tube(afferent, 10, t => 2.7 - 1.1 * t, 7, false, rand());
    s.tube(efferent, 10, t => 2.3 + 0.5 * Math.sin(t * 8.2), 7, false, rand());
    for (const v of [0.34, 0.66]) s.orb(afferent(v), 2.9 - v, 8, 0.92);
    s.orb(efferent(0.45), 2.8, 8, 0.92);
    return s.finish();
  }
  function capsuleShell() {
    const s = new meshes.Surface();
    s.grid(16, 7, (u, v) => {
      const x = -44 + 92 * u, z = 20 - 84 * v;
      const y = 26.5 - 3 * Math.sin(u * Math.PI) + 1.1 * Math.sin(v * 6.3 + u * 4.1);
      return [x, y, z, 1, 0.4];
    }, false, false);
    return s.finish();
  }
  function backdrop(r, cam, w, scene, visible) {
    const t = w.time;
    const node = w.id === "helper" || w.id === "arrival";
    r.ball.push(cam.eye, 267, zero, "ffffff", 9);
    r.shape("reticulum", () => lattice(false)).push(zero, 1, zero, w.id === "thymus" ? "eb9ba0" : "66c8c4", 4);
    if (node) {
      r.shape("follicle", () => lattice(true)).push(zero, 1, zero, "ffbd78", 4);
      // A high endothelial venule at the side of the T zone. The red cells
      // stay inside its ring of plump endothelial cells.
      for (let row = 0; row < 9; row++) {
        const z = 12 - row * 5.2, y = 0.31 * z + 6;
        for (let i = 0; i < 10; i++) {
          const a = i * TAU / 10 + 0.06 * row;
          const p = [-29 + 7.5 * Math.cos(a), y + 7.5 * Math.sin(a), z];
          if (blocksContact(cam, w, p, 5)) continue;
          r.coat(r.ball, "hev", p, [1.7, 2.7, 3.34], [-0.24, 0, a], "d76676", 2, row + i);
        }
        r.specimen("red", [-29, y, z - (t * 4) % 5.2], 3.3, [0.29, 0.42, 0.78 * row]);
      }
      visible.push({ pos: [-27, 7, 11], name: "High endothelial venule", type: "hev", radius: 6 });
      // Capsule, lymphatics and the subcapsular sinus floor. Lymph enters
      // through the afferent vessel, percolates the sinus and leaves by the
      // efferent vessel at the medulla.
      r.shape("lymphatics", nodeAnatomy).push(zero, 1, zero, "9fd8b9", 4);
      r.shape("capsule", capsuleShell).push(zero, 1, zero, "d8a89a", 4);
      const sinusRand = random(77);
      for (let i = 0; i < 130; i++) {
        const p = [4 + sinusRand() * 32, 10.5 + sinusRand() * 5.5, -4 + sinusRand() * 20];
        if (dot(sub(p, cam.eye), cam.forward) < 0) continue;
        const q = mad(p, yAxis, Math.sin(i + t * 0.5) * 0.8);
        r.point(q, 0.5 + sinusRand(), "86f9ff", 0.38);
      }
      visible.push({ pos: [30, 21, 20], name: "Afferent lymphatic", type: "lymph", radius: 3 });
      visible.push({ pos: [18, 13, 6], name: "Subcapsular sinus", type: "ssm", radius: 5 });
      visible.push({ pos: [-20, 25, -8], name: "Capsule", type: "fibro", radius: 6 });
      visible.push({ pos: [9, 0, -55], name: "Medullary cords", type: "plasma", radius: 6 });
      visible.push({ pos: [16, -8, -73], name: "Efferent lymphatic", type: "lymph", radius: 3 });
    }
    if (w.id === "allergy") for (let i = 0; i < 72; i++) {
      const p = [-24 + i % 8 * 6.5, -22 + 1.5 * Math.sin(i), 11 - Math.floor(i / 8) * 8];
      if (dot(sub(p, cam.eye), cam.forward) > -5) r.coat(r.shape("cilia"), "cilia", p, [3.5, 5, 4.3], zero, "5ca9ad", 13, i);
    }
    for (const o of scene.bodies) {
      const p = mad(o.pos, o.drift, Math.sin(t * 0.46 + o.phase) * 2.4);
      if (dot(sub(p, cam.eye), cam.forward) < -2 || dist(p, cam.eye) > 86) continue;
      const pad = o.radius * (cellsBranch(o.type) ? 1.8 : 1) + 4.5;
      if (blocksContact(cam, w, p, pad)) continue;
      r.specimen(o.type, p, o.radius, [o.phase, o.phase + 0.086 * t, o.phase], o.phase, -0.11);
      if (w.scan) visible.push({ type: o.type, pos: p, radius: o.radius });
    }
    for (const d of scene.dust) {
      if (dot(sub(d.p, cam.eye), cam.forward) < 0) continue;
      const p = mad(d.p, yAxis, Math.sin(d.phase + 0.42 * t) * 2);
      r.point(p, d.size, d.phase < 1.5 ? gold : sky, 0.32 + 0.22 * Math.cos(t + d.phase));
    }
  }
  function particles(r, from, to, color, t, amount, bend = 2.5) {
    const side = plane(unit(sub(to, from)));
    for (let i = 0; i < amount; i++) {
      const u = (i / amount + t) % 1;
      const p = mad(toward(from, to, u), side(2.4 * i + t), bend * Math.sin(u * Math.PI) * (0.6 + 0.4 * Math.cos(i)));
      r.point(p, 1.3, color, 0.42 + 0.27 * Math.sin(t + i));
      if (i % 3 === 0) r.speck.push(p, 0.084, zero, color, 8);
    }
  }
  function coating(r, a, p, radius, t, count) {
    const rand = random(315);
    for (let i = 0; i < count; i++) {
      const n = direction(rand), q = mad(p, n, radius * (0.95 + 0.06 * Math.sin(t + i)));
      if (a.complement && (!a.coated || i % 3 === 1)) {
        r.speck.push(q, 0.24, zero, mint, 8);
        r.point(q, 1.9, mint, 0.47);
      } else r.protein("antibody", mad(q, n, 1.14), mul(n, -1), 1.24, gold, 0.38, true);
    }
  }
  function actors(r, cam, w, visible) {
    const t = w.time, u = w.progress, a = w.target;
    for (const [i, o] of Object.values(w.actors).entries()) {
      if (o.hidden) continue;
      const hero = o === w.pilot || o === a || (w.showFates && o === w.actors.memory);
      if (!hero && blocksContact(cam, w, o.pos, o.radius + 3.5)) continue;
      let pos = o.pos, size = o.radius;
      const killing = w.id === "nk" && w.nkAttack || w.id === "virus" && w.index === 3 && o.peptide ||
        w.id === "checkpoint" && w.index === 1 && o.type === "pdltumor";
      if (o === a && (killing || (w.id === "cleanup" || w.id === "wound") && o.type === "cargo")) {
        size *= 1 - 0.97 * smooth(0.5, 1, u);
        if (o.type === "cargo") pos = toward(pos, w.pilot.pos, smooth(0.24, 1, u));
      }
      if (o === w.pilot && o.strong) size *= 1 - 0.98 * smooth(0.32, 1, u);
      const rot = [0.15 * Math.sin(t * 0.6 + i), t * 0.091 + i * 0.65, t * 0.083 + i];
      if (o.type === "cargo") {
        r.fragment.push(pos, size * 0.87, rot, o.complement ? mint : "ee8159", 5, i);
        if (o.coated || o.complement || o.drug) coating(r, o, pos, size, t, 18);
      } else {
        r.specimen(o.type, pos, size, rot, 0.05 + i, hero ? 0.052 : -0.04, hero);
        if (o !== a && o !== w.pilot) visible.push(o);
        const cargo = colors[o.peptide || o.cargo];
        if (cargo) {
          const n = unit(sub(cam.eye, pos)), side = plane(n);
          for (let j = 0; j < 8; j++) {
            const q = mad(mad(pos, n, 0.94 * size), side(0.7854 * j + t * 0.12), 0.58 * size);
            r.speck.push(q, o.cargo ? 0.34 : 0.14, zero, cargo, 8);
            r.point(q, o.cargo ? 2.3 : 1.45, cargo, 0.68);
          }
        }
      }
      if (o.matrix) for (let j = 0; j < 7; j++) {
        const a2 = j * 2.4 + 0.4, lean = [0.4 * Math.sin(a2), a2, 0.3 * j];
        r.matrix.push(mad(pos, direction(random(40 + j)), size + 2 + j % 3), [1.6, 1.6, 8 + 3 * (j % 2)], lean, "d9c9a8", 4, j);
      }
      if (o === a || o === w.pilot) r.point(pos, size * 6.2, o === a ? gold : mint, 0.19 + 0.04 * Math.cos(3 * t));
      if (o.type === "pdc" && w.id === "nk" && dist(o.pos, w.pilot.pos) < 31) particles(r, pos, w.pilot.pos, sky, t * 0.44, 18);
    }
  }
  function synapse(r, a, b, bonds, progress, time, nkStress = false) {
    const dir = unit(sub(b.pos, a.pos)), ring = plane(dir);
    const pairs = bonds.map(pair => pair.map(id => markers.proteins[id]));
    if (nkStress) pairs.push([markers.proteins.CD314, { form: "lobe", color: "ffa866" }]);
    if (!pairs.length) return;
    const reverse = mul(dir, -1), size = smooth(0, 0.14, progress) * smooth(1, 0.77, progress);
    // Place the two roots on opposing curved membranes. Only the pairing
    // tips meet in the gap; cytokines travel around this contact separately.
    const count = 10 * pairs.length;
    for (let i = 0; i < count; i++) {
      const [left, right] = pairs[i % pairs.length], angle = TAU * i / count + time * 0.12;
      const d = Math.min(1.48 + 0.2 * Math.sin(3 * angle), 0.7 * Math.min(a.radius, b.radius)), offset = mul(ring(angle), d);
      const base = (o, n) => mad(add(o.pos, offset), n, Math.sqrt(o.radius ** 2 - d ** 2) - 0.06);
      const p = base(a, dir), q = base(b, reverse);
      const h = Math.min(0.9, dist(p, q) * 0.53) * size;
      r.protein(left.form, p, dir, h, left.color, 0.39, true);
      r.protein(right.form, q, reverse, h, right.color, 0.39, true);
      if (left.id === "CD3" || right.id === "CD3") {
        const t = left.id === "CD3";
        const ligand = t ? right : left;
        const coreceptor = ligand.id === "MHC-I" ? markers.proteins.CD8 : ligand.id === "MHC-II" ? markers.proteins.CD4 : null;
        if (coreceptor) r.protein(coreceptor.form, mad(t ? p : q, offset, -0.19), t ? dir : reverse, h, coreceptor.color, 0.32);
      }
      r.point(toward(p, q, 0.5), 0.88, left.color, 0.41 * size);
    }
  }
  function contact(r, w) {
    const a = w.pilot, b = w.target, t = w.time, u = w.progress;
    const dir = unit(sub(b.pos, a.pos)), ring = plane(dir);
    const origin = mad(a.pos, dir, a.radius);
    const target = mad(b.pos, dir, -b.radius);
    if (w.complete || !u) {
      if (!w.complete && !w.inRange) particles(r, origin, target, mint, 0.47 * t, 15, 0.63);
      return;
    }
    const midpoint = toward(origin, target, 0.5);
    const spread = Math.sin(Math.PI * u);
    if (a.type === "plasma") {
      for (let i = 0; i < 18; i++) {
        const v = clamp(1.73 * u - i * 0.042);
        if (!v) continue;
        const end = mad(target, ring(i * 2.4), 1.66 * Math.sin(i * 37.1));
        const p = mad(toward(origin, mad(end, dir, -1), v), ring(i * 2.4), 4.4 * Math.sin(v * Math.PI) * (0.6 + 0.4 * Math.cos(i)));
        r.protein("antibody", p, unit(sub(end, p)), 1.09, gold, 0.37, true);
        r.point(p, 2.15, gold, 0.21);
      }
    } else if (b.type === "fdc") {
      for (let i = 0; i < 9; i++) {
        const n = ring(i * TAU / 9), root = mad(mad(origin, n, 1.32), dir, -0.34);
        const captured = smooth(0.24 + 0.03 * i, 0.92, u);
        const p = toward(mad(target, n, 1.32), mad(root, dir, -0.7), captured);
        r.protein("antibody", mad(root, dir, -captured), dir, 1.02, gold, 0.26, true);
        r.speck.push(p, 0.32, zero, colors[b.cargo], 8);
        r.point(p, 1.5, colors[b.cargo], 0.51);
      }
    } else if (w.id === "allergy") {
      if (a.type === "th2") particles(r, origin, target, gold, 1.1 * t, 82, 2.7);
      else {
        for (const side of [-1, 1]) {
          const root = mad(mad(origin, ring(0), side * 0.94), dir, -0.18);
          r.protein("antibody", root, unit(sub(b.pos, root)), 1.06, markers.proteins.FcERI.color, 0.46, true);
        }
        const rand = random(323);
        for (let i = 0; i < 115; i++) {
          const v = clamp(1.6 * u - 0.61 * rand()), n = direction(rand);
          const p = mad(a.pos, n, a.radius + 11.5 * v);
          r.speck.push(p, 0.24 * (1 - v), zero, i % 4 ? gold : pink, 8);
          r.point(p, 2.2, i % 4 ? gold : pink, 0.82 * (1 - v));
        }
      }
    } else if ((w.id === "cleanup" || w.id === "wound") && b.type === "cargo") {
      for (let i = 0; i < 13; i++) {
        const v = i / 13 * TAU, p = mad(origin, ring(v), 2.24 - smooth(0.39, 0.9, u));
        const tip = mad(p, dir, 2.4 * spread - 0.82);
        r.ball.push(tip, 0.61 + spread * 0.47, zero, markers.cells[a.type].color, 2, i);
      }
    } else {
      const killContact = w.id === "nk" && w.nkAttack || w.id === "checkpoint" && w.index === 1 || w.id === "virus" && w.index === 3;
      const color = killContact || a.strong ? pink : mint;
      synapse(r, a, b, w.step.bonds, u, t, w.id === "nk" && b.stress);
      r.point(midpoint, 8, color, 0.23 * spread);
      if (killContact) particles(r, a.pos, b.pos, gold, t, 80, 2.6);
      if (w.id === "virus" && !w.index) {
        particles(r, origin, target, sky, t, 24, 2.2);
        const rand = random(411), wave = smooth(0.42, 1, u);
        for (let i = 0; i < 44 * wave; i++) {
          const n = direction(rand), d = b.radius + 1 + 9.5 * wave * (0.25 + 0.75 * ((i % 9) / 9));
          const p = mad(b.pos, n, d);
          r.point(p, 1.6, sky, 0.55 * wave * (1 - d / 14));
          if (i % 4 === 0) r.speck.push(p, 0.1, zero, sky, 8);
        }
      }
      if (w.id === "arrival" && w.index === 2) particles(r, a.pos, b.pos, gold, t, 30, 1.8);
      if (w.id === "wound" && w.index === 2) particles(r, a.pos, b.pos, gold, t, 60, 3);
      if (w.id === "wound" && w.index === 3) particles(r, a.pos, b.pos, mint, t, 44, 3.2);
      if (a.type === "bcell" && b.type === "tfh") particles(r, b.pos, a.pos, pink, t, 48, 3.9);
      if (a.type === "tfh" || a.type === "th1") particles(r, a.pos, b.pos, sky, t, 50, 4.2);
      if (w.id === "helper" && w.index === 3 && u > 0.37) {
        for (let i = 0; i < 3; i++) {
          const v = smooth(0.37, 1, u);
          const p = mad(b.pos, ring(i * 2.094 + 0.12), 6.1 * v);
          r.specimen("bcell", p, 2.52 * v, zero, i);
        }
      }
    }
  }
  function draw(r, cam, world, scene, visible) {
    visible.length = 0;
    backdrop(r, cam, world, scene, visible);
    actors(r, cam, world, visible);
    contact(r, world);
  }
  return { landscape, draw, plane, particles, synapse, coating };
})();
