"use strict";

Lumen.tissueArt = (() => {
  const { V, TAU, meshes, random, markers, relayArt, tissues, clamp } = Lumen;
  const { add, sub, mul, mad, unit, cross, dot, dist, toward, direction } = V;
  const { Surface } = meshes;
  const { particles, plane, coating, synapse } = relayArt;
  const zero = [0, 0, 0], gold = "ffcc68", mint = "7affdf", blue = "79deff";

  // A cut face leaves the near half of the capsule open. Septa and follicles
  // use the same coordinates as the inhabitants, rather than camera scenery.
  function capsule(id) {
    const s = new Surface(), thymus = id === "thymus", node = id === "node";
    for (const sign of thymus ? [-1, 1] : [1]) {
      const shell = (a, v) => {
        const r = Math.cos(v) * (1 + 0.025 * Math.sin(5 * a + v) + 0.017 * Math.cos(13 * a));
        const x = (thymus ? 24 : 47) * Math.cos(a) * r, y = 31.5 * Math.sin(a) * r;
        const notch = Math.exp(-((x - 3) ** 2) / 180);
        return [x + (thymus ? 21 * sign : 0), y + (node ? notch * Math.max(0, -y) * 0.31 :
          thymus ? x * sign * 0.16 : 4.7 * Math.sin(x * 0.085)), -28 * Math.sin(v) - 2];
      };
      s.grid(105, 29, (u, v) => [...shell(TAU * u, 1.57 * v), v, 0]);
      for (let k = 0; k < 3; k++) s.tube(t => shell(t * TAU, k * 0.055), 106, 0.55 + 0.2 * k, 8, true, 1);
      for (let i = 0; i < (thymus ? 11 : 7); i++) {
        const a = (i + 0.5) * TAU / (thymus ? 11 : 7);
        s.grid(7, 18, (u, v) => {
          const p = shell(a + 0.11 * Math.sin(4 * v + i) + 0.09 * u, 1.3 * v);
          return [p[0] * (1 - 0.18 * u), p[1] * (1 - 0.35 * u), p[2] - 0.6 * Math.sin(u * TAU), u, 0.71];
        }, false);
      }
    }
    return s.finish();
  }
  function net(seed, density) {
    const s = new Surface(), rand = random(seed);
    const knots = [], n = density;
    for (let i = 0; i < 7; i++) for (let j = 0; j < n; j++) {
      const a = TAU * (j + i % 2 * 0.5 + 0.5 * rand()) / n, r = 0.74 + rand() * 0.3;
      knots.push([r * Math.cos(a), r * Math.sin(a), 0.9 - (i + rand() * 0.48) * 0.31]);
    }
    for (const [i, p] of knots.entries()) {
      s.orb(p, 0.02 + rand() * 0.018, 6, 0.95);
      for (const k of [i % n === 0 ? i + n - 1 : i - 1, i - n, i - n + 1]) {
        if (k < 0 || (k === i - n + 1 && (!((i + 1) % n) || rand() < 0.5))) continue;
        const bend = mul(direction(rand), 0.064 + rand() * 0.089);
        s.tube(t => mad(toward(p, knots[k], t), bend, Math.sin(t * Math.PI)), 7,
          t => 0.007 + 0.015 * (2 * t - 1) ** 4, 5, false, rand());
      }
    }
    return s.finish();
  }
  function whorl() {
    const s = new Surface();
    s.orb(zero, 1.2, 17, 1);
    for (let i = 0; i < 7; i++) {
      const path = t => {
        const a = t * TAU, r = 1.3 + i * 0.59 + 0.21 * Math.sin(a * 5 + i);
        return [r * Math.cos(a), r * Math.sin(a), 0.48 * Math.sin(a * 2 + i) - i * 0.25];
      };
      s.tube(path, 70, t => 0.41 + 0.13 * Math.cos(t * TAU * 9), 9, true, 1 - i / 9);
      for (let k = 0; k < 9; k++) s.orb(path((k + i * 0.37) / 9), 0.53, 8, 0.15);
    }
    return s.finish();
  }
  function trabeculae() {
    const s = new Surface(), rand = random(73);
    for (const side of [1, -1]) {
      for (let i = 0; i < 16; i++) {
        const start = [-57 + i * 7.5, side * (28 + 4 * rand()), -8 - 7 * rand()];
        const bend = [22 * rand() - 11, -side * (4 + rand() * 12), 13 * rand() - 7];
        const path = t => mad(mad(start, [8, 0, 0], t), bend, Math.sin(t * Math.PI));
        s.tube(path, 27, t => 1.94 + Math.cos(t * TAU) + 0.26 * Math.sin(40 * t), 11, false, 0.6);
        for (let j = 0; j < 20; j++) s.orb(mad(path(rand()), direction(rand), 1.44), 0.34 + 0.78 * rand(), 7, rand());
      }
    }
    return s.finish();
  }

  // Open the near side of each vessel toward +Z. No endothelial tube through
  // the open circulation of the splenic cords.
  function wallAt(stream, t, angle) {
    const tangent = unit(sub(stream.at(t + 0.001), stream.at(t - 0.001)));
    const normal = unit(cross([0, 0, 1], tangent));
    const radial = add(mul(normal, Math.cos(angle)), mul(cross(tangent, normal), Math.sin(angle)));
    return mad(stream.at(t), radial, stream.radius);
  }
  function conduit(stream) {
    const s = new Surface();
    const intervals = stream.gap ? [[0, stream.gap[0]], [stream.gap[1], 1]] : [[0, 1]];
    for (const [start, end] of intervals) {
      const wall = (u, v) => wallAt(stream, start + clamp(v) * (end - start), -u * Math.PI);
      s.grid(23, 96, (u, v) => [...wall(u, v), u, 0.3 + 0.12 * Math.sin(v * 143)], false);
      for (const side of [0, 1]) s.tube(t => wall(side, t), 110, 0.28, 7, false, 0.85);
      for (let j = 0; j <= 8; j++) s.tube(u => wall(u, j / 8), 28, 0.11, 6, false, 0.6);
    }
    if (stream.gap) for (let i = -3; i <= 3; i++) {
      const p = add(stream.at(stream.gap[1]), [0, i * 1.46, -1.9]);
      s.tube(t => add(p, [(t - 0.6) * 5.5, -0.5 * t, Math.sin(i + 4 * t)]), 12, 0.42, 8, false, 1);
    }
    return s.finish();
  }
  function mucus() {
    const s = new Surface();
    for (const side of [-1, 1]) s.grid(121, 28, (u, v) => {
      const x = 113 * (u - 0.5), z = 8.2 - 34 * v + Math.sin(u * 22);
      return [x, 7.6 + side * (0.39 + 0.1 * Math.cos(v * 33)) + 0.16 * Math.cos(28 * u + 2 * v), z, u, v];
    }, false);
    return s.finish();
  }

  function scenery(w) {
    const rand = random(w.site.seed + 21), endothelium = [];
    for (const stream of w.site.streams) {
      if (stream.fluid === "mucus") continue;
      const hev = stream.fluid === "blood" && w.id === "node";
      const type = hev ? "hev" : stream.fluid === "blood" ? "endo" : "lymph";
      const rows = hev ? 17 : 19;
      for (let i = 0; i < rows; i++) for (let j = 0; j < (hev ? 6 : 3); j++) {
        const u = (i + 0.18 * (j % 2) + 0.19) / rows, angle = -Math.PI * j / (hev ? 5 : 2);
        if (stream.gap && u > stream.gap[0] && u < stream.gap[1]) continue;
        const p = wallAt(stream, u, angle), d = unit(sub(stream.at(u + 0.003), stream.at(u - 0.003)));
        const rot = [angle, -Math.asin(d[2]), Math.atan2(d[1], d[0])];
        endothelium.push({ ...tissues.cell(type, p, hev ? 1.58 : 1.15), phase: rand() * TAU, rot,
          scale: hev ? [2.2, 1.36, 1.58] : [2.7, 0.45, 1.19], color: type === "lymph" ? "6fd2b2" : hev ? "db7085" : "be5067" });
      }
    }
    const dust = Array.from({ length: 1470 }, () => ({
      p: [116 * rand() - 58, 71 * rand() - 35, 48 * rand() - 30], phase: rand() * TAU, size: 0.11 + 0.79 * rand() ** 3
    }));
    return { endothelium, dust };
  }
  function anatomy(r, cam, w, scene) {
    const { id, clock } = w;
    const mesh = (name, builder, p, scale, color, kind = 25) => r.shape(`organ-${name}`, builder).push(p, scale, zero, color, kind);
    const weave = (p, scale, color) => mesh("mesh", () => net(488, 12), p, scale, color, 4);
    r.ball.push(cam.eye, 300, zero, "ffffff", 9);
    if (id !== "airway" && id !== "marrow") {
      const color = { node: "477f82", thymus: "b16c86", spleen: "aa3859" }[id];
      mesh(id, () => capsule(id), zero, 1, color);
    }
    if (id === "node") {
      weave([-22,13,-4], [14,10,14], "efae5e");
      weave([18,12,-6], [12,10,15], "efae5e");
      weave([0,-3,-3], [22,13,19], "59bfae");
      for (let j = -2; j <= 2; j++) weave([6*j,-18,-4], [2.8,6,9], "c98e79");
    } else if (id === "thymus") {
      for (const x of [-23, 23]) weave([x,11,-3], [18,14,18], "e79087");
      weave([0,-2,-5], [28,11,19], "ffce8d");
      mesh("whorl", whorl, [23,2,-12], 1, "ffbe80");
      mesh("whorl", whorl, [-9,-5,-11], 0.6, "ffc98c");
    } else if (id === "spleen") {
      weave([-5,17,-1], [14,9,16], "ffcd88");
      weave([-17,5,-2], [19,9,14], "d2b6ee");
      for (let j = 0; j < 4; j++) weave([9*j + 7,-6,1], [6,15,14], "e66972");
    } else if (id === "marrow") {
      mesh("bone", trabeculae, zero, 1, "efc391");
      for (const x of [-24, 24]) weave([x,12,-2], [17,11,17], "ea967f");
    } else {
      weave([0,-12,-6], [43,9,20], "5dbfa7");
      const gel = w.site.streams[0];
      for (let j = 0; j < 180; j++) {
        const p = gel.at((j / 180 + w.mucusTime / gel.period) % 1);
        p[2] -= j * 2.4 % 29;
        p[1] += 0.46 * Math.cos(j * 43) + w.mucusLoad;
        r.point(p, 1.5, mint, 0.52);
        if (j % 3 === 0) r.speck.push(p, [0.74,0.16,0.24], zero, "aeebda", 8);
      }
    }
    for (const [i, line] of w.site.streams.entries()) {
      if (line.fluid === "mucus") continue;
      const blood = line.fluid === "blood";
      mesh(`${id}-${i}`, () => conduit(line), zero, 1, blood ? "ac364d" : "389b96");
      for (let j = 0; j < 190; j++) {
        const p = line.at((j / 190 + clock / line.period) % 1);
        const q = add(p, [1.8 * Math.sin(j * 4.3), 1.8 * Math.cos(j * 9), Math.sin(j * 7.1)]);
        r.point(q, 0.36 + (j % 5) * 0.18, blood ? "ff8d78" : mint, j % 4 ? 0.37 : 0.72);
      }
    }
    for (const d of scene.dust) {
      if (dot(sub(d.p, cam.eye), cam.forward) <= 0) continue;
      const wave = d.phase + clock * 0.42;
      r.point(add(d.p, [Math.cos(wave), Math.sin(wave), 0]), d.size, d.phase < 1 ? gold : blue, 0.33 + 0.23 * Math.sin(wave));
    }
  }

  function release(r, pos, t, amount) {
    for (let i = 0; i < amount; i++) {
      const u = (t * 0.45 + i / amount) % 1;
      const p = add(pos, [Math.cos(i * 2.4) * (1.4 + u * 0.7), 3.62 + 4.32 * u, Math.sin(i * 2.4) * 1.54]);
      r.speck.push(p, 0.14 + 0.31 * u, zero, "c4fede", 8);
      r.point(p, 1.6, mint, 0.65);
    }
  }
  function specimen(r, cam, o, w, hero) {
    const { type, pos } = o, t = w.clock, p = o.phase || 0, size = o.radius * o.size;
    const rot = [0.19 * Math.sin(p + t * 0.46), p + t * 0.11, p + t * 0.1];
    const glow = (hero ? 0.1 : -0.15) + 0.56 * clamp(o.lit);
    if (type === "cargo") {
      const tint = o.antigen === "blue" ? blue : o.stream?.fluid === "lymph" ? mint : gold;
      if (o.stream) r.speck.push(pos, size, rot, tint, 8);
      else r.fragment.push(pos, size * 0.89, rot, tint, 5, p);
      r.point(pos, size * 5, tint, hero ? 0.84 : 0.45);
    } else if (o.scale) {
      r.coat(r.ball, type, pos, o.scale, o.rot, o.color, 2, p, glow);
    } else if (type === "goblet" || type === "cilia") {
      const cup = type === "goblet";
      const color = o.apoptotic ? "be8b6e" : o.peptide === "amber" ? "fb9169" : cup ? "64ecd3" : "5bb8b3";
      r.coat(r.shape(type), type, pos, [size, (cup ? 4.51 : 3.9) * o.size, size], zero, color,
        cup ? 24 : 13, p, w.stalled ? -1 : 0);
      if (cup && (o.lit || o.secreting || Math.sin(t * 0.84 + p) > 0.1)) release(r, pos, t + p, o.lit || o.secreting ? 24 : 8);
    } else if (type === "red") {
      const u = o.squeeze || 0;
      r.coat(r.red, type, pos, [size * (1 + u * 0.42), size * (1 - u * 0.68), size], [0.32 + rot[0], 0.61 * Math.sin(rot[1]), -0.42], "ffffff", 1, p);
    } else {
      r.specimen(type, pos, size, rot, p, glow, hero);
      if (o.coated) coating(r, o, pos, size, t, 17);
      if (o.extension) for (let j = -1; j <= 1; j++) for (let k = 0; k <= 20; k++) {
        const u = o.extension * k / 20;
        const q = add(pos, [j * (2.1 + Math.sin(u * 6)) + 0.5 * Math.sin(u * 7 + j), -3.4 - 8.7 * u, Math.sin(u * 5)]);
        r.ball.push(q, k % 5 ? 0.32 : 0.74, zero, "e094c8", 2, j);
      }
      if (o.cargo || o.type === "fdc") {
        const native = o.cargo === "intact" || o.type === "fdc";
        const tint = o.antigen === "blue" ? blue : native ? gold : mint;
        const n = unit(sub(cam.eye, pos)), around = plane(n);
        for (let k = 0; k < 8; k++) {
          const q = mad(mad(pos, n, size * 0.89), around(k * TAU / 8 + t * 0.2), size * 0.7);
          r.speck.push(q, native ? 0.24 : 0.12, zero, tint, 8);
          r.point(q, 1.65, tint, 0.69);
        }
      }
    }
    if (hero || o.lit) r.point(pos, size * 6, o.lit ? gold : mint, hero ? 0.22 : 0.11);
  }
  function response(r, a, b, effect, bonds, u, t, close) {
    if (!effect) return;
    if (effect === "antibody" || effect === "granules") {
      const rand = random(351), antibody = effect === "antibody";
      for (let i = 0; i < (antibody ? 17 : 40); i++) {
        const d = direction(rand), v = antibody ? (t * 0.35 + i / 17) % 1 : u;
        const p = mad(a.pos, d, a.radius + v * (4 + rand() * 4));
        if (antibody) r.protein("antibody", p, d, 0.73, gold, 0.42, close);
        else r.speck.push(p, 0.24 * (1 - v), zero, i % 2 ? gold : "ff83a7", 8);
        r.point(p, 1.95, gold, 0.8 * (1 - v));
      }
    }
    if (!b || b.hidden) return;
    const d = unit(sub(b.pos, a.pos)), mid = toward(a.pos, b.pos, 0.5);
    if (effect === "contact" && bonds?.length) {
      if (close) synapse(r, a, b, bonds, u, t);
      r.point(mid, 4.5, mint, 0.78 * Math.sin(u * Math.PI));
    } else if (effect === "brake") {
      const ligand = markers.proteins.CD86, side = plane(d);
      for (let i = 0; i < 6; i++) {
        const p = mad(toward(b.pos, a.pos, 0.37 + 0.37 * u), side(i * TAU / 6), 1.16);
        r.protein(ligand.form, p, mul(d, -1), 0.65 * (1 - u), ligand.color, 0.5, close);
      }
    } else if (effect === "signal" || effect === "read" || effect === "kill") {
      const tint = effect === "kill" ? gold : effect === "signal" ? blue : mint;
      particles(r, a.pos, b.pos, tint, t * 0.75, close ? 54 : 19, 1.65);
      r.point(b.pos, 12, tint, Math.sin(u * Math.PI) * 0.48);
    } else if (effect === "capture" || effect === "home") {
      particles(r, b.pos, a.pos, effect === "capture" ? gold : blue, t * 0.58, 25, 2.3);
    } else if (effect === "eat" || effect === "engulf" || effect === "apoptosis") {
      const eater = effect === "apoptosis" ? b : a, side = effect === "apoptosis" ? -1 : 1;
      const ring = plane(d), spread = Math.sin(u * Math.PI);
      for (let j = 0; j < 12; j++) {
        const p = mad(mad(eater.pos, d, side * (1.4 + 1.35 * spread)), ring(j * TAU / 12), 1.3);
        r.ball.push(p, 0.44 + 0.5 * spread, zero, markers.cells[eater.type].color, 2, j);
      }
    }
  }
  const settings = new WeakMap();
  function paint(r, cam, w, subjects, visible, run = null) {
    if (!settings.has(w)) settings.set(w, scenery(w));
    const scene = settings.get(w);
    anatomy(r, cam, w, scene);
    visible.length = 0;
    const rays = subjects.map(o => sub(o.pos, cam.eye));
    function draw(o) {
      if (o.hidden || o.size < 0.04) return;
      const delta = sub(o.pos, cam.eye), z = dot(delta, cam.forward);
      const hero = subjects.includes(o);
      if (!hero) {
        if (z < o.radius * 1.28 || Math.abs(dot(delta, cam.right)) > z * cam.width / (cam.scale * cam.height) + 2 * o.radius ||
          Math.abs(dot(delta, cam.up)) > z / cam.scale + 2 * o.radius) return;
        for (const ray of rays) {
          const along = dot(delta, ray) / (dot(ray, ray) || 1);
          if (along < 1.08 && dist(delta, mul(ray, along)) < o.radius * 1.56 + 2.94) return;
        }
      }
      specimen(r, cam, o, w, hero);
      visible.push(o);
    }
    for (const o of scene.endothelium) draw(o);
    for (const o of w.lining) draw(o);
    for (const o of w.traffic) draw(o);
    for (const o of w.residents) {
      draw(o);
      if (o.lit) particles(r, o.caller.pos, o.pos, blue, w.clock * 0.51, 15);
    }
    for (const { a, b, effect, spec, progress } of w.jobs) {
      draw(a); draw(b);
      if (visible.includes(a)) response(r, a, b, effect, spec.bonds, progress, w.clock, subjects.includes(a));
    }
    function paintTrace(story) {
      const { a, b, effect, bonds } = story.stage;
      if (visible.includes(a)) response(r, a, b, effect, bonds, story.progress, w.clock, subjects.includes(a));
    }
    // Both examples use the same paracortex. Show just one priming contact
    // there, while keeping the airway's separate mucus trace visible.
    if (!run || w.id !== "node") {
      for (const o of w.story.actors) draw(o);
      paintTrace(w.story);
    }
    if (run) {
      for (const o of run.actors[w.id]) draw(o);
      if (run.site === w.id && !run.flight) paintTrace(run.trace);
    }
  }
  return { paint, mucus };
})();
