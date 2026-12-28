# Immune Simulator | Neurovascular unit, communication and surveillance

Reference log, 2026-12-13 UTC. Public academic-domain and general web searches
using built-in search, without installing a client or downloading code or art.
These are paraphrased findings, not sources for the game's constants.

## What holds the blood-brain barrier together?

Searches: blood brain barrier tight junctions pericytes basement membranes
capillaries postcapillary venules glia limitans; endothelial tight junctions
pericytes astrocyte endfeet neurovascular unit review.

- [Junctional complexes of brain barriers](https://pmc.ncbi.nlm.nih.gov/articles/PMC6862204/)
  and [Physiological Reviews](https://journals.physiology.org/doi/full/10.1152/physrev.00050.2017):
  endothelial tight junctions, including claudin-5, restrict movement between
  cells. The endothelium regulates transport. Astrocytes help maintain the
  barrier; they do not make the endothelial seal.
- [The blood-brain barrier in health and disease](https://pmc.ncbi.nlm.nih.gov/articles/PMC7144528/),
  [neurovascular unit overview](https://pmc.ncbi.nlm.nih.gov/articles/PMC9987262/),
  [anatomy and physiology](https://pmc.ncbi.nlm.nih.gov/articles/PMC4397166/) and
  [development and maintenance](https://pmc.ncbi.nlm.nih.gov/articles/PMC4080800/):
  mural pericytes are embedded in the vascular basement membrane. The vascular
  and parenchymal basement membranes are closely apposed at capillaries but
  separate around postcapillary venules. The latter model includes a border
  macrophage and a conspicuously enlarged perivascular space (PVS).
- See [brain compartment notes](field-atlas.md) for the glia limitans, distinct
  immune populations and limits of interpreting neurological COVID findings.
  Unroofing a vessel, coloring the matrix, and spreading out the layers are
  visual conventions, not lesions. No permeability or fluid flux is calculated.

## A capillary is not a shortcut back into an artery

Search: capillary beds network arterioles venules microcirculation capillaries
blood flow. [OpenStax A&P 20.1](https://openstax.org/books/anatomy-and-physiology-2e/pages/20-1-structure-and-function-of-blood-vessels),
[Biology 40.4](https://openstax.org/books/biology-2e/pages/40-4-blood-flow-and-blood-pressure-regulation)
and [AP Biology 31.3](https://openstax.org/books/biology-ap-courses/pages/31-3-mammalian-heart-and-blood-vessels).
Arterioles feed networks of capillaries, which drain through venules. Parallel
paths illustrate a bed, not its actual branch count or flow partition. See
[circulation](circulation.md) for systemic, pulmonary, portal and coronary paths.

## Which neighbor answers?

Searches: chemokine recruitment by macrophages and dendritic cells, CXCL10
CXCR3 activated CD8 cells, CCL2 CCR2 monocytes, interferon gamma feedback.

- [CXCR3 ligands](https://pmc.ncbi.nlm.nih.gov/articles/PMC3863330/),
  [CXCL10 and effector T cells](https://pmc.ncbi.nlm.nih.gov/articles/PMC7274023/),
  [chemokine-guided positioning](https://pmc.ncbi.nlm.nih.gov/articles/PMC4639456/),
  [CXCL10 biology](https://pmc.ncbi.nlm.nih.gov/articles/PMC9696077/) and
  [inflammatory feedback](https://pmc.ncbi.nlm.nih.gov/articles/PMC3203691/):
  CXCL10 can attract CXCR3-positive activated T cells. Interferon gamma
  can induce CXCL10 production. Chemokines are directional cytokine cues,
  not a determination of which target is dangerous.
- [Monocyte recruitment](https://pmc.ncbi.nlm.nih.gov/articles/PMC12411536/),
  [CC and CXC chemokines](https://pmc.ncbi.nlm.nih.gov/articles/PMC7099520/),
  [macrophage chemokines](https://www.frontiersin.org/journals/immunology/articles/10.3389/fimmu.2025.1739154/full)
  and [myeloid and CD8 cooperation](https://pmc.ncbi.nlm.nih.gov/articles/PMC9318008/):
  CCL2 is one signal for CCR2-positive monocytes. Many cell types can make or
  sense these signals. Real tissue responses can be helpful or harmful.
  [Two](https://pmc.ncbi.nlm.nih.gov/articles/PMC10000434/)
  [examples](https://www.nature.com/articles/s42003-025-08339-7) are experimental
  tumor studies, not a basis for generalizing to clinical outcomes.
- The game uses selected producers and one responder class per chemokine.
  A particle or connecting line marks a conversation, not a tracked molecule.
  Calls, response rewards, sender choices and all times are synthetic.

## A primed killer T cell

Searches: cytotoxic T cell peptide MHC I immune synapse cancer cell apoptosis;
circulating tumor cell and tumor-reactive T cell definitions.

- [CD8 cells in cancer](https://pmc.ncbi.nlm.nih.gov/articles/PMC7853123/),
  [cytolytic synapse](https://pmc.ncbi.nlm.nih.gov/articles/PMC4101800/),
  [granules](https://pmc.ncbi.nlm.nih.gov/articles/PMC7505973/) and
  [specificity](https://pmc.ncbi.nlm.nih.gov/articles/PMC3244531/):
  effector T cells recognize particular peptide-MHC I complexes and can trigger
  target-cell death at close contact. The pilot is already primed; the game
  does not infer malignancy from cell shape or assume every tumor is recognized.
- NCI: [circulating tumor cell](https://evsexplore.semantics.cancer.gov/evsexplore/concept/ncim/C0027625),
  [tumor-reactive T cell](https://evsexplore.semantics.cancer.gov/evsexplore/concept/ncit/C131128)
  and [recognition in a melanoma study](https://www.cancer.gov/news-events/cancer-currents-blog/2016/reactive-immune-cells-blood).
  Blood and tissue encounters are separate examples. Seeing a cell in blood
  does not show that it will establish a metastasis. The mission is not an
  infection, a cancer detection algorithm, a treatment or a prognosis.
