"use strict";

Lumen.anatomy = (() => {
  const { TAU, V, random, vessel, meshes } = Lumen;
  const { Surface, spherical, sample } = meshes;
  const { add, mul, mad, sub, unit, cross, direction, dist } = V;
  const { pvs, wall } = vessel;
  const zero = [0, 0, 0];

  // The PVS and the game constraints share one curving venule coordinate system.
  function glia() {
    const s = new Surface();
    s.grid(128, 214, (u, v) => {
      const z = -132 + v * 225, a = u * TAU;
      const h = sample(...mul(wall(a, z, -pvs.width), 0.16));
      return [...wall(a, z, -pvs.width - h), 1, 0];
    });
    return s.finish();
  }

  function feet() {
    const s = new Surface(), rand = random(473);
    for (let i = 0; i < 105; i++) {
      const a = i * 2.4, z = -115 + i * 1.83;
      if (dist(wall(a, z, -pvs.width), pvs.relay.pos) < 13) continue;
      const foot = (x, y, d) => wall(a + x / 48, z + y, d - pvs.width);
      s.grid(14, 9, (u, v) => {
        const [x, y, d] = spherical(u, v);
        return [...foot(5.4 * x, 7.4 * y, 1.3 * d), 1, 0.7];
      });
      for (let k = 0; k < 4; k++) {
        const b = k * TAU / 4 + rand(), r = 7 + 7 * rand();
        s.tube(t => foot(r * t * Math.cos(b) + Math.sin(5 * t), r * t * Math.sin(b), 0.58),
          9, t => 0.95 * (1.03 - t), 6, false, 0.9);
      }
    }
    return s.finish();
  }

  function relay() {
    const s = new Surface();
    for (const r of [6.3, 7.2]) {
      s.tube(t => wall(pvs.relay.angle + r * Math.cos(TAU * t) / 49, pvs.relay.z + r * Math.sin(TAU * t),
        1.35 + 0.2 * Math.cos(TAU * t * 6) - pvs.width), 80, 0.37, 8, true, 0.88);
    }
    return s.finish();
  }

  function neuron(star) {
    const s = new Surface(), rand = random(star ? 449 : 90);
    s.grid(30, 18, (u, v) => {
      const d = spherical(u, v), h = sample(...mul(d, 3));
      return [...mul(d, 1 + 0.21 * h), 0.97 + h * 0.2, 0];
    });
    function branch(start, dir, length, radius, depth) {
      const n = unit(cross(dir, direction(rand))), m = cross(dir, n), phase = rand() * TAU;
      function path(t) {
        const bend = t * 0.17 * length;
        return mad(mad(mad(start, dir, length * t), n, bend * Math.sin(4 * t + phase)), m, bend * Math.cos(7 * t));
      }
      s.tube(path, depth ? 9 : 5, t => radius * (0.11 + 0.89 * (1 - t) ** 1.65), depth ? 7 : 5, false, 0.42);
      if (!depth) { s.orb(path(1), star ? 0.085 : 0.048, 5, 1); return; }
      for (const sign of [-1, 1]) {
        const d = unit(mad(mad(dir, n, sign * (0.52 + rand() * 0.4)), m, rand() - 0.5));
        branch(path(0.54 + 0.4 * rand()), d, length * (0.51 + rand() * 0.23), radius * 0.39, depth - 1);
      }
      if (depth === 1) s.orb(path(1), 0.064, 5, 1);
    }
    const count = star ? 13 : 7;
    for (let i = 0; i < count; i++) {
      const a = (i + 0.36 * rand()) * TAU / count;
      const d = unit([Math.cos(a), Math.sin(a), (rand() - 0.5) * 1.37]);
      branch(mul(d, 0.56), d, star ? 1.15 + rand() : 2.7 + 1.24 * rand(), star ? 0.4 : 0.58, 2);
    }
    return s.finish(true);
  }
  function axon() {
    const s = new Surface();
    const path = t => [0.096 * Math.sin(6 * t), 0.079 * Math.cos(7 * t + 1), 2 * t - 1];
    s.tube(path, 48, 0.017, 7, false, 1);
    for (let i = 0; i < 8; i++) {
      s.tube(t => path((i + 0.045 + 0.91 * t) / 8), 12, t =>
        0.014 + 0.038 * Math.sin(t * Math.PI) ** 0.34, 10, false, 0.61);
    }
    return s.finish();
  }

  // An open cup with a branching network on the septal surface, oriented along local +Z.
  function alveolus() {
    const s = new Surface();
    function sac(a, b) {
      const r = 1 + 0.055 * Math.sin(a * 5 + b) + 0.075 * Math.cos(a * 3 - b * 2);
      return [r * Math.cos(a) * Math.sin(b), r * Math.sin(a) * Math.sin(b), Math.cos(b) + 0.04 * Math.cos(a * 3)];
    }
    s.grid(48, 23, (u, v) => [...sac(TAU * u, 0.94 + 2.196 * v), 1 - v * 0.65, 0]);
    s.tube(t => sac(TAU * t, 0.94), 66, t => 0.05 + 0.009 * Math.sin(t * 12 * TAU), 8, true, 0.44);
    for (let i = 0; i < 12; i++) {
      const a = i * TAU / 12;
      s.tube(t => sac(a + 0.17 * Math.sin(t * 7 + a), 0.94 + t * 1.95), 20, 0.022, 5, false, 1);
      for (let j = 0; j < 3; j++) {
        const b = 1.18 + j * 0.49 + 0.2 * Math.sin(i);
        s.tube(t => sac(a + t * 0.61, b + 0.08 * Math.sin(t * 5)), 6, 0.013, 4, false, 1);
      }
    }
    return s.finish();
  }

  function epithelium(villus) {
    const s = new Surface(), rand = random(888);
    s.grid(24, 24, (u, v) => {
      const d = spherical(u, v), r = Math.sqrt(1 - Math.abs(d[2]) ** (villus ? 3 : 6));
      const a = u * TAU, x = r * Math.cos(a), z = r * Math.sin(a);
      return [x + (villus ? 0.24 : 0.09) * Math.sin(5 * v), d[2], z, 1, 0];
    });
    if (villus) {
      for (let i = 0; i < 11; i++) {
        const a = i * TAU / 11;
        s.tube(t => {
          const y = t * 1.85 - 0.91, r = 1.003 * Math.sqrt(Math.max(0, 1 - Math.abs(y) ** 3));
          return [r * Math.cos(a) + 0.24 * Math.sin(5 * (Math.asin(y) / Math.PI + 0.5)), y, r * Math.sin(a)];
        }, 18, 0.024, 4, false, 0.39);
      }
    } else {
      for (let i = 0; i < 23; i++) {
        const angle = i * 2.4, r = 0.83 * Math.sqrt(rand()), h = 0.66 + rand() * 0.49;
        s.tube(t => [r * Math.cos(angle) + 0.15 * t * t, 0.87 + h * t, r * Math.sin(angle) + 0.04 * Math.sin(6 * t)],
          6, t => 0.039 * (1 - 0.7 * t), 4, false, 1);
      }
    }
    return s.finish(!villus);
  }
  function goblet() {
    const s = new Surface();
    // Polarized cutaway: narrow basal end, flared cup and an apical store of mucin.
    s.grid(36, 32, (u, v) => {
      const a = -TAU * u, y = spherical(u, v)[2], neck = Lumen.smooth(-0.54, 0.33, y);
      const r = (0.57 + 0.45 * neck) * Math.sqrt(1 - y ** 6) * (1 + 0.035 * Math.sin(a * 7 + y));
      return [r * Math.cos(a), y - 0.23 * Math.max(0, y) ** 7, r * Math.sin(a), 1, 0];
    });
    s.orb([0, -0.6, 0.29], 0.37, 12, 0.5);
    for (let i = 0; i < 32; i++) {
      const a = 2.4 * i, r = 0.84 * Math.sqrt((i + 0.5) / 32);
      s.orb([r * Math.cos(a), 0.89 - r * r * 0.33 + 0.055 * Math.sin(i * 7), r * Math.sin(a)],
        0.135 + 0.048 * Math.cos(i * 9), 9, 1);
    }
    return s.finish(true);
  }
  function muscle() {
    const s = new Surface(), path = t => [0.17 * Math.sin(7 * t), 0.09 * Math.sin(8 * t), 2 * t - 1];
    s.grid(22, 60, (u, v) => {
      const p = path(v), a = TAU * u, r = 0.91 + 0.034 * Math.sin(24 * v * TAU);
      return [p[0] + r * Math.cos(a), p[1] + r * Math.sin(a), p[2], 1, 0];
    });
    for (let i = 0; i < 7; i++) {
      const a = i * TAU / 7, t = (i + 0.4) / 7;
      s.grid(10, 6, (u, v) => {
        const [x, y, z] = spherical(u, v);
        return [...add(path(t), [0.9 * Math.cos(a) + x * 0.18, 0.9 * Math.sin(a) + y * 0.18, 0.062 * z]), 1, 1];
      });
    }
    return s.finish();
  }
  function tile() {
    const s = new Surface();
    s.grid(12, 12, (u, v) => {
      const a = u * TAU, y = 2 * v - 1, r = (1 - y ** 6) ** 0.25 * (0.96 + 0.04 * Math.cos(6 * a));
      return [Math.cos(a) * r, y, Math.sin(a) * r, 1 - 0.3 * Math.abs(y), 0];
    });
    s.orb([0.1, 0.78, -0.1], 0.38, 12, 1);
    return s.finish();
  }
  function fold() {
    const s = new Surface();
    s.grid(26, 36, (u, v) => {
      const d = spherical(u, v), ripple = 0.19 * Math.sin(v * TAU * 3);
      return [d[0] + ripple, d[1] * (1 + ripple), d[2], 1, 0];
    });
    for (let i = 0; i < 19; i++) {
      const p = spherical(0.18 + 0.08 * Math.sin(19 * i), 0.14 + 0.04 * i);
      s.orb(p, 0.106, 7, 1);
    }
    return s.finish();
  }

  // Use the same membrane for a match and a healthy neighbor in each patrol.
  // Recognition is a readout at contact, not something inferred from shape.
  function hostCell(stromal) {
    const s = new Surface(), rand = random(stromal ? 127 : 819);
    function surface(d) {
      const lobes = sample(...add(mul(d, 1.86), [4, 9, 7]));
      const ridges = sample(...mul(d, 7.1));
      const pos = mul(d, 0.97 + 0.41 * lobes + 0.12 * ridges + sample(...mul(d, 18)) * 0.066);
      if (!stromal) pos[1] *= 0.84;
      return [...pos, 0.96 + 0.27 * lobes + 0.29 * ridges, 0];
    }
    s.grid(104, 52, (u, v) => surface(spherical(u, v)));
    for (let i = 0; i < 192; i++) {
      const d = direction(rand), p = surface(d).slice(0, 3);
      const size = 0.022 + (stromal ? 0.19 : 0.11) * rand() ** 5;
      s.orb(mad(p, d, -0.39 * size), size, size > 0.07 ? 12 : 6, 0.25 + 0.45 * rand());
    }
    return s.finish(true);
  }

  // Enlarged graphic emblems for cases, not scale models of pathogens.
  function emblem(style) {
    const s = new Surface();
    if (style === "cocci" || style === "bacillus") {
      s.grid(36, 36, (u, v) => {
        const [x, y, z] = spherical(u, v), paired = style === "cocci";
        const seam = Math.exp(-68 * z * z);
        const r = paired ? 0.69 * (1 - 0.4 * seam) : 0.53 * (1 + 0.45 * z * z);
        return [x * r, y * r, z * 1.18, 1, paired ? seam : 0.2 + 0.18 * Math.sin(42 * v)];
      });
      return s.finish(true);
    }
    if (style === "host") {
      s.orb(zero, 0.6, 18);
      for (let i = 0; i < 3; i++) {
        s.tube(t => [Math.cos(t * TAU), Math.sin(t * TAU) * Math.cos(i * 1.1), Math.sin(t * TAU) * Math.sin(i * 1.1)],
          36, 0.065, 5, true, 1);
      }
    } else if (style === "rod" || style === "brick") {
      s.grid(24, 16, (u, v) => {
        const d = spherical(u, v), k = style === "brick" ? 0.48 : 1;
        const shape = x => Math.sign(x) * Math.abs(x) ** k;
        return [0.61 * shape(d[0]), 0.61 * shape(d[1]), 1.1 * shape(d[2]), 1, 0.5 + 0.48 * Math.sin(29 * v)];
      });
    } else {
      const crown = style === "crown", wheel = style === "wheel", gem = style === "gem" || style === "star";
      const radius = crown ? 0.72 : 0.87;
      s.orb(zero, radius, gem ? 10 : 24);
      const n = crown ? 48 : wheel ? 12 : gem ? 32 : 78;
      for (let i = 0; i < n; i++) {
        const z = 2 * (i + 0.5) / n - 1, r = Math.sqrt(1 - z * z);
        const d = [r * Math.cos(i * 2.4), r * Math.sin(i * 2.4), z];
        if (crown) s.tube(t => mul(d, 0.67 + 0.43 * t), 4, t => 0.044 + 0.044 * t ** 3, 6, false, 1);
        if (!wheel) s.orb(mul(d, crown ? 1.09 : radius), gem ? 0.13 : style === "halo" ? 0.061 : 0.1, 6, 1);
      }
      if (wheel || style === "star") {
        const count = wheel ? 12 : 5;
        for (let i = 0; i < count; i++) {
          const a = i * TAU / count;
          s.tube(t => [Math.cos(a) * t * 1.18, Math.sin(a) * t * 1.18, 0.79 - 0.67 * t * t], 8, 0.084, 5, false, 1);
        }
        if (wheel) s.tube(t => [1.16 * Math.cos(t * TAU), 1.16 * Math.sin(t * TAU), 0.15], 36, 0.1, 6, true, 1);
      }
    }
    return s.finish();
  }

  function build(name) {
    const shapes = { glia, feet, relay, neuron: () => neuron(false), astro: () => neuron(true), axon, alveolus,
      tumor: () => hostCell(true), infected: () => hostCell(false),
      cilia: () => epithelium(false), villus: () => epithelium(true), goblet, muscle, tile, fold };
    return shapes[name] ? shapes[name]() : emblem(name);
  }
  function place(site) {
    const rand = random(8160), items = [], [, body, accent] = site.palette;
    function put(mesh, pos, scale, rot, color, kind, name, radius) {
      const span = typeof scale === "number" ? scale : Math.max(...scale);
      items.push({ mesh, pos, scale, rot, color, kind, name, radius, span, id: items.length });
    }
    if (site.id === "brain") {
      for (const [i, pos] of [[50, 2, -68], [41, 11, -33], [62, -18, -56], [78, 17, -61],
        [63, 7, -22], [34, 20, -74], [41, -25, -36], [87, -7, -34], [73, -11, -82],
        [25, 9, -38], [32, -8, -83], [55, -25, -74], [78, 3, -60], [48, 23, -54]].entries()) {
        const star = i >= 9, r = star ? 2.65 : 3.65 + rand() * 0.73;
        put(star ? "astro" : "neuron", pos, r, [rand() - 0.5, -1.27 + rand() * 0.7, 6 * rand()],
          star ? "60ebd0" : i % 2 ? "f49993" : accent, 11, star ? "Astrocyte" : "Neuron", r);
      }
      for (let i = 0; i < 13; i++) {
        const a = i * 2.4, pos = [34 + rand() * 48, 22 * Math.cos(a), -53 + 23 * Math.sin(a)];
        const r = 22 + rand() * 12;
        put("axon", pos, r, [0.32 * Math.cos(a), 0.94 + 0.55 * Math.sin(a), i % 3 * 0.46 - 0.41],
          i % 3 === 0 ? "94e5ff" : body, 11, "Myelinated axon", 1.5);
      }
    } else if (site.id === "lung") {
      const cups = [[29, 12, -60], [40, -10, -22], [54, 20, -36], [34, -24, -46], [50, 8, -76]];
      for (let i = 0; i < 47; i++) {
        const d = direction(rand);
        const pos = cups[i] || add(vessel.niche.center, d.map((v, k) => v * vessel.niche.radii[k] * 0.93));
        if (vessel.radial(pos) < 17) continue;
        const normal = unit(sub(cups[i] ? [16, 1, -31] : vessel.niche.center, pos));
        const rot = [0, Math.acos(normal[2]), Math.atan2(normal[1], normal[0])];
        const r = 8.4 + rand() * 6;
        put("alveolus", pos, r, rot, i % 3 === 0 ? "ffac91" : body, 12, "Alveolus", r * 0.61);
      }
    } else if (site.id === "heart") {
      for (let i = 0; i < 36; i++) {
        const x = 18 + (i % 6) * 14, a = (i / 6 | 0) * Math.PI / 3 + x * 0.014;
        const pos = [x, 28 * Math.cos(a), -54 + 32 * Math.sin(a)];
        put("muscle", pos, [6.5, 5.9, 36], [0.1, 0.95, 0.26 + Math.sin(a) * 0.28],
          i % 4 === 0 ? accent : body, 15, "Cardiac muscle", 6);
      }
    } else if (site.id === "joint") {
      for (let i = 0; i < 32; i++) {
        const x = 14 + 10 * (i % 8), side = i % 2 ? -1 : 1;
        const pos = [x, (23 + 5 * rand()) * side, -22 - 18 * Math.floor(i / 8)];
        put("fold", pos, [8, 8 + 4 * rand(), 16], [0, 0.17 * i, side > 0 ? Math.PI : 0],
          i % 5 === 0 ? accent : body, 17, "Synovial fold", 7);
      }
    } else if (site.id !== "stroma") {
      const gut = site.id === "gut", airway = site.id === "airway", skin = site.id === "skin";
      const dx = gut ? 12 : airway ? 6 : 9, dz = airway ? 6 : 10;
      for (let row = 0; row < 78 / dz; row++) {
        for (let i = 0; i < 74 / dx; i++) {
          const x = 14 + i * dx + (row % 2) * dx / 2, z = -19 - row * dz;
          const y = -25 - 5 * Math.sin(x * 0.08) + 2.5 * Math.cos(z * 0.21);
          const color = rand() < 0.21 ? accent : body;
          if (gut) {
            put("villus", [x, y, z], [5, 11 + 7 * rand(), 4.8], [0.1, rand() * 5, rand() * 0.25],
              color, 14, "Intestinal villus", 8);
          } else if (airway) {
            if ((i + 2 * row) % 6 === 1) {
              put("goblet", [x, y + 5, z], [3.4, 6.1, 3.4], [0.1, 0, 0.06], "74e2c3", 24, "Goblet cell", 6);
            } else put("cilia", [x, y + 5, z], [3.4, 6.1, 3.4], [0.1, 0, 0.06], color, 13, "Ciliated cell", 6);
          } else {
            const layers = skin ? [1, 2, 3] : [1, -1];
            for (const j of layers) {
              const pos = [x + j * 1.9, skin ? -y - 6 + 3 * j : y * j * 0.92, z + j];
              put("tile", pos, [5.45, skin ? 1.6 : 5.1, 5.9], [0, row * 0.2, j > 0 ? Math.PI : 0],
                j === 2 ? accent : color, 16, skin ? "Epidermal layer" : "Hepatocyte plate", 3);
            }
          }
        }
      }
    }
    return items;
  }

  return { build, place };
})();
