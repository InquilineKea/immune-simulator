"use strict";

Lumen.barrier = (() => {
  const { TAU, V, meshes, random, clamp, mix, view, vessel } = Lumen;
  const { Surface, spherical } = meshes;
  const { add, sub, mul, mad, toward } = V;
  const { gate, pvs, wall } = vessel;
  const layers = {
    all: ["Whole unit", "8cf5df"],
    coat: ["Glycocalyx", "ffcbaa", "A fine, sugar-rich coat faces the blood. It influences how circulating cells and molecules interact with the vessel surface."],
    lining: ["Endothelium", "e76b73", "One layer of specialized endothelial cells lines the lumen. Selective transport through these cells is part of the blood-brain barrier."],
    seal: ["Tight junctions", "ffeea5", "Proteins including claudin-5 form sealing strands between neighboring endothelial cells. They restrict diffusion between cells, not all transport through them."],
    mural: ["Pericytes", "ffad55", "These mural cells extend processes along the outside of the endothelium, within its basement membrane. They help maintain barrier properties."],
    matrix: ["Vascular basement membrane", "ffcf9a", "A supporting extracellular mesh around the endothelial tube and its mural cells. It is not another layer of endothelium."],
    space: ["Perivascular space", "ffac77", "A border macrophage patrols this sleeve between basement membranes. It is outside the blood but not in the brain parenchyma."],
    glial: ["Glial basement membrane", "91bafa", "The parenchymal basement membrane and adjoining astrocyte endfeet form the glia limitans. This is a separate boundary from the endothelial seal."],
    feet: ["Astrocyte endfeet", "61e5d5", "The tips of branching astrocytes meet the glial basement membrane. They support the neurovascular unit, but do not form the endothelial tight junctions."]
  };
  function oval(s, center, radii, mask = 0) {
    s.grid(15, 9, (u, v) => {
      const d = spherical(u, v);
      return [...add(center, d.map((x, i) => x * radii[i])), 1, mask];
    });
  }
  function pericyte(s, at) {
    s.grid(22, 14, (u, v) => {
      const [x, y, z] = spherical(u, v);
      return [...at(5 * x, 2.4 * y, 1.39 * z), 1, 0.5 + 0.43 * z];
    });
    for (const sign of [-1, 1]) {
      const trunk = t => at(sign * t * 17, 1.6 * Math.sin(sign * t * 4.8), 0.21);
      s.tube(trunk, 30, t => 0.93 - t * 0.74);
      for (let i = 0; i < 6; i++) {
        const k = 0.14 + i * 0.13, h = i % 2 ? 1 : -1;
        s.tube(t => at(sign * (k * 17 + t * 4.8) + Math.sin(5 * t),
          1.6 * Math.sin(sign * k * 4.8) + h * t * (6 + 3 * Math.sin(i)), 0.21),
        16, t => 0.46 * (1.03 - t), 6);
      }
    }
  }

  // Separate, enlarged teaching section. Angles open toward the eye; the axial
  // cut steps back at each layer so the inner vessel is visible in overview.
  function model(venule) {
    const r = venule ? 13.4 : 10.5, outer = r + (venule ? 12.6 : 3.7);
    const at = (x, a, d) => [x, d * Math.sin(a) + 1.7 * Math.sin(x * 0.07), d * Math.cos(a)];
    const ids = Object.keys(layers).filter(k => venule || k !== "space");
    const make = (id, anchor, build) => ({
      id, anchor, color: layers[id][1], key: (venule ? "vein-" : "cap-") + id,
      mesh() { const s = new Surface(); build(s); return s.finish(); }
    });
    const step = TAU / 10;
    const edge = (i, j, h) => {
      const a = (1 + j) * step, x = -44 + 11 * i + 0.96 * Math.sin(3 * a + i);
      return at(x, a + 0.039 * Math.sin(0.35 * x + j), r + h);
    };
    const parts = [
      make("lining", edge(1.5, 0.5, 1.36), s => {
        for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
          for (const h of [0, 1.4]) {
            s.grid(10, 8, (u, v) => {
              const rise = Math.sin(u * Math.PI) * Math.sin(v * Math.PI);
              return [...edge(i + u, j + v, h + (h ? 1 : -1) * rise * 0.33), 0.86 + 0.19 * rise, rise ** 6];
            }, false);
          }
          if (!i || i === 7) s.grid(2, 9, (u, v) => [...edge(i ? 8 : 0, j + v, u * 1.4), 1, 0.45], false);
          if (!j || j === 7) s.grid(10, 2, (u, v) => [...edge(i + u, j ? 8 : 0, v * 1.4), 1, 0.45], false);
        }
      }),
      make("seal", edge(2, 0.34, 1.5), s => {
        for (const h of [-0.08, 1.47]) {
          for (let i = 1; i < 8; i++) {
            s.tube(t => edge(i, 8 * t, h), 96, 0.115, 6);
            for (let j = 0; j < 60; j++) s.orb(edge(i, j / 7.5, h), 0.17, 5, 0.7);
          }
          for (let j = 1; j < 8; j++) s.tube(t => edge(8 * t, j, h), 106, 0.105, 6);
        }
      }),
      make("coat", edge(1, 7.96, -1), s => {
        const rand = random(116);
        for (let i = 0; i < 1150; i++) {
          const x = 8 * rand(), j = 8 * rand(), height = 0.68 + rand() * 0.88;
          s.tube(t => edge(x + 0.05 * t, j, -height * t), 2, t => 0.1 - 0.06 * t, 4);
        }
      }),
      make("mural", at(-13, -1.12, r + 3.46), s => {
        for (const [x, a] of [[-13, -1.12], [14, 1.17], [20, -2.15], [-15, 2.9]]) {
          pericyte(s, (dx, dy, h) => at(x + dx, a + dy / (r + 2), r + 2.23 + h));
        }
      }),
      ...["matrix", "glial"].map((id, i) => {
        const start = i ? -16 : -31, gap = i ? 1.14 : 0.92, radius = i ? outer : r + 2.35;
        const path = (u, v) => at(mix(start, 44, u), gap + (TAU - 2 * gap) * v,
          radius + 0.18 * Math.cos(46 * u + 30 * v));
        return make(id, path(0.12, 0.028), s => {
          for (let k = 0; k <= 31; k++) {
            s.tube(t => path(k / 31 + 0.01 * Math.cos(35 * t + k), t), 80, 0.12, 5);
            s.tube(t => path(t, k / 31 + 0.008 * Math.sin(44 * t + k)), 80, 0.14, 5);
          }
        });
      }),
      make("feet", at(23, 1.4, outer + 1.5), s => {
        const rand = random(8333);
        for (let j = 0; j < 7; j++) for (let i = 0; i < 5; i++) {
          const x = -4 + i * 10 + 2 * rand(), a = 1.4 + j * 0.58;
          s.grid(16, 10, (u, v) => {
            const [dx, dy, h] = spherical(u, v);
            return [...at(x + 5.55 * dx, a + 0.319 * dy, outer + 1.67 + 1.3 * h), 1, 0.25 + h * 0.18];
          });
          const cell = at(i < 2 ? 0 : 30, a + 0.14, outer + 12);
          if (i === 0 || i === 3) {
            oval(s, cell, [2.54, 2.42, 2.3], 0.63);
            for (let k = 0; k < 10; k++) {
              const dir = mul(V.direction(rand), 5 + rand() * 5);
              s.tube(t => mad(cell, dir, t), 7, t => 0.88 * (1.04 - t), 5);
            }
          }
          s.tube(t => mad(toward(at(x, a, outer + 1.8), cell, t), [1, 0, 0.6], Math.sin(t * Math.PI * 2)),
            18, t => 0.54 + 0.76 * Math.abs(t - 0.5) * 2);
        }
      })
    ];
    const anchors = Object.fromEntries(parts.map(p => [p.id, p.anchor]));
    anchors.space = at(3, 0.95, r + 7.55);
    return { r, outer, venule, ids, parts, anchors, at };
  }

  // These landmarks use the actual curved wall in the playable venule.
  function local(id) {
    const s = new Surface();
    if (id === "mural") {
      for (let i = 0; i < 15; i++) {
        const a = 0.26 + i * 2.4, z = -41 + (i % 2 ? -1 : 1) * i * 7;
        pericyte(s, (dx, dy, h) => wall(a + dy / 22, z + dx, -1.27 - 0.78 * h));
      }
    } else if (id === "seal") {
      for (let j = 0; j < 9; j++) {
        const path = t => wall(gate.angle + j * TAU / 9 + 0.029 * Math.sin(t * 44), gate.z + t * 160, 0.64);
        s.tube(t => path(t - 0.5), 150, 0.115);
        for (let i = 0; i < 124; i++) s.orb(path(i / 123 - 0.5), 0.205, 6, 0.5);
      }
    } else {
      const glia = id === "glial", d = glia ? 0.89 - pvs.width : -0.78;
      for (let k = 0; k < 56; k++) {
        s.tube(t => wall(k * TAU / 56 + 0.046 * Math.cos(t * 68 + k) + (k % 2 ? t : -t),
          -112 + 193 * t, d + 0.13 * Math.sin(t * 51 + k)), 140, glia ? 0.099 : 0.076, 5);
      }
    }
    return s.finish();
  }

  function open(body, venule) {
    const $ = id => document.getElementById(id);
    body.innerHTML = `
      <div id="sectionStage">
        <div id="slicePins"></div>
        <div class="sliceTools glass"><button id="minus" aria-label="Zoom out">&minus;</button>
          <button id="orient">Reset view</button><button id="plus" aria-label="Zoom in">+</button></div>
      </div>
      <section class="sliceKey glass">
        <div class="rate" id="vesselType"><button data-section="capillary">Capillary</button>
          <button data-section="venule">Venule + PVS</button></div>
        <div class="eyebrow">From blood to brain</div>
        <div id="layers" role="group" aria-label="Reveal a layer"></div>
        <div class="sliceNote"><h3 id="sliceName"></h3><p id="sliceDetail"></p></div>
        <small>Drag to orbit &nbsp; / &nbsp; Zoom with wheel or pinch<br>Exploded cutaway. Not to scale.</small>
      </section>`;
    const state = { time: 0 }, stage = $("sectionStage"), pins = $("slicePins"), buttons = $("layers");
    const moving = !matchMedia("(prefers-reduced-motion: reduce)").matches;
    let yaw, pitch, zoom, targets;
    function orient() {
      yaw = 0.57;
      pitch = state.active === "mural" ? 0.45 : -0.19;
      zoom = state.active === "all" ? 1 : 1.52;
    }
    function select(id) {
      state.active = id;
      orient();
      const m = state.model;
      for (const b of buttons.children) b.setAttribute("aria-pressed", String(b.dataset.plane === id));
      $("sliceName").textContent = id === "all" ? m.venule ? "Postcapillary venule" : "Brain capillary" : layers[id][0];
      $("sliceDetail").textContent = layers[id][2] || (m.venule ?
        "Here the two basement membranes separate. The fluid-filled sleeve between them is the PVS. Select a layer to peel back the vessel." :
        "The basement membranes lie close together here, without the wide sleeve seen at a venule. Select a layer to peel back the vessel.");
      targets = id === "all" ? ["seal", "mural", m.venule ? "space" : "feet"] : [id];
      pins.innerHTML = targets.map(k => `<span class="pinLabel" style="--pin:#${layers[k][1]}">${k === "space" ?
        "PVS macrophage" : layers[k][0]}</span>`).join("");
    }
    function switchVessel(isVein) {
      state.model = model(isVein);
      for (const b of $("vesselType").children) b.setAttribute("aria-pressed", String(isVein === (b.dataset.section === "venule")));
      buttons.innerHTML = state.model.ids.map((id, i) =>
        `<button data-plane="${id}" style="--plane:#${layers[id][1]}"><b>${i}</b>${layers[id][0]}</button>`).join("");
      select(state.model.ids.includes(state.active) ? state.active : "all");
    }
    switchVessel(venule);
    $("vesselType").onclick = e => {
      const kind = e.target.closest("button")?.dataset.section;
      if (kind) switchVessel(kind === "venule");
    };
    buttons.onclick = e => {
      const id = e.target.closest("button")?.dataset.plane;
      if (id) select(id);
    };
    const magnify = k => { zoom = clamp(zoom * k, 0.66, 4); };
    $("minus").onclick = () => magnify(0.81);
    $("plus").onclick = () => magnify(1.22);
    $("orient").onclick = orient;
    stage.onwheel = e => { e.preventDefault(); magnify(Math.exp(-0.0017 * e.deltaY)); };
    const touches = new Map();
    stage.onpointerdown = e => {
      if (e.target.closest("button")) return;
      stage.setPointerCapture(e.pointerId);
      touches.set(e.pointerId, [e.clientX, e.clientY]);
    };
    stage.onlostpointercapture = e => touches.delete(e.pointerId);
    stage.onpointermove = e => {
      const old = touches.get(e.pointerId);
      if (!old) return;
      const next = [e.clientX, e.clientY];
      touches.set(e.pointerId, next);
      if (touches.size === 2) {
        const other = [...touches.values()].find(p => p !== next);
        const dist = p => Math.max(9, Math.hypot(p[0] - other[0], p[1] - other[1]));
        magnify(dist(next) / dist(old));
      } else {
        yaw -= (next[0] - old[0]) * 0.008;
        pitch = clamp(pitch + (next[1] - old[1]) * 0.008, -1.54, 1.54);
      }
    };
    function key(e) {
      if (e.code.startsWith("Digit")) {
        const id = state.model.ids[+e.code.slice(-1)];
        if (id) select(id);
      } else if (e.code.startsWith("Arrow")) {
        e.preventDefault();
        yaw += (Number(e.code === "ArrowLeft") - Number(e.code === "ArrowRight")) * 0.09;
        pitch = clamp(pitch + (Number(e.code === "ArrowDown") - Number(e.code === "ArrowUp")) * 0.09, -1.54, 1.54);
      }
    }
    function draw(renderer, world, dt) {
      if (moving) state.time += dt;
      const box = stage.getBoundingClientRect(), width = innerWidth, height = innerHeight;
      const frame = V.basis(yaw, pitch);
      const fit = Math.max(113 / Math.max(1, box.width), (state.model.venule ? 87 : 71) / Math.max(1, box.height - 36));
      const fov = 360 / Math.PI * Math.atan(height * 0.5 * fit / 160), range = fit / zoom;
      const anchor = state.model.anchors[state.active];
      const center = anchor ? mul(anchor, 0.72) : [0, 0, 0];
      let eye = mad(center, frame.forward, -160 / zoom);
      eye = mad(eye, frame.right, (width - box.width - 2 * box.left) * 0.5 * range);
      eye = mad(eye, frame.up, (box.height + 2 * box.top - height - 24) * 0.5 * range);
      const cam = view(eye, yaw, pitch, width, height, fov);
      renderer.render(world, cam, { section: state });
      targets.forEach((id, i) => {
        const p = cam.project(state.model.anchors[id]), el = pins.children[i];
        const x = p.x - box.left, y = p.y - box.top;
        el.hidden = !p.visible || x < 10 || x > box.width - 10 || y < 12 || y > box.height - 36;
        el.classList.toggle("under", y > box.height / 2 && y < box.height - 97 || y < 72);
        el.style.left = `${x}px`;
        el.style.top = `${y}px`;
        el.style.setProperty("--adjust", `${clamp(x, 80, box.width - 80) - x}px`);
      });
    }
    return { draw, key };
  }
  return { model, local, layers, open };
})();
