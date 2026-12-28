"use strict";

Lumen.circulation = (() => {
  const { V, TAU, clamp, mix, smooth, random } = Lumen;
  const { add, sub, mul, mad, len, unit, toward } = V;
  const vessels = {}, beds = {};
  // Representative adult paths, unfolded into local flight coordinates. Only the
  // topology is anatomical; radii, distances, pulse and speed are game scales.
  const kinds = {
    artery:    ["Systemic artery", 1, 0, "ab3743", 34],
    vein:      ["Systemic vein", 0, 1, "753451", 29],
    portal:    ["Portal vein", 0, 1, "833851", 23],
    capillary: ["Capillary bed", 1, 2, "b6545b", 13],
    sinusoid:  ["Mixed inflow", 0.5, 2, "aa5a60", 15],
    right:     ["Right heart", 0, 3, "8f3849", 35],
    left:      ["Left heart", 1, 3, "b84541", 35],
    pulmonary: ["Pulmonary artery", 0, 0, "89354b", 31],
    alveolar:  ["Gas exchange", 0, 2, "b45664", 13],
    pulmonaryVein: ["Pulmonary vein", 1, 1, "aa4654", 29]
  };
  const rng = random(75381);
  function tube(id, name, type, r, span, x, y, to, options = {}) {
    const [kind, oxygen, material, color, speed] = kinds[type];
    vessels[id] = {
      id, name, type, r, span, x, y, kind, oxygen, material, color,
      speed: speed * (r < 13 && material < 2 ? 0.73 : 1),
      next: to.split(" "), prev: [], bend: [(rng() - 0.5) * span * 0.37, (rng() - 0.5) * span * 0.42],
      angle: rng() * 0.86 - 0.43, ...options
    };
  }
  // A bed with no site is a waypoint: it carries a `stop` id instead and has no local scene.
  function bed(id, site, territory, x, y, drain, stop) {
    tube(id + "In", territory + " arteriole", "artery", 10, 46, x - 3, y - 4, id + "Cap");
    tube(id + "Cap", territory + " capillaries", "capillary", 5.7, 43, x, y, id);
    tube(id, territory + " venule", "vein", 10, 54, x + 3, y + 4, drain, { site, stop });
  }
  // The target at a fork is a hint for a manual turn, not a direct organ jump.
  function split(a, b, angle, bend) {
    return { targets: [a, b], angle, bend };
  }
  function valve(name, cusps = 3) { return { valve: name, cusps }; }

  tube("lv", "Left ventricle", "left", 37, 103, 192, 140, "root", valve("Aortic valve"));
  tube("root", "Aortic root", "artery", 30, 79, 183, 127, "coronary ascending", split("heart", "brain", -0.24, [1, 4]));
  tube("ascending", "Ascending aorta", "artery", 29, 64, 179, 101, "innominate arch", split("stroma", "brain", -0.42, [6, 11]));
  tube("arch", "Aortic arch", "artery", 28, 60, 188, 95, "carotid distalArch", split("brain", "joint", -0.62, [12, 9]));
  tube("distalArch", "Distal aortic arch", "artery", 27, 58, 201, 101, "subclavian descending", split("skin", "joint", -0.48, [11, -8]));
  tube("descending", "Descending thoracic aorta", "artery", 25, 88, 205, 145, "bronchialTrunk abdomen", split("airway", "joint", 0.27, [3, -15]));
  tube("abdomen", "Abdominal aorta", "artery", 23, 71, 191, 186, "celiac infra", split("liver", "joint", 0.32, [2, -7]));
  tube("infra", "Abdominal aorta", "artery", 22, 59, 191, 209, "mesenteric lowerAorta", split("gut", "kidney", -0.29, [-4, -6]));

  tube("coronary", "Left coronary artery", "artery", 15, 63, 197, 135, "lad");
  tube("lad", "Left anterior descending artery", "artery", 13, 83, 199, 149, "cardiacIn");
  bed("cardiac", "heart", "Myocardial", 189, 159, "cardiacVein");
  tube("cardiacVein", "Great cardiac vein", "vein", 15, 85, 177, 154, "cs");
  tube("cs", "Coronary sinus", "vein", 19, 75, 164, 145, "ra");

  tube("carotid", "Left common carotid artery", "artery", 19, 107, 190, 69, "ica");
  tube("ica", "Internal carotid artery", "artery", 15, 84, 194, 48, "mca", { bend: [15, -14] });
  tube("mca", "Middle cerebral artery", "artery", 13, 67, 202, 31, "cortexIn");
  bed("cortex", "brain", "Cerebral", 188, 22, "corticalVein");
  tube("corticalVein", "Cortical vein", "vein", 14, 61, 183, 14, "sagittal");
  tube("sagittal", "Superior sagittal sinus", "vein", 18, 74, 178, 31, "transverse");
  tube("transverse", "Transverse sinus", "vein", 18, 66, 203, 41, "sigmoid");
  tube("sigmoid", "Sigmoid sinus", "vein", 18, 63, 202, 54, "jugular");
  tube("jugular", "Internal jugular vein", "vein", 22, 109, 198, 78, "leftBC");

  tube("innominate", "Brachiocephalic trunk", "artery", 21, 60, 158, 85, "rightSub");
  tube("rightSub", "Right subclavian artery", "artery", 18, 70, 121, 94, "rightAx");
  tube("rightAx", "Right axillary artery", "artery", 16, 66, 109, 108, "rightArm");
  tube("rightArm", "Right brachial artery", "artery", 14, 79, 96, 140, "upperArmIn");
  bed("upperArm", "stroma", "Stromal", 86, 158, "armVein");
  tube("armVein", "Right brachial vein", "vein", 15, 81, 103, 136, "rightAxV", valve("Venous valve", 2));
  tube("rightAxV", "Right axillary vein", "vein", 17, 66, 118, 110, "rightSubV");
  tube("rightSubV", "Right subclavian vein", "vein", 19, 77, 136, 99, "rightBC");
  tube("rightBC", "Right brachiocephalic vein", "vein", 21, 67, 154, 98, "svc");
  tube("subclavian", "Left subclavian artery", "artery", 19, 79, 233, 89, "axillary");
  tube("axillary", "Left axillary artery", "artery", 16, 72, 252, 105, "brachial");
  tube("brachial", "Left brachial artery", "artery", 14, 84, 272, 162, "radial");
  tube("radial", "Radial artery", "artery", 12, 77, 281, 194, "forearmIn");
  bed("forearm", "skin", "Dermal", 287, 215, "cephalic");
  tube("cephalic", "Cephalic vein", "vein", 14, 111, 264, 164, "axillaryV", valve("Venous valve", 2));
  tube("axillaryV", "Left axillary vein", "vein", 17, 78, 245, 109, "subclavianV");
  tube("subclavianV", "Left subclavian vein", "vein", 19, 74, 228, 96, "leftBC");
  tube("leftBC", "Left brachiocephalic vein", "vein", 22, 66, 198, 89, "svc");
  tube("svc", "Superior vena cava", "vein", 27, 61, 160, 108, "svcLower");
  tube("svcLower", "Superior vena cava", "vein", 28, 61, 160, 121, "inlet");

  // One right bronchial supply and drainage variant, distinct from gas exchange.
  tube("bronchialTrunk", "Intercostobronchial trunk", "artery", 15, 67, 174, 110, "bronchial");
  tube("bronchial", "Right bronchial artery", "artery", 12, 74, 155, 105, "bronchusIn");
  bed("bronchus", "airway", "Bronchial", 143, 112, "bronchialV");
  tube("bronchialV", "Right bronchial vein", "vein", 12, 70, 149, 120, "azygos");
  tube("azygos", "Azygos vein", "vein", 18, 86, 152, 112, "svcLower");

  tube("celiac", "Celiac trunk", "artery", 17, 65, 181, 182, "hepatic");
  tube("hepatic", "Common hepatic artery", "artery", 14, 76, 156, 183, "proper");
  tube("proper", "Proper hepatic artery", "artery", 12, 69, 148, 189, "sinus");
  tube("mesenteric", "Superior mesenteric artery", "artery", 17, 87, 178, 221, "jejunal");
  tube("jejunal", "Jejunal artery", "artery", 13, 68, 160, 219, "intestineIn");
  bed("intestine", "gut", "Intestinal", 161, 238, "smv");
  tube("smv", "Superior mesenteric vein", "portal", 18, 90, 171, 214, "portal");
  tube("portal", "Hepatic portal vein", "portal", 21, 92, 158, 199, "sinus");
  tube("sinus", "Hepatic sinusoids", "sinusoid", 11, 64, 141, 193, "central", { site: "liver" });
  tube("central", "Central vein", "vein", 12, 55, 139, 183, "hepaticV");
  tube("hepaticV", "Hepatic vein", "vein", 19, 77, 153, 177, "ivcUpper");

  tube("lowerAorta", "Abdominal aorta", "artery", 21, 48, 191, 231, "renalA iliac", split("kidney", "joint", 0.24, [3, -5]));
  tube("renalA", "Left renal artery", "artery", 14, 52, 214, 212, "renalIn");
  bed("renal", null, "Renal", 226, 205, "renalV", "kidney");
  tube("renalV", "Left renal vein", "vein", 16, 62, 198, 203, "ivc");
  tube("iliac", "Common iliac artery", "artery", 18, 97, 187, 248, "external");
  tube("external", "External iliac artery", "artery", 17, 72, 208, 272, "femoral");
  tube("femoral", "Femoral artery", "artery", 16, 110, 210, 307, "popliteal");
  tube("popliteal", "Popliteal artery", "artery", 14, 72, 207, 326, "genicular tibial", split("joint", "foot", 0.21, [3, -4]));
  tube("genicular", "Genicular artery", "artery", 12, 54, 211, 334, "kneeIn");
  bed("knee", "joint", "Synovial", 203, 339, "genicularV");
  tube("genicularV", "Genicular vein", "vein", 12, 56, 196, 338, "poplitealV");
  tube("tibial", "Anterior tibial artery", "artery", 12, 85, 206, 362, "dorsalis");
  tube("dorsalis", "Dorsalis pedis artery", "artery", 10, 62, 201, 392, "footIn");
  bed("foot", null, "Foot", 198, 414, "dorsalVein", "foot");
  tube("dorsalVein", "Dorsal venous arch", "vein", 10, 58, 193, 400, "tibialV");
  tube("tibialV", "Anterior tibial vein", "vein", 12, 80, 195, 368, "poplitealV", valve("Venous valve", 2));
  tube("poplitealV", "Popliteal vein", "vein", 16, 78, 198, 323, "femoralV", valve("Venous valve", 2));
  tube("femoralV", "Femoral vein", "vein", 18, 111, 201, 299, "externalV", valve("Venous valve", 2));
  tube("externalV", "External iliac vein", "vein", 19, 75, 198, 272, "iliacV");
  tube("iliacV", "Common iliac vein", "vein", 20, 74, 174, 248, "ivc");
  tube("ivc", "Inferior vena cava", "vein", 28, 105, 168, 202, "ivcUpper");
  tube("ivcUpper", "Inferior vena cava", "vein", 29, 72, 166, 168, "inlet");

  // Two caval openings and the coronary sinus enter the same right atrium.
  tube("inlet", "Right atrium", "right", 34, 43, 158, 133, "ra");
  tube("ra", "Right atrium", "right", 35, 79, 165, 137, "rv", valve("Tricuspid valve"));
  tube("rv", "Right ventricle", "right", 36, 103, 176, 144, "trunk", valve("Pulmonary valve"));
  tube("trunk", "Pulmonary trunk", "pulmonary", 28, 86, 177, 116, "rightPA leftPA", split("lung", "lung", 0.12, [-5, 6]));
  for (const [side, name, sign] of [["right", "Right", -1], ["left", "Left", 1]]) {
    tube(side + "PA", name + " pulmonary artery", "pulmonary", 21, 89, 180 + sign * 45, 124, side + "Small");
    tube(side + "Small", "Pulmonary arteriole", "pulmonary", 10, 52, 180 + sign * 52, 134, side + "Lung");
    tube(side + "Lung", "Alveolar capillaries", "alveolar", 5.7, 53, 180 + sign * 53, 146, side + "Out", { site: "lung" });
    tube(side + "Out", "Pulmonary venule", "pulmonaryVein", 10, 54, 180 + sign * 46, 153, side + "PV");
    tube(side + "PV", name + " pulmonary vein", "pulmonaryVein", 21, 86, 180 + sign * 34, 142, "la");
  }
  tube("la", "Left atrium", "left", 32, 82, 192, 121, "lv", valve("Mitral valve", 2));

  // Each arteriole fans into two parallel channels with a shared venous outlet.
  // Matching lengths, bends and divider angles let BOTH channels join the same
  // downstream tile, regardless of which lumen the pilot takes.
  for (const inlet of Object.values(vessels)) {
    const a = vessels[inlet.next[0]];
    if (a.type !== "capillary" && a.type !== "alveolar") continue;
    const out = vessels[a.next[0]], other = a.id + "Loop";
    inlet.micro = out.micro = true;
    inlet.kind = a.type === "alveolar" ? "Pulmonary arteriole" : "Arteriole";
    out.kind = a.type === "alveolar" ? "Pulmonary venule" : "Postcapillary venule";
    out.angle = inlet.angle;
    inlet.next.push(other);
    a.twin = other;
    a.channel = 0;
    tube(other, a.name.replace("capillaries", "capillary loop"), a.type, a.r, a.span, a.x + 5, a.y - 3, out.id,
      { twin: a.id, channel: 1, site: a.site, stop: a.stop, bend: a.bend, angle: a.angle + Math.PI });
  }
  for (const n of Object.values(vessels)) {
    for (const id of n.next) vessels[id].prev.push(n.id);
    if (n.site) (beds[n.site] ??= []).push(n.id);
    if (n.stop) (beds[n.stop] ??= []).push(n.id);
  }
  function startFor(site, fromVein = false) {
    return fromVein ? vessels[beds[site][0]].next[0] : site === "lung" ? "trunk" : "root";
  }
  function capillaryFor(site) {
    const n = vessels[beds[site][0]];
    return n.material === 2 ? n.id : n.prev[0];
  }
  // Search downstream only. Replotting after a fork can require a whole new lap.
  function path(from, destination, via = null) {
    const queue = [via ? [from, via] : [from]], seen = new Set();
    for (const route of queue) {
      const id = route[route.length - 1];
      if (seen.has(id)) continue;
      seen.add(id);
      if (vessels[id].site === destination || vessels[id].stop === destination) return route;
      for (const child of vessels[id].next) queue.push([...route, child]);
    }
    throw new Error(`No downstream route from ${from} to ${destination}`);
  }

  // Coordinates of the two mouths of the same Y, reversed for a confluence.
  // Neighboring tiles agree on their exact rim radius and share a common tangent.
  function junction(n, ids) {
    const radii = ids.map(id => vessels[id].r);
    const a = Math.round(n.angle * 64 / TAU) * TAU / 64;
    return { radii, u: Math.cos(a), v: Math.sin(a), length: n.micro ? 34 : 48 + 1.85 * Math.max(...radii) };
  }
  for (const n of Object.values(vessels)) {
    if (n.prev.length === 2) n.merge = junction(n, n.prev);
    if (n.next.length === 2) n.fork = junction(n, n.next);
    const before = vessels[n.prev[0]], after = vessels[n.next[0]];
    n.start = n.merge?.length || 0;
    n.end = n.start + n.span;
    n.length = n.end + (n.fork?.length || 0);
    n.r0 = n.merge || before.next.length > 1 ? n.r : Math.sqrt(n.r * before.r);
    n.r1 = n.fork || after.prev.length > 1 ? n.r : Math.sqrt(n.r * after.r);
    n.valveAt = n.valve ? n.start + n.span * 0.66 : 0;
  }
  function section(n, s, lane = 0) {
    const t = clamp((s - n.start) / n.span), k = smooth(0, 1, t);
    let x = n.bend[0] * k, y = n.bend[1] * k;
    const side = lane ? 1 : -1, j = s < n.start ? n.merge : s > n.end ? n.fork : null;
    if (j) {
      const f = Math.abs(s - clamp(s, n.start, n.end)) / j.length;
      // At the middle mesh row both half-rims meet at exactly one point.
      // The centerline keeps its tangent as the two closed rings part.
      const spread = 2 * smooth(0, 1, f), q = Math.min(1, spread);
      const d = (0.61 * (j.radii[0] - j.radii[1]) + side * j.radii[lane]) * spread;
      x += d * j.u;
      y += d * j.v;
      const r = mix(n.r, j.radii[lane], q);
      return { x, y, rx: r, ry: r, q, clearance: r * (1 - (n.micro ? 0.42 : 0.56) * Math.sin(q * Math.PI)) };
    }
    const bow = Math.sin(Math.PI * t) ** 2;
    x += n.span * 0.052 * bow * Math.cos(n.angle);
    y += n.span * 0.064 * bow * Math.sin(n.angle * 3.7);
    let r = mix(n.r0, n.r, smooth(0, 0.39, t)) + (n.r1 - n.r) * smooth(0.61, 1, t);
    r *= 1 + bow * (0.044 * Math.sin(8 * t + n.angle) + (n.material === 3 ? 0.21 : 0));
    const ry = r * (n.material === 1 ? 1 - 0.17 * bow : 1);
    const leaflet = n.valve ? 0.49 * (1 - smooth(4, 21, Math.abs(s - n.valveAt))) : 0;
    return { x, y, rx: r, ry, clearance: ry * (1 - leaflet) };
  }
  function oxygen(n, s) {
    const f = smooth(n.start, n.end, s);
    if (n.type === "capillary") return 1 - f;
    if (n.type === "alveolar") return f;
    if (n.type === "sinusoid") return 0.5 * (1 - f);
    return n.oxygen;
  }
  function makeTile(n, input, output, origin, time) {
    return { n, input, output, origin, time, endTime: time + n.length / n.speed };
  }
  function point(tile, s, lane = s < tile.n.start ? tile.input : tile.output) {
    const a = section(tile.n, s, lane);
    return add(tile.origin, [a.x, a.y, -s]);
  }
  function downstream(tile, output = tile.output) {
    const n = vessels[tile.n.next[output]], input = n.prev.indexOf(tile.n.id);
    const a = section(n, 0, input);
    return makeTile(n, input, 0, sub(point(tile, tile.n.length, output), [a.x, a.y, 0]), tile.endTime);
  }
  function upstream(tile) {
    const n = vessels[tile.n.prev[tile.input]], output = n.next.indexOf(tile.n.id);
    const a = section(n, n.length, output);
    return makeTile(n, 0, output, sub(point(tile, 0), [a.x, a.y, -n.length]), tile.time - n.length / n.speed);
  }
  function sibling(tile) {
    const n = tile.n, j = vessels[n.prev[0]].fork;
    const shift = 4 * n.r * (n.channel ? -1 : 1);
    return makeTile(vessels[n.twin], 0, 0, mad(tile.origin, [j.u, j.v, 0], shift), tile.time);
  }

  class Flight {
    clock = 0;
    flowTime = 0;
    s = 0;
    offset = [0, 0, 0];
    speed = 0;
    cruise = false;
    docked = false;
    passed = false;
    scanLeft = 0;
    laps = 0;
    history = [];
    events = [];
    constructor(goal, params, start = startFor(goal), role = "neutrophil", stop = true) {
      this.params = params;
      this.stop = stop;
      this.player = { type: this.canPilot(role) ? role : "neutrophil", pos: [0, 0, 0] };
      this.tile = makeTile(vessels[start], 0, 0, [0, 0, 0], 0);
      this.s = this.node.id === "root" ? 42 : 0;
      const previous = upstream(this.tile);
      this.past = [upstream(previous), previous];
      this.plot(goal);
      this.place();
      this.record();
    }
    static lap(site, params, role) {
      const flight = new Flight(site, params, capillaryFor(site), role, false);
      flight.ride();
      return flight;
    }
    get node() { return this.tile.n; }
    get role() { return Lumen.roles[this.player.type]; }
    canPilot(id) {
      const role = Lumen.roles[id];
      return role?.action && role.habitat === "both";
    }
    switchTo(id) {
      if (!this.canPilot(id)) return false;
      this.player.type = id;
      this.record();
      return true;
    }
    get location() { return this.node.name; }
    get output() { return this.node.next[this.tile.output]; }
    get canTurn() { return !!this.node.fork && this.s <= this.node.end; }
    get atBed() { return !!this.node.site && this.s >= this.node.start; }
    get oxygen() { return oxygen(this.node, this.s); }
    get beat() { return this.flowTime * 1.16; }
    flowAt(phase) {
      const { material, speed } = this.node;
      const beat = Math.max(0, Math.sin(phase * TAU)) ** 4;
      const gain = material === 0 || material === 3 ? 0.74 + 1.39 * beat : 0.98 + 0.1 * beat;
      return this.params.flow * gain * speed * (1 - 0.68 * len(this.offset) ** 2);
    }
    get current() { return this.flowAt(this.beat); }
    routeTo(goal) {
      // Parallel channels and both lungs tie in the planner. Keep manual choices.
      const committed = this.passed || this.node.id === "trunk" || (this.node.fork && (this.node.micro || !this.canTurn));
      return path(this.node.id, goal, committed ? this.output : null);
    }
    plot(goal, choice) {
      this.goal = goal;
      this.route = choice === undefined ? this.routeTo(goal) : path(this.node.id, goal, this.node.next[choice]);
      if (this.canTurn) this.tile.output = this.node.next.indexOf(this.route[1]);
      this.tiles = [...this.past, this.tile];
      let tile = this.tile;
      for (let i = 1; i <= 4; i++) {
        tile = downstream(tile);
        tile.output = Math.max(0, tile.n.next.indexOf(this.route[i + 1]));
        this.tiles.push(tile);
      }
      this.visibleTiles = this.tiles.flatMap(t => t.n.twin ? [t, sibling(t)] : [t]);
    }
    turn(lane) {
      if (!this.canTurn || lane === this.tile.output) return;
      const id = this.node.next[lane];
      const destination = this.node.micro || this.node.id === "trunk" ? this.goal : this.node.targets[lane];
      this.plot(destination, lane);
      this.events.push({ type: "follow", text: `Taking ${vessels[id].name}` });
    }
    // Leave a dock for a new goal. Setting passed stops the dock test from firing again on the next step.
    resume(goal) {
      this.passed = true;
      this.docked = false;
      this.plot(goal);
    }
    ride() {
      if (this.docked) {
        this.passed = true;
        this.docked = false;
        this.plot(this.goal);
      }
      this.cruise = !this.cruise;
      if (!this.cruise) this.speed = 0;
    }
    scan() {
      this.scanLeft = 8;
      this.scanOrigin = this.player.pos.slice();
    }
    nextSection(goal, s) {
      this.s = s;
      this.past = [...this.past.slice(-2), this.tile];
      this.tile = downstream(this.tile);
      this.docked = this.passed = false;
      if (this.node.id === "root") this.laps++;
      this.plot(goal);
      this.record();
    }
    depart(goal) {
      if (!this.atBed) return;
      this.scanLeft = this.speed = 0;
      this.offset = [0, 0, 0];
      this.nextSection(goal, 0);
      this.place();
    }
    place() {
      const a = this.tile, n = a.n;
      const lane = this.s < n.start ? a.input : a.output;
      this.profile = section(n, this.s, lane);
      this.player.pos = mad(point(a, this.s), this.offset, Math.max(0, this.profile.clearance - 3.4));
    }
    // Walk the same, continuously joined centerline as the renderer. Limit the
    // camera boom as well as the pilot in narrow beds and at the flow divider.
    sample(delta) {
      const z = this.tile.origin[2] - this.s - delta;
      const tile = this.tiles.find(a => z <= a.origin[2] && z >= a.origin[2] - a.n.length) || this.tile;
      const s = clamp(tile.origin[2] - z, 0, tile.n.length);
      return { tile, s, center: point(tile, s) };
    }
    boom(eye) {
      const p = this.player.pos, steps = Math.ceil(len(sub(eye, p)));
      for (let i = 1; i <= steps; i++) {
        const q = toward(p, eye, i / steps);
        const { tile, s, center } = this.sample(p[2] - q[2]);
        const frame = section(tile.n, s, s < tile.n.start ? tile.input : tile.output);
        if (len(sub(q, center)) > frame.clearance - 1.25) return toward(p, eye, (i - 1) / steps);
      }
      return eye;
    }
    step(dt, command = [0, 0, 0]) {
      this.clock += dt;
      this.flowTime += dt * this.params.flow;
      this.scanLeft = Math.max(0, this.scanLeft - dt);
      const n = this.node, [dx, dy, dz] = command;
      if (this.canTurn && Math.abs(dx) > 0.64) this.turn(dx > 0 ? 1 : 0);
      const radial = mad(this.offset, [dx, dy, 0], dt * 18 / Math.max(7, this.profile.clearance - 3));
      this.offset = len(radial) > 1 ? unit(radial) : radial;
      if (this.cruise && !dx && !dy) this.offset = mul(this.offset, Math.exp(-dt * 1.7));
      const forward = this.cruise ? this.current : 0;
      const speed = dz > 0.1 || this.docked ? 0 : forward + Math.max(0, -dz) * 39;
      this.speed = mix(this.speed, speed, 1 - Math.exp(-dt * 8));
      const before = this.s;
      this.s += this.speed * dt;
      const stopAt = n.start + n.span * 0.65;
      if (this.stop && this.goal === (n.site || n.stop) && !this.passed && !this.docked && this.s >= stopAt) {
        this.s = Math.max(before, stopAt);
        this.docked = true;
        this.cruise = false;
        this.speed = 0;
        this.events.push({ type: "arrive", text: n.site ? "Local bed reached" : "Waypoint reached" });
      }
      if (this.s >= n.length) this.nextSection(this.goal, this.s - n.length);
      this.place();
    }
    record() {
      this.history.push([this.clock.toFixed(2), this.node.id, this.location, this.player.type, this.goal, this.laps]);
      if (this.history.length > 3600) this.history.shift();
    }
  }
  // Teaching destinations on the route with no local scene.
  const waypoints = { foot: { name: "Foot" }, kidney: { name: "Kidney" } };
  const goalName = goal => Lumen.sites[goal]?.name || waypoints[goal]?.name || goal;
  return { Flight, waypoints, goalName, vessels, beds, startFor, capillaryFor, path, section, oxygen, point };
})();
