"use strict";

(() => {
  const { cells, proteins } = Lumen.markers;
  const { Relay, journeys } = Lumen.relays;
  const { meshes, roles, chemokines } = Lumen;
  const check = (ok, message) => { if (!ok) throw Error(message); };
  const has = (id, marker) => cells[id].markers.some(m => m.id === marker);
  for (const id in roles) check(cells[id]?.markers.length, `Missing ${id} surface`);
  for (const c of Object.values(cells)) {
    check(c.markers.every(m => m?.detail && m.form && m.color.length === 6) && c.markers.some(m => m.cd),
      `Incomplete ${c.id} panel`);
    check(new Set(c.markers).size === c.markers.length, `Duplicate in ${c.id}`);
  }
  for (const key of Object.keys(proteins)) {
    check(Object.keys(cells).some(id => has(id, key)), `${key} is unreachable in the atlas`);
  }
  for (const cue of Object.values(chemokines)) {
    check(cells[cue.target].markers.some(m => m.name === cue.receptor), `${cue.name} responder has no matching receptor`);
  }
  check(has("cd8", "CD8") && !has("cd8", "CD4") && has("helper", "CD4") && !has("helper", "CD8"), "Coreceptors swapped");
  check(!has("red", "CD45") && has("red", "CD235a") && !has("nk", "CD3"), "Misleading lineage markers");
  check(!has("plasma", "CD20") && has("plasma", "CD138") && has("bmem", "CD27"), "B-cell fates indistinguishable");
  check(has("bcell", "CD21") && has("bcell", "CD40") && has("bcell", "CD79a"), "Missing B-cell inputs");
  check(has("tfh", "CD185") && has("tfh", "CD154") && !has("helper", "CD154"), "No change after priming");
  for (const [type, partner] of [["helper", "macro"], ["bcell", "helper"], ["nk", "macro"], ["dc2", "helper"]]) {
    const w = new Lumen.World("barrier", {}, "tissue"), { pos } = w.target;
    check(w.switchTo(type), `Unavailable tissue pilot: ${type}`);
    w.steer();
    for (let i = 0; i < 600 && w.follow; i++) w.step(1/30);
    w.scan();
    w.activate();
    check(w.cleared === 1 && w.agents.some(a => a.type === partner && a.active > 0 && a.destination === pos),
      `No tissue handoff from ${type} to ${partner}`);
  }
  for (const form of new Set(Object.values(proteins).map(m => m.form))) {
    for (const detailed of [true, false]) {
      const mesh = meshes.protein(form, detailed);
      check(mesh.vertices.every(Number.isFinite) && mesh.indices.every(i => i < mesh.vertices.length / 8), `Invalid ${form} mesh`);
      const z = mesh.vertices.filter((_, i) => i % 8 === 2);
      check(Math.min(...z) < 0 && Math.max(...z) > 0.35, `Missing membrane anchor or head: ${form}`);
    }
  }
  for (const mesh of [meshes.erythrocyte(), ...[0, 1, 2, 3].flatMap(i => [meshes.leukocyte(true, i), meshes.leukocyte(false, i)])]) {
    check(mesh.sites.length > 40 && mesh.sites.every(({ p, n }) => Math.abs(1 - Lumen.V.len(n)) < 1e-5 &&
      p.every(Number.isFinite) && Lumen.V.dot(p, n) > 0), "Invalid membrane frame");
  }

  function wait(w, until) {
    for (let i = 0; i < 360 && !until(); i++) w.advance(1/30);
    check(until(), `Stalled in ${w.id}/${w.index}: ${w.distance} ${w.message}`);
  }
  function approach(w) {
    wait(w, () => !w.moving);
    if (!w.inRange) { w.act(); wait(w, () => w.inRange); }
    w.sample();
    check(w.read, "Partner not scanned");
  }
  function act(w, spare = false) {
    const count = w.history.length;
    w.act(spare);
    check(w.progress, `No contact in ${w.id}/${w.index}: ${w.block}`);
    wait(w, () => !w.progress);
    check(w.history.length === count + 1, "Expected a single successful contact");
  }
  for (const [id, path] of Object.entries(journeys)) {
    const w = new Relay(id);
    check(Object.values(path.cast).every(o => o.type === "cargo" || cells[o.type]), `Uninspectable actor in ${id}`);
    check(Lumen.relayArt.landscape(id).bodies.every(o => cells[o.type]), `Missing background cell in ${id}`);
    if (id === "helper") {
      w.recall();
      check(!w.recalling, "Memory available before priming");
      w.sample();
      check(!w.read, "Distant peptide read");
      w.nextPartner();
      approach(w);
      check(w.block.includes("Different peptide"), "Wrong peptide accepted");
      w.act();
      approach(w);
      check(w.block.includes("CD86"), "Costimulation not required");
      w.act();
      approach(w);
      w.act();
      for (let i = 0; i < 14; i++) w.advance(1/30);
      w.advance(1/30, [1,0,0]);
      check(!w.progress && !w.actors.t.primed && w.history.length === 0, "Interrupted contact delivered help");
    }
    for (let i = 0; i < path.steps.length; i++) {
      check(w.index === i && !w.complete, "Skipped contact");
      if (id === "thymus" && i === 1) check(w.pilot.type === "sp4" && w.target.type === "mtec",
        "Selection skipped the single-positive thymocyte or medullary epithelial cell");
      if (id === "helper" && i === 1) {
        w.nextPartner();
        approach(w);
        check(!w.actors.b.peptide && w.block.includes("BCR"), "BCR captured unrelated antigen");
        w.act();
      }
      approach(w);
      for (const [left, right] of w.step.bonds) {
        check(has(w.pilot.type, left) && has(w.target.type, right), `Synapse disagrees with atlas: ${left}/${right}`);
      }
      if (id === "nk") {
        w.act(i === 2);
        check(!w.progress && w.message, "Wrong NK decision accepted");
      }
      if (id === "helper" && i === 2) {
        const b = w.actors.b, peptide = b.peptide;
        check(peptide !== b.bcr && peptide === w.actors.t.tcr, "Intact antigen and processed peptide conflated");
        b.peptide = "blue";
        check(w.block && !b.helped, "Unrelated B cell received help");
        b.peptide = peptide;
      }
      if (id === "arrival" && i === 2) {
        w.nextPartner();
        approach(w);
        check(w.block.includes("receptor"), "Nonmatching B cell accepted the antigen");
        w.act();
        approach(w);
      }
      if (id === "virus" && i === 3) {
        w.nextPartner();
        approach(w);
        check(w.block.includes("Spare"), "Uninfected neighbor attackable");
        w.act();
        approach(w);
      }
      if (id === "checkpoint" && i === 1) {
        w.nextPartner();
        approach(w);
        check(w.block.includes("spared"), "Healthy stromal cell attackable");
        w.act();
        approach(w);
      }
      act(w, id === "nk" && i !== 2);
    }
    check(w.complete && w.history.length === path.steps.length, `Unfinished ${id}`);
    const a = w.actors;
    if (id === "helper") {
      check(w.showFates && a.t.type === "tfh" && a.b.helped && a.antigen.coated &&
        !a.memory.hidden && !a.sister.hidden && !a.plasma.hidden && a.plasma.specificity === a.b.bcr &&
        a.memory.bcr === a.b.bcr && a.sister.tcr === a.t.tcr && !a.antigen.complement, "Incorrect fates");
      w.recall();
      approach(w);
      check(w.pilot === a.memory && w.block.includes("BCR"), "Memory accepted unfamiliar material");
      w.act();
      check(!w.progress && !a.memory.peptide, "Nonmatch primed the memory cell");
      approach(w);
      act(w);
      approach(w);
      check(w.target === a.sister && a.memory.peptide === a.sister.tcr, "Lost specificity of the two original clones");
      a.memory.peptide = "blue";
      check(w.block, "Memory T cell recognized an unrelated peptide");
      a.memory.peptide = a.b.peptide;
      act(w);
      check(w.complete && !w.showFates && w.history.length === path.steps.length + 2, "Incomplete recall");
    }
    if (id === "nk") check(a.intact.spared && a.low.spared && a.stressed.hidden, "NK restraint failed");
    if (id === "cleanup") check(a.coated.hidden && a.fragment.hidden && !has(a.dc.type, "CD86"), "Uptake or regulation failed");
    if (id === "thymus") check(a.developing.type === "naive4" && !a.developing.hidden && a.reactive.hidden, "Selection failed");
    if (id === "allergy") check(a.mast.released && a.baso.released && a.th2.released, "Missing mediator release");
    if (id === "arrival") check(a.ssm.cargo === "amber" && a.drop.hidden && a.b.antigen === "amber" &&
      !a.otherB.antigen && !a.naiveT.destination, "Sinus handoff failed");
    if (id === "wound") check(a.neut.hidden && a.debris.hidden && a.debris2.hidden && a.mono.type === "macro" &&
      a.fibro.matrix && a.mono.restrained, "Wound program failed");
    if (id === "virus") check(a.infected.ifn && a.dc1.peptide === "amber" && a.naive.primed &&
      a.second.hidden && !a.healthy.hidden, "Interferon relay failed");
    if (id === "checkpoint") check(a.cd8.type === "cd8ex" && !a.drug.hidden && a.tumorA.hidden &&
      !a.neighbor.hidden, "Checkpoint brake failed");
  }
  print(`PASS: ${Object.keys(cells).length} surface profiles, ${Object.keys(proteins).length} protein entries, ${Object.keys(journeys).length} encounters and negative controls`);
})();
