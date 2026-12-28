"use strict";

(() => {
  const { V, meshes, shaders, random, TAU, vessel, roles, clamp, smooth, mix } = Lumen;
  const { add, sub, mul, mad, dot, len, unit, direction, dist, toward } = V;
  const { gate, niche, pvs } = vessel;
  const ZERO = [0, 0, 0], ONE = [1, 1, 1];
  const palette = new Map();
  function rgb(hex) {
    if (typeof hex !== "string") return hex;
    if (!palette.has(hex)) palette.set(hex, [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16) / 255));
    return palette.get(hex);
  }

  function sightline(eye, anchor) {
    const ray = sub(anchor, eye), length2 = dot(ray, ray) || 1;
    return (pos, radius) => {
      const t = clamp(dot(sub(pos, eye), ray) / length2);
      return dist(pos, mad(eye, ray, t)) < radius;
    };
  }

  function program(gl, vert, frag, keys) {
    const p = gl.createProgram();
    for (const [kind, source] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]]) {
      const s = gl.createShader(kind);
      gl.shaderSource(s, source);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
      gl.deleteShader(s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    return Object.fromEntries([["program", p], ...keys.map(k => [k, gl.getUniformLocation(p, k)])]);
  }

  function attributes(gl, layout, stride, instanced = false) {
    for (const [loc, count, offset] of layout) {
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, count, gl.FLOAT, false, stride * 4, offset * 4);
      gl.vertexAttribDivisor(loc, instanced ? 1 : 0);
    }
  }

  // One instance stream per geometry. Transform = translation * Rz * Ry * Rx * scale.
  class Batch {
    list = [];
    constructor(gl, { vertices, indices, sites }) {
      this.sites = sites;
      this.vao = gl.createVertexArray();
      gl.bindVertexArray(this.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
      attributes(gl, [[0, 3, 0], [1, 3, 3], [2, 2, 6]], 8);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
      this.count = indices.length;
      this.stream = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.stream);
      attributes(gl, [[3, 4, 0], [4, 4, 4], [5, 4, 8], [6, 4, 12], [7, 4, 16], [8, 4, 20]], 24, true);
    }
    push(p, scale, rot, color, kind, phase = 0, glow = 0, alpha = 1) {
      const [x, y, z] = rot, [a, b, c] = typeof scale === "number" ? [scale, scale, scale] : scale;
      const sx = Math.sin(x), cx = Math.cos(x), sy = Math.sin(y), cy = Math.cos(y), sz = Math.sin(z), cz = Math.cos(z);
      this.list.push(
        a * cy * cz, a * cy * sz, -a * sy, 0,
        b * (sx * sy * cz - cx * sz), b * (sx * sy * sz + cx * cz), b * sx * cy, 0,
        c * (cx * sy * cz + sx * sz), c * (cx * sy * sz - sx * cz), c * cx * cy, 0,
        ...p, 1, ...rgb(color), alpha, kind, phase, glow, 0
      );
    }
    // Apply the last instance's transform and the vertex shader's membrane
    // motion. Both the protein base and its inspection pin use this frame.
    attachment(i, clock) {
      const m = this.list, k = m.length - 24, kind = m[k + 20], phase = m[k + 21];
      const { p, n } = this.sites[i];
      let [x, y, z] = p;
      if (kind === 2 || kind === 3 || kind === 22) {
        const t = clock * 1.6 + phase;
        const wave = 1 + 0.028 * Math.sin(y * 4.8 + t) * Math.cos(x * 3.7 + z * 5.1 - t * 0.73);
        x *= wave; y *= wave; z *= wave;
      } else if (kind === 1) z += 0.038 * Math.sin(x * 3 + phase + clock * 0.8) * y;
      const pos = [], normal = [];
      const inverse = j => n[j] / Math.max(0.0001, m[k + 4*j] ** 2 + m[k + 4*j + 1] ** 2 + m[k + 4*j + 2] ** 2);
      const nx = inverse(0), ny = inverse(1), nz = inverse(2);
      for (let j = 0; j < 3; j++) {
        const a = k + j;
        pos[j] = m[a + 12] + m[a] * x + m[a + 4] * y + m[a + 8] * z;
        normal[j] = m[a] * nx + m[a + 4] * ny + m[a + 8] * nz;
      }
      return { pos, normal: unit(normal) };
    }
    draw(gl) {
      if (!this.list.length) return;
      gl.bindVertexArray(this.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.stream);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.list), gl.STREAM_DRAW);
      gl.drawElementsInstanced(gl.TRIANGLES, this.count, gl.UNSIGNED_INT, 0, this.list.length / 24);
      this.list.length = 0;
    }
  }

  // Stable scenery: a shell of parenchyma, long braided matrix fibers, and suspended motes.
  function scenery() {
    const rand = random(1384), parenchyma = [], matrix = [], dust = [];
    for (let i = 0; i < 180; i++) {
      const d = direction(rand), r = 10 + rand() * 9;
      const p = add(niche.center, d.map((v, k) => v * (niche.radii[k] + r * 0.78)));
      if (vessel.radial(p) < r + 4 || dist(p, gate.pos) < 30) continue;
      parenchyma.push({ p, size: [r, r * 0.91, r * 1.28], rot: mul(d, TAU), hue: rand() });
    }
    for (let i = 0; i < 100; i++) {
      const d = direction(rand), p = add(niche.center, d.map((v, k) => v * niche.radii[k] * (0.78 + rand() * 0.24)));
      if (vessel.radial(p) < 24 || dist(p, gate.pos) < 30) continue;
      const a = rand() * TAU, width = 1.5 + 6 * rand();
      matrix.push({ p, rot: [0.44 * Math.sin(a), a, i * 1.93], size: [width, width, 14 + rand() * 25], hue: rand() });
    }
    for (let i = 0; i < 2250; i++) {
      const blood = i < 1060, a = TAU * rand(), z = -120 + 210 * rand();
      const p = blood ? vessel.wall(a, z, 1 + rand() * 16) :
        add(niche.center, direction(rand).map((x, j) => x * niche.radii[j] * (rand() ** 0.35)));
      dust.push({ p, blood, phase: TAU * rand(), size: 0.048 + 0.53 * rand() ** 3 });
    }
    const fluid = Array.from({ length: 1400 }, () => ({
      a: rand() * TAU, z: -121 + rand() * 208, gap: 1 + (pvs.width - 2) * rand(), size: 0.1 + 0.76 * rand() ** 3
    }));
    return { parenchyma, matrix, dust, fluid };
  }

  class Renderer {
    points = [];
    positions = new Map();
    shapes = new Map();
    layouts = new Map();
    landmarks = [];
    scene = scenery();
    constructor(canvas) {
      this.canvas = canvas;
      const gl = canvas.getContext("webgl2", { alpha: false, antialias: true, powerPreference: "high-performance" });
      if (!gl) throw new Error("WebGL 2 is unavailable. Enable hardware acceleration or use a current Safari, Chrome or Firefox window.");
      this.gl = gl;
      this.solid = program(gl, shaders.vertex, shaders.fragment, [
        "view", "eye", "clock", "gate", "aperture", "scan", "tissue", "focus", "contact", "cutaway", "tissueFog", "volume", "circulation", "dissection", "journey", "survey"
      ]);
      this.particles = program(gl, shaders.pointVertex, shaders.pointFragment, ["view", "size"]);
      const volume = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_3D, volume);
      gl.texImage3D(gl.TEXTURE_3D, 0, gl.R8, 64, 64, 64, 0, gl.RED, gl.UNSIGNED_BYTE, meshes.noise);
      gl.generateMipmap(gl.TEXTURE_3D);
      gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      this.cloud = gl.createVertexArray();
      this.pBuffer = gl.createBuffer();
      gl.bindVertexArray(this.cloud);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.pBuffer);
      attributes(gl, [[0, 4, 0], [1, 4, 4]], 8);
      this.cell = [0, 1, 2, 3].map(style => new Batch(gl, meshes.leukocyte(false, style)));
      this.hero = [];
      this.wall = new Batch(gl, meshes.wall());
      this.lip = new Batch(gl, meshes.junction());
      this.red = new Batch(gl, meshes.erythrocyte());
      this.matrix = new Batch(gl, meshes.fibers());
      this.fragment = new Batch(gl, meshes.fragment());
      this.ball = new Batch(gl, meshes.sphere(21));
      this.speck = new Batch(gl, meshes.sphere(8));
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      this.resize();
    }
    resize() {
      const c = this.canvas;
      // Match the fullscreen projection even if WebKit has not applied the
      // external stylesheet yet and reports the canvas default of 300 x 150.
      const ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(2480000 / (innerWidth * innerHeight)));
      const w = Math.max(1, Math.round(innerWidth * ratio)), h = Math.max(1, Math.round(innerHeight * ratio));
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      this.gl.viewport(0, 0, w, h);
    }
    point(pos, size, color, intensity) {
      this.points.push(...pos, size, ...rgb(color), intensity);
    }
    shape(key, make = Lumen.anatomy.build) {
      if (!this.shapes.has(key)) this.shapes.set(key, new Batch(this.gl, make(key)));
      return this.shapes.get(key);
    }
    protein(form, p, normal, scale, color, glow, detail = false) {
      const mesh = this.shape(`protein-${form}-${detail}`, () => meshes.protein(form, detail));
      const rot = [0, Math.acos(clamp(normal[2], -1, 1)), Math.atan2(normal[1], normal[0])];
      mesh.push(p, scale, rot, color, 23, 0, glow);
    }
    coat(batch, type, p, scale, rot, color, kind, phase = 0, glow = 0) {
      batch.push(p, scale, rot, color, kind, phase, glow);
      const { cam, clock, scan, lens } = this.surface;
      if (!batch.sites || !Lumen.markers.cells[type] || this.previewHeight) return;
      const r = typeof scale === "number" ? scale : Math.sqrt(Math.min(...scale) * Math.max(...scale));
      const d = sub(p, cam.eye), z = dot(d, cam.forward), px = cam.height * cam.scale * r * 0.5 / z;
      const red = type === "red", hero = kind === 3;
      if (!lens && (z < 0.1 || px < (red && !scan ? 24 : 10) || Math.abs(dot(d, cam.up)) > z / cam.scale + 1.5 * r ||
        Math.abs(dot(d, cam.right)) > z / cam.scale * cam.width / cam.height + 1.5 * r)) return;
      const profile = Lumen.markers.cells[type].markers;
      const count = lens ? 79 : hero ? 48 : red ? (scan ? 22 : 12) : px > 54 ? 36 : px > 26 ? 20 : 10;
      const size = r * (lens ? 0.225 : scan ? 0.177 : red ? 0.064 : hero ? 0.154 : 0.125);
      for (let i = 0; i < count; i++) {
        const site = batch.attachment(i, clock), marker = profile[i % profile.length];
        const n = type === "cilia" ? mul(site.normal, -1) : site.normal;
        const h = size * (0.92 + 0.11 * Math.cos(i * 7.3));
        const selected = lens && marker.id === lens.active;
        const level = lens ? (selected ? 1 : lens.active ? -0.48 : 0.32) : scan ? 0.72 : red ? -0.44 : 0.08;
        this.protein(marker.form, site.pos, n, h, marker.color, level, !!lens);
        if (lens) {
          const tip = mad(site.pos, n, h * (marker.form === "coil" ? 0.41 : 0.87));
          const facing = dot(unit(sub(cam.eye, tip)), n);
          if (facing > 0.08) lens.tips.push({ marker, tip, facing, site: i });
        }
      }
    }
    specimen(type, p, size, rot, phase = 0, glow = 0, hero = false) {
      const { shape, color } = Lumen.markers.cells[type];
      if (type === "red") return this.coat(this.red, type, p, size, rot, ONE, 1, phase);
      if (type === "platelet" || type === "endo") {
        const scale = type === "platelet" ? [size, size, size * 0.46] : [size * 1.24, size * 0.78, size * 0.55];
        return this.coat(this.ball, type, p, scale, rot, color, 2, phase);
      }
      if (type === "host" || type === "tumor") {
        return this.coat(this.shape(type === "host" ? "infected" : "tumor"), type, p, size, rot, color, 22, phase, glow);
      }
      if (type === "goblet") return this.coat(this.shape(type), type, p, [size, size * 1.55, size], rot, color, 24, phase);
      if (type === "astro" || type === "neuron" || type === "cilia") {
        return this.coat(this.shape(type), type, p, size, rot, color, type === "cilia" ? 13 : 11, phase);
      }
      if (hero) this.hero[shape] ??= new Batch(this.gl, meshes.leukocyte(true, shape));
      if (type === "plasma") size = [size * 0.93, size * 1.19, size];
      if (type === "fibro" || type === "pericyte") size = [size * 1.46, size * 0.62, size * 0.65];
      this.coat(hero ? this.hero[shape] : this.cell[shape], type, p, size, rot, color, hero ? 3 : 2, phase, glow);
    }
    section({ model, active, time }, eye) {
      this.ball.push(eye, 327, ZERO, ONE, 9);
      const { venule, parts, at, r, outer, ids } = model;
      const layer = active === "all" ? ids.length : ids.indexOf(active);
      for (const p of parts) {
        if (ids.indexOf(p.id) > layer && p.id !== "lining") continue;
        const light = active === "all" ? 0 : p.id === active ? 0.35 : -0.61;
        this.shape(p.key, p.mesh).push(ZERO, ONE, ZERO, p.color, 21, 0, light);
      }
      const rand = random(185);
      if (venule && layer >= ids.indexOf("space")) {
        this.specimen("pvm", model.anchors.space, 2.94, [0, 0.2, 0.5], 1.5, active === "space" ? 1 : 0.25);
        for (let i = 0; i < 780; i++) {
          const p = at(-17 + 60 * rand(), 0.9 + 4.5 * rand() + 0.04 * Math.sin(i + time), mix(r + 3, outer, rand()));
          this.point(p, 0.43 + rand(), "97e9fe", 0.59);
        }
      }
      for (let lane = 0; lane < (venule ? 3 : 1); lane++) {
        for (let j = 0; j < 6; j++) {
          const x = (16 * j + lane * 6.3 + time * (venule ? 8.4 : 4.8)) % 96 - 48;
          const pos = at(x, lane * 2.094, venule ? 6.1 : 0.76);
          const size = venule ? 4.12 : 7.3;
          this.coat(this.red, "red", pos, [size, size, size * 1.15], [0.26 * Math.sin(time + j), 1.25 + 0.29 * Math.cos(j), 0.35],
            active === "all" ? [1, 0.94, 0.95] : [0.48, 0.46, 0.57], 1, j);
        }
      }
      for (let i = 0; i < 840; i++) {
        this.point(mul(direction(rand), 59 + 31 * rand()), 0.16 + 0.85 * rand(), "84dde4", 0.39);
      }
    }
    perivascular(w, cam, god) {
      for (const id of ["seal", "matrix", "mural", "glial"]) {
        if (!god && !w.crossing && (w.inside ? id !== "seal" : !w.inPvs || id === "seal")) continue;
        const color = Lumen.barrier.layers[id][1];
        this.shape(id, Lumen.barrier.local).push(ZERO, ONE, ZERO, color, 21, 0, w.scanLeft ? 0.07 : -0.32);
      }
      if (w.inside || god) {
        for (let i = 0; i < 9; i++) {
          const pos = vessel.wall(gate.angle + i * TAU / 9, gate.z - 9, 0.64);
          this.landmarks.push({ name: "Tight junction", pos, color: "ffeea5", radius: 1.2 });
        }
      }
      this.shape("glia").push(ZERO, ONE, ZERO, ONE, 10);
      if (!god) this.shape("feet").push(ZERO, ONE, ZERO, "64cee0", 11);
      this.shape("relay").push(ZERO, ONE, ZERO, ONE, 6);
      this.point(pvs.relay.pos, 22, "6cffde", 0.45);
      this.point(pvs.sentinel, 21, "ffbd76", w.surveyed ? 0.1 : 0.36);
      if (w.inPvs || god) {
        for (let i = 0; i < 15; i++) {
          const a = 0.26 + i * 2.4, z = -41 + (i % 2 ? -1 : 1) * i * 7;
          this.landmarks.push({ pos: vessel.wall(a, z, -1.27), name: "Pericyte", color: "ffad55", radius: 2.1, profile: "pericyte" });
          this.landmarks.push({ pos: vessel.wall(a + 0.4, z, 0.89 - pvs.width), name: "Glial basement membrane", color: "91bafa", radius: 1 });
        }
        this.landmarks.push({ pos: pvs.relay.pos, color: "75ffea", name: "Glia limitans", radius: 5 });
        for (let i = 0; i < 105; i++) {
          const pos = vessel.wall(i * 2.4, -115 + i * 1.83, 1.3 - pvs.width);
          if (dist(pos, pvs.relay.pos) >= 13 && dist(pos, cam.eye) < 57) {
            this.landmarks.push({ pos, color: "81d8ed", name: "Astrocyte endfoot", radius: 2, profile: "astro" });
          }
        }
        for (const q of this.scene.fluid) {
          const p = vessel.wall(q.a + 0.013 * Math.sin(w.clock + q.a), q.z + 1.6 * Math.sin(0.4 * w.clock + q.z), -q.gap);
          if (dot(sub(p, cam.eye), cam.forward) > 0) this.point(p, q.size, "86f9ff", 0.59);
        }
      }
    }
    // Pericytes sheath the peripheral venule on its abluminal side. Migrating
    // leukocytes preferentially squeeze through gaps in this sheath, so the
    // extravasation junction sits in one of those gaps.
    mural(w, cam, god) {
      for (let i = 0; i < 13; i++) {
        const z = gate.z - 32 + i * 5.1, a = 0.7 + i * 2.1;
        const da = Math.atan2(Math.sin(a - gate.angle), Math.cos(a - gate.angle));
        if (Math.abs(da) < 0.62 && Math.abs(z - gate.z) < 12) continue;
        const pos = vessel.wall(a, z, -1.7);
        if (dot(sub(pos, cam.eye), cam.forward) < -4) continue;
        this.specimen("pericyte", pos, 2.5, [0.4, 0.2 * i, a], i * 0.7, 0.02);
        this.landmarks.push({ pos, name: "Pericyte", color: "ffad55", radius: 2.2, profile: "pericyte" });
      }
      const gapPos = vessel.wall(gate.angle + 0.28, gate.z + 7, -2);
      this.landmarks.push({ pos: gapPos, name: "Pericyte gap", color: "ffd9a0", radius: 2.4 });
    }
    landscape(w, cam, god, obscures) {
      const site = w.site;
      if (!this.layouts.has(site)) this.layouts.set(site, Lumen.anatomy.place(site));
      for (const o of this.layouts.get(site)) {
        if (god && (o.id % (w.neural ? 3 : 5))) continue;
        if (dot(sub(o.pos, cam.eye), cam.forward) < -o.span - 6) continue;
        if (obscures(o.pos, o.radius)) continue;
        this.coat(this.shape(o.mesh), o.mesh, o.pos, o.scale, o.rot, o.color, o.kind, o.id);
        if (o.mesh === "neuron" || o.mesh === "astro") this.point(o.pos, o.radius * 7, o.color, 0.31);
        this.landmarks.push(o);
      }
    }
    drawCloud(cam) {
      const gl = this.gl, p = this.particles;
      gl.enable(gl.BLEND);
      gl.depthMask(false);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.useProgram(p.program);
      gl.uniformMatrix4fv(p.view, false, cam.matrix);
      gl.uniform1f(p.size, (this.previewHeight || this.canvas.height) * cam.scale / 2);
      gl.bindVertexArray(this.cloud);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.pBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.points), gl.STREAM_DRAW);
      gl.drawArrays(gl.POINTS, 0, this.points.length / 8);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      this.points.length = 0;
    }
    stage(w, cam, god, tissue) {
      const t = w.clock;
      this.landmarks.length = 0;
      this.wall.push(ZERO, ONE, ZERO, ONE, 0);
      if (!w.neural) this.lip.push(ZERO, ONE, ZERO, ONE, 6);
      this.ball.push(cam.eye, 242, ZERO, ONE, 9);
      this.point(gate.pos, 36, "66fff7", 0.27);
      for (let i = 0; i < 60; i++) {
        const a = i * 2.4 + 0.14 * t, pulse = 0.5 + 0.5 * Math.cos(t * 2.4 + i);
        const p = vessel.rim(a, gate.r + 0.4 * Math.cos(t * 1.8 + i), 2.15 + 0.57 * pulse);
        this.point(p, 1.4 + 1.7 * pulse, "99fff5", 0.26 + 0.38 * pulse);
      }
      if (w.neural) this.perivascular(w, cam, god);
      else this.mural(w, cam, god);
      if (god || (!w.neural && dist(cam.eye, gate.pos) < 70) || w.phase || (w.crossing && !w.neural)) {
        // The lifted chase camera can enter an ellipsoid in the outer tissue shell.
        // Clear just the two sightlines, without moving either cell or opening a barrier.
        const pilot = sightline(cam.eye, w.player.pos);
        const target = w.phase && w.target ? sightline(cam.eye, w.target.pos) : null;
        const obscures = (p, r) => !god && (pilot(p, r + 4) || target?.(p, r + (w.patrol ? 4.6 : 2.5)));
        this.landscape(w, cam, god, obscures);
        for (const [i, o] of this.scene.parenchyma.entries()) {
          if (god || dot(sub(o.p, cam.eye), cam.forward) < -20) continue;
          if (obscures(o.p, o.size[2])) continue;
          if (w.neural && vessel.radial(o.p) < pvs.width + o.size[0] + 2) continue;
          const color = w.site.palette[o.hue < 0.3 ? 2 : 1];
          this.ball.push(o.p, o.size, o.rot, color, 7, i);
        }
        if (w.site.id === "stroma" || w.site.id === "skin") for (const [i, o] of this.scene.matrix.entries()) {
          if (dot(sub(o.p, cam.eye), cam.forward) < -28 || (god && i % 3)) continue;
          this.matrix.push(o.p, [o.size[0] * (w.matrix + 0.5), o.size[1], o.size[2]], o.rot,
            w.site.palette[o.hue < 0.38 ? 2 : 1], 4, i);
        }
      }
      for (const d of this.scene.dust) {
        if (!god && ((tissue < 0.1 && !d.blood) || (tissue > 0.9 && d.blood))) continue;
        const depth = dot(sub(d.p, cam.eye), cam.forward);
        if (depth < -1 || depth > 100) continue;
        const u = t * 0.38 + d.phase;
        const p = add(d.p, [0.55 * Math.cos(u), 0.56 * Math.sin(u), 1.8 * Math.sin(0.6 * u) * w.params.flow]);
        this.point(p, d.size * 1.24, d.blood ? "ffd5c6" : "bbfdf7", 0.47 + 0.32 * Math.sin(2 * u));
      }
    }
    // Keep the pilot and active alarm visible. God mode still uses true model positions.
    displace(p, r, anchor, cam) {
      const ray = sub(anchor, cam.eye);
      const t = clamp(dot(sub(p, cam.eye), ray) / (dot(ray, ray) || 1));
      const q = mad(cam.eye, ray, t), gap = sub(p, q);
      const limit = r + 1.6 + 1.7 * t;
      return len(gap) < limit ? mad(q, unit(gap), limit) : p;
    }
    inhabitants(w, cam, god, first, zoom) {
      const t = w.clock;
      this.positions.clear();
      const passing = w.passing && (w.inside || god) ? w.passing : null;
      if (passing) {
        this.coat(this.shape("tumor"), "tumor", passing.pos, passing.radius, [t * 0.22, 0.5, t * 0.16], passing.color, 22, 3,
          w.scanLeft || god ? 0.89 : 0.18);
        this.landmarks.push(passing);
      }
      for (const c of w.blood) {
        if (dot(sub(c.pos, cam.eye), cam.forward) < -5 || dist(c.pos, cam.eye) > (god ? 200 : 120)) continue;
        let p = god ? c.pos : this.displace(c.pos, c.size, w.player.pos, cam);
        if (!god && passing) p = this.displace(p, c.size, passing.pos, cam);
        this.positions.set(c, p);
        const a = c.color;
        this.coat(this.red, "red", p, [c.size, c.size * (0.9 + a * 0.1), c.size], c.rotation,
          [0.93 + 0.14 * a, 0.8 + 0.41 * a, 0.85 + 0.2 * a], 1, c.phase);
      }
      for (const a of w.agents) {
        if (dot(sub(a.pos, cam.eye), cam.forward) < -7) continue;
        if (a.type === "endo") {
          const e = sub(a.pos, vessel.axis(a.pos[2]));
          if (!god) this.coat(this.ball, "endo", a.pos, [0.73, 1.75, 3.75], [0.05, 0, Math.atan2(e[1], e[0])],
            "b04f66", 7, a.id);
          continue;
        }
        if (w.neural && !god && !a.blood && !!a.pvs !== !w.phase) continue;
        const r = roles[a.type], span = a.radius * (r.shape === 2 ? 1.8 : 1);
        let p = a.pos;
        if (!god && !a.fixed && a !== w.answering?.sender) {
          if (w.phase === 1 && !a.blood && !a.pvs) p = this.displace(p, span, w.target.pos, cam);
          p = this.displace(p, span, w.player.pos, cam);
        }
        this.positions.set(a, p);
        const scale = a.type === "fibro" ? [1.2, 1.32, 6.3] : a.radius;
        this.coat(this.cell[r.shape], a.type, p, scale, [a.phase, t * 0.15, t * 0.07 + a.phase], r.color, 2,
          a.id, a.state * 0.52);
        if (a.state > 0.26) this.point(p, a.radius * 7, r.color, 0.21 * a.state);
        if (a.cue && a.blood) this.point(p, a.radius * 7.8, a.cue.color, 0.68);
      }
      if (!first) this.pilot(w, cam, god, zoom, Math.sin(w.crossing * Math.PI));
    }
    pilot(w, cam, god, zoom, transit) {
      const t = w.clock, role = w.role;
      this.hero[role.shape] ??= new Batch(this.gl, meshes.leukocyte(true, role.shape));
      const r = (role.shape === 2 ? 2.28 : 3.06) * (1 - transit * 0.29);
      const squash = 0.035 * Math.sin(1.7 * t) + 0.17 * transit;
      const distance = dist(w.player.pos, cam.eye);
      if (god || distance > 4.1) {
        const k = god ? r : r * clamp(distance / zoom, 0.15, 1);
        this.coat(this.hero[role.shape], role.id, w.player.pos, [k * (1 + squash), k * (1 - squash), k],
          [t * 0.079, t * 0.126, t * 0.05], role.color, 3, 0.4, 0.05);
        this.point(w.player.pos, k * 5.6, role.color, 0.16);
      }
    }
    circulation(trip, cam, god, first, zoom) {
      const { vasculature, circulation } = Lumen;
      this.positions.clear();
      this.landmarks.length = 0;
      this.ball.push(cam.eye, 278, ZERO, ONE, 9);
      const fork = trip.node.fork;
      const mouths = !god && fork && trip.s < trip.node.end + 12 ? [0, 1].map(lane =>
        circulation.point(trip.tile, trip.node.end + fork.length * 0.68, lane)) : [];
      for (const tile of trip.visibleTiles) {
        const { n, origin } = tile;
        const depth = cam.eye[2] - origin[2];
        if (depth > 270 || depth + n.length < -270) continue;
        if (!this.shapes.has(n)) this.shapes.set(n, new Batch(this.gl, vasculature.wall(n)));
        this.shapes.get(n).push(origin, ONE, ZERO, n.color, 19, n.material);
        if (n.valve) {
          const key = "valve" + n.cusps, pos = circulation.point(tile, n.valveAt);
          if (!this.shapes.has(key)) this.shapes.set(key, new Batch(this.gl, vasculature.valve(n.cusps)));
          const f = circulation.section(n, n.valveAt);
          const shift = n.id === "ra" || n.id === "la" ? Math.PI : 0;
          this.shapes.get(key).push(pos, [f.rx, f.ry, n.r], ZERO, "e69783", 20, shift);
          this.landmarks.push({ name: n.valve, pos, color: "ffd3aa", radius: 2 });
        }
        if (god && tile === trip.tile && n.fork) {
          n.next.forEach((id, i) => {
            this.landmarks.push({ name: circulation.vessels[id].name, pos: circulation.point(tile, n.end + n.fork.length * 0.72, i),
              color: i === tile.output ? "8cf5df" : "ffb398", radius: 1 });
          });
        } else if (god && tile !== trip.tile) {
          this.landmarks.push({ name: n.name, pos: circulation.point(tile, n.start + n.span / 2), color: "e4a9a4", radius: 2 });
        }
        vasculature.traffic(trip, tile, cam, cell => {
          const { size, rotation, tint, phase, narrow, type } = cell;
          const gap = dist(cell.pos, trip.player.pos);
          if (!god && narrow && gap < size + 3.7) return;
          let p = god || narrow > 0.4 ? cell.pos : this.displace(cell.pos, size, trip.player.pos, cam);
          // Leave a sightline to each ostium; the cutaway shows the actual lanes.
          if (mouths.length && p[2] > mouths[0][2] && p[2] < cam.eye[2]) {
            for (const mouth of mouths) p = this.displace(p, size, mouth, cam);
          }
          if (!god && (dist(p, cam.eye) < size + 1 || (narrow && p[2] > trip.player.pos[2]))) return;
          const r = god ? size : size * smooth(size, size + 6, dist(p, cam.eye));
          if (type) this.specimen(type, p, r, rotation, phase);
          else this.coat(this.red, "red", p, [r, r * (0.94 - narrow * 0.2), r * (1 + narrow * 0.5)], rotation, tint, 1, phase);
          if ((trip.scanLeft || god) && r >= 0.9) {
            const cell = Lumen.markers.cells[type || "red"];
            this.landmarks.push({ name: cell.name, pos: p, color: cell.color, radius: size, profile: cell.id });
          }
        });
        if (n.twin && (trip.scanLeft || god)) vasculature.exchange(trip, tile, this);
        vasculature.motes(trip, tile, this);
      }
      if (!first) this.pilot(trip, cam, god, zoom, 1 - smooth(5, 10, trip.profile.clearance));
      if (god) return;
      for (let i = 0; i < 32; i++) {
        const d = 6 + 3.2 * ((i + trip.clock * 5) % 32);
        const { center } = trip.sample(d);
        const k = smooth(6, 21, d) * smooth(108, 72, d) * (0.67 + 0.31 * Math.sin(i * 1.6));
        this.speck.push(center, 0.23 * k, ZERO, "78ffee", 8);
        this.point(center, 2.2, "63ffe3", k * 0.31);
      }
    }
    communication(w, god, field) {
      for (const c of w.calls) {
        if (god && (field === "off" || Lumen.chemokines[field] && field !== c.key)) continue;
        const t = w.time - c.start, color = c.cue.color;
        const origin = this.positions.get(c.sender) || c.pos;
        const size = c.sender?.radius || 1.7;
        const r = random(c.key === "cxcl10" ? 491 : 85);
        const level = clamp(w.field.sample(c.pos, w.field[c.key]) * 2.3);
        // Expanding particles identify the release. God mode samples the actual lattice below.
        this.point(origin, size * 6.2, color, 0.29 * level);
        for (let i = 0; i < 82; i++) {
          const u = (r() + t * 0.61) % 1;
          const p = mad(origin, direction(r), size + 0.12 + u * 6.2);
          this.point(p, 1.55, color, level * 0.77 * (1 - u));
          if (u < 0.74) this.speck.push(p, 0.13 * level * (1 - u), ZERO, color, 8);
        }
        // Connect only cells that have actually sensed this release.
        for (const id of c.sensed) {
          const a = w.agents[id], pos = this.positions.get(a) || a.pos;
          const gap = dist(origin, pos), replying = c.replies.has(id);
          if (gap < 2 || gap > 40) continue;
          const d = unit(sub(pos, origin)), bend = unit(V.cross(d, [0, 0, 1]));
          const tint = replying ? c.key === "cxcl10" ? "ffe490" : "8bffbe" : color;
          for (let j = 0; j < 22; j++) {
            const u = (t * 0.8 + j / 22) % 1, h = replying ? 1 - u : u;
            const p = mad(toward(origin, pos, h), bend, (2.7 + 0.23 * Math.sin(13 * u + t)) * Math.sin(Math.PI * h));
            this.point(p, 1.35, tint, 0.61 * u);
            if (j % 3 === 0) this.speck.push(p, 0.083 + u * 0.053, ZERO, tint, 8);
          }
        }
      }
    }
    hostCells(w) {
      const t = w.clock, tumor = w.case.id === "tumor";
      for (const { remnant } of w.agents) {
        if (!remnant) continue;
        this.fragment.push(remnant.pos, remnant.radius, [t * 0.32, 0, t * 0.35], remnant.color, 5);
        this.landmarks.push(remnant);
      }
      for (const f of w.foci) {
        if (f.cleared && !f.spared) continue;
        const u = w.synapse?.cell === f ? w.synapse.progress : 0;
        const r = mix(4.22, 1.4, smooth(0.56, 1, u));
        const color = !f.read ? tumor ? "f49888" : "d9ae87" : !f.match ? "70d7ef" : tumor ? "ff5989" : "ff963a";
        this.coat(this.shape(w.case.glyph), "host", f.pos, r, [f.id * 1.5 + 0.13, 0.17 * t, 0.33 * f.id], color, 22, f.id, f.read ? 1 : 0.18);
        this.point(f.pos, r * 5.2, color, f.spared ? 0.12 : 0.42);
        if (!u) continue;
        const start = w.player.pos, normal = unit(sub(f.pos, start));
        const right = unit(V.cross(normal, Math.abs(normal[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
        const up = V.cross(normal, right), contact = mad(start, normal, 3.12);
        for (let i = 0; i < 56; i++) {
          const a = i * TAU / 56 + t * 0.7;
          const radial = add(mul(right, Math.cos(a)), mul(up, Math.sin(a)));
          const p = mad(contact, radial, 2.54 - 1.45 * u);
          this.point(p, 1.44, "94ffef", 0.59 * (1 - u));
          if (i % 2) continue;
          const v = clamp(2.1 * u - i * 0.012);
          const granule = mad(toward(start, f.pos, v), radial, (3.25 - v) * Math.sin(Math.PI * v));
          this.speck.push(granule, 0.2 * (1 - u), ZERO, "fff1ac", 8);
          this.point(granule, 2.1, "ffcb67", 0.89 * (1 - u));
        }
      }
    }
    uptake(w, f, god) {
      const u = w.synapse?.cell === f ? w.synapse.progress : 0;
      const pos = toward(f.pos, w.player.pos, smooth(0.3, 1, u)), t = w.clock;
      const r = 2.7 * (1 - 0.8 * smooth(0.42, 1, u));
      const rot = [0.26, 1.15 + 0.31 * Math.sin(t * 0.53), -0.51 + f.id];
      if (f.spent) {
        this.specimen("neutrophil", pos, r, rot, f.id, -0.3);
      } else {
        const badge = this.shape(w.case.glyph);
        badge.push(pos, r, rot, "ffba69", 18, f.id, 0.65);
        if (f.read || god) for (let i = 0; i < 32; i++) {
          const site = badge.attachment(i, t);
          this.protein("cluster", site.pos, site.normal, r * 0.18, "6dffbf", 0.8);
        }
      }
      this.point(pos, 18, f.spent ? "a3e7fa" : "ffbb66", 0.28 * (1 - u));
      if (!u) return;
      const d = unit(sub(f.pos, w.player.pos)), { right, up } = V.basis(...V.angles(d));
      const rim = mad(w.player.pos, d, 2.2 + 2.9 * Math.sin(Math.PI * u));
      for (let i = 0; i < 22; i++) {
        const a = i * TAU / 22;
        const side = add(mul(right, Math.cos(a)), mul(up, Math.sin(a)));
        this.ball.push(mad(rim, side, 2.46 * (1 - u * u)), 0.82, ZERO, w.role.color, 2, i);
      }
    }
    signals(w, cam, god, field) {
      const t = w.clock;
      const glyph = w.case.glyph;
      this.communication(w, god, field);
      const showTissue = god || w.phase || (w.crossing && !w.neural);
      if (showTissue && w.patrol) this.hostCells(w);
      if (showTissue && !w.patrol) for (const f of [...w.foci, ...w.decoys]) {
        if (f.cleared) continue;
        if (w.bacterial) { this.uptake(w, f, god); continue; }
        const identified = god || w.scanLeft > 0;
        const color = f.danger ? "ff9d34" : (identified ? "76b8ff" : "ffbd7d");
        const brightness = f.danger ? w.intensity(f) : 1;
        if (f.danger && !w.training) {
          const tint = glyph === "crown" ? "bcc3dc" : glyph === "host" ? "ffcc76" : "f8976a";
          this.shape(glyph).push(f.pos, 2.83 + 0.3 * brightness, [0.35, t * 0.45 + f.id, 0.35 * t], tint, 18, f.id, brightness);
        } else {
          this.fragment.push(f.pos, f.danger ? 1.82 : 1.23, [t * 0.32, f.id + t * 0.35, f.id], color, 5, f.id);
        }
        this.point(f.pos, 18 + 3 * brightness, color, 0.29 * brightness);
        for (let i = 0; i < 14; i++) {
          const a = t * 0.55 + i * 7;
          const p = add(f.pos, [Math.cos(a) * 3.7, Math.sin(i * 34 + t * 0.3) * 3.3, Math.sin(a) * 3.8]);
          this.speck.push(p, 0.11 + 0.09 * Math.sin(i), ZERO, color, 8);
        }
      }
      if (w.target && !god && !w.crossing) {
        const end = w.target.pos, start = w.player.pos;
        const path = w.inPvs ? pvs.arc(start, end) : u => toward(start, end, u);
        const color = w.answering?.cue.color || (w.phase === 1 ? "ffd079" : "7fffea");
        const n = Math.ceil(Math.min(72, dist(start, end) * 1.1));
        for (let i = 0; i < n; i++) {
          const u = ((i + t * 3.8) % n) / n;
          const a = u * TAU * 1.3 + i * 1.41;
          const amp = 0.18 + 0.67 * Math.sin(u * Math.PI);
          const p = add(path(u), [Math.cos(a) * amp, Math.sin(a) * amp + Math.sin(u * Math.PI), 0]);
          const ends = smooth(3.5, 7, dist(start, p)) * smooth(3.6, 7, dist(end, p));
          const power = ends * (0.36 + 0.24 * Math.sin(2 * t - 20 * u));
          if (power <= 0) continue;
          this.point(p, 1.55, color, power);
          this.speck.push(p, 0.07 + 0.08 * power, ZERO, color, 8);
        }
      }
      if (w.phase === 2) this.point(w.repairSite.pos, 22, "89ffc9", 0.65);
      for (const e of w.effects) {
        const r = random(e.seed), u = e.age / 1.55;
        if (e.action === "engulf" && u < 0.55) {
          const v = smooth(0, 0.55, u);
          this.fragment.push(toward(e.pos, w.player.pos, v), 1.8 * (1 - v), [t, 0, 0], "ffb747", 5);
        } else if (e.action && u < 0.74) {
          const spread = e.action === "granules" ? 1.5 : 0.38;
          for (let i = 0; i < 38; i++) {
            const v = clamp((u * 1.85 - i * 0.01));
            const p = mad(toward(w.player.pos, e.pos, v), direction(r), spread * v);
            this.point(p, 2.5 * (1 - u), e.color, 0.83);
          }
        }
        for (let i = 0; i < 90; i++) {
          const p = mad(e.pos, direction(r), (1 - (1 - u) ** 3) * e.radius * (0.3 + 0.7 * r()));
          this.point(p, 2.38 * (1 - u), e.color, 1 - u * u);
        }
      }
      if (god && field !== "off") {
        const f = w.field, channel = f[field];
        const color = Lumen.chemokines[field]?.color || (field === "repair" ? "95ffbe" : "ffac50");
        for (let i = 0; i < channel.length; i++) {
          const v = channel[i];
          if (v < 0.012) continue;
          const k = clamp(Math.sqrt(v * 1.45));
          this.point(f.point(i), 6 + 12 * k, color, k * 0.17);
        }
      }
    }
    portrait(w, cam, target, trip = null) {
      const gl = this.gl, width = Math.min(target.width, this.canvas.width), height = Math.min(target.height, this.canvas.height);
      this.previewHeight = height;
      gl.viewport(0, 0, width, height);
      try {
        if (!w.training && !w.patrol && !trip) {
          const pos = mad(mad(cam.eye, cam.forward, 5), cam.right, -3.35);
          const tint = w.case.glyph === "crown" ? "bfc5de" : "ffd386";
          this.shape(w.case.glyph).push(pos, 1.78, [0.52, w.bacterial ? 1.27 : 0.36, -0.25], tint, 18, 0, 0.55);
        }
        this.render(w, cam, { first: true, trip });
        target.getContext("2d").drawImage(this.canvas, 0, this.canvas.height - height, width, height,
          0, 0, target.width, target.height);
      } finally {
        this.previewHeight = 0;
        gl.viewport(0, 0, this.canvas.width, this.canvas.height);
      }
    }
    render(w, cam, { god = false, first = false, field = "signal", zoom = 22.4, trip = null, section = null } = {}) {
      const gl = this.gl, s = this.solid;
      const tissue = trip ? 0 : god ? 0.91 : w.crossing ? smooth(0.32, 0.96, w.crossing) : (w.phase || w.inPvs ? 1 : 0);
      gl.clearColor(mix(0.28, 0.023, tissue), mix(0.026, 0.105, tissue), mix(0.07, 0.14, tissue), 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(s.program);
      gl.uniform1i(s.volume, 0);
      gl.uniformMatrix4fv(s.view, false, cam.matrix);
      gl.uniform3fv(s.eye, cam.eye);
      gl.uniform3fv(s.gate, gate.pos);
      // The BBB marker is not a permanent open pore. Part the seam only during transit.
      let opening = 1;
      if (w.neural && !trip && !section) {
        const gap = u => smooth(0.03, 0.32, u) * smooth(0.98, 0.66, u);
        opening = gap(w.crossing);
        for (const a of w.agents) if (a.transit) opening = Math.max(opening, gap(a.transit));
      }
      gl.uniform3f(s.aperture, gate.angle, gate.z, gate.r * opening);
      gl.uniform3fv(s.focus, section?.focus || w.target?.pos || w.repairSite.pos);
      gl.uniform4f(s.contact, ...(section?.contact || ZERO), section?.contact ? 1 : 0);
      const live = trip || w;
      if (section?.wave) gl.uniform4f(s.scan, ...section.focus, section.wave);
      else gl.uniform4f(s.scan, ...(live.scanOrigin || ZERO), !section && live.scanLeft ? ((trip ? 8 : 10) - live.scanLeft) * 34 : 0);
      const clock = section ? section.time : trip ? trip.flowTime : w.clock;
      this.surface = { cam, clock, scan: section ? section.scan : god || live.scanLeft, lens: section?.lens };
      gl.uniform1f(s.clock, clock);
      gl.uniform1f(s.circulation, trip ? trip.oxygen : -1);
      gl.uniform1f(s.tissue, tissue);
      gl.uniform1i(s.cutaway, god);
      gl.uniform1i(s.dissection, !!section && !section.journey);
      gl.uniform1i(s.journey, !!section?.journey);
      gl.uniform1f(s.survey, section?.survey || 0);
      gl.uniform3fv(s.tissueFog, rgb(section?.fog || (w.inPvs ? "0d3447" : w.site.palette[0])));
      if (section?.paint) section.paint(this, cam);
      else if (section) this.section(section, cam.eye);
      else if (trip) this.circulation(trip, cam, god, first, zoom);
      else {
        this.stage(w, cam, god, tissue);
        this.inhabitants(w, cam, god, first, zoom);
        this.signals(w, cam, god, field);
      }
      for (const b of [...this.hero, ...this.cell, this.red, this.fragment, this.speck, this.lip, this.wall,
        ...this.shapes.values(), this.matrix, this.ball]) {
        if (b) b.draw(gl);
      }
      if (section?.gel) {
        this.gel ??= new Batch(gl, Lumen.tissueArt.mucus());
        this.gel.push([0, section.gel.load, 0], ONE, ZERO, "83ebd1", 26, section.gel.time);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.depthMask(false);
        this.gel.draw(gl);
        gl.depthMask(true);
        gl.disable(gl.BLEND);
      }
      this.drawCloud(cam);
    }
  }
  Lumen.Renderer = Renderer;
})();
