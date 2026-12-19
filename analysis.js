"use strict";

(() => {
  const { random, clamp } = Lumen;
  const names = ["MAPK", "NF-\u03baB", "Interferon", "JAK\u2013STAT", "TGF-\u03b2", "Resolution", "Inflammasome"];
  const n = names.length;
  const decay = [1.36, 1.02, 0.89, 1.56, 0.68, 0.51, 0.82];
  const drive = [0.92, 0.32, 0.16, 0.1, 0.03, 0, 0.02];

  // A deliberately feed-forward model: its triangular Jacobian makes the eigenvalue
  // test exact. The resolution branch also changes the clearance of the last node.
  function network({ coupling, spill, resolution, input }) {
    const edges = [
      [], [[0, 1.73 * coupling]], [[1, 1.34 * coupling]], [[2, 1.92 * coupling]],
      [[1, 0.48]], [[4, 0.83 * resolution], [3, 0.23 * resolution]], [[1, spill], [0, 0.59 * spill]]
    ];
    function rhs(x, u) {
      const h = x.map(Math.tanh);
      return edges.map((row, i) => {
        const loss = decay[i] + (i === 6 ? resolution * x[5] : 0);
        return row.reduce((s, [j, w]) => s + w * h[j], u * drive[i]) - loss * x[i] - 0.08 * x[i] ** 3;
      });
    }
    function jacobian(x) {
      return edges.map((row, i) => {
        const d = Array(n).fill(0);
        for (const [j, w] of row) d[j] = w * (1 - Math.tanh(x[j]) ** 2);
        d[i] = -decay[i] - 0.24 * x[i] ** 2;
        if (i === 6) {
          d[5] = -resolution * x[6];
          d[6] -= resolution * x[5];
        }
        return d;
      });
    }
    // Solve the scalar cubic balances in topological order, not at a transient sample.
    const state = Array(n).fill(0);
    for (let i = 0; i < n; i++) {
      let lo = 0, hi = 12;
      for (let k = 0; k < 48; k++) {
        state[i] = (lo + hi) * 0.5;
        if (rhs(state, input)[i] > 0) lo = state[i]; else hi = state[i];
      }
    }
    const J = jacobian(state);
    return { state, J, rhs, jacobian, eigen: J.map((row, i) => row[i]) };
  }

  // Singular-value bounds of zI-A. Build the Hermitian Gram matrix and diagonalize
  // it with complex Jacobi rotations. No inverse or regularizer is needed at a pole.
  function singular(A) {
    const size = A.length, count = size * size;
    const B = new Float64Array(A.flat()), gram = new Float64Array(count);
    const re = new Float64Array(count), im = new Float64Array(count);
    for (let i = 0; i < count; i++) {
      for (let k = 0; k < size; k++) {
        gram[i] += B[k * size + (i % size)] * B[k * size + Math.floor(i / size)];
      }
    }
    return (x = 0, y = 0, maximum = false) => {
      for (let i = 0; i < count; i++) {
        const j = (i % size) * size + Math.floor(i / size);
        re[i] = gram[i] - x * (B[i] + B[j]) + (i === j ? x * x + y * y : 0);
        im[i] = y * (B[i] - B[j]);
      }
      for (let sweep = 0; sweep < 14; sweep++) {
        let changed = false;
        for (let p = 0; p < size; p++) {
          for (let q = 0; q < p; q++) {
            const pp = p * (size + 1), qq = q * (size + 1), pq = p * size + q, qp = q * size + p;
            const r = Math.sqrt(re[pq] ** 2 + im[pq] ** 2);
            if (r < 1e-12) continue;
            changed = true;
            const cr = re[pq] / r, ci = im[pq] / r;
            const tau = (re[qq] - re[pp]) / (2 * r);
            const t = (tau < 0 ? -1 : 1) / (Math.abs(tau) + Math.sqrt(1 + tau * tau));
            const c = 1 / Math.sqrt(1 + t * t), s = c * t;
            re[pp] -= t * r;
            re[qq] += t * r;
            re[pq] = re[qp] = im[pq] = im[qp] = 0;
            for (let k = 0; k < size; k++) {
              if (k === p || k === q) continue;
              const kp = k * size + p, kq = k * size + q, pk = p * size + k, qk = q * size + k;
              const a = re[kp], b = im[kp];
              const d = re[kq] * cr + im[kq] * ci, e = im[kq] * cr - re[kq] * ci;
              re[kp] = re[pk] = c * a - s * d;
              re[kq] = re[qk] = s * a + c * d;
              im[kp] = c * b - s * e;
              im[kq] = s * b + c * e;
              im[pk] = -im[kp];
              im[qk] = -im[kq];
            }
          }
        }
        if (!changed) break;
      }
      let value = re[0];
      for (let k = 1; k < size; k++) {
        const d = re[k * (size + 1)];
        value = maximum ? Math.max(value, d) : Math.min(value, d);
      }
      return Math.sqrt(Math.max(0, value));
    };
  }

  function rk4(x, f, dt) {
    const step = (a, h) => x.map((v, i) => v + h * a[i]);
    const a = f(x), b = f(step(a, dt / 2)), c = f(step(b, dt / 2)), d = f(step(c, dt));
    return x.map((v, i) => v + dt * (a[i] + 2 * b[i] + 2 * c[i] + d[i]) / 6);
  }
  function responses(parameters) {
    const { J, state, rhs, eigen } = network(parameters);
    const dt = 0.05, duration = 0.5;
    const linear = v => J.map(row => row.reduce((sum, a, j) => sum + a * v[j], 0));
    let columns = J.map((row, i) => row.map((_, j) => +(i === j)));
    let x = state.slice(), amp = 1, peak = 0, area = 0, maxDeviation = 0, recovery = 0;
    const samples = [];
    for (let step = 0; step <= 400; step++) {
      if (step % 2 === 0) {
        const change = x.map((v, i) => v - state[i]);
        const envelope = singular(columns)(0, 0, true);
        samples.push({ t: step * dt, change, envelope });
        maxDeviation = Math.max(maxDeviation, Math.hypot(...change));
        amp = Math.max(amp, envelope);
        peak = Math.max(peak, change[3]);
        if (step) area += dt * (Math.max(0, change[6]) + Math.max(0, samples.at(-2).change[6]));
      }
      const u = parameters.input + (step * dt < duration ? 0.35 : 0);
      x = rk4(x, v => rhs(v, u), dt);
      columns = columns.map(v => rk4(v, linear, dt));
    }
    for (const s of samples) {
      if (Math.hypot(...s.change) > 0.05 * maxDeviation) recovery = s.t + 2 * dt - duration;
    }
    return { J, state, eigen, alpha: Math.max(...eigen), amp, peak, area, recovery, samples, sigma: singular(J) };
  }

  // A small population on a ring of abstract epitope coordinates. Four regions
  // are held out of every training history, including non-repeated encounters.
  const known = [0, 16, 32, 48], novel = [8, 24, 40, 56];
  function circular(a, b) { return Math.min(Math.abs(a - b), 64 - Math.abs(a - b)); }
  function affinity(clone, z) { return Math.max(0, 1 - circular(clone.z, z) / clone.width); }
  function diversity(counts) {
    const total = counts.reduce((s, v) => s + v, 0);
    let H = 0, norm = 0, D0 = 0;
    for (const v of counts) {
      if (!v) continue;
      const p = v / total;
      H -= p * Math.log(p);
      norm += p * p;
      D0++;
    }
    const D1 = D0 ? Math.exp(H) : 0;
    return { H, D0, D1, D2: norm ? 1 / norm : 0, redundancy: D0 ? clamp(1 - D1 / D0) : 0 };
  }
  function cohort({ supply = 1, repeat = 0.65, expansion = 1, seed = 421 } = {}) {
    const rand = random(seed), newClone = () => ({
      z: Math.floor(64 * rand()), width: 1.5 + 2.2 * rand(), mass: 2.8 + 3 * rand(),
      memory: 0, exhaustion: 0, senescence: 0, fitness: rand() - 0.5
    });
    let clones = Array.from({ length: 450 }, newClone);
    const series = [], training = Array.from({ length: 64 }, (_, j) => j).filter(z => novel.every(v => circular(z, v) > 3));
    for (let age = 0; age <= 100; age++) {
      const output = Math.floor(supply * 20 * Math.exp(-age / 27) + rand());
      for (let i = 0; i < output; i++) clones.push(newClone());
      for (const c of clones) {
        c.exhaustion *= 0.967;
        c.memory *= 0.98;
        c.senescence = clamp(c.senescence + 0.000055 * age + c.memory * 0.0024);
        c.mass *= 0.88 + 0.07 * c.memory - 0.12 * c.exhaustion + 0.066 * c.fitness + 0.2 * (rand() - 0.5);
      }
      for (let encounter = 0; encounter < 4; encounter++) {
        const pool = rand() < repeat ? known : training;
        const z = pool[Math.floor(pool.length * rand())];
        for (const c of clones) {
          const bound = affinity(c, z);
          if (bound === 0) continue;
          const activity = bound * (1 - c.senescence) * (1 - c.exhaustion);
          c.mass *= 1 + expansion * activity * (0.37 + 0.18 * c.memory) / (1 + c.mass / 69);
          c.exhaustion = clamp(c.exhaustion + bound * c.memory * 0.046);
          c.memory = clamp(c.memory + 0.33 * activity);
        }
      }
      const total = clones.reduce((s, c) => s + c.mass, 0);
      for (const c of clones) c.mass *= 6400 / total;
      clones = clones.filter(c => c.mass > 0.53 || c.mass > 0.53 * rand());
      const counts = clones.map(c => c.mass).sort((a, b) => b - a);
      const actual = counts.reduce((s, v) => s + v, 0);
      const weight = fn => clones.reduce((s, c) => s + fn(c) * c.mass, 0) / actual;
      const response = Array.from({ length: 64 }, (_, z) => weight(c =>
        affinity(c, z) * (1 + 1.4 * c.memory) * (1 - c.exhaustion) * (1 - c.senescence)));
      const avg = targets => targets.reduce((s, z) => s + response[z], 0) / targets.length;
      series.push({ age, output, ...diversity(counts), response, ranks: counts.map(c => c / actual),
        known: avg(known), novel: avg(novel), coverage: response.filter(x => x > 0.009).length / 64,
        exhaustion: weight(c => c.exhaustion), memory: weight(c => c.memory), senescence: weight(c => c.senescence) });
    }
    return series;
  }
  Lumen.analysis = { names, network, singular, responses, diversity, cohort };
})();
