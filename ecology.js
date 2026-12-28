"use strict";

(() => {
  const { V, TAU, clamp, mix, smooth, random, vessel } = Lumen;
  const { add, sub, mul, mad, dist, len, unit, toward, direction } = V;
  const { gate, axis, radius, wall, constrain, pvs } = vessel;
  // All rates and distances are illustrative model units, not measured cell kinetics.
  const defaults = Object.freeze({
    diffusion: 0.67, decay: 0.22, affinity: 0.34, hill: 1, taxis: 0.86,
    flow: 1, noise: 0.28, recruitment: 0.55, feedback: 0.58, retention: 0.65, brake: "mass"
  });

  const roles = {};
  function role(id, name, color, shape, speed, reach, action, description, cost, habitat = "both") {
    roles[id] = { id, name, color, shape, speed, reach, action, description, cost, habitat };
  }
  role("neutrophil", "Neutrophil", "93f5e8", 0, 12.8, 7.6, "Engulf",
    "Fast chemotaxis and close-range uptake. An unverified response also raises local inflammation.", 18);
  role("mono", "Monocyte", "f7c498", 3, 11, 8.5, "Scavenge",
    "Recruited from blood. Takes up debris and helps turn a local alarm into a repair signal.", 11);
  role("cd8", "CD8 T cell", "8bc0ff", 1, 13, 8.4, "Flag stress",
    "Primed killer T cell. On patrol, scan a nearby cell for a matching peptide on MHC I before forming a synapse. Ordinary stress foci are only flagged for cleanup.", 15);
  role("treg", "Regulatory T cell", "bef8ad", 1, 9.6, 13, "Suppress",
    "Restrains nearby responders and promotes resolution. A resident phagocyte handles the fragment.", -13);
  role("gamma", "\u03b3\u03b4 T cell", "f9e58e", 1, 14, 10.5, "Alert",
    "Rapid tissue surveillance. Flags stress for neighboring phagocytes before a broad alarm develops.", 10);
  role("mait", "MAIT cell", "ffb6de", 1, 11.5, 11, "Relay",
    "Relays an MR1-presented metabolite cue. In this model only marked sites give the full response.", 9);
  role("eos", "Eosinophil", "ff9278", 0, 10, 10.5, "Degranulate",
    "Granule release can help a local response but also injure bystanders. Scan to discriminate cues.", 28);
  role("helper", "CD4 helper T", "b6afff", 1, 11, 9.5, "Coordinate",
    "Recognizes a peptide on MHC II. In tissue, a primed helper calls on a phagocyte. Visit the helper T zone to see priming.", 7);
  role("bcell", "B cell", "6de9bb", 1, 10.6, 9.1, "Present",
    "Binds intact antigen with a B-cell receptor, then presents a peptide to a helper T cell. Follow the full exchange in the lymph node.", 5);
  role("nk", "Natural killer", "ff9bc3", 0, 12, 9.6, "Flag stress",
    "Balances activating and inhibitory signals. Flags a focus here; visit the NK patrol to decide between restraint and a cytotoxic response.", 13);
  role("macro", "Macrophage", "f9b779", 3, 8.7, 9.5, "Phagocytose",
    "Resident scavenger. Uptake and debris removal favor tissue repair over an amplified alarm.", 4, "tissue");
  role("dc1", "Dendritic cell \u00b7 cDC1", "d8b4ff", 2, 9.5, 12, "Cross-present",
    "Cross-presents acquired material to CD8 T cells. The model compresses priming and recall into one relay.", 7, "tissue");
  role("dc2", "Dendritic cell \u00b7 cDC2", "fbaaef", 2, 9, 12, "Present",
    "Presents acquired material to helper T cells. Nearby cells coordinate removal.", 6, "tissue");
  role("trm", "Resident memory T", "9bf8ff", 1, 9.5, 12.5, "Recall",
    "Patrols a local address. Repeated contact there raises recall, at the expense of responses elsewhere.", 8, "tissue");
  role("micro", "Microglia", "86d5fe", 2, 8.1, 11, "Clear debris",
    "Brain-resident phagocytes survey the neural niche with branching processes and clear debris.", 3, "neural");
  role("pvm", "PVS macrophage", "ffbb77", 3, 10.5, 8, "Survey",
    "A perivascular macrophage patrols the border outside a brain vessel. It is distinct from microglia in the parenchyma.", 4, "pvs");
  role("ilc1", "ILC1", "97b2ff", 1, 5, 0, null, "Supports a type 1 alarm at active foci.", 0);
  role("ilc2", "ILC2", "fca0ae", 1, 4, 0, null, "Responds to tissue stress and coordinates type 2 repair.", 0);
  role("ilc3", "ILC3", "72e5b7", 1, 4, 0, null, "Promotes barrier maintenance at the edge of a niche.", 0);
  role("baso", "Basophil", "c795ef", 0, 7, 0, null, "Circulates in blood and can enter inflamed tissue. IgE-dependent activation can release histamine and IL-4.", 0);
  role("mast", "Mast cell", "ff817c", 0, 0, 0, null, "A tissue sentinel with preformed granules. In a sensitized airway an allergen can crosslink receptor-bound IgE.", 0);
  role("pdc", "Plasmacytoid DC", "e1b1f0", 1, 6, 0, null, "A dendritic cell that can release type I interferons. It is not an antibody-secreting plasma cell.", 0);
  role("fibro", "Fibroblast", "f6b18d", 3, 0, 0, null, "Anchors resident cells and supports matrix repair after an alarm.", 0);
  role("endo", "Endothelial cell", "febabb", 3, 0, 0, null, "Lines the venule. Receptor binding increases adhesion and local recruitment.", 0);

  // Game casts, not measured cell fractions. The first role pilots a direct tissue start.
  const localCast = {
    brain: ["micro", "micro", "micro", "trm", "cd8", "treg", "gamma", "dc1", "mono", "helper"],
    lung: ["neutrophil", "macro", "ilc1", "macro", "trm", "ilc2"],
    airway: ["trm", "ilc2", "eos", "dc2", "trm", "gamma"],
    gut: ["gamma", "ilc3", "macro", "treg", "ilc3", "trm"],
    liver: ["cd8", "macro", "mait", "macro", "treg", "ilc1"],
    heart: ["mono", "macro", "fibro", "cd8", "treg", "macro"],
    skin: ["trm", "fibro", "gamma", "dc2", "trm", "ilc2"],
    joint: ["macro", "fibro", "macro", "fibro", "treg", "mono"]
  };
  // Selected receptor-positive subsets for the game, not exclusive sources or receptors.
  const chemokines = {
    cxcl10: { name: "CXCL10", receptor: "CXCR3", target: "cd8", color: "70efff", sources: ["macro", "micro", "dc1", "mono"] },
    ccl2: { name: "CCL2", receptor: "CCR2", target: "mono", color: "ff9ab4", sources: ["macro", "micro", "mono"] }
  };

  function occupancy(x, p) {
    const v = Math.pow(Math.max(0, x), p.hill);
    return v / (Math.pow(p.affinity, p.hill) + v);
  }

  class Field {
    h = 7;
    origin = [-70, -49, -119];
    nx = 27;
    ny = 15;
    nz = 29;
    plane = this.nx * this.ny;
    volume = this.plane * this.nz;
    signal = new Float32Array(this.volume);
    repair = new Float32Array(this.volume);
    cxcl10 = new Float32Array(this.volume);
    ccl2 = new Float32Array(this.volume);
    next = new Float32Array(this.volume);

    constructor(neural = false) {
      // The named brain chemokines are local to parenchyma. Recruitment in blood
      // is a separate relay, not diffusion through the endothelium or glial border.
      if (neural) this.parenchyma = Uint8Array.from({ length: this.volume },
        (_, i) => Number(vessel.radial(this.point(i)) >= pvs.width));
    }
    local(channel) {
      return this.parenchyma && (channel === this.cxcl10 || channel === this.ccl2);
    }
    coords(p) {
      return [(p[0] + 70) / this.h, (p[1] + 49) / this.h, (p[2] + 119) / this.h];
    }
    point(i) {
      return [this.origin[0] + (i % this.nx) * this.h,
        this.origin[1] + (Math.floor(i / this.nx) % this.ny) * this.h,
        this.origin[2] + Math.floor(i / this.plane) * this.h];
    }
    emit(p, amount, to = this.signal) {
      const c = this.coords(p), x = Math.round(c[0]), y = Math.round(c[1]), z = Math.round(c[2]);
      if (x < 0 || x >= this.nx || y < 0 || y >= this.ny || z < 0 || z >= this.nz) return;
      let i = x + y * this.nx + z * this.plane;
      if (this.local(to)) {
        if (vessel.radial(p) < pvs.width) return;
        if (!this.parenchyma[i]) {
          // Rounding a source near the boundary can put it across the membrane.
          let best = Infinity;
          for (const a of [Math.floor(c[0]), Math.ceil(c[0])]) {
            for (const b of [Math.floor(c[1]), Math.ceil(c[1])]) {
              for (const d of [Math.floor(c[2]), Math.ceil(c[2])]) {
                const j = a + b * this.nx + d * this.plane;
                const distance = dist(p, this.point(j));
                if (this.parenchyma[j] && distance < best) { i = j; best = distance; }
              }
            }
          }
          if (!this.parenchyma[i]) return;
        }
      }
      to[i] = clamp(to[i] + amount, 0, 24);
    }
    sample(p, source = this.signal) {
      if (this.local(source) && vessel.radial(p) < pvs.width) return 0;
      const c = this.coords(p);
      const x = clamp(c[0], 0, this.nx - 1.001), y = clamp(c[1], 0, this.ny - 1.001);
      const z = clamp(c[2], 0, this.nz - 1.001), w = this.nx;
      const i = Math.floor(x) + Math.floor(y) * w + Math.floor(z) * this.plane;
      const a = x % 1, b = y % 1;
      const layer = j => mix(mix(source[j], source[j + 1], a), mix(source[j + w], source[j + w + 1], a), b);
      return mix(layer(i), layer(i + this.plane), z % 1);
    }
    gradient(p, source = this.signal) {
      return [0, 1, 2].map(i => {
        const a = p.slice(), b = p.slice();
        a[i] += this.h * 0.48;
        b[i] -= this.h * 0.48;
        return this.sample(a, source) - this.sample(b, source);
      });
    }
    // Explicit six-neighbor stencil with reflecting boundaries; tick = 0.1 model time.
    diffuse(name, d, decay) {
      const src = this[name], dst = this.next, nx = this.nx, ny = this.ny, plane = this.plane;
      const mask = this.local(src) && this.parenchyma;
      let i = 0;
      for (let z = 0; z < this.nz; z++) {
        for (let y = 0; y < ny; y++) {
          for (let x = 0; x < nx; x++, i++) {
            if (mask && !mask[i]) { dst[i] = 0; continue; }
            const v = src[i];
            const lap = (x && (!mask || mask[i - 1]) ? src[i - 1] : v)
              + (x + 1 < nx && (!mask || mask[i + 1]) ? src[i + 1] : v)
              + (y && (!mask || mask[i - nx]) ? src[i - nx] : v)
              + (y + 1 < ny && (!mask || mask[i + nx]) ? src[i + nx] : v)
              + (z && (!mask || mask[i - plane]) ? src[i - plane] : v)
              + (z + 1 < this.nz && (!mask || mask[i + plane]) ? src[i + plane] : v) - 6 * v;
            dst[i] = Math.max(0, v + 0.1 * (d * lap - decay * v));
          }
        }
      }
      this[name] = dst;
      this.next = src;
    }
    tick(p, live = true) {
      this.diffuse("repair", 0.65 * p.diffusion, p.decay + 0.04);
      this.diffuse("signal", p.diffusion, p.decay);
      if (live) {
        this.diffuse("cxcl10", p.diffusion, p.decay);
        this.diffuse("ccl2", p.diffusion, p.decay);
      }
      for (let i = 0; i < this.volume; i++) {
        const r = this.repair[i];
        const brake = p.brake === "saturating" ? r / (1 + r) : r;
        this.signal[i] /= 1 + 0.1 * p.feedback * brake;
      }
    }
  }

  function makeBlood() {
    const rand = random(3120), cells = [];
    // x/y are offsets relative to the curving centerline.
    function addCell(x, y, z, size, rx, ry, rz) {
      const a = TAU * rand();
      cells.push({ id: cells.length, radial: [x / radius(z), y / radius(z), 0],
        z, size, rotation: [rx, ry, rz], phase: a, spin: rand() - 0.5,
        pos: add(axis(z), [x, y, 0]), color: rand() });
    }
    addCell(-13.5, -1.15, 18.7, 4.4, 0.17, -0.11, 0.56);
    addCell(12.8, -6.6, 18.7, 4.1, 1.08, -0.07, 0.39);
    addCell(12.8, 5.2, 8.6, 3.95, -0.31, -0.8, -0.48);
    addCell(-9.3, -7.3, 4.2, 3.7, 0.85, 0.4, -0.56);
    addCell(-6.8, 9.1, -1.5, 3.5, 1.28, 0.1, 0.4);
    addCell(-6.1, 0.9, -7.2, 3.6, 0.2, -0.57, -0.5);
    addCell(4.6, -10.6, -12.6, 3.45, 0.35, 0.55, 0.5);
    addCell(-0.7, -3.2, -19.5, 3.3, -1.14, -0.27, 0.47);
    addCell(-13.2, 7.4, -19, 3.2, 0.65, 0.75, 0.3);
    for (let i = 0; i < 55; i++) {
      const z = i < 20 ? 43 + 3.25 * i : -24 - 3.55 * (i - 20);
      const a = rand() * TAU, r = radius(z) * (0.21 + 0.56 * Math.sqrt(rand()));
      addCell(Math.cos(a) * r, Math.sin(a) * r, z, 3 + 0.92 * rand(), 3 * rand(), 3 * rand(), 6 * rand());
    }
    return cells;
  }

  const spawn = [0, -3.35, 14.5];
  class World {
    player = { pos: spawn.slice(), vel: [0, 0, 0], type: "neutrophil" };
    agents = [];
    blood = makeBlood();
    rng = random(481516);
    events = [];
    effects = [];
    time = 0;
    clock = 0;
    frames = 0;
    phase = 0;
    inPvs = false;
    surveyed = false;
    wave = 1;
    selectedSite = 0;
    started = false;
    follow = false;
    crossing = 0;
    scanLeft = 0;
    health = 98;
    inflammation = 14;
    mistaken = 0;
    memory = [0.22, 0.09, 0.35];
    systemic = 0;
    matrix = 0.41;
    cooldown = 0;
    recruited = 0;
    arrivals = 0;
    recruitmentClock = 0;
    calls = [];
    callLog = [];
    replies = 0;
    answering = null;
    synapse = null;
    outcome = "";
    history = [];
    constructor(scenario = "barrier", params = {}, entry = "blood") {
      if (typeof scenario === "boolean") scenario = scenario ? "neural" : "barrier";
      this.case = Lumen.cases[scenario];
      this.site = Lumen.sites[this.case.site];
      this.neural = this.site.id === "brain";
      this.field = new Field(this.neural);
      this.entry = entry === "pvs" && !this.neural ? "blood" : entry;
      this.params = { ...defaults, ...params };
      const layout = random([...scenario].reduce((v, ch) => 31 * v + ch.charCodeAt(0), 0));
      const locations = this.neural ? [[49, 1, -49], [54, 19, -76], [76, -12, -41]]
        : [[33, 4, -39], [68, -16, -50], [51, 19, -76]];
      this.foci = locations.map((pos, id) => ({
        pos: this.training ? pos : mad(pos, direction(layout), 4), id, name: this.site.foci[id],
        mr1: this.training && this.site.id === "stroma" && id === 1, burden: 1, help: 0, aid: 0, danger: true, cleared: false
      }));
      this.echo = this.case.pattern === "echo";
      this.decoys = this.patrol || this.bacterial ? [] : this.foci.map(({ pos, id }) =>
        ({ pos: add(pos, [[4, -10, 2], [-9, -2, 5], [7, -7, 1]][id]), id, name: "Harmless remnant", danger: false, cleared: false }));
      this.repairSite = { pos: [40, -8, -64], name: this.site.repair };
      const interfaces = { brain: "Blood-brain barrier", lung: "Alveolar interface", liver: "Sinusoidal endothelium" };
      this.gateTarget = { pos: gate.entry, name: interfaces[this.site.id] || "Endothelial junction" };
      this.cuffTarget = { pos: pvs.sentinel, name: "Border macrophage" };
      this.relayTarget = { pos: pvs.relay.pos, name: "Glia limitans" };
      if (this.entry === "pvs") {
        this.inPvs = true;
        this.player.pos = gate.exit.slice();
        this.player.type = "pvm";
      } else if (this.entry === "tissue") {
        this.phase = 1;
        this.player.pos = this.neural ? pvs.resident.slice() : gate.exit.slice();
        this.player.type = localCast[this.site.id]?.[0] || "neutrophil";
      }
      if (this.patrol) {
        this.player.type = "cd8";
        this.preparePatrol();
        if (this.case.id === "tumor") {
          this.passing = { name: "Circulating tumor cell", pos: wall(2.7, -6, 12), color: "ff94ad", radius: 4, seen: false };
        }
      } else if (this.bacterial) {
        if (this.phase === 1) this.player.type = this.site.id === "lung" ? "macro" : "neutrophil";
        this.prepareUptake();
      }
      this.populate();
      for (let i = 0; i < 58; i++) this.fieldStep(false);
      if (this.phase === 1) this.startCalls();
      this.record();
    }
    get role() { return roles[this.player.type]; }
    get training() { return this.case.kind === "training"; }
    get patrol() { return this.case.kind === "patrol"; }
    get bacterial() { return this.case.kind === "bacterial"; }
    get canEngulf() {
      return this.player.type === "macro" || !this.target.spent && ["neutrophil", "mono"].includes(this.player.type);
    }
    get engaged() { return this.foci.filter(f => f.cleared && f.match).length; }
    get spared() { return this.foci.filter(f => f.spared).length; }
    get backupRisk() {
      return this.patrol && this.phase === 1 && !this.answering && this.close &&
        !this.target.alarmed && (!this.target.read || !this.target.match);
    }
    get dispatch() { return this.answering || this.calls.at(-1); }
    get cleared() { return this.foci.filter(f => f.cleared).length; }
    get inside() { return !this.inPvs && this.phase === 0 && this.crossing < 0.47; }
    get tissue() { return this.site.tissue; }
    get location() {
      if (this.crossing) return "Endothelium";
      if (this.inPvs) return "Perivascular space";
      if (this.inside) {
        if (this.site.id === "lung") return "Pulmonary capillary";
        if (this.site.id === "liver") return "Hepatic sinusoid";
        return this.neural ? "Brain venule" : "Postcapillary venule";
      }
      return this.tissue;
    }
    get objective() {
      if (this.inPvs) return this.surveyed ? 2 : 1;
      return this.neural && this.phase ? this.phase + 2 : this.phase;
    }
    get binding() {
      const channel = this.field[this.answering?.key || "signal"];
      return occupancy(this.field.sample(this.player.pos, channel), this.params);
    }
    get target() {
      if (this.answering) return this.answering;
      if (this.inPvs) return this.surveyed ? this.relayTarget : this.cuffTarget;
      if (this.phase === 0) return this.gateTarget;
      if (this.phase === 1) return this.foci[this.selectedSite];
      if (this.phase === 2) return this.repairSite;
      return null;
    }
    get reach() { return this.inPvs ? 8 : this.phase === 0 ? 6.3 : this.role.reach; }
    get distance() { return this.target ? dist(this.player.pos, this.target.pos) : Infinity; }
    get close() { return !this.crossing && this.distance <= this.reach; }
    get ability() {
      if (this.inPvs) return this.surveyed ? "Hand off" : "Survey";
      if (!this.phase) return "Adhere";
      if (this.phase === 2) return this.player.type === "treg" ? "Resolve" : "Call Treg";
      if (this.answering) return "Answer";
      if (this.patrol && this.phase === 1) {
        if (this.synapse) return "Synapse";
        if (this.role.id !== "cd8") return "Pilot CD8";
        if (!this.target.read) return "Read MHC";
        return this.target.match ? "Engage" : "Spare";
      }
      if (this.bacterial && this.phase === 1) {
        if (this.synapse) return "Engulfing";
        if (!this.target.read) return "Inspect";
        return this.canEngulf ? "Engulf" : "Macrophage";
      }
      if (this.case.pattern === "verify" && !this.scanLeft) return "Identify";
      return this.role.action;
    }
    intensity(f) {
      return this.case.pattern === "pulse" ? 1 + 0.55 * Math.sin(this.time * 2.2 + f.id * TAU / 3) : 1;
    }
    get heading() {
      if (this.inPvs) return pvs.arc(this.player.pos, this.target.pos)(clamp(9 / this.distance));
      return this.target.pos;
    }
    canPilot(id) {
      const r = roles[id];
      if (r?.habitat === "pvs") return this.inPvs;
      return r && r.action && (r.habitat === "both" || (this.phase > 0 &&
        (r.habitat === "neural" ? this.neural : !(id === "macro" && this.neural))));
    }
    switchTo(id) {
      if (!this.canPilot(id) || this.crossing || this.synapse) return false;
      this.answering = null;
      this.player.type = id;
      this.follow = false;
      this.record();
      this.emit("switch", `Piloting ${this.role.name}`);
      return true;
    }
    selectSite(id) {
      if (this.phase !== 1 || this.synapse || !this.foci[id] || this.foci[id].cleared) return;
      this.answering = null;
      this.follow = false;
      this.selectedSite = id;
      this.emit("focus", `Tracking ${this.target.name.toLowerCase()}`);
    }
    nextSite() {
      if (this.answering) { this.selectSite(this.selectedSite); return; }
      if (this.phase !== 1 || this.cleared > 1) return;
      const i = (this.selectedSite + 1) % this.foci.length;
      this.selectSite(this.foci[i].cleared ? (i + 1) % this.foci.length : i);
    }
    repeatEncounter() {
      if (this.phase !== 3) return;
      // Two addresses recur. One moves to a new neighborhood where old memory is less useful.
      const moved = (this.wave - 1) % 3;
      const alternatives = [[30, -17, -36], [81, 13, -48], [67, -6, -83]];
      for (const f of this.foci) {
        if (this.patrol) f.pos = f.rest;
        const novel = f.id === moved;
        if (novel) {
          f.home ??= f.pos;
          f.pos = f.pos === f.home ? alternatives[f.id] : f.home;
          if (this.decoys.length) this.decoys[f.id].pos = add(f.pos, [0, 9, 2]);
          this.memory[f.id] *= 0.1;
        }
        if (this.decoys.length) this.decoys[f.id].cleared = false;
        f.cleared = false;
        f.aid = 0;
        f.burden = 1 - 0.5 * this.memory[f.id] + (novel ? 0.35 * this.params.retention : 0);
      }
      this.outcome = "";
      this.wave++;
      this.phase = 1;
      this.echo = this.case.pattern === "echo";
      if (this.patrol) this.preparePatrol();
      else if (this.bacterial) this.prepareUptake();
      else this.foci.forEach(f => { f.name = this.site.foci[f.id]; });
      this.scanLeft = this.cooldown = 0;
      this.selectSite(moved);
      this.startCalls();
      this.emit("info", `Wave ${this.wave}  /  ${this.patrol ? "Recheck the three cells" : "One focus has moved, two recur"}`);
    }
    preparePatrol() {
      for (const a of this.agents) a.remnant = null;
      for (const f of this.foci) {
        f.match = f.danger = f.id !== this.wave % 3;
        f.name = `Host cell ${f.id + 1}`;
        f.read = f.spared = f.alarmed = false;
        f.rest = f.pos;
      }
    }
    prepareUptake() {
      for (const f of this.foci) {
        f.read = false;
        f.name = `${this.site.name} focus ${f.id + 1}`;
        f.spent = this.case.pattern === "wound" && f.id === 2;
      }
    }
    engulf() {
      const cell = this.target;
      if (!cell.read) { this.scan(); return; }
      if (!this.canEngulf) { this.switchTo("macro"); return; }
      this.synapse = { cell, progress: 0 };
      this.emit("contact", cell.spent ? "Macrophage wrapping the dying neutrophil" : "CR3 at the iC3b coating  /  Hold contact");
    }
    encounter() {
      if (this.player.type !== "cd8") { this.switchTo("cd8"); return; }
      const cell = this.target;
      if (!cell.read) { this.scan(); return; }
      if (!cell.match) { this.resolveContact(cell); return; }
      this.synapse = { cell, progress: 0 };
      this.emit("contact", "CD8 synapse  /  Stay in contact to deliver granules");
    }
    resolveContact(cell) {
      this.synapse = null;
      if (this.bacterial) {
        const cost = cell.spent ? -8 : this.role.cost * (1 - 0.4 * cell.help) * cell.burden;
        this.inflammation = clamp(this.inflammation + cost, 0, 100);
        if (cell.spent) this.field.emit(cell.pos, 6, this.field.repair);
        this.burst(cell.pos, cell.spent ? "aaffcd" : "ffcb81", 6);
        const note = `${this.role.name} engulfed ${cell.spent ? "an apoptotic neutrophil" : "an iC3b-tagged particle"}`;
        this.logCall(note);
        this.completeSite(cell);
        this.record();
        this.emit("clear", note);
        return;
      }
      cell.spared = !cell.match;
      if (cell.match) {
        this.inflammation = clamp(this.inflammation + this.role.cost * (1 - 0.4 * cell.help), 0, 100);
        this.memory = this.memory.map((m, j) => j === cell.id ? clamp(m + 0.51) : m * this.params.retention);
        this.burst(cell.pos, "ffe2af", 5);
        // CD8 contact triggers cell death; a free, local phagocyte handles the debris.
        const cleaner = this.agents.filter(a => (a.type === "macro" || a.type === "mono") &&
          !a.blood && !a.pvs && !a.cue && !a.remnant && !this.calls.some(c => c.sender === a))
          .sort((a, b) => dist(a.pos, cell.pos) - dist(b.pos, cell.pos))[0];
        if (cleaner) {
          cleaner.remnant = { pos: cell.pos, name: "Apoptotic remnant", radius: 1.4, color: "d4c6ff" };
          this.logCall(`${roles[cleaner.type].name} approaching the remnant`, cleaner);
        }
      } else {
        this.field.emit(cell.pos, 2, this.field.repair);
        this.burst(cell.pos, "80dfff", 4);
        this.logCall("CD8 T cell spared stressed self (no match)");
      }
      this.completeSite(cell);
      this.record();
      this.emit("clear", cell.spared ? "No match  /  Healthy neighbor spared" : `${cell.name}  /  Apoptosis triggered`);
    }
    completeSite(f) {
      f.cleared = true;
      if (this.cleared === this.foci.length) {
        this.phase = 2;
        this.calls = [];
      } else this.selectedSite = this.foci.find(s => !s.cleared).id;
    }
    populate() {
      const locals = localCast[this.site.id];
      const types = this.neural ? locals : [
        ...(locals || ["macro", "gamma", "mait", "ilc1", "ilc2", "ilc3"]),
        "treg", "trm", "dc1", "dc2", locals ? "macro" : "eos", "fibro", "cd8", "helper", "neutrophil", "mono",
        "bcell", "nk", "mast", "pdc"
      ];
      for (let i = 0; i < (this.neural ? 23 : 32); i++) {
        const type = types[i % types.length];
        const site = type === "mait" ? 1 : i % 3;
        const p = mad(this.foci[site].pos, direction(this.rng), (this.neural ? 14 : 9) + 16 * this.rng());
        this.spawn(type, constrain(p, false, 6, this.neural), site);
      }
      // Stage one nearby conversation in the opening sightline, using the local cast.
      const center = this.foci[0].pos, origin = this.neural ? pvs.resident : gate.exit;
      const right = V.basis(...V.angles(sub(center, origin))).right;
      for (const [type, x, y] of [[this.neural ? "micro" : "macro", -9, 1], ["cd8", 2, 12], ["mono", -12, -12]]) {
        const a = this.agents.find(c => c.type === type);
        a.site = 0;
        a.pos = a.anchor = constrain(add(mad(center, right, x), [0, y, 0]), false, 5, this.neural);
      }
      this.spawn(this.neural ? "micro" : "fibro", this.repairSite.pos, 2, true);
      for (let i = 0; i < 24; i++) {
        this.spawn("endo", vessel.wall(i * 2.4, -74 + 5.65 * i, -0.25), 0, true);
      }
      this.spawn("mono", [-16, 3.8, -11], 0, false, true);
      this.spawn("cd8", [8, -8, -3], 0, false, true);
      if (this.neural) {
        this.border = this.spawn("pvm", pvs.sentinel.slice(), 0, true);
        this.border.radius = 3.6;
        this.border.pvs = true;
        for (let i = 0; i < 10; i++) {
          const pos = vessel.wall(-0.5 + i * 2.4, -84 + 13 * i, -6 - (i % 3) * 3);
          this.spawn("pvm", pos, 0).pvs = true;
        }
      }
    }
    spawn(type, pos, site, fixed = false, blood = false) {
      const a = { id: this.agents.length, type, pos, anchor: pos.slice(), vel: [0, 0, 0], site,
        fixed: fixed || type === "fibro" || type === "mast", blood, state: 0, active: 0, phase: TAU * this.rng(),
        radius: 1.65 + this.rng() * 1.12, drift: direction(this.rng) };
      this.agents.push(a);
      return a;
    }
    emit(type, text) { this.events.push({ type, text }); }
    burst(pos, color, radius = 13, action = null) {
      this.effects.push({ pos: pos.slice(), age: 0, color, radius, seed: this.frames, action });
    }
    bystander(pos) {
      this.health = Math.max(0, this.health - 9);
      this.inflammation = clamp(this.inflammation + 16, 0, 100);
      this.mistaken++;
      this.burst(pos, "ff8972");
    }
    logCall(text, cell) {
      // Use the same cell numbers as the God-mode tracking list.
      const tag = cell?.id == null ? "" : `${String(cell.id + 1).padStart(2, "0")} / `;
      this.callLog.unshift({ time: this.time.toFixed(1), text: tag + text });
      if (this.callLog.length > 24) this.callLog.pop();
    }
    startCalls() {
      this.started = true;
      this.sendCall(this.bacterial ? "ccl2" : "cxcl10", true);
      this.nextCall = this.time + 10;
      this.nextCue = this.bacterial ? "cxcl10" : "ccl2";
    }
    callSource(key, automatic = false) {
      const cue = chemokines[key];
      if (!cue || this.phase !== 1 || this.outcome) return null;
      if (!automatic && cue.sources.includes(this.player.type)) return this.player;
      const pos = automatic ? this.foci[this.selectedSite].pos : this.player.pos;
      return this.agents.filter(a => !a.blood && !a.pvs && !a.fixed && !a.remnant && cue.sources.includes(a.type))
        .sort((a, b) => dist(a.pos, pos) - dist(b.pos, pos))[0];
    }
    sendCall(key, automatic = false) {
      const sender = this.callSource(key, automatic);
      if (!sender || this.synapse || this.answering) return false;
      const old = this.calls.find(c => c.key === key);
      if (old && (automatic || this.time - old.start < 3 && !old.automatic)) return false;
      const cue = chemokines[key], own = sender === this.player;
      const sourceName = own ? "You" : sender.type === "dc1" ? "cDC1" : roles[sender.type].name;
      const call = { key, cue, automatic, sourceName, name: `${sourceName} / ${cue.name}`,
        sender: own ? null : sender, pos: sender.pos.slice(), site: this.selectedSite, start: this.time,
        pressure: 0, boostUntil: 0, replies: new Set(), sensed: new Set() };
      // One labeled release per channel. Never attribute the old plume to a new sender.
      this.calls = this.calls.filter(c => c !== old);
      this.calls.push(call);
      this.field[key].fill(0);
      this.field.emit(call.pos, 6, this.field[key]);
      if (!own) sender.vel = [0, 0, 0];
      this.logCall(`${sourceName} sent ${cue.name} to attract ${cue.target === "mono" ? "monocytes" : "CD8 T cells"}`, sender);
      if (!automatic) {
        this.inflammation = clamp(this.inflammation + 2, 0, 100);
        // A voluntary alarm can cost tissue even when the T cell withholds its granules.
        if (this.backupRisk && !this.target.match) {
          this.target.alarmed = true;
          this.bystander(this.target.pos);
          this.logCall(`${cue.name}: unnecessary backup caused bystander injury`);
          this.emit("warn", `${cue.name}  /  Bystander injury from unnecessary backup`);
        } else this.emit("signal", `${sourceName} released ${cue.name}  /  ${cue.receptor}+ responders`);
        this.record();
      }
      return true;
    }
    answerCall(key) {
      const call = this.calls.find(c => c.key === key);
      if (!call?.sender || call.replies.has("pilot") || !this.switchTo(call.cue.target)) return false;
      this.answering = call;
      this.follow = !this.close;
      this.emit("focus", `Answering ${call.cue.name}  /  Reach the sender`);
      return true;
    }
    acknowledge(call, cell) {
      const id = cell.id ?? "pilot";
      if (call.replies.has(id)) return;
      call.replies.add(id);
      this.replies++;
      const f = this.foci[call.site];
      const actor = cell === this.player ? "You" : `${roles[cell.type].name}${cell === call.recruit ? " recruit" : ""}`;
      if (!f.cleared) f.aid = clamp(f.aid + 0.53);
      if (cell.type === "cd8") {
        // A primed effector's IFN-gamma reply briefly reinforces the myeloid source.
        call.boostUntil = this.time + 3;
        this.logCall(`${actor} answered ${call.cue.name} with IFN-\u03b3`, cell);
      } else {
        this.field.emit(cell.pos, 4, this.field.repair);
        this.logCall(`${actor} answered ${call.cue.name} with a repair cue`, cell);
      }
      this.burst(cell.pos, call.cue.color, 5);
    }
    callStep() {
      if (this.phase !== 1) return;
      this.calls = this.calls.filter(c => c === this.answering || this.time - c.start < 18);
      if (this.time >= this.nextCall && !this.answering && !this.synapse) {
        this.sendCall(this.nextCue, true);
        this.nextCue = this.nextCue === "cxcl10" ? "ccl2" : "cxcl10";
        this.nextCall = this.time + 10;
      }
      for (const call of this.calls) {
        const layer = this.field[call.key];
        // An ally stays at the source; a moving pilot leaves a brief pulse behind.
        if (this.time - call.start < (call.sender ? 12 : 2) || call === this.answering || this.time < call.boostUntil) {
          this.field.emit(call.pos, this.time < call.boostUntil ? 2.6 : 1.35, layer);
          this.field.emit(call.pos, 0.12);
        }
        // A systemic relay recruits in blood, never by spawning inside tissue.
        call.pressure += 0.1 * this.params.recruitment * occupancy(this.field.sample(call.pos, layer), this.params);
        if (call.pressure >= 0.6 && !call.recruit && this.recruited < 12) {
          const pos = toward(axis(gate.z + (call.key === "cxcl10" ? 11 : 17)), gate.entry, 0.48);
          call.recruit = this.recruit(call.cue.target, pos, call.site);
          call.recruit.cue = call.cue;
          this.logCall(`${call.cue.name}: ${roles[call.cue.target].name} recruited in blood`, call.recruit);
        }
      }
    }
    recruit(type, pos, site) {
      const a = this.spawn(type, pos, site, false, true);
      a.recruiting = true;
      this.recruited++;
      return a;
    }
    respond(a, velocity) {
      if (a.remnant) {
        const delta = sub(a.remnant.pos, a.pos);
        if (len(delta) > a.radius + a.remnant.radius) return mul(unit(delta), 4.5);
        this.field.emit(a.pos, 3, this.field.repair);
        this.burst(a.pos, "8bffbe", 5);
        this.logCall(`${roles[a.type].name} cleared the remnant`, a);
        a.remnant = null;
      }
      if (a.blood || a.pvs || !this.calls.length) return velocity;
      if (this.calls.some(c => c.sender === a)) return [0, 0, 0];
      const call = this.calls.find(c => c.cue.target === a.type);
      if (!call || !this.params.taxis) return velocity;
      const layer = this.field[call.key], level = this.field.sample(a.pos, layer);
      if (level < 0.012) return velocity;
      const grad = this.field.gradient(a.pos, layer);
      call.sensed.add(a.id);
      call.listener ??= a;
      if (dist(a.pos, call.pos) < 8.2) {
        this.acknowledge(call, a);
        a.site = call.site;
        return mul(velocity, 0.09);
      }
      const strength = this.params.taxis * (2.8 + 2.1 * occupancy(level, this.params));
      return mad(mul(velocity, 0.12), grad, strength / (len(grad) + 0.004));
    }
    scan() {
      const contact = this.phase === 1 && !this.answering && this.close && (this.bacterial || this.patrol && this.role.id === "cd8");
      if (this.crossing || this.synapse || this.cooldown > 0 && (!contact || this.target.read)) return;
      this.started = true;
      this.scanLeft = 10;
      this.cooldown = 2.5;
      this.scanOrigin = this.player.pos.slice();
      if (this.passing && this.inside && dist(this.player.pos, this.passing.pos) < 50) {
        this.passing.seen = true;
        this.emit("scan", "Circulating tumor cell  /  Sighting only, not evidence of metastasis");
        return;
      }
      if (this.answering) {
        this.emit("scan", `${this.answering.cue.receptor}+  /  Follow ${this.answering.cue.name} to its sender`);
        return;
      }
      if (this.bacterial && this.phase === 1) {
        if (!contact) { this.emit("scan", "Move closer to identify the material"); return; }
        const f = this.target;
        f.read = true;
        f.name = f.spent ? "Dying neutrophil" : "Tagged bacteria";
        this.emit("scan", f.spent ? "Apoptotic cell  /  A macrophage can clear it" : "Green tags  /  The complement fragment iC3b");
        return;
      }
      if (this.patrol && this.phase === 1) {
        if (!contact) {
          this.emit("scan", this.role.id === "cd8" ? "Closer contact needed to read peptide-MHC I" : "Switch to CD8 to check recognition");
          return;
        }
        const f = this.target;
        f.read = true;
        f.name = !f.match ? "Stressed self" : this.case.id === "tumor" ? "Stray tumor cell" : "Infected host cell";
        this.emit("scan", f.match ? `${f.name}  /  Peptide-MHC I match` : "No matching peptide  /  Spare this healthy cell");
        return;
      }
      this.emit("scan", this.inPvs ? "PVS  /  Vessel wall inside, astrocyte endfeet outside" :
        this.phase ? "Scan active  /  Amber: stress   \u00b7   Blue: self" : "Junction located  /  Follow the teal signal");
    }
    steer() {
      if (this.crossing || !this.target) return;
      if (this.close) { this.activate(); return; }
      this.started = true;
      this.follow = !this.follow;
      this.emit("follow", this.follow ? "Following signal  /  Move to take control" : "Manual control");
    }
    activate() {
      if (this.crossing || this.outcome || this.synapse) return;
      if (!this.target) { this.scan(); return; }
      const p = this.player, id = p.type, role = this.role, cfg = this.params;
      this.started = true;
      if (this.phase === 1 && !this.answering && !this.close) {
        const self = this.decoys.find(d => !d.cleared && dist(d.pos, p.pos) < 6);
        if (self) {
          if (this.scanLeft || id === "treg") { this.emit("info", "Self recognized  /  Response withheld"); return; }
          self.cleared = true;
          this.bystander(self.pos);
          this.emit("warn", "Harmless material  /  Scan before responding");
          return;
        }
      }
      if (!this.close) {
        this.emit("info", "Out of reach  /  Follow the signal to move closer");
        return;
      }
      p.vel = [0, 0, 0];
      this.follow = false;
      if (this.answering) {
        this.acknowledge(this.answering, p);
        this.answering = null;
        this.emit("focus", `${id === "cd8" ? "IFN-\u03b3" : "Repair cue"} sent  /  Returning to ${this.target.name.toLowerCase()}`);
        return;
      }
      if (this.inPvs) {
        if (!this.surveyed) {
          this.surveyed = true;
          this.field.emit(pvs.sentinel, 5, this.field.repair);
          this.burst(pvs.sentinel, "ffb67d");
          this.emit("focus", "Border surveyed  /  Follow the sleeve to the glia limitans");
        } else {
          // Transfer control, not the circulating cell, across the glial boundary.
          this.inPvs = false;
          this.phase = 1;
          p.pos = pvs.resident.slice();
          p.type = "micro";
          this.scanLeft = this.cooldown = 0;
          this.startCalls();
          this.emit("switch", "Microglia");
          this.emit("handoff", "Now piloting a resident microglial cell");
        }
        this.record();
        return;
      }
      if (this.phase === 0) {
        this.crossing = 0.0001;
        this.contact = p.pos.slice();
        this.emit("adhere", "Adhesion  /  Crossing between endothelial cells");
        this.burst(gate.pos, "9cfff2");
        return;
      }
      if (this.phase === 2) {
        this.field.emit(this.repairSite.pos, 13, this.field.repair);
        this.inflammation *= id === "treg" ? 0.13 : 0.28;
        this.health = Math.min(100, this.health + (id === "treg" ? 8 : 4));
        this.phase = 3;
        this.outcome = "resolved";
        this.burst(this.repairSite.pos, "b2ffa8", 24);
        this.record();
        this.emit("finish", "Resolution signal released");
        return;
      }
      if (this.patrol) { this.encounter(); return; }
      if (this.bacterial) { this.engulf(); return; }
      if (this.case.pattern === "verify" && !this.scanLeft) { this.scan(); return; }
      const f = this.target, specific = this.scanLeft > 0 || id === "treg" || id === "macro" || id === "micro";
      if (this.echo) {
        this.echo = false;
        this.burst(f.pos, "ffae59");
        f.pos = constrain(add(f.pos, [13, 0, 12]), false, 6, this.neural);
        f.name = "Echo signal";
        this.emit("focus", "An alarm echoed nearby  /  Follow it once more");
        return;
      }
      const matched = id === "mait" && f.mr1;
      const relay = ["cd8", "mait", "treg", "gamma", "dc1", "dc2", "trm", "helper", "bcell", "nk"].includes(id);
      if (relay) {
        const partner = id === "dc1" ? "cd8" : id === "dc2" || id === "bcell" ? "helper" : this.neural ? "micro" : "macro";
        const a = this.agents.filter(c => !c.blood && !c.pvs && c.type === partner)
          .sort((a, b) => dist(a.pos, f.pos) - dist(b.pos, f.pos))[0];
        if (a) {
          a.active = 4;
          a.destination = f.pos;
          this.logCall(`${role.name} directed ${roles[a.type].name} to the focus`, a);
        }
      }
      const flare = this.scanLeft || role.cost < 0 ? 1 : this.intensity(f);
      const cost = role.cost * (1 - 0.4 * f.help) * (matched ? 0.4 : 1) * f.burden * flare;
      if (!specific && !matched) {
        this.mistaken++;
        this.health = Math.max(0, this.health - (3.1 + 3 * cfg.recruitment));
        this.field.emit(f.pos, 4);
      }
      this.inflammation = clamp(this.inflammation + cost + (specific || matched ? 0 : 9), 0, 100);
      if (id === "macro" || id === "micro" || id === "mono") this.health = Math.min(100, this.health + 2);
      if (role.cost < 12) this.field.emit(f.pos, 6, this.field.repair);
      this.memory = this.memory.map((m, j) => j === f.id ? clamp(m + 0.51) : m * cfg.retention);
      this.burst(f.pos, specific ? role.color : "ffc066", 15, relay ? "relay" : id === "eos" ? "granules" : "engulf");
      this.completeSite(f);
      this.emit("clear", `${role.action}  /  ${relay ? "Relay sent" : "Fragment cleared"}${
        specific || matched ? "" : "  \u00b7  Bystander stress"}`);
    }
    move(dt, command) {
      const p = this.player;
      if (this.crossing) {
        const adhesion = occupancy(this.field.sample(gate.pos), this.params);
        this.crossing += dt * (0.28 + 0.16 * adhesion);
        const t = clamp(this.crossing);
        if (t < 0.32) p.pos = toward(this.contact, gate.entry, smooth(0, 0.32, t));
        else p.pos = toward(gate.entry, gate.exit, smooth(0.32, 1, t));
        if (t === 1) {
          this.inPvs = this.neural;
          this.phase = this.inPvs ? 0 : 1;
          this.crossing = 0;
          this.scanLeft = 0;
          this.cooldown = 0;
          if (!this.inPvs) this.startCalls();
          this.emit("enter", this.inPvs ? "Perivascular space  /  Survey the border macrophage" :
            this.bacterial ? `${this.tissue}  /  Approach and scan each focus` :
            this.patrol ? "CD8 patrol  /  Check the three host cells" : `${this.tissue}  /  Scan to distinguish stress from self`);
        }
        return;
      }
      const manual = len(command) > 0.01;
      // Both types of receptor contact need sustained proximity, but only a
      // matching CD8 contact delivers granules. Phagocytes draw material in.
      if (this.synapse) {
        if (!manual) {
          const { cell } = this.synapse;
          const contact = mad(cell.pos, unit(sub(p.pos, cell.pos)), this.bacterial ? 5.8 : 7.1);
          p.pos = constrain(toward(p.pos, contact, 1 - Math.exp(-11 * dt)), false, 3.4, this.neural);
          this.synapse.progress += dt / 1.45;
          if (this.synapse.progress >= 1) this.resolveContact(cell);
          return;
        }
        this.synapse = null;
        this.emit("warn", this.bacterial ? "Contact broken  /  Uptake stopped" : "Contact broken  /  No granules delivered");
      }
      if (manual) this.follow = false;
      const speed = this.role.speed;
      let velocity = mul(command, speed / Math.max(1, len(command)));
      if (this.follow && this.target && !this.close) {
        let goal = this.heading;
        if (this.inside && Math.abs(p.pos[2] - goal[2]) > 14) {
          goal = axis(p.pos[2] + Math.sign(goal[2] - p.pos[2]) * 12);
        }
        velocity = mul(unit(sub(goal, p.pos)), Math.min(speed, 3 * (this.distance - this.reach + 2)));
      }
      if (this.inside && manual) {
        const u = 1 - clamp(dist(p.pos, axis(p.pos[2])) / radius(p.pos[2])) ** 2;
        velocity[2] -= this.params.flow * 1.85 * u;
      }
      p.vel = toward(p.vel, velocity, 1 - Math.exp(-10 * dt));
      const next = mad(p.pos, p.vel, dt);
      p.pos = this.inPvs ? pvs.sleeve(next, 3.4) : constrain(next, this.inside, 3.4, this.neural);
      // Announce arrival on the same tick that enables the action, never over its result.
      if (this.follow && this.close) {
        this.follow = false;
        this.emit("arrive", "In range  /  Use your cell action");
      }
      if (manual && this.phase === 1 && !this.answering && !this.close) {
        const near = this.foci.find(f => !f.cleared && dist(f.pos, p.pos) <= this.reach);
        if (near) this.selectedSite = near.id;
      }
    }
    circulate(dt) {
      if (this.passing && this.started) {
        let z = this.passing.pos[2] - dt * this.params.flow * 6.2;
        if (z < -110) z += 170;
        this.passing.pos = wall(2.7, z, 12);
      }
      for (const cell of this.blood) {
        const radial = len(cell.radial);
        const flow = this.params.flow * (1 - radial ** 2);
        if (this.started) {
          cell.z -= dt * 7.4 * flow;
          if (cell.z < -149) cell.z += 256;
        }
        const z = cell.z + 0.65 * Math.sin(this.clock * 0.64 + cell.phase) * flow;
        const offset = mad(axis(z), cell.radial, radius(z) + 0.43 * Math.sin(this.clock + cell.phase));
        // Blood cells displace around the player's volume rather than clipping through it.
        const gap = sub(offset, this.player.pos), d = len(gap);
        cell.pos = d < 3.1 + cell.size ? mad(this.player.pos, unit(gap), cell.size + 3.1) : offset;
        const tumble = this.started ? 1 : 0.28 * Math.cos(this.clock * 0.46 + cell.phase);
        for (let k = 0; k < 3; k++) cell.rotation[k] += tumble * dt * flow * (0.14 + 0.19 * k) * cell.spin;
      }
    }
    fieldStep(active) {
      const f = this.field, cfg = this.params;
      const jitter = () => 1 + cfg.noise * (2 * this.rng() - 1);
      if (active) this.callStep();
      f.emit(gate.pos, 1.1 * (this.inside ? 1 : 0.12));
      if (this.neural) {
        f.emit(pvs.sentinel, this.surveyed ? 0.08 : 0.72);
        f.emit(pvs.relay.pos, this.surveyed ? 0.56 : 0.14, f.repair);
      }
      for (let k = 0; k < 5 && this.inside; k++) {
        f.emit(toward(gate.entry, spawn, 0.2 * k), 0.38 * (1 - k * 0.17));
      }
      for (const site of this.foci) {
        if (!site.cleared) f.emit(site.pos, 1.35 * site.burden * jitter() * this.intensity(site));
        else f.emit(site.pos, 0.16 * this.matrix, f.repair);
        if (active) site.aid *= 0.988;
        site.help = site.aid;
      }
      f.emit(this.repairSite.pos, 0.28, f.repair);
      let repair = 0, activation = 0;
      for (const a of this.agents) {
        const site = this.foci[a.site], signal = f.sample(a.pos), occupied = occupancy(signal, cfg);
        const proximity = 1 - smooth(5, 20, dist(a.pos, site.pos));
        const cue = site.cleared || a.blood || a.pvs ? 0 : proximity;
        let strength = occupied;
        let up = 0, down = 0, help = 0;
        switch (a.type) {
          case "endo": strength = Math.max(occupied, this.systemic * cfg.recruitment); up = 0.1; break;
          case "gamma": strength = Math.max(occupied, cue); help = 0.13; up = 0.2; break;
          case "mait": strength = site.mr1 ? cue : 0; up = 0.12; help = 0.29; break;
          case "ilc1": up = 0.29; help = 0.08; break;
          case "ilc2": strength += 1 - this.health / 100; down = 0.21; break;
          case "ilc3": strength = 0.22 + occupied; down = 0.25; break;
          case "treg": down = 0.66; strength += this.inflammation / 180; break;
          case "trm": strength = cue * this.memory[site.id]; up = 0.14; help = 0.3; break;
          case "dc1": case "dc2":
            up = 0.13; help = 0.15;
            if (active && a.type === "dc2" && a.state > 0.25) {
              const recipient = this.agents.find(b => !b.blood && !b.pvs && b.type === "helper");
              if (recipient) { recipient.destination = site.pos; recipient.active = 2; }
            }
            break;
          case "eos": up = cue * 0.32; down = (1 - cue) * 0.19; help = 0.12; break;
          case "mast": strength = cue; up = 0.24; break;
          case "nk": case "pdc": strength = cue; up = 0.15; help = 0.13; break;
          case "bcell": strength = a.active > 0 ? 1 : cue; help = 0.09; break;
          case "fibro": strength = 0.22 + 0.48 * occupied; down = this.matrix * 0.36; break;
          case "pvm": down = 0.16; break;
          case "micro": case "macro": case "mono": down = 0.16; help = 0.25; break;
          case "helper": down = 0.11; help = 0.11; break;
          default: up = 0.16; help = 0.2;
        }
        a.state = mix(a.state, clamp((a.active > 0 ? 1 : strength) * jitter()), a.type === "gamma" ? 0.7 : 0.18);
        const amount = a.state * 0.6;
        if (up) f.emit(a.pos, up * amount);
        if (down) f.emit(a.pos, down * amount, f.repair);
        site.help = clamp(site.help + help * a.state * cue);
        repair += a.state * down;
        activation += a.state * up;
        if (!a.fixed && active) {
          const drift = unit(mad(a.drift, direction(this.rng), 0.34 * cfg.noise));
          a.drift = drift;
          const grad = f.gradient(a.pos);
          const taxis = mul(grad, cfg.taxis * 2 / (len(grad) + 0.07));
          const anchor = mul(sub(a.anchor, a.pos), a.type === "trm" ? 0.56 : 0.095 * (1 + this.matrix));
          const systemic = mul(unit(sub(a.pvs ? pvs.sentinel : site.pos, a.pos)), cfg.recruitment * this.systemic);
          let v = add(add(taxis, anchor), add(systemic, mul(drift, 0.74)));
          if (a.active > 0) v = mul(unit(sub(a.destination, a.pos)), 2.4);
          v = this.respond(a, v);
          if (a.blood) v = add(v, [0, 0, -0.42 * cfg.flow]);
          if (a.recruiting) v = mul(unit(sub(gate.entry, a.pos)), 2.8);
          a.vel = toward(a.vel, mul(v, roles[a.type].speed * 0.095), 0.19);
        }
      }
      f.tick(cfg, active);
      if (!active) return;
      for (const s of this.foci) {
        if (s.cleared) continue;
        s.burden = Math.max(0.3, s.burden - 0.003 * s.help);
        this.memory[s.id] = clamp(this.memory[s.id] + 0.0006 * (s.help - (1 - cfg.retention) * this.memory[s.id]));
      }
      this.systemic = mix(this.systemic, clamp(activation * 0.27 + this.inflammation / 155), 0.04);
      this.matrix = clamp(this.matrix + 0.0009 * (repair - activation * 0.22));
      const load = this.foci.reduce((s, a) => s + (a.cleared ? 0 : a.burden), 0);
      this.inflammation = clamp(this.inflammation + 0.1 * (0.2 * load + 0.53 * activation
        - cfg.feedback * repair * 0.55 - this.inflammation * (this.phase >= 2 ? 0.085 : 0.031)), 0, 100);
      const damage = Math.max(0, this.inflammation - 32) * 0.017 + load * 0.021;
      this.health = clamp(this.health + 0.1 * (cfg.feedback * repair * 0.083 - damage), 0, 100);
      this.recruitmentClock += 0.1 * cfg.recruitment * (0.15 + this.systemic);
      if (this.recruitmentClock > 3 && this.recruited < 6 && this.phase < 2) {
        this.recruitmentClock = 0;
        this.recruit(this.recruited % 2 ? "mono" : "neutrophil", spawn.slice(), this.recruited % 3);
      }
      if (this.health <= 0 && this.phase < 3) {
        this.outcome = "injury";
        this.emit("finish", "Tissue integrity lost");
      }
    }
    step(dt, command = [0, 0, 0]) {
      this.clock += dt;
      if (len(command)) this.started = true;
      this.circulate(dt);
      this.effects = this.effects.filter(e => (e.age += dt) < 1.55);
      if (!this.started || this.outcome) return;
      this.time += dt;
      this.frames++;
      this.scanLeft = Math.max(0, this.scanLeft - dt);
      this.cooldown = Math.max(0, this.cooldown - dt);
      if (this.patrol && this.phase === 1) {
        for (const f of this.foci) {
          if (f.cleared || f.read || dist(f.pos, this.player.pos) < 12) continue;
          const u = this.time * 0.41 + 2.3 * f.id;
          f.pos = add(f.rest, [2.3 * Math.sin(u), 1.6 * Math.sin(1.23 * u), 1.7 * Math.cos(u)]);
        }
      }
      this.move(dt, command);
      for (const a of this.agents) {
        if (a.fixed) continue;
        a.active = Math.max(0, a.active - dt);
        if (a.transit) {
          a.transit += dt * 0.3;
          a.pos = toward(gate.entry, gate.exit, smooth(0, 1, a.transit));
          if (a.transit >= 1) {
            a.transit = 0;
            a.blood = false;
            a.pvs = this.neural;
            a.anchor = a.pvs ? pvs.sentinel : this.foci[a.site].pos;
            this.arrivals++;
            if (a.cue) this.logCall(`${a.cue.name}: ${roles[a.type].name} entered ${a.pvs ? "the PVS" : "tissue"}`, a);
          }
        } else if (a.recruiting && dist(a.pos, gate.entry) < 2.4) {
          a.transit = 0.01;
          a.recruiting = false;
          if (a.cue) this.logCall(`${a.cue.name}: ${roles[a.type].name} adhered at the endothelium`, a);
        } else {
          const next = mad(a.pos, a.vel, dt);
          a.pos = a.pvs ? pvs.sleeve(next, a.radius + 0.8) : constrain(next, a.blood, a.radius + 0.8, this.neural);
        }
      }
      if (this.frames % 3 === 0) this.fieldStep(true);
      if (this.frames % 30 === 0) this.record();
    }
    record() {
      this.history.push([+this.time.toFixed(3), this.player.type, this.phase, ...this.player.pos,
        this.binding, this.health, this.inflammation, this.cleared, this.recruited, this.matrix, this.wave,
        this.tissue, this.field.sample(this.player.pos), this.field.sample(this.player.pos, this.field.repair),
        ...this.memory, ...Object.keys(defaults).map(key => this.params[key]), this.case.id, this.case.pattern,
        this.location, this.objective, this.entry, this.field.sample(this.player.pos, this.field.cxcl10),
        this.field.sample(this.player.pos, this.field.ccl2), this.replies, this.arrivals, this.engaged, this.spared,
        this.mistaken, this.answering?.key || "signal"]);
      if (this.history.length > 3601) this.history.splice(1, 1);
    }
  }
  Object.assign(Lumen, { roles, defaults, Field, World, occupancy, chemokines });
})();
