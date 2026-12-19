"use strict";

Lumen.vasculature = (() => {
  const { TAU, V, mix, smooth, random, meshes, circulation } = Lumen;
  const { section, point, oxygen } = circulation;
  const { add, sub, dot, dist, mul } = V;
  const { Surface } = meshes;

  function wall(n) {
    const surface = new Surface();
    surface.grid(64, Math.ceil(n.span / 1.6), (u, v) => {
      const s = n.start + n.span * v, frame = section(n, s), a = -u * TAU;
      const wave = Math.sin(v * Math.PI) ** 2;
      const texture = 0.19 * Math.sin(7 * a + 0.27 * s) + 0.08 * Math.sin(19 * a - 0.35 * s);
      const ridge = n.material === 3 ? 2.2 * Math.cos(12 * a + 0.13 * s) : 0;
      const h = wave * (texture + ridge);
      return [frame.x + (frame.rx + h) * Math.cos(a), frame.y + (frame.ry + h) * Math.sin(a), -s, -16 * u, wave];
    }, false);
    // Morph two halves of one lumen into two complete rings. Both arcs share
    // their endpoints until the carina; no disks or overlapping pipes at a fork.
    function mouths(j, inward) {
      if (!j) return;
      for (const lane of [0, 1]) {
        const sign = lane ? 1 : -1, r = j.radii[lane];
        surface.grid(64, 68, (u, v) => {
          const s = inward ? v * n.start : n.end + v * j.length;
          const frame = section(n, s, lane), q = frame.q || 0, a = (0.5 - u) * Math.PI;
          const x = sign * mix(n.r * Math.cos(a), r * Math.cos(2 * a), q);
          const y = sign * mix(n.r * Math.sin(a), r * Math.sin(2 * a), q);
          const angle = Math.atan2(j.v, j.u) + (lane ? 0 : Math.PI);
          const ridge = smooth(0.2, 0.84, q) * smooth(0.89, 0.49, inward ? 1 - v : v) *
            smooth(0.31, 0.496, Math.abs(u - 0.5));
          return [frame.x + j.u * x - j.v * y, frame.y + j.v * x + j.u * y, -s,
            mix((angle + a) * 16 / TAU, (angle + 2 * a) * 16 / TAU, q), -ridge];
        }, false);
      }
    }
    mouths(n.merge, true);
    mouths(n.fork, false);
    return surface.finish();
  }

  function valve(cusps) {
    const leaflets = new Surface();
    for (let i = 0; i < cusps; i++) {
      leaflets.grid(38, 15, (u, v) => {
        const a = (i + u) * TAU / cusps, scallop = Math.sin(Math.PI * u);
        const r = 1.045 - scallop * v * (0.38 + 0.095 * Math.sin(Math.PI * v));
        const z = 0.16 * scallop - 0.47 * v * (0.6 + 0.4 * scallop);
        return [r * Math.cos(a), r * Math.sin(a), z, v, v * scallop];
      }, false);
    }
    return leaflets.finish();
  }

  // A streamline's time coordinate continues across tiles. Faster central lanes
  // overtake slower cells. Only one line of cells remains in the thinnest beds.
  function traffic(trip, tile, cam, emit) {
    const n = tile.n, material = n.material;
    for (let i = 0; i < 24; i++) {
      const radial = Math.sqrt((i + 0.32) / 24);
      const period = i ? 1.08 + 0.09 * Math.sin(i * 5) : 0.81;
      const time = trip.flowTime * (1.22 - 0.78 * radial ** 2) + i * 1.91;
      for (let k = Math.ceil((tile.time - time) / period); time + k * period < tile.endTime; k++) {
        const seconds = time + k * period - tile.time;
        let s = seconds * n.speed;
        const pulse = material === 0 || material === 3 ? 2.3 : 0.3;
        s -= pulse * Math.cos(7.29 * trip.flowTime) * Math.sin(Math.PI * s / n.length);
        const depth = cam.eye[2] - tile.origin[2] + s;
        if (Math.abs(depth) > 180) continue;
        const rand = random(5519 + Math.imul(k, 30553) + i * 299983);
        const phase = TAU * rand(), a = i * 2.4 + phase + 0.13 * Math.sin(1.8 * trip.clock + phase);
        // Streamlines fan into both mouths, independent of the pilot's choice.
        const t = s < n.start ? 1 - s / n.start : n.fork && s > n.end ? (s - n.end) / n.fork.length : 0;
        const width = 2.25 + 1.04 * rand(), spin = 0.7 * Math.sin(trip.clock * 0.64 + phase);
        const rx = 3 * rand() + spin, ry = 3 * rand() - spin;
        const rich = oxygen(n, s);
        const tint = [0.62 + 0.43 * rich, 0.59 + 0.4 * rich, 0.86 + 0.17 * rich];
        // Beyond the divider, blend in the rest of each channel's streamlines.
        // Phase, size and position then match the adjoining tile at either rim.
        for (let j = 0; j < (t > 0.5 ? 2 : 1); j++) {
          const f = section(n, s, (i + j) % 2);
          const scale = mix(1, 0.64, smooth(11, 28, f.ry)) * (j ? smooth(0.5, 0.98, t) : 1);
          const type = i === 15 && k % 3 === 0 ? "platelet" : i === 4 && k % 4 === 0 ?
            ["cd8", "mono", "neutrophil", "treg", "helper", "bcell", "nk", "baso"][Math.abs(k / 4) % 8] : null;
          const size = width * scale * (i ? smooth(5.8, 9.5, f.ry - i * 0.76) : 1) * (type === "platelet" ? 0.49 : type ? 1.3 : 1);
          if (size < 0.08) continue;
          const r = radial * Math.max(0, f.clearance - size - 0.48);
          const pos = add(tile.origin, [f.x + r * Math.cos(a), f.y + r * Math.sin(a), -s]);
          if (dot(sub(pos, cam.eye), cam.forward) < -size || dist(pos, cam.eye) >= 173) continue;
          const narrow = 1 - smooth(6, 12, f.ry);
          const rotation = [mix(rx, 0.13, narrow), mix(ry, 0.15, narrow), a];
          emit({ pos, phase, size, rotation, tint, narrow, type });
        }
      }
    }
  }

  function motes(trip, tile, renderer) {
    const { n } = tile;
    const r = random(28909);
    for (let i = 0; i < 155; i++) {
      const s = (r() * n.length + trip.flowTime * n.speed * 0.8) % n.length;
      const a = r() * TAU, fraction = Math.sqrt(r());
      const lane = i % 2;
      const d = section(n, s, lane).clearance * fraction;
      const pos = add(point(tile, s, lane), mul([Math.sin(a), Math.cos(a), 0], d));
      renderer.point(pos, 0.18 + 0.53 * r() ** 3, "ffd4b3", 0.67);
    }
  }

  // Dotted radial trails indicate the direction of oxygen exchange, not flux.
  function exchange(trip, tile, renderer) {
    for (let i = 0; i < 17; i++) {
      const s = tile.n.span * (0.1 + 0.8 * ((i * 0.618) % 1));
      const center = point(tile, s), d = [Math.cos(i * 2.4), Math.sin(i * 2.4), 0];
      for (let k = 0; k < 5; k++) {
        const t = (trip.flowTime * 0.75 + i * 0.38 + 1 - k * 0.041) % 1;
        const h = tile.n.type === "alveolar" ? 1 - t : t;
        const p = add(center, mul(d, 1.5 + 4.6 * h));
        const r = (1 - k * 0.18) * Math.sin(Math.PI * t);
        renderer.point(p, 1.7 * r, "ffd286", 0.6);
        if (!k) renderer.speck.push(p, 0.16 * r, [0, 0, 0], "ffe7a4", 8);
      }
    }
  }
  return { wall, valve, traffic, motes, exchange };
})();
