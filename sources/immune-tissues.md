# Immune Simulator: immune tissue explorer

Reading notes from academic and general web searches, 2026-12-27 to 2026-12-28 UTC.
These are paraphrases of abstracts and accessible excerpts, not a systematic
review. Search terms are grouped by scene. The models do not fit rates,
frequencies or expression levels to these sources.

## Following an airway response

Additional searches, 2026-12-28 UTC, via built-in web search. No external
code, pathogen data or measurements are included.

- Query: lymphocyte trafficking, efferent lymphatics, ducts, venous blood,
  effector T cells and inflamed tissues. [Leukocyte trafficking](https://pmc.ncbi.nlm.nih.gov/articles/PMC9524389/),
  [T-cell trafficking](https://pmc.ncbi.nlm.nih.gov/articles/PMC5174098/),
  [organ tropism](https://pmc.ncbi.nlm.nih.gov/articles/PMC4951510/),
  [lymphatic migration](https://pmc.ncbi.nlm.nih.gov/articles/PMC6426755/).
  Incoming dendritic cells use afferent lymph. Naive T cells can arrive
  separately through a high endothelial venule. A responding T cell can
  leave in efferent lymph and reach veins near the neck. Immune Simulator compresses
  intervening nodes, ducts and the venous junction. The right-sided venous
  return and [bronchial supply](circulation.md) are one illustrative route.
  See [thoracic lymphatic drainage](https://medicine.uams.edu/neuroscience/education/medical-school-courses/human-structure-module/anatomy-tables/lymphatic-tables/lymphatics-of-the-thorax/),
  [variation in lymphatic anatomy](https://pmc.ncbi.nlm.nih.gov/articles/PMC7394563/)
  and [airway blood supply](https://www.ncbi.nlm.nih.gov/books/NBK459258/).
  The pulmonary gas exchange bed is not the site of airway recruitment in this route.
- Query: airway dendritic cells, draining lymph nodes, CD8 T cells and
  respiratory resident memory. [Antigen presentation and lung memory](https://doi.org/10.1093/intimm/dxaf033),
  [respiratory memory](https://pmc.ncbi.nlm.nih.gov/articles/PMC8485048/),
  [lung niches](https://pmc.ncbi.nlm.nih.gov/articles/PMC5512299/),
  [resident memory in the respiratory tract](https://www.mucosalimmunology.org/article/S1933-0219(22)00060-5/fulltext),
  [limits of residency](https://www.nature.com/articles/s41577-022-00815-z).
  The animation follows one possible lineage, not the fate of every
  effector. Local memory can wane. Much mechanistic evidence comes from
  animals. Cell labels D4 and T7 are tracking tags, not CD markers. The
  [recognition and clearance](neurovascular-patrol.md) examples are
  symbolic host responses. Distinct lymphatic and blood routes, priming,
  expansion over days, recruitment, epithelial renewal and a later recall
  are deliberately compressed. A neighbor with a similar marker panel is
  not necessarily a target. The pulse of light is not a measured signal.

## Thymus

- Query: thymus cortex positive selection, medulla negative selection,
  regulatory T cells, thymic epithelial cells, macrophages.
  [Development and innate cells](https://pmc.ncbi.nlm.nih.gov/articles/PMC9024034/),
  [the medulla](https://pmc.ncbi.nlm.nih.gov/articles/PMC7925449/),
  [migration and alternative fates](https://pmc.ncbi.nlm.nih.gov/articles/PMC4405047/),
  [cortex to medulla](https://pmc.ncbi.nlm.nih.gov/articles/PMC11997486/).
  Cortical epithelial cells display self peptide-MHC to double-positive
  thymocytes. The conventional examples retain CD4 after class II selection
  and CD8 after class I. Lack of a useful signal can lead to death by neglect.
  Medullary epithelial cells and dendritic cells help test self-reactivity.
  Deletion and regulatory differentiation are separate examples, not a
  deterministic three-bin affinity rule. Deletion can also occur in cortex.
- Query: thymic selection, single-positive maturation, naive T cell emigration.
  [Egress](https://pmc.ncbi.nlm.nih.gov/articles/PMC6174998/),
  [development](https://pmc.ncbi.nlm.nih.gov/articles/PMC6446584/),
  [maturation](https://pmc.ncbi.nlm.nih.gov/articles/PMC3804360/).
  The blood exit near the corticomedullary junction is not an efferent
  lymphatic. Maturation continues after exit. Tracking into a node skips
  the intervening circulation and maturation interval.
- Query: thymus histology, capsule, lobules, Hassall corpuscles, epithelium.
  [Histology](https://pubmed.ncbi.nlm.nih.gov/17067941/),
  [human epithelial stroma](https://pmc.ncbi.nlm.nih.gov/articles/PMC2187287/),
  [anatomy](https://www.ncbi.nlm.nih.gov/books/NBK539748/),
  [concentric medullary bodies](https://pmc.ncbi.nlm.nih.gov/articles/PMC2073884/).
  Dense cortex, paler medulla, partial septa and epithelial whorls are
  orientation cues. A whorl is not a lymphoid follicle or a selection gate.

## Lymph node

- Query: lymph flow, subcapsular, trabecular and medullary sinuses, efferent
  lymphatics; follicles, paracortex, HEVs, medullary cords.
  [Spatial organization](https://pmc.ncbi.nlm.nih.gov/articles/PMC7063836/),
  [pathology review](https://pmc.ncbi.nlm.nih.gov/articles/PMC10207202/),
  [anatomy](https://www.ncbi.nlm.nih.gov/books/NBK557717/),
  [histology](https://www.ncbi.nlm.nih.gov/books/NBK559053/),
  [Willard-Mack, 2006](https://doi.org/10.1080/01926230600867727).
  The lymph tracer follows a sinus route, not a blood vessel or a compulsory
  path through a follicle. Naive lymphocytes enter from blood at high
  endothelial venules. See also [cell surfaces](cell-surfaces.md).
- Query: CD4 help, CD40L-CD40 licensing of dendritic cells, naive CD8 priming.
  [Schoenberger et al., 1998](https://doi.org/10.1038/31002)
  ([PMID 9624005](https://pubmed.ncbi.nlm.nih.gov/9624005/)),
  [cognate help](https://pmc.ncbi.nlm.nih.gov/articles/PMC2198964/),
  [Smith et al., 2004](https://doi.org/10.1038/ni1129),
  [Laidlaw et al., 2016](https://pmc.ncbi.nlm.nih.gov/articles/PMC4860014/)
  ([DOI](https://doi.org/10.1038/nri.2015.10)).
  In a help-dependent example an activated CD4 cell licenses the same
  antigen-presenting cell that subsequently primes a matching CD8 cell.
  Each T cell recognizes a peptide on the relevant MHC class. This is not
  direct instruction by a helper in the thymus. The need for help varies
  with context; the studies include animal models.
- Query: CTLA-4 regulatory T cells, dendritic cell CD80/CD86 removal,
  trans-endocytosis (2026-12-28). [Wing et al., 2008](https://pubmed.ncbi.nlm.nih.gov/18845758/),
  [Qureshi et al., 2011](https://doi.org/10.1126/science.1202947)
  ([open manuscript](https://pmc.ncbi.nlm.nih.gov/articles/PMC3198051/)) and
  [Tekguc et al., 2021](https://pubmed.ncbi.nlm.nih.gov/34301886/).
  Regulatory T cells can reduce CD80 and CD86 on antigen-presenting cells
  through CTLA-4 (CD152), limiting CD28 costimulation. Immune Simulator illustrates
  CD86 loss by dropping that marker from a short panel while retaining
  MHC II. This does not mean complete depletion or loss of antigen
  presentation. The animation does not distinguish mechanisms of transfer.

## Spleen

- Query: human splenic white pulp, PALS, B follicles, marginal and
  perifollicular zones, red pulp cords, venous sinuses, erythrocyte
  filtration and macrophages. [Human microanatomy](https://pmc.ncbi.nlm.nih.gov/articles/PMC4479533/),
  [human perifollicular zone](https://pmc.ncbi.nlm.nih.gov/articles/PMC1850570/),
  [compartments](https://pmc.ncbi.nlm.nih.gov/articles/PMC12484289/),
  [anatomy](https://www.ncbi.nlm.nih.gov/books/NBK482235/),
  [physiology](https://www.ncbi.nlm.nih.gov/books/NBK537307/).
  The T-cell sheath surrounds an arteriole, with B cells in an adjacent
  follicle. Avoid inferring a mouse-style marginal sinus in humans. The
  red-pulp example shows open circulation through cords and re-entry
  through gaps between sinus endothelial cells. Reduced deformability can
  favor retention and clearance; this is not a universal red-cell age test.

## Airway and marrow

- Queries: goblet cells, mucins, ciliary transport, epithelial alarmins,
  ILC2, IL-5 and IL-13. [Airway epithelium](https://www.nature.com/articles/s41385-020-00370-7),
  [epithelial signals](https://pmc.ncbi.nlm.nih.gov/articles/PMC11505104/),
  [mucociliary changes](https://pmc.ncbi.nlm.nih.gov/articles/PMC5955044/).
  Goblet cells secrete mucins; neighboring ciliated cells transport mucus.
  Airway mucus contains multiple mucins, including MUC5AC and MUC5B.
  IL-13 can promote a mucus response and change clearance. The still-cilia
  run isolates transport failure; it does not assume IL-13 stops all cilia.
  The circulating-cell labels below are not an inventory of airway epithelium.
- Queries: bone marrow CXCL12, progenitors, early thymocytes, megakaryocyte
  proplatelets and sinusoids. [Niches](https://pmc.ncbi.nlm.nih.gov/articles/PMC3600153/),
  [stromal cues](https://pmc.ncbi.nlm.nih.gov/articles/PMC5538583/),
  [early human T cells](https://ashpublications.org/blood/article/79/3/666/168947/Flow-cytometric-assessment-of-human-T-cell),
  [platelet formation](https://pmc.ncbi.nlm.nih.gov/articles/PMC6046590/).
  Some spatial evidence comes from mice. Positioning near a stromal cue
  is not proof of commitment; precursor compartments are schematic.

## What the cell finder covers

Public web lookup, 2026-12-27 UTC. Queries: ImYoo PBMC taxonomy, four-level
annotation, cell type labels, reports. The [research page](https://www.imyoo.health/research)
and public Zenodo records [8020792](https://zenodo.org/records/8020792) and
[11100300](https://zenodo.org/records/11100300) describe datasets with
restricted files. No restricted files, participant measurements, sequences,
trained classifiers or external code were imported.

- [Svensson's worked example](https://www.nxn.se/p/label-transfer-with-scvi-and-schpl)
  publishes a nested tree of ImYoo labels. Read the names in the tree as
  text, deduplicate repeated keys and count terminal entries, not their
  parent groups. Of 31 distinct end labels, exclude `Classical Monocytes
  HSP artifact` (not a cell type). Normalize the `Plamsa` spelling to
  `Plasma`. All 30 other entries have links to living examples.
- Compare level 3 of ImYoo's [example report](https://www.imyoo.health/lupus)
  (v1.08b, page 7) and publicly indexed level-3 headings in v1.10b3.
  These add `cDC2` and `Altered State B Cells`. Parent groups such as CD4 T
  cells and CD8 T cells are searchable through their more specific entries.
  The result is **32 labels**, not 32 distinct lineages or a claim of
  exhaustive coverage of a current private reference. The examples in
  `residents.js` are original illustrations, not inferred behaviors of
  individuals or tissue localizations measured by ImYoo.
- Seven links are **proxies**. Gamma-Delta T Cells 1, 2 and 3 have the same
  surveillance model; their numbers do not assign them different functions
  or niches. CLL-associated and Altered State B Cells link to a CD5-positive
  B cell and an ordinary B-cell example. A label cannot diagnose disease.
  `tumorDC` and `asDC` use general DC behaviors. A report expands `asDC`
  differently from the literature's AS DC; search **AXL** for a separate
  AXL-positive, SIGLEC6-positive example. The HSP artifact is not animated.
  See also [ImYoo's research-only caveat](https://www.imyoo.health/faq).

### Public label index

These are the **25 named examples**. The groupings are for navigation,
not an additional level of the published hierarchy. An entry means that the
game has a corresponding example, not that a few displayed proteins can
reproduce a transcriptomic annotation.

| Group | Searchable public labels |
| --- | --- |
| T cells | CD4 Cytotoxic T Cells, CD4 Memory T Cells, CD4 Naive T Cells, CD4 Regulatory T Cells, CD8 Cytotoxic T Cells, CD8 Memory T Cells, CD8 Naive T Cells, Mucosal-Associated Invariant T Cells |
| B cells and descendants | Age-associated B Cells, Classical Memory B Cells, IgM Memory B Cells, Naive B Cells, Plasma B Cells |
| NK cells | Adaptive NK Cells, CD56 Bright NK Cells, CD56 Dim NK Cells |
| Dendritic cells | cDC2, cDC3, pDC |
| Monocytes | Classical Monocytes, Intermediate Monocytes, Nonclassical Monocytes |
| Other labels | Mast Cells, Lymphoid Progenitors, Myeloid Progenitors |

The **seven proxies** have a visible warning in both the results and the
tracking view. In particular, the locations of the three numbered examples
give players different scenes to visit, not evidence of tissue preference.

| Public label | What the player actually sees |
| --- | --- |
| Altered State B Cells | A B cell sampling intact material on a follicular dendritic cell |
| CLL-associated B Cells | A CD5-positive B cell responding to a stromal cue, not a leukemia simulation |
| Gamma-Delta T Cells 1, Gamma-Delta T Cells 2, Gamma-Delta T Cells 3 | The same generic gamma-delta surveillance activity in airway, spleen and marrow |
| asDC | A general dendritic cell presenting peptide, separate from the AXL-positive example |
| tumorDC | A general dendritic cell sampling debris, not a tumor-specific lineage |

`Classical Monocytes HSP artifact` gives an explanation instead of a
selectable cell. A public label such as `Mast Cells` does not establish
that mature mast cells normally circulate; the game places a sensitized
mast cell in tissue. The airway goblet and ciliated cells are epithelial
neighbors, not additions to this blood-label index. Search all tissues
for those cells. MUC5AC is a search term for secreted mucin, not a
surface marker on the goblet cell. Numeric CD and MHC class searches
match the illustrated panel rather than a partner mentioned in its text.

## Behavioral references and limits

- Queries: DC3 vs cDC2, transitional AXL/SIGLEC6 DC, pDC.
  [Human blood DCs](https://pmc.ncbi.nlm.nih.gov/articles/PMC5775029/),
  [subset review](https://pmc.ncbi.nlm.nih.gov/articles/PMC9790408/).
  The example labeled cDC3 uses a DC3 phenotype. Nomenclature and ontogeny
  are not universally settled. A short marker panel is not a classifier.
- Queries: CD56 bright/dim, NKG2C adaptive NK and antibodies.
  [Subset overlap](https://pmc.ncbi.nlm.nih.gov/articles/PMC4927633/),
  [antibody responses](https://pmc.ncbi.nlm.nih.gov/articles/PMC3700275/),
  [heterogeneous NK states](https://pmc.ncbi.nlm.nih.gov/articles/PMC4612277/).
  Both conventional groups can signal and kill. The example with an IgG
  coat illustrates one route to activation, not a rule for all adaptive NKs.
- Queries: classical, intermediate and nonclassical monocytes.
  [Endothelial patrol](https://pmc.ncbi.nlm.nih.gov/articles/PMC4441550/),
  [class II presentation](https://pmc.ncbi.nlm.nih.gov/articles/PMC5568224/).
  CX3CR1 and CD16 are shared; location and relative levels matter.
- Queries: MAIT MR1, iNKT CD1d, gamma-delta surveillance, cytotoxic CD4.
  [Unconventional lymphocytes](https://pmc.ncbi.nlm.nih.gov/articles/PMC4973889/),
  [tissue surveillance](https://pmc.ncbi.nlm.nih.gov/articles/PMC8079635/),
  [CD4 cytotoxicity](https://pmc.ncbi.nlm.nih.gov/articles/PMC5364140/).
  Metabolite and lipid recognition are distinct from peptide presentation.
- Queries: age-associated CD11c-positive B cells, CD5/CD23, B-cell memory.
  [B-cell heterogeneity](https://pmc.ncbi.nlm.nih.gov/articles/PMC4548292/),
  [mouse splenic presentation](https://pmc.ncbi.nlm.nih.gov/articles/PMC4475418/),
  [overlapping markers](https://pmc.ncbi.nlm.nih.gov/articles/PMC10527541/)
  and the [surface references](cell-surfaces.md). Neither age nor a shared
  CD panel uniquely specifies a B-cell state.

## Targeted protein name checks

UniProtKB REST `GET https://rest.uniprot.org/uniprotkb/search`, accessed
2026-12-27 UTC, release `2026_04`. Both batches used `format=tsv`, `size=40`,
`fields=accession,gene_primary,protein_name`, and
`query=organism_id:9606 AND reviewed:true AND (gene_exact:X OR gene_exact:Y ...)`
with the following symbol sets. One page each, no next link:

- GP1BA P07359, CD7 P09564, CD5 P06127, FCER2 P06734. Four expected by
  `x-total-results`, four returned and retained.
- CDH1 P12830, CD24 P25063, KLRC2 P26717, SIGLEC6 O43699, CLEC9A Q6UXN8,
  CD1D P15813, CXCR4 P61073, AXL P30530, MR1 Q95460, CX3CR1 P49238,
  IGHM P01871, IL1RL1 Q01638. Fourteen expected, fourteen returned, twelve
  retained after requiring exact **primary** symbol membership. PNKD and
  FZR1 were synonym hits. IGHM checks the heavy constant region, not a
  complete antibody. These lookups check names, not expression or binding.
