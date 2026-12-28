"use strict";

(() => {
  const { tissues, tissueFinder, markers, V } = Lumen;
  const { Tissue, organs } = tissues;
  const check = (ok, message) => { if (!ok) throw Error(message); };
  const has = (o, id) => markers.cells[o.type].markers.some(m => m.id === id);
  const checkBonds = (a, b, bonds = []) => {
    for (const [left, right] of bonds) check(has(a, left) && has(b, right),
      `Missing contact marker: ${a.type} ${left} / ${b.type} ${right}`);
  };
  function finish(w) {
    for (let i = 0; i < 18 && w.story.stage.duration; i++) {
      const { a, b, bonds } = w.story.stage;
      checkBonds(a, b, bonds);
      w.next();
    }
    check(!w.story.stage.duration, `Stalled ${w.id}/${w.story.variant}`);
    return w.story;
  }

  const map = tissueFinder.search("", "map");
  check(map.length === 32 && new Set(map.map(c => c.label)).size === 32, "Missing or duplicated public labels");
  check(!map.some(c => /artifact/i.test(c.label) || c.type === "goblet"), "Non-blood entry in label list");
  const proxies = map.filter(c => c.proxy).map(c => c.id).sort();
  check(proxies.join() === "altered,cd5b,dc,gamma1,gamma2,gamma3,reportdc", "Ambiguous blood label lost its warning");
  for (const item of map) check(tissueFinder.search(item.label, "map")[0] === item, `Cannot find ${item.label}`);
  const ids = (q, scope = "all") => tissueFinder.search(q, scope).map(c => c.id).sort().join();
  check(ids("MAIT") === "mait" && ids("CD56bright") === "bright" && ids("MUC5AC") === "goblet", "Missing cell alias");
  check(ids("asDC") === "reportdc" && ids("AXL") === "asdc" && ids("SIGLEC-6") === "asdc", "Two DC labels conflated");
  check(ids("CD4 Na\u00efve T Cells") === "naive4" && !ids("CD4").includes("bcell"), "CD4 confused with CD40 or CD45");
  check(ids("T cell").includes("mait") && !ids("T cell").includes("goblet") && ids("B cells").includes("igm") &&
    !ids("B cells").includes("tmem") && ids("NK cells", "map") === "adaptive,bright,dim" &&
    !ids("dendritic").includes("mono"), "Cell family search too broad");
  for (const id of ["MHC-I", "MHC-II", "CD4", "CD40", "CD40L", "CD16a"]) {
    const hits = tissueFinder.search(id.replace("-", " "), "all");
    check(hits.length && hits.every(c => has(c, id === "CD40L" ? "CD154" : id)), `Incorrect marker results: ${id}`);
  }
  check(ids("CD 4") === ids("CD4") && ids("CD16").includes("neutrophil") &&
    ids("IL-13").includes("ilc2"), "Marker or signaling alias missing");

  const geometry = new Set();
  function mesh(id, make) {
    if (geometry.has(id)) return;
    const { vertices, indices } = make(id);
    check(vertices.length && !(vertices.length % 8) && vertices.every(Number.isFinite) &&
      indices.length && !(indices.length % 3) && indices.every(i => i < vertices.length / 8), `Invalid ${id} mesh`);
    geometry.add(id);
  }
  const noop = () => {}, batch = { push: noop };
  const renderer = {
    shape(id, make = Lumen.anatomy.build) { mesh(id, make); return batch; },
    coat: noop, point: noop, specimen: noop, protein: noop, ball: batch, speck: batch, fragment: batch, red: batch
  };
  mesh("mucus", Lumen.tissueArt.mucus);
  const cam = Lumen.view([0,0,100], 0, 0, 1200, 800);
  for (const type of ["goblet", "cilia"]) {
    const { sites } = Lumen.anatomy.build(type);
    const sign = type === "cilia" ? -1 : 1;
    check(sites.length && sites.every(({ p, n }) => sign * V.dot(p, n) > 0), `Inverted ${type} membrane anchors`);
  }
  let actions = 0;
  for (const id of Object.keys(organs)) {
    const w = new Tissue(id), entries = tissueFinder.search("", id);
    Lumen.tissueArt.paint(renderer, cam, w, [], []);
    const arrivals = new Set(), origin = w.tracer.pos;
    for (let i = 0; i < 900; i++) {
      if (!(i % 30)) for (const link of entries) {
        const o = link.locate(w);
        check(o && !o.hidden && o.type === link.type, `Unreachable ${id}/${link.id}`);
      }
      w.step(1/30);
      for (const job of w.jobs) {
        const { a, b, reply, spec } = job;
        if (job.effect === "contact") checkBonds(a, b, spec.bonds);
        if (reply && V.dist(reply.pos, a.pos) < reply.radius + a.radius + 1) {
          check(spec.calls.includes(reply.type), `Wrong responder to ${spec.id}`);
          check(V.dist(reply.pos, a.pos) >= reply.radius + a.radius, `Responder inside ${spec.id}`);
          arrivals.add(job);
        }
      }
    }
    check(V.dist(origin, w.tracer.pos) > 1, `Static ${id} stream`);
    for (const job of w.jobs) {
      actions++;
      check(job.responses && (!job.spec.calls || arrivals.has(job)), `Inactive ${id}/${job.spec.id}`);
      if (!job.tests) continue;
      // Interrupt a matching sample before the response; the replacement must be spared.
      job.start(true);
      for (let i = 0; i < 240 && job.phase !== "sample"; i++) job.step(1/30);
      check(job.phase === "sample", "Failed approach");
      const delivered = job.responses;
      job.start(false);
      for (let i = 0; i < 300 && job.phase !== "respond"; i++) job.step(1/30);
      check(job.phase === "respond" && !job.success && job.responses === delivered &&
        !job.a.cargo && !job.b.hidden && !job.b.coated, `Mismatch triggered ${job.spec.id}`);
    }
  }
  check(geometry.has("goblet") && geometry.has("cilia") && geometry.has("organ-whorl"), "Missing tissue landmarks");

  for (const [variant, type] of Object.entries({ cd8: "naive8", cd4: "naive4", treg: "treg", neglect: null, deletion: null })) {
    const thymus = new Tissue("thymus"), node = new Tissue("node");
    thymus.start(variant);
    check(!thymus.toNode(node), "Premature exit");
    const t = thymus.story.stage.a;
    thymus.next();
    check(!has(t, "CD4") && !has(t, "CD8"), "Expected double negative");
    thymus.next();
    check(has(t, "CD4") && has(t, "CD8"), "Expected double positive");
    const exit = finish(thymus);
    check(thymus.toNode(node) === !!type, `Incorrect exit for ${variant}`);
    if (!type) {
      check(t.hidden && t.apoptotic && !exit.graduate && exit.stage.a.type === "macro", `Missing clearance: ${variant}`);
      continue;
    }
    const entrant = node.story.stage.a;
    check(entrant.type === type && entrant.clone === t.clone && t.clone, "Lost clone during blood transfer");
    const result = finish(node), dc = result.actors.find(o => o.licensed || o.restrained);
    if (type === "treg") check(dc.restrained && !has(dc, "CD86") && has(dc, "MHC-II"), "Regulation failed");
    else check(dc.licensed && result.actors.some(o => o.primed) &&
      entrant.type === (type === "naive4" ? "active4" : "primed8"), "Linked priming failed");
  }
  for (const variant of ["unlicensed", "mismatch"]) {
    const w = new Tissue("node");
    w.start(variant);
    const { stage: { a, b } } = finish(w);
    check(a.type === "naive8" && !a.primed && !!b.licensed === (variant === "mismatch") &&
      (a.tcr === b.peptideI) === (variant === "unlicensed"), "Peptide match and licensing conflated");
  }
  const spleen = new Tissue("spleen");
  check(finish(spleen).stage.a.cleared, "Rigid red cell bypassed clearance");
  spleen.start("flexible");
  check(finish(spleen).stage.a.passed, "Flexible red cell trapped");
  spleen.start("capture");
  check(finish(spleen).stage.a.type === "blast", "Missing B-cell help");
  spleen.start("unrelated");
  check(!finish(spleen).stage.a.cargo && !spleen.story.stage.b.hidden, "Unrelated antigen taken up");
  for (const variant of ["still", "clear"]) {
    const w = new Tissue("airway");
    const ilc = w.jobs.find(job => job.spec.type === "ilc2");
    check(ilc.reply?.type === "eos" && w.lining.some(c => c.type === "goblet" && c.lit) &&
      w.lining.every(c => !c.lit || c.type === "goblet" && V.dist(c.pos, ilc.a.pos) < 20),
      "Background ILC2 signal should reach an eosinophil and nearby goblet cells");
    w.start(variant);
    const cup = w.story.stage.a, dust = finish(w).stage.a;
    check(cup.secreting && !V.dist(cup.pos, cup.home) && dust.trapped && dust.cleared === (variant === "clear"),
      "Goblet secretion and ciliary transport conflated");
    check((w.mucusTime > 0) === dust.cleared && w.clock > 0, "Airway transport clock");
  }
  const marrow = new Tissue("marrow"), parent = marrow.story.stage.a;
  const platelet = finish(marrow).stage.a;
  check(parent.type === "mega" && parent.extension && platelet.type === "platelet" &&
    platelet.pos[0] > parent.pos[0] && has(platelet, "CD41") && has(parent, "CD61"), "Missing platelet release");
  print(`PASS: ${Object.keys(organs).length} tissues, ${actions} autonomous activities, ${geometry.size} meshes, ${map.length} public labels (${proxies.length} proxies), selection, priming, filtering, clearance and release`);
})();
