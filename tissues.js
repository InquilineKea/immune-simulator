"use strict";

Lumen.tissues = (() => {
  const { V, random, clamp, TAU } = Lumen;
  const { add, sub, mul, mad, unit, len, dist, direction } = V;

  // Sample the same curve for the vessel wall, passengers, section map and camera.
  function stream(name, fluid, radius, period, points, gap = null) {
    const at = t => {
      const end = points.length - 1, step = end * clamp(t), i = Math.min(end - 1, Math.floor(step));
      const u = step - i, a = points[Math.max(0, i - 1)], b = points[i], c = points[i + 1], d = points[Math.min(i + 2, end)];
      return b.map((x, k) => x + 0.5 * u * (c[k] - a[k] + u * (2 * a[k] - 5 * x + 4 * c[k] - d[k] +
        u * (3 * (x - c[k]) + d[k] - a[k]))));
    };
    return { name, fluid, radius, period, at, gap };
  }
  const organs = {
    thymus: {
      name: "Thymus", color: "ffb490", fog: "39223a", seed: 271,
      outline: "M0 -8Q-6 -35 -25 -31Q-49 -27 -43 12Q-32 43 -6 20L0 13Q24 42 38 19Q55 -28 28 -32Q9 -35 0 -8Z",
      zones: [
        ["Junction", [-17, -8, 5], "Blood brings precursors to the boundary between cortex and medulla. Mature cells also leave near this boundary."],
        ["Outer cortex", [-32, 18, 0], "Early thymocytes move out toward the capsule. Double-negative means no surface CD4 or CD8."],
        ["Cortex", [-19, 11, 2], "In this dense outer region, cortical epithelial cells test whether developing T cells can recognize self peptide on self MHC."],
        ["Medulla", [5, 0, -6], "Epithelial cells and dendritic cells present a range of self peptides. Deletion can also happen elsewhere."],
        ["Hassall corpuscle", [23, 2, -12], "A whorl of epithelial cells in the paler medulla, not a follicle or a selection checkpoint."],
        ["Blood exit", [26, -14, 5], "Mature T cells can follow an S1P cue toward blood. There is no direct lymphatic shortcut to a node."]
      ],
      streams: [stream("Junction vessel", "blood", 4.2, 22,
        [[-46,-30,1], [-29,-15,2], [-17,-8,5], [-7,-9,3], [6,-9,1], [18,-9,4], [30,-16,5], [45,-28,2]])],
      groups: [
        [[-23,12,-3], [22,16,22], 86, "dn thymocyte thymocyte thymocyte ctec"],
        [[24,14,-4], [20,14,23], 70, "thymocyte dn thymocyte ctec"],
        [[0,-3,-12], [28,12,13], 42, "sp4 sp8 mtec dc1 sp4 macro"],
        [[0,-21,-10], [32,7,17], 22, "naive4 naive8 sp4 treg"]
      ]
    },
    node: {
      name: "Lymph node", color: "7df5ce", fog: "113943", seed: 465,
      outline: "M-34 -23C-12 -37 34 -32 41 -11C54 13 32 36 12 26Q0 18 -15 26C-45 34 -59 -7 -34 -23Z",
      zones: [
        ["Afferent lymph", [-34, 29, 1], "Incoming lymph carries material from tissue. A migratory dendritic cell can leave the sinus for the T-cell zone."],
        ["Subcapsular sinus", [-15, 26, -2], "Lymph runs beneath the capsule. Sinus macrophages sample its contents above B-cell follicles."],
        ["B-cell follicle", [18, 12, -5], "B cells look for intact antigen on the follicular dendritic network. These stromal cells are not conventional DCs."],
        ["Paracortex", [0, -1, 3], "T cells search along a reticular network. An activated CD4 helper can license a dendritic cell to prime a naive CD8."],
        ["High endothelial venule", [-17, -6, 3], "This is blood, not lymph. Lymphocytes cross the plump lining of an HEV and enter the node."],
        ["Trabecular sinus", [29, 4, -2], "A sinus beside a connective tissue partition guides lymph inward toward the medulla."],
        ["Medullary sinuses", [19, -15, 0], "Sinuses drain between medullary cords rich in macrophages and antibody-secreting plasma cells."],
        ["Efferent lymph", [9, -31, 4], "Lymph leaves the node at the hilum. The ride repeats with a new tracer at the inlet."]
      ],
      streams: [
        stream("Lymph drainage", "lymph", 3.5, 27, [[-37,35,1], [-30,23,0], [-18,25,-3], [0,27,0], [21,23,0],
          [32,14,0], [29,4,-2], [23,-6,-3], [19,-15,0], [10,-23,1], [9,-35,6]]),
        stream("High endothelial venule", "blood", 4.4, 15, [[-47,-22,9], [-29,-11,7], [-17,-6,3], [-16,3,-11], [-25,16,-27]])
      ],
      groups: [
        [[18,12,-6], [12,10,15], 50, "bcell bmem bcell tfh fdc"],
        [[-22,13,-5], [13,9,12], 45, "bcell bcell igm fdc"],
        [[0,-2,-3], [23,12,21], 70, "naive4 naive8 tmem dc1 frc naive4 treg"],
        [[0,-19,-6], [22,7,14], 27, "plasma macro blast"]
      ]
    },
    spleen: {
      name: "Spleen", color: "ff9c99", fog: "511b33", seed: 121,
      outline: "M-47 -5C-42 -24 10 -39 36 -25C63 -6 41 30 19 31C2 32 2 15 -14 17C-34 22 -53 16 -47 -5Z",
      zones: [
        ["Central arteriole", [-30, 6, -2], "The spleen samples blood, not afferent lymph. A branch passes through white pulp."],
        ["T-cell sheath", [-17, 6, -1], "T cells surround the central arteriole in the periarteriolar lymphoid sheath, or PALS."],
        ["White pulp follicle", [-5, 17, 0], "B cells cluster beside the T-cell sheath around a network that retains intact antigen."],
        ["Perifollicular zone", [11, 8, 1], "Blood-borne material reaches the edge of white pulp. Human perifollicular anatomy differs from the mouse marginal zone."],
        ["Red pulp cords", [24, -6, 4], "Blood passes through an open mesh of cords. A less deformable red cell may be retained here."],
        ["Venous sinus", [37, -13, 5], "Flexible red cells squeeze through gaps between elongated lining cells to rejoin venous blood."]
      ],
      streams: [stream("Splenic blood", "blood", 3.9, 20, [[-54,10,-2], [-32,6,-2], [-17,6,-1], [-2,8,-1],
        [11,4,0], [22,-2,4], [26,-7,4], [32,-12,4], [41,-13,5], [55,-16,5]], [4/9, 7/9])],
      groups: [
        [[-17,6,-2], [19,10,13], 48, "naive4 naive8 tmem8 dc2"],
        [[-4,17,1], [14,10,15], 55, "bcell bmem igm bcell fdc"],
        [[23,1,-3], [18,23,19], 50, "red red red platelet macro red"],
        [[-7,-14,-3], [32,10,18], 47, "macro red red red platelet red"]
      ]
    },
    airway: {
      name: "Airway", color: "75e6eb", fog: "103c48", seed: 737,
      outline: "M-52 1Q0 -4 52 1V24Q0 18 -52 24ZM-52 -9Q-20 -12 0 -8T52 -9",
      zones: [
        ["Goblet cells", [0, 1, 5], "Goblet cells are epithelial cells. They pack mucins in apical granules and release them into the airway, not into blood."],
        ["Ciliary carpet", [15, 5, -4], "Beating cilia move the hydrated mucus blanket toward the throat. The cilia belong to neighboring cells."],
        ["Mucus layer", [-20, 8, 5], "Mucus traps inhaled particles. More mucus is not always better, especially when clearance slows."],
        ["Barrier sentinels", [-14, -9, 2], "Just under the lining, resident immune cells respond to epithelial distress signals and sample local material."],
        ["Bronchial venule", [20, -18, -10], "Blood flows beneath the airway. A patrolling monocyte crawls along the luminal face of the vessel."]
      ],
      streams: [
        stream("Mucus toward throat", "mucus", 1.4, 19, [[-52,8,5], [-24,8.4,5], [0,8,5], [26,8.3,5], [52,8,5]]),
        stream("Bronchial blood", "blood", 4.6, 15, [[-54,-20,-10], [-24,-17,-12], [0,-19,-11], [23,-18,-10], [52,-16,-8]]),
        stream("Draining lymphatic", "lymph", 3.5, 14, [[-7,-14,10], [-16,-15,9], [-30,-18,5], [-41,-15,3], [-55,-21,0]])
      ],
      groups: [
        [[0,-10,-11], [44,4,21], 44, "trm ilc2 dc2 macro eos mast gamma"],
        [[0,-24,-8], [40,6,17], 27, "macro fibro mono neutrophil baso"]
      ]
    },
    marrow: {
      name: "Marrow", color: "ffcf81", fog: "432235", seed: 958,
      outline: "M-49 -28L-26 -24L-5 -30L16 -23L47 -28V25L28 19L5 30L-26 21L-49 26Z",
      zones: [
        ["Lymphoid niche", [-27, 10, 1], "Developing lymphoid cells receive stromal signals. A fraction of precursors can later seed the thymus."],
        ["Megakaryocyte", [0, 5, 3], "A giant marrow cell extends proplatelets into a sinusoid. Platelets are fragments, not tiny white blood cells."],
        ["Myeloid niche", [26, 13, -2], "Different precursor pools share some markers. Position and local cues help sustain developing cells."],
        ["Sinusoid", [8, -7, 2], "A wide, thin-walled vessel links the marrow to circulating blood."],
        ["Plasma-cell niche", [-12, -17, -3], "Some antibody-secreting cells persist in supportive marrow niches long after an immune response."]
      ],
      streams: [stream("Marrow blood", "blood", 4.7, 18, [[-53,-10,-1], [-30,-5,1], [0,-7,3], [25,-9,1], [53,-6,-3]])],
      groups: [
        [[-25,10,-6], [16,13,20], 45, "lypro progenitor fibro transb"],
        [[23,12,-4], [18,13,18], 55, "mypro progenitor neutrophil fibro"],
        [[-3,-19,-3], [36,7,17], 49, "plasma red blast macro fibro"]
      ]
    }
  };

  function cell(type, pos, radius, name) {
    return { type, pos, home: pos, radius, name, lit: 0, size: 1 };
  }
  function closest(zones, p) {
    return zones.reduce((a, b) => dist(a[1], p) <= dist(b[1], p) ? a : b);
  }
  function airwayLining() {
    const row = [];
    for (let j = 0; j < 5; j++) for (let i = -9; i <= 9; i++) {
      // The central goblet cell and its immediate ciliated neighbor belong to the trace.
      if (!j && (i === 0 || i === 1)) continue;
      const type = (i + 2 * j) % 6 === 0 ? "goblet" : "cilia";
      const pos = [i * 6 + (j % 2) * 3, 0.4 * Math.sin(i + j), 5 - j * 5.4];
      row.push({ ...cell(type, pos, 3.14), phase: (i + 10) * 0.89 + j * 3.6 });
    }
    return row;
  }
  class Tissue {
    clock = 0;
    mucusTime = 0;
    mucusLoad = 0;
    residents = [];
    traffic = [];
    recent = [];
    constructor(id) {
      this.id = id;
      this.site = organs[id];
      this.lining = id === "airway" ? airwayLining() : [];
      const rand = random(this.site.seed);
      this.random = rand;
      for (const [center, radii, count, cast] of this.site.groups) {
        const types = cast.split(" ");
        for (let i = 0; i < count; i++) {
          const type = types[Math.floor(rand() * types.length)], r = type === "platelet" ? 0.65 : 1.13 + rand() * 0.85;
          const pos = add(center, mul(direction(rand).map((v, k) => v * radii[k]), rand() ** 0.34));
          if (this.residents.some(b => dist(b.home, pos) < b.radius + r + 0.5)) continue;
          const fixed = ["fibro", "mast", "ctec", "mtec", "frc", "fdc", "plasma"].includes(type);
          this.residents.push({ ...cell(type, pos, r), phase: TAU * rand(), drift: fixed ? 0 : 2 + 2.8 * rand() });
        }
      }
      for (const stream of this.site.streams) {
        const blood = stream.fluid === "blood";
        const n = blood ? 33 : 16;
        for (let i = 0; i < n; i++) {
          const type = blood ? i % 6 === 4 ? "platelet" : "red" : "cargo";
          const r = type === "red" ? 1.63 : type === "platelet" ? 0.59 : 0.53;
          const name = blood ? "" : stream.fluid === "mucus" ? "Trapped dust" : "Lymph tracer";
          this.traffic.push({ ...cell(type, stream.at(0), r, name), stream, offset: i / n,
            scatter: mul(direction(rand), i ? stream.radius * 0.54 : 0), phase: i * 1.64 });
        }
      }
      this.tracer = this.traffic[0];
      this.jobs = Lumen.residents.create(this);
      this.start();
      this.flow();
    }
    start(variant, visitor) {
      this.story = new Lumen.traces.Trace(this, variant, visitor);
    }
    get stalled() { return this.id === "airway" && this.story.variant === "still"; }
    ride(index = 0) {
      const route = this.site.streams[index];
      this.tracer = this.traffic.filter(o => o.stream === route).reduce((a, b) => a.u < b.u ? a : b);
      return this.tracer;
    }
    flow() {
      for (const o of this.traffic) {
        const t = o.stream.fluid === "mucus" ? this.mucusTime : this.clock;
        o.u = (o.offset + t / o.stream.period) % 1;
        const slit = o.stream.gap?.[1];
        o.squeeze = slit ? Math.max(0, 1 - Math.abs(o.u - slit) * 35) : 0;
        o.pos = mad(o.stream.at(o.u), o.scatter, 1 - o.squeeze);
      }
    }
    // A local cue can divert a bystander; it does not silently change its identity.
    signal(job) {
      this.recent = [job, ...this.recent.filter(j => j !== job)].slice(0, 5);
      if (this.id === "airway" && job.spec.type === "ilc2" && job.success) {
        for (const c of this.lining) if (c.type === "goblet" && dist(c.pos, job.a.pos) < 20) c.lit = 4;
      }
      if (!job.spec.calls || !job.success) return;
      let near, range = 25;
      for (const b of this.residents) {
        if (!b.drift || b.lit || !job.spec.calls.includes(b.type)) continue;
        const d = dist(b.pos, job.a.pos);
        if (d < range) { near = b; range = d; }
      }
      if (near) {
        near.lit = 6;
        near.caller = job.a;
        job.called = near;
      }
    }
    step(dt, advanceTrace = true) {
      this.clock += dt;
      if (this.id === "airway") {
        if (!this.stalled) this.mucusTime += dt;
        this.mucusLoad = clamp(this.mucusLoad + (this.stalled ? 0.04 : -0.12) * dt);
        for (const c of this.lining) if (c.lit) c.lit = Math.max(0, c.lit - dt);
      }
      this.flow();
      if (advanceTrace) this.story.step(dt);
      for (const job of this.jobs) job.step(dt);
      for (const b of this.residents) {
        if (!b.drift) continue;
        b.lit = Math.max(0, b.lit - dt);
        if (!b.lit) b.caller = null;
        if (b.caller) {
          // The source can turn back toward its responder after the signal.
          const away = sub(b.pos, b.caller.pos), distance = len(away);
          const stop = b.radius + b.caller.radius + 0.75;
          b.pos = mad(b.caller.pos, distance ? mul(away, 1 / distance) : [1, 0, 0], Math.max(stop, distance - dt * 6));
        } else {
          const u = this.clock * 0.49 + b.phase;
          const goal = mad(b.home, [Math.sin(u), Math.cos(0.77 * u), Math.sin(u * 1.67)], b.drift);
          b.pos = mad(b.pos, unit(sub(goal, b.pos)), Math.min(dist(goal, b.pos), dt * 2.5));
        }
      }
    }
    next() {
      const stage = this.story.stage;
      if (!stage.duration) return;
      while (this.story.stage === stage) this.step(1/30);
    }
    toNode(node) {
      if (this.id !== "thymus" || node.id !== "node" || !this.story.graduate) return false;
      const origin = this.story.graduate;
      node.start(origin.type === "treg" ? "regulate" : "help", origin);
      return true;
    }
  }
  return { Tissue, organs, cell, closest };
})();
