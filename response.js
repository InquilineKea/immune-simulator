"use strict";

Lumen.response = (() => {
  const { V, smooth, clamp, tissues, traces, circulation } = Lumen;
  const { add } = V;
  const { Trace, stop, meet, travel, node, touch } = traces;
  const phases = ["Airway", "Lymph", "Node", "Exit", "Blood", "Return", "Memory"];
  const variants = { help: "Full response", unlicensed: "No CD40 signal", mismatch: "Wrong CD8 peptide" };
  const dt = 1 / 30;
  const legs = [
    ["inlet", "Lymph joins venous blood", "A lymphatic duct empties near the neck. Follow the effector through the brachiocephalic vein and superior vena cava."],
    ["trunk", "Through the right heart", "Venous blood fills the right atrium. Watch the cell pass through the tricuspid valve and right ventricle."],
    ["la", "Through the lungs", "The pulmonary circuit carries the effector past air sacs. It stays in blood here. The target is in the airway wall, not this gas exchange bed."],
    ["root", "Through the left heart", "A pulmonary vein delivers the cell to the left atrium. The left ventricle pumps it toward the aorta."],
    ["bronchialTrunk", "A branch off the aorta", "Follow one possible pass through the arch and descending aorta. Flow carries this cell; it cannot steer toward a distant organ."],
    [null, "The bronchial supply", "A systemic artery supplies the airway wall. After a capillary, the cell can respond to local cues on the venule."]
  ];

  function* blood(run, cell) {
    const flight = run.flight = new circulation.Flight("airway", { flow: 2 }, "rightBC", cell.type);
    flight.player = cell;
    flight.place();
    flight.ride();
    for (const [until, title, note] of legs) {
      // The vessel network, not a timer, determines arrival at each landmark.
      const start = cell.pos[2];
      let length = -flight.s;
      for (const id of flight.route) {
        if (id === until) break;
        const n = circulation.vessels[id];
        length += n.site === "airway" ? n.start + n.span * 0.65 : n.length;
      }
      yield stop(0, cell, title, note, { until, start, length });
    }
    run.flight = null;
  }

  function contact(effector, cell, title, note) {
    const match = touch(effector, cell) && effector.tcr === cell.peptide;
    const stage = meet(effector, cell, title, note, match ? [["CD3", "MHC-I"]] : [], 8);
    stage.decision = match ? "engage" : "spare";
    return stage;
  }

  function* sequence(run, s) {
    const { clone } = s.visitor;
    const airway = tissues.organs.airway, [, venule, drain] = airway.streams;
    const lymph = tissues.organs.node.streams[0];
    s.actors = run.actors.airway;
    const target = s.add("cilia", [12,0,10.4], 2.9, "Infected cell");
    const neighbor = s.add("cilia", [18,0,10.4], 2.9, "Bystander");
    target.peptide = "amber";
    neighbor.peptide = "self";
    target.lit = 1;
    const macrophage = s.add("macro", [4,-6,11], 2.85);
    const dc = s.add("cross", [-2,-9,14], 2.7, "Migratory DC");
    dc.clone = "D4";
    const recruit = s.add("neutrophil", venule.at(0.22), 2.1);
    const edge = s.add("endo", add(venule.at(0.54), [0,4.6,0]), 1.5, "Vessel lining");
    yield stop(6, target, "An airway cell raises the alarm", run.graduate ?
      `A model viral infection stresses a ciliated cell. Follow the alarm to the draining node, where thymus graduate ${clone} will arrive separately from blood.` :
      "A model viral infection stresses a ciliated cell. Nearby sentinels respond. Follow the signal, then the cells that carry this response through the body.",
      { b: macrophage, effect: "signal" });
    macrophage.lit = 1;
    yield stop(5, macrophage, "The local vessel responds",
      "Signals from resident cells help activate the bronchial venule. A passing neutrophil slows and adheres to its lining.",
      { b: edge, effect: "signal", animate: u => { recruit.pos = add(venule.at(0.22 + 0.32 * u), [0, u * 1.3, 0]); } });
    yield stop(5, recruit, "Early help arrives",
      "The neutrophil crosses the vessel wall. It can help clear debris. A different cell, dendritic cell D4, will carry information to a node.",
      { b: edge, moves: [[recruit, [7,-9,-4]], [dc, [5,-7,12]]] });
    const sample = s.add("cargo", [11,-4,11], 1.12, "Cell material");
    yield stop(5, dc, "D4 takes a sample",
      "D4 takes up material from infected epithelium. The gold flecks mark antigen, not a live virus travelling in the dendritic cell.",
      { b: sample, effect: "capture", moves: [[sample, dc.pos]], animate: u => { sample.size = 1 - smooth(0.45, 1, u); } });
    sample.hidden = true;
    dc.sample = target.peptide;
    dc.cargo = "intact";
    run.phase = 1;
    yield travel(dc, drain.at(0), "Into a lymphatic",
      "The green vessel drains the airway. D4 enters an afferent lymphatic, not the red blood vessel below it.", 4);
    yield stop(5, dc, "Leaving the airway",
      "D4 follows the lymphatic toward a draining node. Watch for D4 on the other side. The distance between these two cutaways is compressed.",
      { animate: u => { dc.pos = drain.at(u); } });

    s.actors.splice(s.actors.indexOf(dc), 1);
    run.site = "node";
    s.site = tissues.organs.node;
    s.actors = run.actors.node;
    s.actors.push(dc);
    yield stop(4, dc, "Under the node capsule",
      "Afferent lymph delivers D4 to a sinus just below the capsule. The cell will leave the stream and enter the T-cell zone.",
      { animate: u => { dc.pos = lymph.at(0.12 * u); } });
    run.phase = 2;
    // Share the local trace's recognition gates. Failed priming ends at the
    // actual contact, before there is a daughter to send through the blood.
    const daughter = yield* node(s, dc);
    const tag = daughter.clone;
    run.phase = 3;
    yield travel(daughter, lymph.at(0.8), "Follow the daughter",
      `${tag} is an effector descended from the primed ${clone} clone. D4 stays in the node. The daughter heads for an exit sinus.`, 5);
    yield stop(5, daughter, "Efferent lymph",
      `${tag} leaves at the hilum. Downstream lymphatics and the duct to a vein are compressed. This is not a direct vein out of the node.`,
      { animate: u => { daughter.pos = lymph.at(0.8 + 0.2 * u); } });
    s.actors.splice(s.actors.indexOf(daughter), 1);
    run.phase = 4;
    yield* blood(run, daughter);

    run.phase = 5;
    run.site = "airway";
    s.site = airway;
    s.actors = run.actors.airway;
    s.actors.push(daughter);
    yield stop(5, daughter, "Back at the bronchial venule",
      `This is the same airway that sent D4. Signals on the activated lining help ${tag} arrest near the original alarm.`,
      { b: edge, animate: u => { daughter.pos = add(venule.at(0.42 + 0.12 * u), [0, 0.8 * u, 0]); } });
    yield travel(daughter, [18,-6,10.4], "Out of blood",
      `${tag} crosses the endothelium and approaches the airway lining. Homing brings it to the area, not necessarily to the right cell.`, 5);
    const first = contact(daughter, neighbor, "Check the neighbour",
      `This neighbour displays MHC I, but its peptide does not match ${tag}'s receptor.`);
    yield first;
    neighbor.spared = daughter.tcr !== neighbor.peptide;
    const blocked = first.choice === "engage";
    yield travel(daughter, [12,-6,10.4], blocked ? "No synapse forms" : "Return to the alarm", blocked ?
      "Even with an alarm nearby, this CD8 cell cannot deliver a hit without the matching peptide. The neighbour is safe." :
      "The neighbour is spared. The next cell is the original source. Its surface markers look similar, but the peptide on MHC I is different.", 4);
    const second = contact(daughter, target, "A matching contact",
      `${tag} recognises the peptide that D4 cross-presented. Inspect the T-cell receptor facing peptide-MHC I.`);
    yield second;
    if (second.choice === "spare") {
      yield stop(0, daughter, "The alarm persists",
        "You spared the matching cell. It is still signalling, so this example has not reached repair or memory. Re-engage to check the contact again.",
        { b: target, deferred: true });
    }
    if (!touch(daughter, target) || daughter.tcr !== target.peptide) {
      yield stop(0, daughter, "No matching contact", "Without recognition at contact, the effector moves on.");
      return;
    }
    yield stop(4, daughter, "A focused response",
      "The effector directs granules at the matching cell, triggering apoptosis. The adjacent bystander remains intact.",
      { b: target, effect: "kill" });
    target.apoptotic = true;
    target.lit = 0;
    target.name = "Dying epithelium";
    yield stop(5, macrophage, "Clearing the remnant",
      "The macrophage takes up the dying cell. Clearing debris helps turn down local inflammation; it does not prove the entire infection is gone.",
      { b: target, effect: "engulf", moves: [[daughter, [19,-8,12]], [target, macrophage.pos]],
        animate: u => { target.size = 1 - smooth(0, 1, u); } });
    target.hidden = true;
    macrophage.lit = 0;
    const repaired = s.add("cilia", target.home, 2.9, "Replacement cell");
    yield stop(5, repaired, "Repairing the lining",
      "Later, epithelial renewal closes the gap. This replacement is a new cell, not the cell that died. Many steps in repair are omitted.",
      { b: neighbor, animate: u => { repaired.size = 0.12 + 0.88 * smooth(0, 1, u); } });
    run.phase = 6;
    daughter.type = "trm";
    daughter.name = "Resident memory";
    yield stop(0, daughter, "A memory stays behind",
      `One possible fate: ${tag} persists locally as a memory CD8 cell. Inspect its changed surface, or test a later encounter with the same peptide.`,
      { b: repaired, recall: true });
    const later = s.add("host", [25,-7,11], 2.65, "Later target");
    later.peptide = target.peptide;
    yield meet(daughter, later, "Recognition on a later visit",
      `${tag} is already in the tissue. The same receptor can recognise a matching peptide again without replaying the initial trip through the node.`,
      [["CD3", "MHC-I"]], 5);
    if (touch(daughter, later) && daughter.tcr === later.peptide) {
      yield stop(5, daughter, "A local recall signal",
        "The resident cell signals nearby immune cells. This is one example of recall, not a guarantee of lasting protection.",
        { b: macrophage, effect: "signal", moves: [[macrophage, [13,-7,12]]] });
    }
    yield stop(0, daughter, "From alarm to recall",
      `D4 carried the sample, ${clone} expanded and ${tag} returned. Open the timeline to revisit a hand-off or compare a failed priming contact.`, { b: macrophage });
  }

  class Run {
    site = "airway";
    phase = 0;
    actors = { airway: [], node: [] };
    log = [];
    clock = 0;
    constructor(variant, graduate) {
      this.variant = variant;
      this.graduate = graduate;
      const visitor = graduate || { type: "naive8", clone: "T7" };
      this.trace = new Trace({ site: tissues.organs.airway }, variant, visitor, s => sequence(this, s));
      this.record();
    }
    get stage() { return this.trace.stage; }
    get index() { return this.trace.index; }
    get waiting() { return !this.flight && !this.stage.duration; }
    siteOf(cell) {
      if (this.flight && this.flight.player === cell) return "blood";
      return Object.keys(this.actors).find(site => this.actors[site].includes(cell));
    }
    record() {
      const { a, b, title } = this.stage;
      const tag = o => o?.clone && `${o.clone} / ${Lumen.residents.names(o)}`;
      this.log.push({ phase: this.phase, title, actor: tag(a) || tag(b) || Lumen.residents.names(a) });
    }
    step() {
      if (this.waiting) return;
      this.clock += dt;
      const stage = this.stage, f = this.flight;
      if (f) {
        f.step(dt);
        this.trace.progress = clamp((stage.start - f.player.pos[2]) / stage.length);
        if (f.node.id === stage.until || f.docked) this.trace.enter();
      } else this.trace.step(dt);
      if (this.stage !== stage) this.record();
    }
    next(choice) {
      if (this.waiting) {
        if (!this.stage.recall && !this.stage.deferred) return;
        this.trace.enter();
        this.record();
        return;
      }
      const stage = this.stage;
      if (stage.decision && (choice === "spare" || choice === "engage")) {
        stage.choice = choice;
        this.log.at(-1).choice = choice;
      }
      for (let i = 0; i < 60 / dt && this.stage === stage; i++) this.step();
      if (this.stage === stage) throw Error(`Unreachable response stop after ${stage.title}`);
    }
  }

  class Player {
    paused = false;
    rate = 1;
    debt = 0;
    unseen = 0;
    get current() { return this.review || this.live; }
    get decision() { return !this.review && this.live?.stage.decision; }
    start(variant = "help", graduate = this.live?.graduate) {
      if (graduate && graduate.type !== "naive8") throw Error("Only a naive CD8 graduate can enter this response");
      this.live = new Run(Object.hasOwn(variants, variant) ? variant : "help", graduate);
      this.review = null;
      this.paused = false;
      this.debt = 0;
      this.unseen = 0;
    }
    tick(time, following = true) {
      if (!this.live || this.paused || this.review || this.live.waiting) return 0;
      const before = this.live.log.length;
      this.debt += time * this.rate;
      let steps = 0;
      while (this.debt >= dt) {
        this.live.step();
        this.debt -= dt;
        steps++;
      }
      if (!following) {
        for (let i = before; i < this.live.log.length; i++) this.live.log[i].away = true;
        this.unseen += this.live.log.length - before;
      }
      return steps;
    }
    // Only reconstruct the tracked cells and flight. A historical contact
    // never mutates the live run or rewinds unrelated tissue residents.
    revisit(index) {
      if (!this.live.log[index]) return;
      this.review = null;
      if (index === this.live.index) return;
      const past = new Run(this.live.variant, this.live.graduate);
      for (let i = 0; i < index; i++) past.next(this.live.log[i].choice);
      for (let i = 0; i < 30 && !past.waiting; i++) past.step();
      this.review = past;
    }
    next(choice) {
      if (this.review) this.revisit(this.review.index + 1);
      else if (this.live.waiting && !this.live.stage.recall && !this.live.stage.deferred) this.start("help");
      else this.live.next(choice);
    }
  }

  return { Player, phases, variants };
})();
