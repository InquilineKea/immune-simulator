"use strict";

// Load space, cases, ecology, meshes, anatomy, barrier, analysis and spatial first.
(() => {
  const { World, Field, vessel, V, analysis, spatial, meshes } = Lumen;
  const check = (condition, what) => { if (!condition) throw new Error(what); };
  const near = (a, b, tol = 1e-7) => check(Math.abs(a - b) <= tol, `Expected ${a} ~= ${b}`);
  const rejects = fn => { try { fn(); } catch { return; } throw new Error("Invalid input accepted"); };
  const log = typeof print === "function" ? print : console.log;
  const tick = (w, frames, command) => { for (let i = 0; i < frames; i++) w.step(1 / 30, command); };
  function follow(w) {
    if (!w.close && !w.follow) w.steer();
    for (let k = 0; k < 600 && w.follow; k++) w.step(1 / 30);
    check(w.close, `Signal unreachable in phase ${w.phase} at ${w.player.pos}`);
  }
  function patrol(w) {
    check(w.inPvs && !w.inside && !w.canPilot("micro") && w.canPilot("pvm"), "Missing distinct PVS");
    follow(w);
    check(w.target === w.cuffTarget && w.ability === "Survey", "No perivascular survey");
    w.activate();
    check(w.surveyed && w.inPvs && w.cleared === 0, "Survey cleared a tissue focus");
    follow(w);
    check(w.target === w.relayTarget && w.ability === "Hand off", "Missing glial handoff");
    w.activate();
    check(w.player.type === "micro" && !w.inPvs && !w.canPilot("pvm") &&
      vessel.radial(w.player.pos) > vessel.pvs.width, "Pilot did not transfer to microglia");
  }
  function run(neural, cautious, alternate) {
    const w = new World(neural);
    check(!w.switchTo("macro") && !w.switchTo("micro") && !w.switchTo("pvm"), "Resident role in circulation");
    const origin = w.player.pos;
    tick(w, 90, [1, 1, -1]);
    check(w.player.pos.every((v, i) => Math.abs(v - origin[i]) > 3), "Missing a travel axis");
    tick(w, 90, [0, 1, 0]);
    check(vessel.radial(w.player.pos) <= -3.39, "Walked through an intact vessel");
    follow(w);
    w.activate();
    tick(w, 108);
    if (neural) patrol(w);
    check(w.phase === 1 && vessel.radial(w.player.pos) > 3, "Did not transmigrate");
    check(!!w.canPilot("micro") === neural, "Microglia in wrong tissue");
    if (alternate) {
      check(w.switchTo(neural ? "micro" : "macro"), "No resident role");
      w.nextSite();
      check(w.target.id === 1, "Could not change focus");
    }
    for (let i = 0; i < 3; i++) {
      follow(w);
      if (cautious) w.scan();
      w.activate();
      tick(w, 30);
      check(w.cleared === i + 1, "Clearance failed");
    }
    check(w.phase === 2 && w.recruited > 0, "No resolution / recruitment");
    if (alternate) w.switchTo("treg");
    follow(w);
    w.activate();
    check(w.outcome === "resolved" && w.health > 0, "Mission failed");
    return w;
  }
  const careful = run(false, true, false), fast = run(false, false, false);
  check(careful.health > fast.health && fast.mistaken > careful.mistaken, "Specificity has no consequence");
  for (const neural of [false, true]) {
    const w = run(neural, true, true);
    const reserve = w.health, pos = w.foci[0].pos;
    w.repeatEncounter();
    check(w.phase === 1 && w.cleared === 0 && w.wave === 2 && w.health === reserve, "Wave reset the tissue");
    check(V.dist(pos, w.foci[0].pos) > 1 && w.foci[0].burden > w.foci[1].burden, "No spatial recall");
    follow(w);
    w.activate();
    check(w.cleared === 1, "Cannot act on a repeated exposure");
  }
  const control = new World();
  for (const z of [-91, -48, 5, 56]) {
    control.player.pos = vessel.wall(3, z, 4.5);
    follow(control);
  }
  const cam = Lumen.view([1, 3, -2], 1, -0.4, 1200, 800);
  const center = cam.project(V.mad(cam.eye, cam.forward, 40));
  near(center.x, 600); near(center.y, 400);
  check(!cam.project(V.mad(cam.eye, cam.forward, -2)).visible, "Behind-camera point projected");
  for (const mesh of [meshes.wall(), meshes.erythrocyte(), meshes.junction(), meshes.fragment(),
    meshes.fibers(), meshes.sphere(8), meshes.sphere(21),
    ...[0, 1, 2, 3].flatMap(i => [meshes.leukocyte(true, i), meshes.leukocyte(false, i)])]) {
    check(mesh.vertices.every(Number.isFinite) && mesh.indices.every(i => i * 8 < mesh.vertices.length), "Invalid mesh");
  }
  log("PASS: 3D travel, alignment, meshes, both missions, resident roles, bystanders and spatial memory");

  const sleeve = new World("neurocovid", {}, "pvs");
  for (const command of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]]) {
    tick(sleeve, 180, command);
    const gap = vessel.radial(sleeve.player.pos);
    check(gap >= 3.39 && gap <= vessel.pvs.width - 3.39 && sleeve.inPvs, "PVS boundary leak");
  }
  sleeve.player.pos = vessel.wall(vessel.pvs.relay.angle, vessel.pvs.relay.z, 4 - vessel.pvs.width);
  sleeve.activate();
  check(!sleeve.surveyed && sleeve.inPvs, "Skipped the sentinel at the glia limitans");
  sleeve.player.pos = vessel.wall(-2.34, 44, -7);
  patrol(sleeve);
  tick(sleeve, 360, [-1, 0, 0]);
  check(vessel.radial(sleeve.player.pos) >= vessel.pvs.width + 3.39, "Microglia escaped parenchyma");
  for (const a of sleeve.agents) {
    const gap = vessel.radial(a.pos);
    if (a.pvs) check(gap > 0 && gap < vessel.pvs.width, "Border cell escaped sleeve");
    if (a.type === "micro") check(gap > vessel.pvs.width, "Microglial neighbor in PVS");
  }
  for (const venule of [true, false]) {
    const cut = Lumen.barrier.model(venule);
    check(cut.ids.includes("space") === venule && (cut.outer - cut.r > 8) === venule, "PVS in wrong section");
    for (const part of cut.parts) {
      const m = part.mesh();
      check(m.vertices.length && m.vertices.every(Number.isFinite) && m.indices.every(i => i * 8 < m.vertices.length),
        `Bad cutaway mesh: ${part.id}`);
    }
  }
  for (const id of ["seal", "matrix", "mural", "glial"]) {
    const m = Lumen.barrier.local(id);
    check(m.vertices.every(Number.isFinite) && m.indices.every(i => i * 8 < m.vertices.length), `Local BBB mesh ${id}`);
  }
  const hasCovid = Object.values(Lumen.cases).filter(c => c.agent.includes("SARS-CoV-2"));
  check(hasCovid.some(c => c.site === "lung") && hasCovid.some(c => c.site === "brain" && c.glyph === "host"),
    "COVID-19 lung vs. host-only brain examples");
  const shapes = new Set(["glia", "feet", "relay"]);
  for (const site of Object.values(Lumen.sites)) {
    const layout = Lumen.anatomy.place(site);
    if (site.id !== "stroma") check(layout.length > 0, `Missing landmarks in ${site.name}`);
    for (const o of layout) shapes.add(o.mesh);
  }
  const catalog = Object.values(Lumen.cases);
  for (const [kind, count] of Object.entries({ viral: 72, bacterial: 2, training: 2, patrol: 2 })) {
    check(catalog.filter(c => c.kind === kind).length === count, `Unexpected number of ${kind} scenarios`);
  }
  for (const c of catalog) {
    check(c.source && c.note && Lumen.patterns[c.pattern], `Missing field notes for ${c.id}`);
    if (c.glyph !== "fragment") shapes.add(c.glyph);
    const w = new World(c.id, {}, Lumen.defaultEntry(c));
    if (w.inPvs) patrol(w);
    if (w.inside) { follow(w); w.activate(); tick(w, 108); if (w.inPvs) patrol(w); }
    check(w.phase === 1 && w.canPilot(w.player.type), `Cannot enter ${c.id}`);
    if (!w.training) check(w.foci.every(f => !f.mr1), "Unmarked site grants a metabolite bonus");
    for (let i = 0; i < 3; i++) {
      follow(w);
      if (i === 0 && c.pattern === "verify") {
        w.activate();
        check(w.cleared === 0 && w.scanLeft > 0, `Missed verification in ${c.id}`);
      }
      if (i === 0 && c.pattern === "echo") {
        const pos = w.target.pos;
        w.activate();
        check(w.cleared === 0 && V.dist(w.target.pos, pos) > 5, `Missing echo in ${c.id}`);
        follow(w);
      }
      w.scan();
      if (w.bacterial && w.target.spent) {
        w.activate();
        check(w.player.type === "macro" && !w.synapse && w.cleared === i, "Wrong phagocyte for wound cleanup");
      }
      w.activate();
      if (w.synapse) tick(w, 48);
      check(w.cleared === i + 1, `Cannot resolve focus in ${c.id}`);
    }
    follow(w);
    w.activate();
    check(w.outcome === "resolved" && w.health > 0, `Cannot finish ${c.id}`);
    if (w.patrol) {
      check(w.engaged === 2 && w.spared === 1 && !w.mistaken, "Invalid surveillance report");
      w.repeatEncounter();
      check(!w.engaged && !w.spared && w.foci.every(f => !f.read), "Leaked old antigen readings");
    }
    if (w.bacterial) {
      check(w.callLog.some(e => e.text.includes("iC3b")) &&
        w.callLog.some(e => e.text.includes("apoptotic neutrophil")) === (c.site === "skin"), "Wrong material removed");
      w.repeatEncounter();
      check(!w.cleared && w.foci.every(f => !f.read) && w.dispatch.key === "ccl2", "Stale uptake in new wave");
    }
  }
  const flare = new World("covid", {}, "tissue"), quiet = new World("flua", {}, "tissue");
  for (const w of [flare, quiet]) {
    w.player.pos = w.target.pos;
    w.time = Math.PI / 4.4;
    w.activate();
  }
  check(flare.inflammation > quiet.inflammation, "Bright flare had no action cost");
  const synovium = new World("ross", {}, "tissue");
  const lining = w => w.agents.filter(a => a.type === "fibro").length;
  check(lining(synovium) > lining(quiet) && synovium.player.type !== quiet.player.type, "Identical organ casts");
  for (const key of shapes) {
    const m = Lumen.anatomy.build(key);
    check(m.vertices.every(Number.isFinite) && m.indices.every(i => i * 8 < m.vertices.length), `Invalid ${key} mesh`);
  }
  log(`PASS: bounded PVS, handoff, ${shapes.size} anatomical and emblem meshes, all ${Object.keys(Lumen.cases).length} scenarios`);

  const uptake = new World("bacterial-lung", {}, "blood");
  uptake.scan();
  follow(uptake);
  uptake.activate();
  tick(uptake, 108);
  uptake.scan();
  check(!uptake.target.read && uptake.dispatch.key === "ccl2", "Uptake scan crossed compartments or range");
  follow(uptake);
  uptake.switchTo("cd8");
  uptake.activate();
  check(uptake.target.read && !uptake.cleared && !uptake.synapse, "Uptake without scanning a particle");
  uptake.activate();
  check(uptake.player.type === "macro" && !uptake.cleared && !uptake.synapse, "CD8 engulfed a particle");
  uptake.activate();
  tick(uptake, 12);
  check(uptake.synapse && !uptake.switchTo("helper"), "Missing phagocyte contact");
  tick(uptake, 1, [1, 0, 0]);
  check(!uptake.synapse && !uptake.cleared, "Movement did not interrupt engulfment");
  follow(uptake);
  uptake.activate();
  tick(uptake, 48);
  check(uptake.cleared === 1 && !uptake.target.read && !uptake.engaged, "Engulfment mistaken for CD8 activity");
  log("PASS: complement recognition, phagocyte handoff, interrupted uptake and wound cleanup");

  const watch = new World("tumor", {}, "blood");
  watch.scan();
  check(watch.passing.seen && !watch.foci.some(f => f.read) && !watch.sendCall("ccl2"), "Blood scan crossed compartments");
  follow(watch);
  watch.activate();
  tick(watch, 108);
  check(watch.phase === 1 && watch.player.type === "cd8", "Patrol lost the circulating CD8");
  watch.scan();
  check(!watch.target.read, "Distant host recognized");
  follow(watch);
  watch.activate();
  check(watch.target.read && !watch.synapse && !watch.engaged, "Unverified kill");
  watch.activate();
  tick(watch, 9);
  check(watch.synapse && !watch.switchTo("macro"), "Missing contact interval");
  tick(watch, 1, [0, 1, 0]);
  check(!watch.synapse && !watch.cleared, "Broken contact killed the target");
  follow(watch);
  watch.activate();
  tick(watch, 48);
  check(watch.engaged === 1, "Completed contact did not resolve");
  const cleaner = watch.agents.find(a => a.remnant);
  check(cleaner && !cleaner.blood && ["macro", "mono"].includes(cleaner.type) &&
    cleaner.remnant.pos === watch.foci[0].pos, "No phagocyte assigned to the remnant");
  watch.switchTo("treg");
  follow(watch);
  watch.activate();
  check(watch.cleared === 1 && !watch.target.read, "Treg used CD8 recognition");
  follow(watch);
  watch.scan();
  watch.activate();
  check(watch.spared === 1 && watch.engaged === 1 && !watch.synapse, "Bystander acted as a match");
  check(!watch.agents.some(a => a.remnant) && watch.callLog.filter(e => e.text.includes("cleared the remnant")).length === 1,
    "Incomplete cleanup or a remnant left by a spared cell");
  const rash = new World("tumor", {}, "tissue");
  rash.selectSite(1);
  follow(rash);
  const reserve = rash.health;
  check(rash.backupRisk && rash.sendCall("ccl2") && rash.mistaken === 1 && rash.health < reserve,
    "Indiscriminate backup had no bystander cost");
  check(!rash.target.read && !rash.synapse && !rash.cleared, "Alarm bypassed peptide verification");
  rash.scan();
  rash.activate();
  check(rash.spared === 1 && !rash.engaged, "Inflammation turned a nonmatch into a CD8 target");
  log("PASS: blood sighting, CD8 contact, interruption, peptide match, bystander sparing and false alarms");

  const relay = new World("barrier", {}, "tissue"), call = relay.dispatch;
  const responder = relay.agents.find(c => c.type === "cd8" && !c.blood), origin = responder.pos;
  tick(relay, 50);
  check(call.sender.type === "macro" && relay.field.sample(origin, relay.field.cxcl10) > 0 &&
    !relay.field.sample(origin, relay.field.ccl2), "No specific CXCL10 plume");
  check(call.recruit?.blood && call.recruit.recruiting && call.recruit.type === "cd8", "Recruit did not start in blood");
  tick(relay, 82);
  check(call.recruit.transit && call.recruit.blood, "Skipped endothelial transit");
  check(call.replies.has(responder.id) && call.boostUntil > relay.time &&
    V.dist(responder.pos, call.pos) < V.dist(origin, call.pos) && relay.foci[call.site].aid > 0, "No local IFN-gamma response");
  check([...call.sensed].every(i => relay.agents[i].type === "cd8"), "Wrong receptor for CXCL10");
  tick(relay, 130);
  check(!call.recruit.blood && !call.recruit.pvs && relay.arrivals > 0, "Blood recruit never entered tissue");
  check(relay.answerCall("cxcl10"), "Could not pilot a responder");
  follow(relay);
  near(relay.binding, Lumen.occupancy(relay.field.sample(relay.player.pos, relay.field.cxcl10), relay.params));
  relay.activate();
  check(!relay.answering && call.replies.has("pilot") && !relay.cleared, "Reply accidentally cleared a target");
  relay.switchTo("macro");
  check(relay.sendCall("ccl2") && !relay.answerCall("ccl2"), "Pilot could answer own call");
  const second = relay.dispatch;
  tick(relay, 165);
  check(call.replies.has(call.recruit.id), "Recruit entered tissue but never reached the CXCL10 source");
  check(second.recruit?.type === "mono" && [...second.sensed].every(i => relay.agents[i].type === "mono"),
    "CCL2 did not recruit monocytes");
  const disabled = new World("tumor", { recruitment: 0, taxis: 0 }, "tissue");
  tick(disabled, 180);
  check(!disabled.recruited && !disabled.replies && !disabled.dispatch.sensed.size, "Disabled signal responses still active");
  const local = new World("tumor", { recruitment: 0 }, "tissue");
  tick(local, 180);
  check(!local.recruited && local.replies, "Local response incorrectly depends on systemic recruitment");
  const brain = new World("neural", {}, "pvs");
  check(!brain.sendCall("cxcl10") && !brain.answerCall("cxcl10"), "PVS accessed parenchymal call");
  patrol(brain);
  const influx = brain.dispatch;
  tick(brain, 300);
  const entrant = influx.recruit;
  check(entrant?.pvs && !entrant.blood && !influx.sensed.has(entrant.id) &&
    vessel.radial(entrant.pos) < vessel.pvs.width, "Blood recruit bypassed the glia limitans");
  const boundary = new Field(true), margin = vessel.pvs.width;
  for (const key of ["cxcl10", "ccl2"]) {
    for (let i = 0; i < 18; i++) boundary.emit(vessel.wall(i * 0.09 - 0.8, -47, -margin - 3.4), 1, boundary[key]);
    for (let i = 0; i < 25; i++) boundary.diffuse(key, 1.35, 0);
    near(boundary[key].reduce((sum, value) => sum + value, 0), 18, 1e-5);
    check(boundary[key].every((value, i) => !value || vessel.radial(boundary.point(i)) >= margin),
      `Leak across glia limitans in ${key}`);
    near(boundary.sample(vessel.wall(0.2, -47, 0.1 - margin), boundary[key]), 0);
  }
  log("PASS: receptor-specific calls, independent local and systemic responses, transit, replies and CNS restriction");

  const f = new Field();
  f.signal[0] = 1;
  f.signal[f.volume - 1] = 2;
  for (let i = 0; i < 25; i++) f.diffuse("signal", 1.35, 0);
  near(f.signal.reduce((s, v) => s + v, 0), 3, 1e-6);
  check(f.signal.every(v => v >= 0), "Unstable diffusion at maximum D");
  const a = new Field(), b = new Field();
  for (const g of [a, b]) { g.signal.fill(1); g.repair.fill(3); }
  a.tick(Lumen.defaults);
  b.tick({ ...Lumen.defaults, brake: "saturating" });
  check(b.signal[0] > a.signal[0], "Changing feedback law had no effect");
  for (const hill of [1, 2.5, 4]) near(Lumen.occupancy(0.34, { affinity: 0.34, hill }), 0.5);
  log("PASS: reflecting diffusion, nonnegativity, receptor half-occupancy and feedback laws");

  const cfg = { input: 0.43, coupling: 1.4, spill: 0.8, resolution: 1 };
  const m = analysis.network(cfg);
  near(Math.hypot(...m.rhs(m.state, cfg.input)), 0, 1e-10);
  for (let i = 0; i < m.J.length; i++) {
    const x = m.state.slice(), dx = 0.00001;
    x[i] += dx;
    const plus = m.rhs(x, cfg.input);
    x[i] -= 2 * dx;
    m.rhs(x, cfg.input).forEach((v, j) => near(m.J[j][i], (plus[j] - v) / (2 * dx)));
  }
  const jordan = analysis.singular([[-1, 10], [0, -1]]);
  near(jordan(-1, 0), 0);
  near(jordan(0, 2), (Math.sqrt(120) - 10) / 2);
  const R = analysis.responses({ ...cfg, input: 0 });
  check(R.alpha < 0 && R.amp > 1.1 && R.recovery > 0, "Missing stable transient");
  near(R.sigma(0.7, 1.2), R.sigma(0.7, -1.2));
  const d = analysis.diversity([3, 3, 3, 3]);
  near(d.H, Math.log(4)); near(d.D1, 4); near(d.D2, 4); near(d.redundancy, 0);
  const cohort = analysis.cohort();
  for (const c of cohort) {
    near(c.ranks.reduce((s, v) => s + v, 0), 1);
    check(c.D0 >= c.D1 && c.D1 >= c.D2 && c.novel >= 0 && c.coverage <= 1, "Invalid repertoire statistics");
  }
  near(analysis.cohort()[65].novel, cohort[65].novel);
  log("PASS: equilibrium, finite-difference Jacobian, complex resolvent, transient growth and Hill ordering");

  const table = spatial.parseTable('x,y,z,type,marker\n0,0,0,"a,b",0\n1,0,3,"a,b",2\n1,1,0,c,4\n0,1,1,c,0');
  const square = spatial.geometry(table.points), cut = spatial.neighbors(square, 1);
  check(square.faces.length === 2 && square.edges.length === 5 && cut.components === 1 && cut.loops === 1, "Unit square topology");
  near(square.cycles[0][1], Math.SQRT2);
  near(cut.same, 0.5);
  near(spatial.transport(square.points, "c"), 2 / Math.PI, 0.001);
  check(spatial.neighbors(square, 1.5).loops === 0, "Triangle failed to fill a cycle");
  check(spatial.parseTable("x\ty\tmarker\n1\t1\t0\n2\t1\t1\n3\t1\t2").markers.length === 1, "TSV marker import");
  rejects(() => spatial.parseTable("x,y,type\n1,2,A\n1,NaN,B\n4,5,C"));
  rejects(() => spatial.geometry([table.points[0], table.points[0], table.points[2]]));
  const g = spatial.geometry(spatial.sample("ring")), nb = spatial.neighbors(g, 0.14);
  check(g.points.length - g.edges.length + g.faces.length === 1, "Planar Euler characteristic");
  const probe = spatial.graphProbe(g.points, nb.adjacency, "Lymphocyte");
  check(probe.heldOut > 0 && probe.balanced >= 0 && probe.balanced <= 1, "Invalid graph split or score");
  log("PASS: local cell imports, planar triangulation, persistent loops, sliced transport and graph holdout");
})();
