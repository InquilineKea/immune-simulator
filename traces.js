"use strict";

Lumen.traces = (() => {
  const { V, smooth } = Lumen;
  const { add, dist, toward } = V;
  const { cell } = Lumen.tissues;
  const variants = {
    thymus: { cd8: "CD8 lineage", cd4: "CD4 lineage", neglect: "No recognition", deletion: "Strong self response", treg: "Regulatory fate" },
    node: { help: "CD4-assisted priming", unlicensed: "No CD40 signal", mismatch: "Wrong CD8 peptide", regulate: "Regulatory contact" },
    spleen: { rigid: "Rigid red cell", flexible: "Flexible red cell", capture: "B-cell response", unrelated: "Unrelated antigen" },
    airway: { clear: "Beating cilia", still: "Stalled cilia" },
    marrow: { platelets: "Platelet release" }
  };
  const touch = (a, b) => dist(a.pos, b.pos) <= a.radius + b.radius + 1.1;
  const stop = (duration, a, title, note, options) => ({ duration, a, title, note, ...options });
  const meet = (a, b, title, note, bonds, duration = 4.8) =>
    stop(duration, a, title, note, { b, effect: "contact", bonds });
  const travel = (a, pos, title, note, duration = 3.2) => stop(duration, a, title, note, { moves: [[a, pos]] });
  const classI = ["CD3", "MHC-I"], classII = ["CD3", "MHC-II"], costim = ["CD28", "CD86"];

  function* clearance(s, t, title, note) {
    const phagocyte = s.add("macro", add(t.pos, [-10, -3, 1]), 3.1);
    const origin = t.pos;
    t.apoptotic = true;
    yield stop(4.4, t, title, note, {
      b: phagocyte, effect: "apoptosis", moves: [[phagocyte, add(origin, [-3, 0, 0])]],
      animate(u) {
        t.size = 1 - 0.98 * smooth(0.14, 1, u);
        t.pos = toward(origin, phagocyte.pos, smooth(0.62, 1, u));
      }
    });
    t.hidden = true;
    yield stop(0, phagocyte, title, "The macrophage has cleared this thymocyte. It cannot enter blood. Compare another clone in the trace menu.");
  }

  function* thymus(s) {
    const lineage = s.variant === "cd8" ? 8 : 4, mhc = lineage === 8 ? classI : classII;
    const vessel = s.site.streams[0], t = s.add("progenitor", vessel.at(2/7));
    const cortex = s.add("ctec", [-16, 12, 1], 2.75, "Cortical epithelium");
    const medulla = s.add("mtec", [0, 1, -8], 2.75, "Medullary epithelium");
    const dc = s.add("dc1", [14, 0, -4], 2.7, "Thymic DC");
    t.clone = { cd8: "T08", cd4: "T04", treg: "T25", neglect: "T12", deletion: "T17" }[s.variant];
    t.corticalMatch = s.variant !== "neglect";
    t.strongSelf = s.variant === "deletion";
    t.regulatoryCues = s.variant === "treg";
    yield travel(t, [-25, 1, 2], "A precursor enters the thymus",
      "A marrow-derived precursor leaves blood near the cortex-medulla junction. Follow this cell as its surface changes.", 3.8);
    t.type = "dn";
    yield travel(t, [-32, 18, 0], "Double negative",
      "Neither CD4 nor CD8 is on the surface yet. The thymic epithelium supports early T-cell development and receptor assembly.", 4);
    t.type = "thymocyte";
    yield travel(t, [-22, 12, 1], "Double positive",
      "Now both CD4 and CD8 are visible. The developing T cell samples self peptides displayed by cortical epithelial cells.", 3.4);
    yield meet(t, cortex, "Positive selection", t.corticalMatch ?
      `A modest response to self peptide on MHC ${lineage === 8 ? "I" : "II"} supplies a survival signal. This clone will keep CD${lineage}.` :
      "Repeated sampling gives no useful self-MHC signal. The cell does not earn a survival signal.", t.corticalMatch ? [mhc] : []);
    if (!touch(t, cortex) || !t.corticalMatch) {
      yield* clearance(s, t, "Death by neglect", "A lack of survival signals leads to apoptosis. A cortical macrophage comes to clear the remains.");
      return;
    }
    t.type = "sp" + lineage;
    yield travel(t, [-6, 1, -8], `CD${lineage} single positive`,
      "The surviving cell moves toward the medulla. Recognizing self MHC is different from responding too strongly to self.", 4.5);
    yield meet(t, medulla, "A wider sample of self",
      "Medullary epithelial cells can display proteins usually made in distant tissues. This encounter is tolerated.", [mhc]);
    yield travel(t, [8, 0, -4], "Another self check",
      "Thymic dendritic cells also present self material. Strong reactions can trigger deletion; this is not a lesson from a mature helper.", 3.2);
    yield meet(t, dc, "Negative selection", t.strongSelf ?
      "This receptor reacts strongly to a different self peptide. Watch the cell shrink instead of leaving." :
      t.regulatoryCues ? "This CD4 clone gets a self signal plus supporting cues. One possible outcome is a regulatory fate." :
        "This example passes the self check. Many different contacts and maturation steps are compressed here.", [mhc]);
    if (touch(t, dc) && t.strongSelf) {
      yield* clearance(s, t, "Clonal deletion", "The self-reactive cell undergoes apoptosis. A macrophage removes it before it can leave the thymus.");
      return;
    }
    if (lineage === 4 && t.regulatoryCues && touch(t, dc)) {
      t.type = "treg";
      yield stop(4, t, "A regulatory path", "Signals including IL-2 support a FOXP3 program in some CD4 cells. CD25 is visible here; FOXP3 is inside the cell.");
    } else t.type = "naive" + lineage;
    yield travel(t, vessel.at(5/7), "Exit into blood",
      "After maturation, the cell can follow a sphingosine-1-phosphate (S1P) cue into a vessel near the junction.", 3.8);
    yield stop(2.8, t, "Leaving the thymus", "The cell enters circulation, not a direct tube to the lymph node.", {
      animate: u => { t.pos = vessel.at((5 + u) / 7); }
    });
    s.graduate = { type: t.type, clone: t.clone };
    yield stop(0, t, t.type === "treg" ? "A regulatory T cell leaves" : `Naive CD${lineage} graduate`,
      "Follow this same clone to a lymph node through a high endothelial venule. The intervening blood journey and further maturation are skipped.");
  }

  function* node(s, carrier) {
    const { visitor } = s, hev = s.site.streams[1];
    const incoming = s.add(visitor?.type || (s.variant === "regulate" ? "treg" : "naive8"), hev.at(0.42));
    incoming.clone = visitor?.clone;
    const dc = carrier || s.add(s.variant === "regulate" ? "dc2" : "cross", s.site.streams[0].at(0.12), 2.85, "Migratory DC");
    dc.cargo = "intact";
    yield stop(4.2, incoming, "From blood to the T zone",
      "A lymphocyte leaves the high endothelial venule. Separately, an antigen-bearing dendritic cell arrives from tissue via afferent lymph.",
      { moves: [[incoming, [-10,-3,5]], [dc, [-19,17,0]]] });
    yield travel(dc, [0,0,3], "An antigen carrier arrives",
      "The dendritic cell moves into the paracortex. The gold cargo is intact material; the smaller colored patches are processed peptides.", 4);
    dc.cargo = "peptide";
    if (incoming.type === "treg") {
      yield travel(incoming, [-6,0,3], "Regulatory surveillance", "This regulatory cell approaches a dendritic cell, not a developing thymocyte.");
      yield meet(incoming, dc, "Limiting costimulation", "CTLA-4 (CD152) can bind and remove CD86. Watch the dendritic cell lose a costimulatory ligand.", [["CD152", "CD86"]]);
      if (touch(incoming, dc)) { dc.type = "quiet"; dc.name = "Reduced CD86"; dc.restrained = true; }
      yield stop(0, incoming, "A quieter dendritic cell", "Inspect the dendritic cell. It still presents peptide on class II, but has less capacity to costimulate another T cell.", { b: dc });
      return;
    }
    const h = incoming.type === "naive4" ? incoming : s.add("naive4", [-15,4,-5]);
    const c = incoming.type === "naive8" ? incoming : s.add("naive8", [18,-4,8]);
    h.tcr = "helper"; c.tcr = carrier ? "amber" : "killer";
    dc.peptideII = "helper";
    dc.peptideI = s.variant === "mismatch" ? "other" : carrier ? carrier.sample : "killer";
    dc.b7 = 1;
    yield stop(3.5, h, "CD4 reads class II", "A matching helper precursor approaches. Its T-cell receptor recognizes peptide; CD4 supports the contact.",
      { moves: [[h, [-6,0,3]], [c, [12,-4,7]]] });
    yield meet(h, dc, "Priming the helper", "The helper sees matching peptide-MHC II and receives a second signal from CD86 through CD28.", [classII, costim]);
    if (touch(h, dc) && h.tcr === dc.peptideII && dc.b7) h.type = "active4";
    const license = h.type === "active4" && s.variant !== "unlicensed";
    yield meet(h, dc, license ? "CD4 licenses the DC" : "No CD40 signal",
      license ? "The activated helper displays CD40L (CD154). Binding CD40 boosts costimulation on this same dendritic cell." :
        "Peptide recognition alone does not license this DC. In this comparison the CD40 signal is missing.",
      license ? [classII, ["CD154", "CD40"]] : [classII], 5.3);
    if (touch(h, dc) && license) {
      dc.type = "dc1"; dc.name = "Licensed DC"; dc.b7 = 2; dc.licensed = true;
    }
    yield stop(4, dc, dc.licensed ? "More costimulation" : "Basal costimulation",
      "The same DC cross-presents a second peptide on MHC I. The CD8 cell has its own receptor and must make its own match.",
      { moves: [[h, [-11,3,-2]], [c, [6,0,3]]] });
    const match = c.tcr === dc.peptideI;
    yield meet(c, dc, "Naive CD8 checks class I", !match ?
      "Even a licensed DC cannot substitute for the right peptide. This CD8 receptor does not match." :
      dc.licensed ? "Peptide-MHC I matches. CD28 also receives strong costimulation from the licensed DC, not directly from the helper." :
        "The peptide matches, but costimulation is too weak for robust priming in this help-dependent example.",
      !match ? [] : dc.licensed ? [classI, costim] : [classI], 5.2);
    if (!touch(c, dc) || !match || !dc.licensed || dc.b7 < 2) {
      yield stop(0, c, "No robust CD8 priming", "This cell remains naive. Compare CD4-assisted priming. Other immune contexts can supply different activation signals.", { b: dc });
      return;
    }
    c.type = "primed8"; c.primed = true;
    yield travel(c, [12,2,5], "CD8 primed, not yet armed", "CD69 appears as an early activation marker. Expansion and differentiation would take days, not seconds.");
    const daughter = s.add("cd8", c.pos);
    daughter.name = "Effector descendant";
    daughter.clone = carrier ? `${c.clone}.1` : c.clone;
    daughter.tcr = c.tcr;
    yield stop(4.2, c, "Later, the clone expands", "The trace skips many divisions. An effector descendant can leave and search for the same peptide on other cells.",
      { b: daughter, moves: [[daughter, [19,2,4]]], animate: u => { daughter.size = smooth(0, 0.75, u); } });
    if (carrier) return daughter;
    yield stop(0, c, "Helper-assisted priming", "CD4 and CD8 read distinct peptides on one DC. Try changing the CD40 signal or the CD8 peptide in the trace menu.", { b: daughter });
  }

  function* spleen(s) {
    const route = s.site.streams[0];
    if (s.variant === "rigid" || s.variant === "flexible") {
      const r = s.add("red", route.at(0.34), 2.5, s.variant === "rigid" ? "Rigid red cell" : "Flexible red cell");
      const m = s.add("macro", [26,-17,4], 3.15, "Red pulp macrophage");
      r.rigid = s.variant === "rigid";
      yield stop(4, r, "From arteriole to open cord", "Blood leaves a small arterial branch and percolates through the red pulp outside a continuous vessel wall.", {
        animate: u => { r.pos = route.at(0.34 + 0.29 * u); }
      });
      yield stop(3.5, r, "A narrow return to blood", "To enter a venous sinus, red cells must deform between elongated lining cells. Compare a flexible and a rigid cell.", {
        animate: u => { r.pos = route.at(0.63 + 0.116 * u); }
      });
      if (r.rigid) {
        yield travel(m, add(r.pos, [-3.2,-4.7,0]), "Retained in the cord", "The stiff cell fails to pass. Retention increases the chance of clearance; stiffness is not an exact clock for cell age.");
        const p = r.pos;
        yield stop(4.6, m, "Macrophage uptake", "The macrophage surrounds the retained red cell. Its components, including iron, can be recovered.", {
          b: r, effect: "engulf", animate(u) { r.pos = toward(p, m.pos, smooth(0.25, 1, u)); r.size = 1 - smooth(0.28, 1, u); }
        });
        r.hidden = true; m.cleared = true;
        yield stop(0, m, "Cleared in red pulp", "Other red cells are still passing. Try the flexible cell or follow a blood-borne antigen into white pulp.");
      } else {
        yield stop(5, r, "Deforming at the slit", "The flexible membrane changes shape as the cell slips between the sinus lining cells.", {
          animate(u) {
            const v = 0.746 + 0.135 * u;
            r.pos = route.at(v);
            r.squeeze = smooth(0.746, 0.773, v) * smooth(0.83, 0.79, v);
          }
        });
        r.passed = true;
        yield stop(0, r, "Back in venous blood", "This red cell passes the filter. The rigid example follows a different path at the same slit.");
      }
      return;
    }
    const particle = s.add("cargo", route.at(0.25), 1.55, "Intact antigen");
    const b = s.add("bcell", [5,14,2]), helper = s.add("tfh", [-9,7,1]);
    particle.antigen = s.variant === "capture" ? "gold" : "blue";
    b.bcr = "gold";
    yield stop(4, particle, "Blood-borne antigen", "Material reaches the edge of a white pulp follicle. The human perifollicular region is not a mouse-style marginal sinus.", {
      animate: u => { particle.pos = route.at(0.25 + u * 0.22); }
    });
    yield stop(3.5, b, "Sampling intact material", "A B cell tests the intact particle with its B-cell receptor. A peptide on MHC is a different signal.",
      { moves: [[particle, [11,9,2]], [b, [6.6,9,2]]] });
    if (b.bcr !== particle.antigen || !touch(b, particle)) {
      yield stop(0, b, "Wrong antigen", "The B-cell receptor cannot capture this particle. No matching peptide is presented to the helper.", { b: particle });
      return;
    }
    yield stop(3.6, b, "Capture and processing", "The B cell takes in the matching antigen, processes it and displays a peptide on MHC II.", {
      b: particle, effect: "engulf", moves: [[particle, b.pos]], animate: u => { particle.size = 1 - smooth(0.27, 0.9, u); }
    });
    particle.hidden = true; b.cargo = "peptide";
    yield travel(b, [-3.2,7,1], "Toward the T-B border", "The B cell moves toward a helper at the border of the follicle and T-cell sheath.");
    yield meet(b, helper, "Linked recognition", "A matching follicular helper reads the displayed peptide and delivers CD40L help.", [["MHC-II", "CD3"], ["CD40", "CD154"]]);
    if (touch(b, helper) && b.cargo === "peptide") {
      b.type = "blast"; b.cargo = null;
      yield stop(0, b, "An antibody-secreting descendant", "After expansion and differentiation, a plasmablast releases antibodies. This is one possible outcome of B-cell help.", { effect: "antibody" });
    }
  }

  function* airway(s) {
    const g = s.add("goblet", [0,0,5], 2.95), c = s.add("cilia", [6,0,5], 2.8, "Ciliated neighbor");
    const ilc = s.add("ilc2", [-6,-8,5], 2.25), e = s.add("eos", [5,-9,4], 2.45);
    const dust = s.add("cargo", [2,17,6], 1.1, "Inhaled particle");
    yield stop(4, g, "A mucus-making neighbor", "The cup-shaped goblet cell is part of the airway lining. The pale granules at its top hold mucins. Cilia beat on neighboring cells.", { b: c });
    yield stop(3.7, c, "An epithelial alarm", "Stress at the lining can release IL-33. An ILC2 under the epithelium senses the signal through ST2.", { b: ilc, effect: "signal" });
    ilc.active = true;
    yield stop(3.8, ilc, "One signal, several responders", "An activated ILC2 can release IL-5 to support eosinophils, and IL-13 to promote a mucus response.", { b: e, effect: "signal" });
    e.lit = 1;
    yield stop(3.6, ilc, "IL-13 reaches the lining", "This is one way to enhance mucus production. Goblet cells also secrete at baseline.", { b: g, effect: "signal" });
    g.secreting = true;
    yield stop(4.1, g, "Mucins unfold", "The secretory granules open toward the lumen. Released mucins hydrate and form a gel that catches the falling gold particle.", {
      b: dust, effect: "mucus", moves: [[dust, [2,8,6]]]
    });
    dust.trapped = g.secreting && dust.pos[1] <= 8.5;
    yield stop(6, dust, s.world.stalled ? "Caught, but not cleared" : "The mucociliary escalator",
      s.world.stalled ? "The mucus catches the particle, but the cilia are still. Watch how little progress the particle makes." :
        "Coordinated strokes carry the mucus and its trapped cargo toward the throat. The goblet cell stays anchored.",
      { animate: u => { if (dust.trapped && !s.world.stalled) dust.pos = s.site.streams[0].at(0.52 + 0.32 * u); } });
    dust.cleared = dust.pos[0] > 30;
    yield stop(0, dust, dust.cleared ? "Carried downstream" : "Particle retained",
      "Compare beating and stalled cilia in the trace menu. The two runs change transport, not the ability to trap a particle.");
  }

  function* marrow(s) {
    const mk = s.add("mega", [0,5,3], 5.15);
    yield stop(4, mk, "A giant beside a sinusoid", "Megakaryocytes extend thin processes toward marrow blood. Nearby precursors are responding to local stromal cues.");
    yield stop(5, mk, "Proplatelets extend", "Beaded extensions reach into the sinusoid. A platelet comes from megakaryocyte cytoplasm, not from a dividing red cell.", {
      animate: u => { mk.extension = smooth(0, 0.95, u); }
    });
    const vessel = s.site.streams[0], p = s.add("platelet", vessel.at(0.5), 1);
    yield stop(3.2, mk, "Platelet release", "Small fragments separate into the flowing blood. Several stages of platelet production are compressed here.",
      { b: p, animate: u => { p.pos = vessel.at(0.5 + 0.071 * u); } });
    yield stop(4, p, "Traveling in blood", "Compare the platelet's CD41 and CD61 with the large parent cell. These are two parts of one integrin.", {
      animate: u => { p.pos = vessel.at(0.571 + 0.27 * u); }
    });
    yield stop(0, p, "A fragment in circulation", "Look for the lymphoid or myeloid progenitor with Find cells, or follow a new platelet.");
  }

  class Trace {
    actors = [];
    index = -1;
    constructor(world, variant, visitor, program = ({ thymus, node, spleen, airway, marrow })[world.id]) {
      this.world = world;
      this.site = world.site;
      this.variant = variant || Object.keys(variants[world.id])[0];
      this.visitor = visitor;
      this.sequence = program(this);
      this.enter();
    }
    add(type, pos, radius = 2.55, name) {
      const o = cell(type, pos, radius, name);
      this.actors.push(o);
      return o;
    }
    enter() {
      this.index++;
      this.age = this.progress = 0;
      this.stage = this.sequence.next().value;
      this.moves = (this.stage.moves || []).map(([o, to]) => [o, o.pos, to]);
      this.stage.animate?.(0);
    }
    step(dt) {
      if (!this.stage.duration) return;
      this.age += dt;
      this.progress = Math.min(1, this.age / this.stage.duration);
      for (const [o, from, to] of this.moves) o.pos = toward(from, to, smooth(0, 1, this.progress));
      this.stage.animate?.(this.progress);
      if (this.progress === 1) this.enter();
    }
  }
  return { Trace, variants, stop, travel, meet, node, touch };
})();
