"use strict";

Lumen.meshes = (() => {
  const { TAU, V, random, mix, smooth, vessel } = Lumen;
  const { add, sub, mul, mad, cross, len, unit, direction, toward } = V;

  // Vertex format: position, normal, cavity shade and secondary material mask.
  class Surface {
    points = [];
    indices = [];
    grid(cols, rows, fn, loop = true, closed = false) {
      const start = this.points.length / 8;
      if (!start) this.firstGrid = { cols, rows };
      const w = cols + (loop ? 0 : 1), h = rows + (closed ? 0 : 1);
      const idx = (x, y) => {
        x = loop ? (x + w) % w : Math.min(w - 1, Math.max(0, x));
        y = closed ? (y + h) % h : Math.min(h - 1, Math.max(0, y));
        return y * w + x;
      };
      const p = [];
      for (let j = 0; j < h; j++) {
        for (let i = 0; i < w; i++) p.push(fn(i / cols, j / rows));
      }
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const pt = p[idx(x, y)];
          const du = sub(p[idx(x + 1, y)], p[idx(x - 1, y)]);
          const dv = sub(p[idx(x, y + 1)], p[idx(x, y - 1)]);
          const n = unit(cross(du, dv));
          this.points.push(pt[0], pt[1], pt[2], ...n, pt[3] ?? 1, pt[4] ?? 0);
          if (x >= cols || y >= rows) continue;
          const a = start + idx(x, y), b = start + idx(x + 1, y);
          const c = start + idx(x, y + 1), d = start + idx(x + 1, y + 1);
          this.indices.push(a, b, c, b, d, c);
        }
      }
      return this;
    }
    orb(center, radius, n = 8, mask = 0) {
      return this.grid(n, Math.max(4, n >> 1), (u, v) => [...mad(center, spherical(u, v), radius), 1, mask]);
    }
    tube(fn, segments, radius, sides = 7, closed = false, mask = 0) {
      let last;
      const rings = [];
      // Transport the frame, rather than using Frenet normals which flip at inflections.
      for (let j = 0; j <= segments; j++) {
        const t = j / segments, eps = 0.25 / segments;
        const tangent = unit(sub(fn(t + eps), fn(t - eps)));
        const ref = last || (Math.abs(tangent[1]) < 0.94 ? [0, 1, 0] : [1, 0, 0]);
        const v = unit(cross(tangent, ref)), u = cross(v, tangent);
        last = u;
        rings.push({ u, v, c: fn(t), r: typeof radius === "function" ? radius(t) : radius });
      }
      return this.grid(sides, segments, (s, t) => {
        const ring = rings[Math.round(t * segments)], a = s * TAU;
        const d = add(mul(ring.u, Math.cos(a)), mul(ring.v, Math.sin(a)));
        return [...mad(ring.c, d, ring.r), 1, mask];
      }, true, closed);
    }
    finish(coat = false) {
      const mesh = { vertices: new Float32Array(this.points), indices: new Uint32Array(this.indices) };
      if (coat) {
        // Sample actual vertices on the first (membrane) grid, not a bounding
        // sphere. Permute the spiral so a sparse draw still covers both poles.
        const { cols, rows } = this.firstGrid;
        mesh.sites = Array.from({ length: 79 }, (_, i) => {
          const j = (i * 31) % 79, u = (j * 0.61803399) % 1;
          const v = 0.5 + Math.asin((j - 39) / 39.5) / Math.PI;
          const index = 8 * (Math.round(v * rows) * cols + Math.round(u * cols) % cols);
          const p = this.points.slice(index, index + 3), n = this.points.slice(index + 3, index + 6);
          return { p, n };
        });
      }
      return mesh;
    }
  }

  function spherical(u, v) {
    const a = TAU * u, b = (v - 0.5) * (Math.PI - 0.0001);
    return [Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b)];
  }

  const rand = random(68301);
  const noise = Uint8Array.from({ length: 64 ** 3 }, () => 256 * rand());
  function sample(x, y, z) {
    const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
    const f = smooth(0, 1, x - i), g = smooth(0, 1, y - j), h = smooth(0, 1, z - k);
    function line(b, c) {
      const p = ((c & 63) << 12) | ((b & 63) << 6);
      return mix(noise[p | (i & 63)], noise[p | ((i + 1) & 63)], f);
    }
    return mix(mix(line(j, k), line(j + 1, k), g), mix(line(j, k + 1), line(j + 1, k + 1), g), h) / 255 - 0.5;
  }

  function erythrocyte() {
    return new Surface().grid(48, 28, (u, v) => {
      const p = spherical(u, v), rr = p[0] ** 2 + p[1] ** 2;
      // A biconcave cross-section: thin central dimple, thick shoulder and rounded lip.
      const z = p[2] * (0.105 + 1.04 * rr - 0.58 * rr * rr);
      return [p[0], p[1], z + 0.075 * (p[0] ** 2 - p[1] ** 2), 0.76 + rr * 0.24, rr];
    }).finish(true);
  }

  function leukocyte(hero, style) {
    const s = new Surface(), r = random(420 + style);
    function membrane(d) {
      const base = sample(2.1 * d[0] + 4, 2.1 * d[1], 2.1 * d[2]);
      const ridges = sample(...mul(d, 8));
      const grain = sample(...mul(d, 21));
      const fold = (0.5 - Math.abs(ridges)) ** 2;
      const f = style === 1 ? 0.45 : 1;
      const factor = 0.975 + f * (0.24 * base + 0.083 * ridges + 0.16 * fold + 0.08 * grain);
      return [...mul(d, factor), 0.84 + 0.26 * ridges + 0.42 * grain + 0.55 * fold, 0];
    }
    const rings = hero ? 84 : 20;
    s.grid(rings * 2, rings, (u, v) => membrane(spherical(u, v)));
    if (style === 2 || style === 3) {
      const branches = style === 2 ? 12 : 7;
      for (let i = 0; i < branches; i++) {
        const d = direction(r), perp = unit(cross(d, direction(r)));
        const length = 1.65 + r() * (style === 2 ? 1.5 : 0.38);
        const a = r() * 7, phase = r() * TAU;
        const branch = t => mad(mul(d, 0.72 + t * (length - 0.72)), perp, 0.18 * Math.sin(a * t + phase));
        s.tube(branch, 9, t => 0.25 * (1.06 - t) ** 1.3, 7, false, 0.55);
        if (style === 2) {
          for (let j = 0; j < 3; j++) {
            const tip = mad(d, direction(r), 0.8), origin = branch(0.32 + 0.21 * j);
            s.tube(t => mad(origin, tip, 0.71 * t), 3, t => 0.095 * (1.04 - t), 5, false, 0.75);
          }
        }
      }
    }
    const count = hero ? (style === 1 ? 300 : 800) : 32;
    for (let i = 0; i < count; i++) {
      const d = direction(r), p = membrane(d).slice(0, 3);
      const size = (hero ? 0.014 : 0.038) + 0.052 * r() ** 3;
      if (i % 4 === 0 && hero) {
        const sweep = direction(r), length = size * (1.3 + 2.7 * r());
        const fn = t => mad(mad(p, d, length * (t - 0.18)), sweep, 0.044 * t * t);
        s.tube(fn, 4, t => size * (1 - 0.83 * t), 5, false, 0.55);
      } else {
        s.orb(mad(p, d, -0.25 * size), size, hero ? 7 : 5, 0.3 + 0.65 * r());
      }
    }
    return s.finish(true);
  }

  // Local +Z points out of the membrane. The lobes distinguish protein
  // families and complexes at game scale, not atomic structures.
  function protein(form, detailed) {
    const s = new Surface(), sides = detailed ? 10 : 5;
    const stem = (a, b, w, mask = 0) => s.tube(t => toward(a, b, t), 1, w, sides, false, mask);
    function domain(x, y, z, r, h, mask = 1) {
      s.grid(sides, detailed ? 7 : 3, (u, v) => {
        const d = spherical(u, v);
        const fold = detailed ? 1 + 0.12 * Math.sin(3 * u * TAU + 7 * v) * Math.sin(Math.PI * v) : 1;
        return [x + r * d[0] * fold, y + r * d[1] * fold, z + h * d[2], 1, mask];
      });
    }
    const root = [0, 0, -0.14];
    if (form === "antibody") {
      stem(root, [0, 0, 0.46], 0.106, 0.36);
      for (const k of [-1, 1]) {
        stem([0, 0, 0.41], [k * 0.43, 0, 0.96], 0.112, 0.84);
        domain(0.44 * k, 0, 0.97, 0.113, 0.115);
        if (detailed) stem([k * 0.24, 0, 0.46], [k * 0.57, 0, 0.87], 0.064, 0.66);
      }
    } else if (form === "pair" || form === "integrin" || form === "groove") {
      for (const k of [-1, 1]) {
        const x = form === "integrin" ? 0.2 + k * 0.12 : k * 0.14;
        const joint = [form === "integrin" ? -0.18 : x, k * 0.05, 0.43];
        stem([k * 0.09, 0, -0.14], joint, 0.067);
        stem(joint, [x, 0, 0.74], 0.09, 0.5);
        domain(x, 0, 0.77, 0.17, 0.26, k < 0 ? 0.75 : 1);
      }
      if (form === "groove") stem([0, -0.24, 0.96], [0, 0.24, 0.96], 0.073, 1.35);
    } else if (form === "coil" || form === "cluster") {
      const low = form === "coil", count = low && detailed ? 7 : 3;
      for (let i = 0; i < count; i++) {
        const theta = i * TAU / count, x = Math.cos(theta) * 0.19, y = Math.sin(theta) * 0.19;
        const h = (low ? 0.38 : 0.78) + 0.07 * Math.cos(i);
        stem([x, y, -0.14], [x, y, h], low ? 0.094 : 0.085, 0.26);
        domain(x, y, h, 0.145, low ? 0.14 : 0.24);
      }
    } else {
      stem(root, [0, 0, 0.79], 0.081);
      if (form === "chain") {
        for (let i = 0; i < 4; i++) domain(i % 2 * 0.07, 0, 0.2 + 0.23 * i, 0.144, 0.165, i * 0.25 + 0.24);
      } else if (form === "brush") {
        for (const k of [-1, 1]) stem([0, 0, 0.31], [k * 0.26, 0, 0.68], 0.055, 0.5);
        for (const k of [-1, 0, 1]) domain(k * 0.26, 0, k ? 0.71 : 0.94, 0.12, 0.135);
      } else domain(0, 0, 0.7, 0.24, 0.29);
    }
    return s.finish();
  }

  function fragment() {
    const s = new Surface(), r = random(291);
    s.grid(34, 20, (u, v) => {
      const d = spherical(u, v), a = sample(...mul(d, 6));
      return [...mul(d, 0.91 + 0.58 * a), 0.8 + a, 0];
    });
    for (let i = 0; i < 38; i++) {
      const d = direction(r), a = 1.1 + r() * 0.51;
      s.tube(t => mul(d, 0.61 + t * (a - 0.61)), 5, t => 0.22 * (1.01 - t) ** 1.6, 6, false, 1);
    }
    return s.finish();
  }

  function wall() {
    const s = new Surface();
    s.grid(160, 330, (u, v) => {
      const a = u * TAU, z = -157 + v * 278;
      const p = vessel.wall(a, z), h = sample(...mul(p, 0.23)) + 0.31 * sample(...mul(p, 0.6));
      return [...vessel.wall(a, z, h), 0.97 + 0.14 * h, 0];
    });
    return s.finish();
  }

  function junction() {
    const s = new Surface(), r = random(318);
    for (let i = 0; i < 3; i++) {
      const offset = [0.25, -0.75, 1.15][i];
      const curve = t => vessel.rim(t * TAU, vessel.gate.r + 0.18 * Math.sin(t * TAU * 12), offset);
      s.tube(curve, 120, t => 0.95 + 0.18 * Math.cos(7 * TAU * t + i), 12, true, 0.18 + 0.21 * i);
    }
    for (let i = 0; i < 110; i++) {
      const p = vessel.rim(TAU * r(), vessel.gate.r + 3 * r() - 1.2, 1.4 + r() * 0.85);
      s.orb(p, 0.08 + 0.36 * r(), 8, 1);
    }
    return s.finish();
  }

  function fibers() {
    const s = new Surface(), r = random(1819);
    for (let i = 0; i < 5; i++) {
      const dx = r(), dy = r(), phase = r() * 6;
      s.tube(t => [
        0.34 * Math.cos(t * 7 + phase) + dx * 0.14 + 0.19 * Math.cos(t * 21 + i),
        0.31 * Math.sin(t * 6 + phase) + dy * 0.14 + 0.11 * Math.sin(t * 22 + i), 2 * t - 1
      ], 36, t => (i ? 0.028 : 0.044) * (0.03 + Math.sin(t * Math.PI) ** 0.56), 6, false, i * 0.2);
    }
    return s.finish();
  }

  return { Surface, spherical, sample, noise, erythrocyte, wall, junction, fibers, fragment, leukocyte, protein,
    sphere: n => new Surface().orb([0, 0, 0], 1, n).finish(true) };
})();
