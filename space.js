"use strict";

// Classic scripts keep the whole game usable directly from a local file.
const Lumen = (() => {
  const TAU = Math.PI * 2;
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(x, b));
  const mix = (a, b, t) => a + (b - a) * t;
  function smooth(a, b, x) {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  }

  function random(seed) {
    let state = seed >>> 0;
    return () => {
      state = (Math.imul(1664525, state) + 1013904223) >>> 0;
      return state / 4294967296;
    };
  }

  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
  const mad = (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]
  ];
  const len = a => Math.sqrt(dot(a, a));
  const unit = a => mul(a, 1 / (len(a) || 1));
  const dist = (a, b) => len(sub(a, b));
  const toward = (a, b, t) => mad(a, sub(b, a), t);
  const angleDelta = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
  const angles = d => [Math.atan2(d[0], -d[2]), Math.atan2(d[1], Math.hypot(d[0], d[2]))];
  function basis(yaw, pitch) {
    const c = Math.cos(yaw), s = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    return { right: [c, 0, s], up: [-s * sp, cp, c * sp], forward: [s * cp, sp, -c * cp] };
  }

  function direction(rand) {
    const z = 2 * rand() - 1, a = TAU * rand(), r = Math.sqrt(1 - z * z);
    return [Math.cos(a) * r, Math.sin(a) * r, z];
  }

  const V = { add, sub, mul, mad, dot, cross, len, unit, dist, toward, direction, angles, basis, angleDelta };

  // The same curvilinear coordinates drive the vessel mesh, contact, blood flow and the junction.
  function axis(z) {
    const bend = smooth(4, -52, z);
    return [-33 * bend + 1.8 * Math.sin(z * 0.046), -4 * bend + 1.1 * Math.sin(z * 0.084), z];
  }
  function radius(z) {
    return 20.5 + 1.3 * Math.sin(0.073 * z) + 0.7 * Math.cos(0.12 * z);
  }
  function wall(a, z, inset = 0) {
    const r = radius(z) - inset;
    return mad(axis(z), [Math.cos(a), Math.sin(a), 0], r);
  }
  const az = 0.434, gz = -18;
  const junction = wall(az, gz);
  const normal = unit(cross([-Math.sin(az), Math.cos(az), 0], sub(wall(az, gz + 1), wall(az, gz - 1))));
  const gate = {
    angle: az, z: gz, r: 7.4, pos: junction, normal,
    entry: mad(junction, normal, -4.3), exit: mad(junction, normal, 11)
  };
  function rim(t, r = gate.r, inset = 0) {
    return wall(az + Math.cos(t) * r / 20, gz + Math.sin(t) * r / 1.32, inset);
  }
  const niche = { center: [53, 0, -50], radii: [57, 42, 57] };
  function edge(p, margin = 0) {
    return Math.hypot(...sub(p, niche.center).map((v, i) => v / (niche.radii[i] - margin)));
  }
  function radial(p) {
    return dist(p, axis(p[2])) - radius(p[2]);
  }
  // A schematic sleeve between two curved surfaces, not a hole into the brain.
  const width = 27;
  const relay = { angle: -0.21, z: -61 };
  relay.pos = wall(relay.angle, relay.z, -width);
  function sleeve(p, margin) {
    const z = clamp(p[2], -96, 58), center = axis(z);
    const angle = Math.atan2(p[1] - center[1], p[0] - center[0]);
    const gap = Math.hypot(p[0] - center[0], p[1] - center[1]) - radius(z);
    return wall(angle, z, -clamp(gap, margin, width - margin));
  }
  // Follow the shorter arc in unwrapped angle and axial distance, not a chord through blood.
  function arc(start, end) {
    const a = sub(start, axis(start[2])), b = sub(end, axis(end[2]));
    const yaw = Math.atan2(a[1], a[0]), delta = angleDelta(yaw, Math.atan2(b[1], b[0]));
    const from = radial(start), to = radial(end);
    return t => wall(yaw + t * delta, mix(start[2], end[2], t), -mix(from, to, t));
  }
  const pvs = {
    width, relay, sleeve, arc, sentinel: wall(0.82, -48, -11),
    resident: [27, -11, -59]
  };
  function constrain(p, inside, margin, neural = false) {
    if (inside) {
      p = [p[0], p[1], clamp(p[2], -99, 69)];
    } else {
      const k = edge(p, margin);
      if (k > 1) p = toward(niche.center, p, 1 / k);
      if (neural && radial(p) < width + margin) {
        // Project inward along a segment inside the tissue ellipsoid so both bounds hold.
        let lo = 0, hi = 1;
        for (let i = 0; i < 15; i++) {
          const mid = (lo + hi) / 2;
          if (radial(toward(p, niche.center, mid)) < width + margin) lo = mid;
          else hi = mid;
        }
        return toward(p, niche.center, hi);
      }
    }
    const c = axis(p[2]), r = sub(p, c), d = len(r);
    const limit = radius(p[2]) + (inside ? -margin : margin);
    if (inside ? d > limit : d < limit) p = mad(c, unit(r), limit);
    return p;
  }

  // A chase boom retracts before it crosses the endothelium. The opening itself is traversable.
  function boom(anchor, eye, inside, neural = false, inPvs = false) {
    const steps = Math.ceil(dist(anchor, eye));
    for (let i = 1; i <= steps; i++) {
      const p = toward(anchor, eye, i / steps);
      if (dist(p, gate.pos) < gate.r - 1) continue;
      const gap = radial(p);
      // Once the boom has gone through the open junction it can occupy the other compartment.
      if (Math.abs(gap) < 1.25 || (neural && Math.abs(gap - width) < 1.5) ||
          (!inside && !inPvs && gap > 0 && edge(p, 0.4) > 1.05)) {
        return toward(anchor, eye, (i - 1) / steps);
      }
    }
    return eye;
  }

  // Project labels with the actual pinhole transform, including offscreen directions.
  function view(eye, yaw, pitch, width, height, fov = 61, viewport = null) {
    const frame = basis(yaw, pitch);
    const scale = 1 / Math.tan(fov * Math.PI / 360), aspect = width / height;
    const near = 0.15, far = 360;
    let r = mul(frame.right, scale / aspect), u = mul(frame.up, scale);
    const f = frame.forward;
    // Offset the projection (not the scene) to center close-ups in the free
    // space between the instruments. Pins use the identical perspective.
    if (viewport) {
      r = mad(r, f, (2 * viewport.left + viewport.width) / width - 1);
      u = mad(u, f, 1 - (2 * viewport.top + viewport.height) / height);
    }
    const q = (near + far) / (far - near);
    const matrix = new Float32Array([
      r[0], u[0], q * f[0], f[0], r[1], u[1], q * f[1], f[1],
      r[2], u[2], q * f[2], f[2], -dot(r, eye), -dot(u, eye),
      -q * dot(f, eye) - 2 * near * far / (far - near), -dot(f, eye)
    ]);
    function project(p) {
      const v = sub(p, eye), z = dot(v, f);
      const x = dot(v, r) / Math.max(0.01, z), y = -dot(v, u) / Math.max(0.01, z);
      return { x: (x + 1) * width * 0.5, y: (y + 1) * height * 0.5, z,
        visible: z > near && Math.abs(x) < 1 && Math.abs(y) < 1, theta: Math.atan2(y, x || 0.001) };
    }
    return { ...frame, eye, matrix, scale, width, height, project };
  }
  return {
    TAU, clamp, mix, smooth, random, V, view,
    vessel: { axis, radius, wall, rim, gate, radial, constrain, boom, niche, edge, pvs }
  };
})();
