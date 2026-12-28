"use strict";

Lumen.residents = (() => {
  const { V, smooth, markers, tissues } = Lumen;
  const { add, sub, mad, unit, dist } = V;
  const classII = [["CD3", "MHC-II"]], classI = [["CD3", "MHC-I"]];
  // Map names are search aliases, not a source of marker panels or measured behavior.
  function activity(type, other, at, mode, title, detail, options = {}) {
    return { id: type, type, other, at, mode, title, detail, ...options };
  }
  function gamma(i, at) {
    return activity("gamma", "host", at, "signal", "Tissue surveillance",
      "A gamma-delta T cell senses stress and calls local phagocytes. The numbered blood clusters share this example; their numbers do not specify a function.",
      { id: "gamma" + i, map: "Gamma-Delta T Cells " + i, proxy: true, calls: ["macro", "mono"] });
  }
  const sites = {
    thymus: [
      activity("thymocyte", "ctec", [17,15,1], "read", "Testing self MHC",
        "A double-positive thymocyte tests class I on a cortical epithelial cell. A useful signal supports survival.", { bonds: classI }),
      activity("dn", "ctec", [-34,12,-9], "home", "Early development",
        "An early thymocyte moves through a network of epithelial cells. It carries neither CD4 nor CD8."),
      activity("sp4", "mtec", [-10,1,-15], "read", "Surveying self peptides",
        "A CD4 thymocyte meets a medullary epithelial cell. Here a match means recognition, not automatic deletion.", { bonds: classII }),
      activity("sp8", "dc1", [8,-5,-13], "read", "Medullary sampling",
        "A single-positive CD8 thymocyte samples self on a dendritic cell before it can leave.", { bonds: classI }),
      activity("macro", "cargo", [27,12,-8], "eat", "Clearing the cortex",
        "A macrophage collects fragments from dying thymocytes. Many developing cells do not survive selection.", { target: "Cell remains" }),
      activity("sp8", "mtec", [0,6,8], "read", "Testing class I in the medulla",
        "A medullary epithelial cell broadens the sample of self proteins. Several cell types can present to the same thymocyte.", { id: "self", bonds: classI })
    ],
    node: [
      activity("naive4", "dc2", [-10,5,11], "read", "Checking class II",
        "A CD4 cell scans a dendritic cell for a matching peptide and a separate costimulatory signal.",
        { map: "CD4 Naive T Cells", bonds: [...classII, ["CD28", "CD86"]] }),
      activity("naive8", "dc1", [9,-6,12], "read", "Checking class I",
        "A naive CD8 cell pauses at a matching DC. This brief sample is not the whole priming process.",
        { map: "CD8 Naive T Cells", bonds: classI }),
      activity("tmem", "bmem", [7,9,-7], "read", "Recalling a peptide",
        "A memory CD4 cell recognizes a peptide presented by an antigen-experienced B cell.",
        { map: "CD4 Memory T Cells", bonds: classII }),
      activity("treg", "dc2", [-7,-10,-6], "brake", "Withdrawing a second signal",
        "Regulatory CTLA-4 can remove CD86 from a dendritic cell. Watch the DC change, then compare a new contact.",
        { map: "CD4 Regulatory T Cells", bonds: [["CD152", "CD86"]] }),
      activity("bcell", "fdc", [-22,14,3], "capture", "Testing native antigen",
        "A B-cell receptor tests intact material retained by a follicular dendritic cell. Only the matching cargo is taken up.",
        { map: "Naive B Cells", name: "Naive B cell" }),
      activity("bmem", "fdc", [18,14,0], "capture", "B-cell recall",
        "A memory B cell captures familiar antigen. Look for the gold cargo, then a processed peptide on its surface.",
        { map: "Classical Memory B Cells" }),
      activity("dc2", "naive4", [-5,9,-15], "read", "Presenting to a helper",
        "A conventional dendritic cell presents peptide on class II to a passing CD4 cell.",
        { map: "cDC2", bonds: [["MHC-II", "CD3"]], anchored: true }),
      activity("bright", "macro", [6,-13,-8], "signal", "Sending interferon gamma",
        "A cytokine-responsive CD56-bright NK cell signals to a macrophage. Bright describes CD56 abundance, not the color of its body.",
        { map: "CD56 Bright NK Cells", calls: ["macro"] }),
      activity("tfh", "bcell", [9,7,9], "read", "Help at the follicle edge",
        "A follicular helper recognizes peptide on the B cell and supplies CD40L help. The B cell used its own receptor to capture the original antigen.",
        { bonds: [...classII, ["CD154", "CD40"]] }),
      activity("blast", "cargo", [-16,-17,5], "antibody", "Antibodies leave a plasmablast",
        "A recent B-cell descendant secretes antibodies. It can circulate before settling in a supportive niche.", { target: "Antigen" }),
      activity("bcell", "fdc", [22,9,-14], "capture", "Sampling at a follicle",
        "The report label does not define one cell function. This ordinary B-cell example shows receptor-dependent uptake, not a disease state.",
        { id: "altered", map: "Altered State B Cells", proxy: true, name: "B-cell example" }),
      activity("asdc", "tmem", [16,1,-7], "read", "An unusual DC contact",
        "This AXL-positive, SIGLEC6-positive example presents peptide to a T cell. Its identity is distinct from the ambiguous report abbreviation.",
        { bonds: [["MHC-II", "CD3"]], anchored: true }),
      activity("ssm", "cargo", [-17,23,-5], "eat", "Filtering incoming lymph",
        "A subcapsular sinus macrophage catches a passing particle under the capsule.", { target: "Lymph cargo", anchored: true })
    ],
    spleen: [
      activity("igm", "fdc", [2,16,8], "capture", "Recognition through IgM",
        "A memory B cell uses membrane IgM to capture intact material. Binding is not the same as secreting antibody.",
        { map: "IgM Memory B Cells" }),
      activity("abc", "tmem", [-9,12,-9], "read", "A B cell presents peptide",
        "A CD11c-positive B-cell example presents antigen to a CD4 cell. The age-associated label is not limited to older people.",
        { map: "Age-associated B Cells", bonds: [["MHC-II", "CD3"]] }),
      activity("transb", "frc", [-15,18,8], "home", "A young B cell arrives",
        "An immature B cell encounters a supportive stromal environment while moving toward the mature B-cell pool."),
      activity("tmem8", "dc1", [-23,5,9], "read", "Returning to a DC",
        "A CD8 memory cell samples class I again. A familiar peptide can evoke a recall response.",
        { map: "CD8 Memory T Cells", bonds: classI }),
      activity("ctl4", "bcell", [-19,12,-7], "kill", "Class II-directed killing",
        "This cytotoxic CD4 example recognizes an altered B cell displaying its target peptide on class II. It spares an unrelated B cell.",
        { map: "CD4 Cytotoxic T Cells", bonds: classII, target: "Class II target" }),
      activity("dc3", "tmem", [11,1,-9], "read", "A DC3 presents antigen",
        "This CD1c and CD163 example presents to a memory CD4 cell. Shared markers do not turn it into a monocyte.",
        { map: "cDC3", bonds: [["MHC-II", "CD3"]], anchored: true }),
      activity("dc", "tmem", [-28,0,-10], "read", "A dendritic cell presents",
        "The asDC label is ambiguous. This general DC presents peptide; search for AXL to see the separate AXL and SIGLEC6 example.",
        { map: "asDC", id: "reportdc", proxy: true, bonds: [["MHC-II", "CD3"]], anchored: true }),
      activity("intermediate", "tmem", [19,5,9], "read", "Monocyte presentation",
        "This CD14 and CD16 positive monocyte presents a peptide on class II to a memory CD4 cell.",
        { map: "Intermediate Monocytes", bonds: [["MHC-II", "CD3"]] }),
      activity("dim", "host", [8,-14,7], "kill", "Weighing NK signals",
        "Weak inhibition and strong activating signals favor release of cytotoxic granules. A healthy neighbor is spared.",
        { map: "CD56 Dim NK Cells", off: "Healthy target" }),
      activity("adaptive", "host", [-15,-12,5], "kill", "Recognizing antibody coats",
        "An adaptive NK example engages IgG on a target through CD16a. Remove the coat to interrupt this route.",
        { map: "Adaptive NK Cells", off: "No IgG coat" }),
      activity("inkt", "bcell", [-6,1,12], "read", "A different antigen",
        "An invariant NKT cell recognizes a lipid displayed on CD1d by a B cell. This is not a peptide-MHC contact.", { bonds: [["CD3", "CD1d"]] }),
      activity("macro", "red", [30,-7,-6], "eat", "Red cell recycling",
        "The macrophage collects a retained red cell in a cord. Flexible cells nearby keep flowing through the sinus.", { target: "Retained red cell" }),
      activity("th1", "macro", [-29,-7,-4], "signal", "A helper calls a phagocyte",
        "An activated type 1 helper releases interferon gamma. Nearby macrophages can respond, too.", { calls: ["macro"] }),
      gamma(2, [23,15,-5])
    ],
    airway: [
      activity("mait", "dc2", [-19,-8,6], "read", "Reading a metabolite",
        "The MAIT receptor tests a small vitamin-derived metabolite on MR1, not a peptide on classical MHC.",
        { map: "Mucosal-Associated Invariant T Cells", bonds: [["CD3", "MR1"]] }),
      activity("pdc", "host", [20,-9,-4], "signal", "Type I interferon",
        "A plasmacytoid DC broadcasts an antiviral warning. Nearby cells respond to the signal, not to an antibody.",
        { map: "pDC", calls: ["trm"] }),
      activity("mast", "cargo", [17,-9,9], "granules", "Mast-cell degranulation",
        "Matching allergen links IgE on a sensitized mast cell. Granules release mediators into the surrounding tissue.",
        { map: "Mast Cells", target: "Allergen", calls: ["eos", "baso"], anchored: true }),
      activity("baso", "cargo", [-31,-15,4], "granules", "Basophil response",
        "A recruited basophil releases mediators including IL-4. Compare its surface with a resident mast cell.", { target: "Allergen" }),
      activity("ilc2", "eos", [-3,-10,-11], "signal", "Eosinophil support",
        "IL-5 supports eosinophils bearing CD125. Another ILC2 signal, IL-13, can boost secretion by nearby goblet cells.", { calls: ["eos"] }),
      activity("th2", "eos", [28,-13,12], "signal", "Type 2 help",
        "An activated type 2 helper can support eosinophils via IL-5. An ILC2 can supply some of the same signals.", { calls: ["eos"] }),
      activity("mono", "cargo", [-19,-24,0], "eat", "Scavenging debris",
        "A classical monocyte approaches and takes up debris at an injury cue.", { map: "Classical Monocytes", target: "Debris" }),
      activity("patroller", "cargo", [24,-18,-7], "eat", "Crawling on endothelium",
        "A nonclassical monocyte patrols the inner vessel wall. It can pick up small fragments without leaving blood.",
        { map: "Nonclassical Monocytes", target: "Wall debris" }),
      activity("neutrophil", "cargo", [6,-19,4], "eat", "Fast phagocytosis",
        "A neutrophil closes on a marked particle and takes it inside.", { target: "Coated particle" }),
      activity("cd8", "host", [-31,-8,-8], "kill", "A matching target",
        "An armed CD8 cell checks class I before delivering granules. A different peptide leaves this neighbor intact.",
        { map: "CD8 Cytotoxic T Cells", bonds: classI, target: "Class I target" }),
      gamma(1, [33,-7,1])
    ],
    marrow: [
      activity("lypro", "fibro", [-26,10,4], "home", "Finding stromal support",
        "A lymphoid precursor moves toward a stromal source of CXCL12. The CXCR4 receptor is also called CD184.", { map: "Lymphoid Progenitors" }),
      activity("mypro", "fibro", [25,13,-1], "home", "Retention in marrow",
        "A myeloid precursor responds to local support. CD34 overlaps with other progenitors and does not alone identify its lineage.", { map: "Myeloid Progenitors" }),
      activity("plasma", "cargo", [-13,-17,-1], "antibody", "Long-lived secretion",
        "A plasma cell releases antibody from a marrow niche. The Y-shaped molecules can coat matching targets.", { map: "Plasma B Cells", target: "Antigen" }),
      activity("cd5b", "fibro", [-16,5,-11], "home", "A shared homing cue",
        "A CD5-positive B cell follows a stromal cue. This example does not equate a blood cluster or a CD panel with a leukemia diagnosis.",
        { map: "CLL-associated B Cells", proxy: true }),
      activity("dc", "cargo", [18,-18,4], "eat", "A DC samples debris",
        "The tumorDC label does not specify a lineage or an outcome. A general dendritic cell samples cell debris here; no diagnosis is implied.",
        { map: "tumorDC", proxy: true, target: "Cell fragment" }),
      activity("macro", "cargo", [-30,-12,-6], "eat", "Erythroid island cleanup",
        "A macrophage removes expelled nuclear material during red cell maturation.", { target: "Expelled nucleus", anchored: true }),
      gamma(3, [12,-13,9])
    ]
  };
  const names = o => o.name || markers.cells[o.type]?.name || "Particle";
  const tests = new Set(["read", "capture", "kill", "granules"]);
  class Activity {
    constructor(world, spec) {
      this.world = world;
      this.spec = spec;
      const { type, other, at, name, target, mode } = spec;
      this.a = tissues.cell(type, add(at, [-2.6, 0, 0]), 2.18, name);
      this.b = tissues.cell(other, add(at, [2.6, 0, 0]), other === "cargo" ? 1.1 : 2.35, target);
      this.a.job = this.b.job = this;
      this.a.phase = world.random() * 6;
      this.b.phase = world.random() * 6;
      this.mobile = spec.anchored ? this.b : this.a;
      this.fixed = spec.anchored ? this.a : this.b;
      this.tests = tests.has(mode);
      this.cycles = this.responses = 0;
      this.start(true);
    }
    start(match) {
      const { a, b, spec, mobile, fixed, world } = this;
      this.match = match;
      this.success = false;
      this.phase = "approach";
      this.timer = 0;
      this.progress = 0;
      b.type = spec.other;
      b.name = spec.target;
      b.size = 1; b.hidden = false;
      a.cargo = null;
      b.coated = spec.type === "adaptive" && match;
      b.antigen = match ? "gold" : "blue";
      a.lit = b.lit = 0;
      const sign = spec.anchored ? 1 : -1, span = spec.mode === "signal" || spec.mode === "antibody" ? 8.8 : a.radius + b.radius + 0.65;
      this.dock = add(fixed.home, [sign * span, 0, 0]);
      this.far = add(this.dock, [sign * (3 + world.random() * 3), world.random() * 4 - 2, world.random() * 4 - 2]);
      if (spec.type === "patroller") {
        const wall = world.site.streams[1];
        const inside = u => add(wall.at(u), [0, 0, wall.radius - a.radius]);
        this.far = inside(0.66);
        this.dock = inside(0.77);
        fixed.home = add(this.dock, [span, 0, 0]);
      }
      this.speed = 1.4 + world.random() * 1.8;
      fixed.pos = fixed.home;
      mobile.pos = this.far;
    }
    get caption() {
      if (!this.match) return this.phase === "respond" || this.phase === "return" ? "No response" : this.spec.off || "Testing a mismatch";
      return this.spec.title;
    }
    get note() {
      if (!this.match) {
        if (this.spec.type === "adaptive") return "Without an IgG coat, CD16a cannot engage the target by this route. The NK cell moves on.";
        if (this.spec.type === "dim") return "Inhibitory cues outweigh activation here. The NK cell moves on without releasing cytotoxic granules.";
        if (this.spec.mode === "capture") return "The blue material does not fit this B-cell receptor. No antigen is captured or processed.";
        if (this.spec.mode === "granules") return "The unrelated particle does not crosslink this cell's bound IgE. The granules stay inside.";
        return "This encounter lacks the matching cue. The cells separate without a response. Try a match to compare.";
      }
      return this.spec.detail;
    }
    get reply() {
      return this.called?.caller === this.a ? this.called : null;
    }
    get effect() {
      if (this.phase === "sample" && this.match && this.spec.bonds) return "contact";
      return this.phase === "respond" && this.success ? this.spec.mode : "";
    }
    step(dt) {
      const { a, b, mobile, spec, world } = this;
      this.timer += dt;
      if (this.phase === "approach" || this.phase === "return") {
        const outward = this.phase === "return", goal = outward ? this.far : this.dock;
        const d = dist(goal, mobile.pos);
        if (d > this.speed * dt) {
          mobile.pos = mad(mobile.pos, unit(sub(goal, mobile.pos)), dt * this.speed);
          return;
        }
        if (outward) {
          this.start(!this.tests || this.cycles % 3 !== 2);
          return;
        }
        mobile.pos = this.dock;
        this.phase = "sample";
        this.timer = 0;
      }
      if (this.phase === "sample") {
        this.progress = Math.min(1, this.timer / 2.3);
        if (this.progress < 1) return;
        const range = spec.mode === "signal" || spec.mode === "antibody" ? 10 : a.radius + b.radius + 1;
        this.success = this.match && dist(a.pos, b.pos) < range;
        this.phase = "respond";
        this.timer = this.progress = 0;
        this.cycles++;
        if (this.success) {
          this.responses++;
          if (spec.mode === "brake") { b.type = "quiet"; b.name = "Less CD86"; }
          if (spec.mode === "capture") a.cargo = "intact";
        }
        world.signal(this);
      }
      if (this.phase !== "respond") return;
      const u = this.progress = Math.min(1, this.timer / 3.35);
      if (this.success) {
        a.lit = Math.sin(Math.PI * u);
        b.lit = smooth(0.15, 0.65, u) * smooth(1, 0.73, u);
        if (spec.mode === "capture" && u > 0.58) a.cargo = "peptide";
        if (spec.mode === "kill" || spec.mode === "eat") {
          const v = smooth(0.31, 0.94, u);
          b.size = 1 - v;
          const from = spec.anchored ? this.dock : b.home;
          if (spec.mode === "eat") b.pos = mad(from, sub(a.pos, from), v);
          if (b.size < 0.04) b.hidden = true;
        }
      }
      if (u === 1) this.phase = "return";
    }
  }
  function create(world) {
    return sites[world.id].map(spec => {
      const job = new Activity(world, spec);
      for (let i = Math.floor(world.random() * 270); i > 0; i--) job.step(1/30);
      return job;
    });
  }
  return { sites, create, names };
})();
