"use strict";

(() => {
  const { response, markers, circulation, V } = Lumen;
  const check = (ok, message) => { if (!ok) throw Error(message); };
  const player = new response.Player();
  player.start();
  const run = player.live, { airway, node } = run.actors;
  const source = run.stage.a, carrier = airway.find(o => o.type === "cross");
  const has = (o, id) => markers.cells[o.type].markers.some(m => m.id === id);
  let flight, daughter, primed, seen = 0;
  for (let i = 0; i < 30 * 240 && !run.waiting; i++) {
    const { a, b, bonds } = run.stage;
    if (seen !== run.log.length) {
      seen = run.log.length;
      for (const [left, right] of bonds || []) {
        check(has(a, left) && has(b, right) && Lumen.traces.touch(a, b), `Bad contact at ${run.stage.title}`);
      }
      if (node.includes(carrier)) {
        check(!airway.includes(carrier) && carrier.sample === source.peptide, "Carrier was duplicated or lost its sample");
      }
      if (a.type === "primed8") primed = a;
      if (b?.type === "cd8") daughter = b;
    }
    if (run.flight) {
      flight = run.flight;
      check(flight.player === daughter && !node.includes(daughter) && !airway.includes(daughter) &&
        run.siteOf(daughter) === "blood" && run.siteOf(carrier) === "node", "Wrong passenger or location");
      check(V.dist(flight.player.pos, flight.sample(0).center) < 0.001, "Passenger left the blood route");
    }
    player.tick(1 / 30);
  }
  check(run.stage.recall && run.stage.a === daughter && daughter.type === "trm" &&
    run.siteOf(daughter) === "airway" && run.siteOf(carrier) === "node", "No resident memory or lost DC");
  check(carrier.licensed && primed.primed && daughter.clone.startsWith(primed.clone + ".") &&
    daughter.tcr === source.peptide && daughter.tcr === primed.tcr, "Lost clonal identity");
  const path = flight.history.map(row => row[1]);
  check(flight.docked && path.join() === circulation.path("rightBC", "airway").join(), "Discontinuous route");
  check(airway.includes(daughter) && source.hidden && source.apoptotic && airway.some(c => c.spared && !c.hidden) &&
    run.stage.b !== source && V.dist(run.stage.b.pos, source.home) === 0, "Cleared bystander or missing repair");
  const events = run.log.length;
  player.tick(60);
  check(run.log.length === events, "Recall should require a new encounter");
  player.next();
  check(run.stage.a === daughter && run.stage.b.peptide === daughter.tcr, "Recall changed clone");
  player.next();
  player.next();
  check(run.waiting && run.stage.a === daughter && !run.stage.recall, "Failed to finish recall");
  for (const [i, item] of run.log.entries()) {
    player.revisit(i);
    check(player.current.stage.title === item.title && player.live === run && run.stage.a === daughter, "History changed live run");
  }
  check(!player.review, "Latest entry should return to live");
  player.start();
  const intercept = player.live, original = intercept.stage.a;
  for (let i = 0; i < 30 && !intercept.stage.decision; i++) player.next();
  const bystander = intercept.stage.b;
  check(intercept.stage.decision && bystander.peptide !== intercept.stage.a.tcr, "Expected bystander contact");
  player.next("engage");
  check(bystander.spared && !bystander.apoptotic && intercept.stage.title === "No synapse forms",
    "An attempted attack bypassed recognition");
  player.next();
  check(intercept.stage.decision && intercept.stage.b === original, "Lost initial target");
  player.next("spare");
  const deferred = intercept.index;
  player.tick(15, false);
  check(intercept.stage.deferred && !original.apoptotic && !original.hidden && original.lit && !player.unseen,
    "Sparing the target must leave the source unresolved");
  player.next();
  player.tick(20, false);
  check(intercept.stage.recall && original.apoptotic && bystander.spared && player.unseen === 3 &&
    intercept.log.slice(-3).every(e => e.away), "Wrong detour events or failed second chance");
  player.revisit(deferred);
  check(player.review.stage.deferred && player.review.stage.b.lit && intercept.stage.recall,
    "Review lost the choice or changed the outcome");
  for (const variant of ["unlicensed", "mismatch"]) {
    player.start(variant);
    check(!player.unseen, "New response inherited missed events");
    const negative = player.live;
    player.paused = true;
    player.tick(10);
    check(!negative.clock, "Paused run advanced");
    for (let n = 0; n < 40 && !negative.waiting; n++) player.next();
    check(negative.stage.a.type === "naive8" && negative.phase === 2 && negative.waiting &&
      negative.log.every(e => e.phase <= 2) && !negative.actors.airway.some(o => o.apoptotic),
      `Unprimed cells must not leave the node: ${variant}`);
  }
  const thymus = new Lumen.tissues.Tissue("thymus");
  while (thymus.story.stage.duration) thymus.next();
  const graduate = thymus.story.graduate;
  check(graduate.type === "naive8" && graduate.clone === "T08", "Expected a CD8 graduate");
  player.start("help", graduate);
  const linked = player.live;
  let entry, passenger;
  while (!linked.waiting) {
    if (linked.stage.a.type === "naive8") entry = linked.stage.a;
    if (linked.flight) passenger = linked.flight.player;
    check(!linked.stage.note.includes("T7"), "Default clone in the graduate's story");
    player.next();
  }
  check(entry.clone === graduate.clone && entry.primed && graduate.type === "naive8" &&
    passenger === linked.stage.a && passenger.clone === `${graduate.clone}.1` && passenger.type === "trm",
    "Wrong lineage after thymus, node or blood");
  player.next();
  const handoff = linked.log.findIndex(e => e.phase === 3);
  player.revisit(handoff);
  check(player.review.stage.a.clone === passenger.clone && player.review.stage.note.includes(graduate.clone) &&
    player.live === linked && linked.stage.a === passenger, "Replaying the handoff changed the graduate");
  player.revisit(linked.index);
  check(player.current.stage.a === passenger && linked.stage.b.peptide === passenger.tcr, "Lost graduate on recall");
  player.start("mismatch");
  while (!player.live.waiting) player.next();
  check(player.live.stage.a.clone === graduate.clone && !player.live.stage.a.primed, "Comparison lost the graduate");
  print(`PASS: connected response, ${events} events to memory, ${path.length} vessel sections, recall, review and two blocked routes`);
  print("PASS: CD8 graduate, linked priming, effector identity, recall and comparison");
})();
