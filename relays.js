"use strict";

Lumen.relays = (() => {
  const { V, clamp, markers } = Lumen;
  const { sub, mad, unit, len, dist, toward } = V;
  const { cells } = markers;
  const actor = (type, pos, traits) => ({ type, pos, ...traits });
  const step = (zone, pilot, partners, action, title, hint, signal, result, bonds = []) =>
    ({ zone, pilot, partners: partners.split(" "), action, title, hint, signal, result, bonds });
  // Ordered pilot first, partner second. CD3 represents the TCR-CD3
  // complex in both the contact view and the membrane atlas.
  const recognition = ["CD3", "MHC-II"], help = ["CD154", "CD40"];

  // Shared actor IDs preserve cell identity when control passes between partners.
  // The gold native antigen yields a mint peptide after B-cell processing.
  // These are separate recognition tokens, not molecular sequences.
  const journeys = {
    helper: {
      name: "Helper T zone", place: "Lymph node", fog: "103848",
      cast: {
        t: actor("helper", [-5, 0, 15], { tcr: "mint" }),
        dc: actor("dc2", [2, 3, -10], { peptide: "mint", name: "Migratory dendritic cell" }),
        other: actor("dc2", [-17, 2, -8], { peptide: "blue", name: "Second dendritic cell" }),
        quiet: actor("quiet", [13, -5, -3], { peptide: "mint", name: "Resting dendritic cell" }),
        b: actor("bcell", [28, -1, -18], { bcr: "amber" }),
        fdc: actor("fdc", [25, 2, -40], { cargo: "amber", yields: "mint" }),
        second: actor("fdc", [40, -4, -34], { cargo: "blue", yields: "blue" }),
        sister: actor("tmem", [0, 0, 0], { hidden: true }),
        plasma: actor("plasma", [0, 0, 0], { hidden: true }),
        memory: actor("bmem", [0, 0, 0], { hidden: true }),
        antigen: actor("cargo", [9, -1, -66], { cargo: "amber", name: "Matching antigen" })
      },
      steps: [
        step("Paracortex", "t", "dc other quiet", "Prime CD4", "Find a dendritic cell",
          "Approach a presenter and scan its peptide. A match alone is not enough.",
          "TCR + CD4 / MHC II   &   CD28 / CD86", "A primed CD4 clone expands. Follow a B cell sampling the same material separately.",
          [recognition, ["CD28", "CD86"]]),
        step("B-cell follicle", "b", "fdc second", "Capture", "Bind intact antigen",
          "The follicular dendritic cell holds intact material. Test it with the B-cell receptor.",
          "BCR / native antigen", "The B cell takes up the gold protein, then displays a peptide from it (mint) on MHC II."),
        step("T-B border", "b", "t", "Request help", "Meet the primed helper",
          "Return to the edge of the follicle. The helper checks a peptide from the material you captured.",
          "CD40L (CD154) / CD40   +   IL-21", "The helper recognizes the displayed peptide. Contact and IL-21 support expansion of this B-cell clone.",
          [["MHC-II", "CD3"], ["CD40", "CD154"]]),
        step("Germinal center", "t", "b", "Give help", "Support a selected B cell",
          "You are back in the helper. This B cell has collected more antigen and is presenting again.",
          "TCR / MHC II   +   CD40 help", "After many rounds of selection, different descendants become plasma and memory cells.",
          [recognition, help]),
        step("Medullary cord", "plasma", "antigen", "Secrete", "Follow the antibodies",
          "A plasma cell releases Y-shaped antibodies. Watch their tips bind matching material. A memory B cell remains.",
          "Antibody / intact antigen", "The plasma cell secretes antibodies. Its sister memory B cell retains the same specificity for a later encounter.")
      ]
    },
    cleanup: {
      name: "Tissue cleanup", place: "Inflamed stroma", fog: "173b3b",
      cast: {
        t: actor("th1", [-7, 1, 14], { tcr: "amber" }),
        m: actor("macro", [0, 3, -10], { peptide: "amber" }),
        coated: actor("cargo", [10, 0, -32], { name: "Coated particle", coated: true, complement: true }),
        granulocyte: actor("neutrophil", [-12, -5, -21]),
        fragment: actor("cargo", [-15, 1, -43], { name: "Complement-tagged debris", complement: true }),
        reg: actor("treg", [-4, 3, -45]),
        dc: actor("dc2", [6, 1, -63])
      },
      steps: [
        step("Helper contact", "t", "m", "Boost uptake", "Help a macrophage",
          "A type 1 helper recognizes a displayed peptide. Deliver a local cue instead of a broad alarm.",
          "CD40L (CD154) / CD40   +   IFN-\u03b3", "The macrophage receives contact and cytokine signals. Now follow it to a tagged particle.",
          [recognition, help]),
        step("Opsonization", "m", "coated", "Engulf", "Read the antibody coat",
          "The antibody tips bind the particle. Macrophage Fc receptors recognize the exposed stems.",
          "CD64 / IgG   +   CD11b / iC3b", "The macrophage wraps and takes up coated material."),
        step("Complement", "granulocyte", "fragment", "Engulf", "Follow a neutrophil",
          "Complement fragments also tag debris. Find the green coating with a complement receptor.",
          "CR3 / iC3b", "The neutrophil engulfs the particle. Complement is a family of proteins, not a cell."),
        step("Regulation", "reg", "dc", "Restrain", "Put a brake on priming",
          "A regulatory T cell can limit the costimulation offered by a dendritic cell.",
          "CTLA-4 / CD86", "Less costimulation is available to other T cells. Regulation reduces the chance of collateral injury.",
          [["CD152", "CD86"]])
      ]
    },
    nk: {
      name: "NK patrol", place: "Barrier tissue", fog: "302641",
      cast: {
        nk: actor("nk", [-6, -1, 13]),
        intact: actor("host", [1, 2, -9], { inhibitory: true, stress: true, name: "Tissue cell A" }),
        low: actor("host", [14, -1, -27], { inhibitory: false, stress: false, name: "Tissue cell B" }),
        stressed: actor("host", [2, 3, -48], { inhibitory: false, stress: true, name: "Tissue cell C" }),
        pdc: actor("pdc", [-10, 4, -8])
      },
      steps: ["Check inhibition", "Is low MHC I enough?", "Weigh both signals"].map((title, i) =>
        step("NK checkpoint", "nk", ["intact", "low", "stressed"][i], "Engage", title,
          "Scan for stress and inhibitory cues. Here, only strong stress with weak inhibition permits release.",
          "KIR / class I   +   NKG2D / stress", [
            "Self MHC I supplied a strong brake. This stressed neighbor was spared.",
            "Weak inhibition alone did not trigger an attack. There was too little activation.",
            "Stress outweighed inhibition. The NK cell released granules without a peptide-specific TCR."
          ][i], i === 0 ? [["KIR", "MHC-I"]] : []))
    },
    allergy: {
      name: "Allergy", place: "Sensitized airway", fog: "2c3442",
      cast: {
        mast: actor("mast", [-5, -2, 9]),
        allergen: actor("cargo", [0, 1, 4], { name: "Allergen", cargo: "amber" }),
        baso: actor("baso", [-14, -2, -2]),
        more: actor("cargo", [2, 3, -22], { name: "More allergen", cargo: "amber" }),
        th2: actor("th2", [10, 1, -21]),
        eos: actor("eos", [3, 4, -42])
      },
      steps: [
        step("Resident sentinel", "mast", "allergen", "Crosslink", "Bridge two IgE antibodies",
          "Here mast cells already carry IgE. A harmless allergen bridges antibodies held by high-affinity receptors.",
          "IgE / Fc\u03b5RI   +   histamine", "Granules release histamine into tissue. This alarm can be costly even without an infection."),
        step("Recruited responder", "baso", "more", "Release IL-4", "Meet a basophil",
          "A recruited basophil also carries IgE. Compare its CD123 with the resident mast cell's CD117.",
          "IgE / Fc\u03b5RI   +   IL-4", "This basophil releases mediators including IL-4, supporting a type 2 response."),
        step("Later response", "th2", "eos", "Send IL-5", "Support an eosinophil",
          "A type 2 helper releases IL-5. Follow the signal to its receptor on the eosinophil.",
          "IL-5 / CD125", "IL-5 supports eosinophil survival. Prolonged inflammation can injure the airway.")
      ]
    },
    thymus: {
      name: "Thymus", place: "T-cell development", fog: "292946",
      cast: {
        developing: actor("thymocyte", [-6, 0, 13]),
        cortex: actor("tec", [1, 3, -10], { name: "Cortical epithelial cell" }),
        medulla: actor("tec", [9, 1, -36], { name: "Medullary epithelial cell" }),
        reactive: actor("helper", [-12, 1, -22], { name: "Self-reactive thymocyte", strong: true })
      },
      steps: [
        step("Cortex", "developing", "cortex", "Select", "Test both coreceptors",
          "This developing T cell has CD4 and CD8. Its receptor engages a self peptide on MHC II weakly but usefully.",
          "Positive selection / MHC II", "This example enters the CD4 lineage. Its CD8 coreceptor is no longer displayed.", [recognition]),
        step("Medulla", "developing", "medulla", "Continue", "Test self recognition",
          "Compare the single-positive cell with its earlier surface. Strong self recognition here could prevent exit.",
          "Self peptide / MHC II", "The surviving CD4 cell can leave as a naive helper. Follow a different thymocyte for comparison.", [recognition]),
        step("Medulla", "reactive", "medulla", "Observe", "A strongly reactive cell",
          "This other clone responds strongly to self. Watch one possible outcome of negative selection.",
          "Strong self recognition", "This self-reactive clone undergoes deletion. Some other developing cells instead become regulatory T cells.", [recognition])
      ]
    }
  };

  const recallSteps = [
    step("Recall / Follicle", "memory", "second fdc", "Capture", "Which antigen looks familiar?",
      "Later, pilot the memory B cell. Its receptor still recognizes the original antigen. Compare two follicular dendritic cells.",
      "Memory BCR / native antigen", "The memory B cell takes up familiar material and displays a peptide on MHC II."),
    step("Recall / T-B border", "memory", "sister", "Present", "Find the memory T cell",
      "Meet a CD4 memory cell descended from the first helper. Does its T-cell receptor recognize the displayed peptide?",
      "Peptide-MHC II / TCR + CD4", "The B cell bound intact antigen. The memory T cell recognized a peptide from it. This is recognition, not antibody secretion.",
      [["MHC-II", "CD3"]])
  ];

  function radius(type) {
    if (type === "cargo") return 1.9;
    if (type === "host" || type === "macro" || type === "mast") return 3.85;
    return cells[type].shape === 2 ? 2.75 : 3.1;
  }
  function carries(a, id) { return cells[a.type]?.markers.some(m => m.id === id); }
  class Relay {
    time = 0;
    index = 0;
    choice = 0;
    follow = false;
    read = false;
    scan = 0;
    progress = 0;
    message = "";
    history = [];
    complete = false;
    recalling = false;
    constructor(id = "helper") {
      this.id = id;
      this.path = journeys[id];
      this.actors = {};
      for (const [key, a] of Object.entries(this.path.cast)) {
        this.actors[key] = { ...a, pos: a.pos.slice(), key, radius: radius(a.type) };
      }
    }
    get showFates() { return this.id === "helper" && this.complete && !this.recalling; }
    recall() {
      if (!this.showFates) return;
      this.recalling = true;
      this.complete = false;
      this.index = 0;
      this.actors.sister.destination = [6, 2, -24];
    }
    get steps() { return this.recalling ? recallSteps : this.path.steps; }
    get step() { return this.steps[this.index]; }
    get pilot() { return this.actors[this.step.pilot]; }
    get target() { return this.actors[this.step.partners[this.choice]]; }
    get distance() { return dist(this.pilot.pos, this.target.pos); }
    get contact() { return this.pilot.radius + this.target.radius + 0.32; }
    get close() { return this.distance < this.contact + 1.65; }
    get remote() { return this.step.pilot === "plasma" || this.step.pilot === "th2"; }
    get moving() { return this.pilot.destination || this.target.destination; }
    get inRange() { return !this.moving && (this.close || this.remote && this.distance < 24); }
    get nkAttack() { return this.target.stress && !this.target.inhibitory; }
    get block() {
      const { t, b, m } = this.actors, a = this.target;
      if (this.id === "helper") {
        if (a.type === "fdc") {
          return this.pilot.bcr === a.cargo ? "" : "This antigen does not bind your BCR. Try the other cell.";
        }
        if (this.recalling) {
          return this.pilot.peptide === a.tcr && carries(this.pilot, "MHC-II") ? "" : "The memory T cell does not recognize this peptide.";
        }
        if (this.index === 0) {
          if (t.tcr !== a.peptide) return "Different peptide. Try another presenter.";
          if (!carries(a, "CD86") || !carries(t, "CD28")) return "Peptide matches, but no CD86 signal. Try another presenter.";
        }
        if ((this.index === 2 || this.index === 3) && (!t.primed || b.peptide !== t.tcr ||
          !carries(t, "CD154") || !carries(b, "CD40") || !carries(b, "MHC-II"))) {
          return "No linked recognition. The B cell cannot receive help.";
        }
        if (this.index === 3 && !b.helped) return "This B cell has not received helper contact.";
        if (this.index === 4 && this.pilot.specificity !== a.cargo) return "The antibody does not match.";
      }
      if (this.id === "cleanup") {
        if (!this.index && m.peptide !== t.tcr) return "The helper does not recognize this peptide.";
        if (this.index === 1 && !m.activated) return "The macrophage has not received help.";
      }
      return "";
    }
    get reading() {
      if (this.block) return this.block;
      if (this.id === "nk") return `Stress ${this.target.stress ? "high" : "low"} / MHC I ${this.target.inhibitory ? "retained" : "low"}. Engage or spare?`;
      if (this.recalling) return this.index ? "The displayed peptide matches the memory T cell's receptor." :
        "The same intact antigen fits this memory cell's BCR. Capture it for processing.";
      if (this.id === "helper") return [
        "Peptide matches on MHC II. CD86 can now engage CD28.",
        "The intact antigen fits this BCR. Take it up for processing.",
        "The peptide matches the primed helper. CD40 can receive help.",
        "The B cell presents again. Support expansion of this clone.",
        "The antibody tips fit this antigen. Release a wave of antibodies."
      ][this.index];
      if (this.id === "thymus") return this.pilot.strong ? "Strong self recognition. This clone will not exit." :
        this.index ? "No strong reaction to this self peptide." : "Weak but useful recognition of class II MHC.";
      return this.step.signal;
    }
    nextPartner() {
      if (this.progress || this.complete || this.step.partners.length < 2) return;
      this.choice = (this.choice + 1) % this.step.partners.length;
      this.follow = this.read = false;
      this.message = "";
    }
    sample() {
      if (this.progress || this.complete || this.moving) return;
      this.scan = 7;
      this.read = this.inRange;
      this.message = this.read ? "" : "Move closer to check this partner.";
    }
    act(spare = false) {
      if (this.progress || this.complete || this.moving) return;
      if (!this.inRange) {
        this.follow = !this.follow;
        this.message = "";
        return;
      }
      if (!this.read) { this.sample(); return; }
      if (this.block) { this.nextPartner(); return; }
      if (this.id === "nk" && spare === this.nkAttack) {
        this.message = spare ? "Strong stress and weak inhibition: try engaging." :
          "Release withheld. Both high stress and weak inhibition are required.";
        return;
      }
      this.message = "";
      this.follow = false;
      this.progress = 0.001;
    }
    finish() {
      const { t, b, plasma, memory, sister, m } = this.actors;
      if (this.target.type === "fdc") {
        this.pilot.peptide = this.target.yields;
      } else if (this.id === "helper" && !this.recalling) {
        if (this.index === 0) {
          t.primed = true;
          t.type = "tfh";
          t.destination = [6, 2, -24];
          Object.assign(sister, { hidden: false, pos: t.pos.slice(), destination: [-17, 8, 3], tcr: t.tcr });
        } else if (this.index === 2) {
          b.helped = true;
          b.destination = [25, 1, -52];
          t.destination = [13, 1, -34];
        } else if (this.index === 3) {
          Object.assign(plasma, { hidden: false, pos: b.pos.slice(), destination: [9, 0, -53], specificity: b.bcr });
          Object.assign(memory, { hidden: false, pos: b.pos.slice(), destination: [5, 7, -61], bcr: b.bcr });
        } else this.target.coated = true;
      } else if (this.id === "cleanup") {
        if (!this.index) m.activated = true;
        else if (this.target.type === "cargo") this.target.hidden = true;
        else this.target.type = "quiet";
      } else if (this.id === "nk") {
        if (this.nkAttack) this.target.hidden = true;
        else this.target.spared = true;
      } else if (this.id === "thymus") {
        if (!this.index) this.pilot.type = "helper";
        if (this.pilot.strong) this.pilot.hidden = true;
      } else if (this.id === "allergy") this.pilot.released = true;
      this.history.push({ time: this.time, pilot: this.step.pilot, partner: this.target.key, result: this.step.result });
      this.progress = this.choice = this.scan = 0;
      this.read = this.follow = false;
      if (this.index + 1 === this.steps.length) this.complete = true;
      else this.index++;
    }
    advance(dt, movement = [0, 0, 0]) {
      this.time += dt;
      this.scan = Math.max(0, this.scan - dt);
      const manual = len(movement) > 0.01;
      for (const a of Object.values(this.actors)) {
        if (!a.destination) continue;
        if (a === this.pilot && (manual || this.follow || this.progress)) { a.destination = null; continue; }
        const d = dist(a.pos, a.destination);
        a.pos = toward(a.pos, a.destination, clamp(dt * 11 / Math.max(d, 0.01)));
        if (d < 0.02) a.destination = null;
      }
      if (this.complete || this.moving) return;
      const p = this.pilot, a = this.target;
      if (manual) {
        this.follow = false;
        if (this.progress) {
          this.message = "Contact broken. Reconnect to finish.";
          this.progress = 0;
        }
      }
      if (this.progress) {
        if (!this.remote) p.pos = toward(p.pos, mad(a.pos, unit(sub(p.pos, a.pos)), this.contact), 1 - Math.exp(-9 * dt));
        this.progress += dt / (this.remote ? 3.6 : 2.8);
        if (this.progress >= 1) this.finish();
        return;
      }
      if (this.follow && !this.inRange) {
        p.pos = mad(p.pos, unit(sub(a.pos, p.pos)), Math.min(12 * dt, this.distance - this.contact));
      }
      if (manual && p.type !== "mast") {
        const next = mad(p.pos, movement, 12 * dt / Math.max(1, len(movement)));
        p.pos = [clamp(next[0], -46, 48), clamp(next[1], -23, 25), clamp(next[2], -81, 32)];
        if (this.distance < this.contact) p.pos = mad(a.pos, unit(sub(p.pos, a.pos)), this.contact);
      }
      if (this.inRange) this.follow = false;
      else if (this.read) { this.read = false; this.message = ""; }
    }
  }
  return { journeys, Relay };
})();
