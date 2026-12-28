# Cell surfaces and immune encounters

Reference log, 2026-12-13 UTC. Targeted public lookups for human protein
names and representative cell states, not a complete expression atlas.
Used public web search (academic-domain and general) and the public UniProt
REST service. No external code, artwork, protein coordinates, sequences,
patient data or live data connections are used in the game.

## Scope

- [Philipp Dettmer, Immune](https://www.philippdettmer.net/immune),
  [publisher contents](https://books.google.com/books?id=ry9GEAAAQBAJ),
  [library catalog](https://search.library.wisc.edu/catalog/9913460835902121)
  and [book discussion](https://arstechnica.com/science/2022/01/its-a-good-time-to-learn-the-immune-system-and-this-is-the-book-for-it/).
  Queries: book contents, helper T cells, immune cell cast. These establish
  broad themes, not an exhaustive index. Immune Simulator uses original scenes, models,
  challenges and text. Antibodies, complement and cytokines are not cells.

## Cell and marker references

- Queries: human leukocyte CD nomenclature and CD Maps. [HCDM](https://www.hcdm.org/),
  [CD Maps](https://pmc.ncbi.nlm.nih.gov/articles/PMC6820661/),
  [cross-center profiling](https://pmc.ncbi.nlm.nih.gov/articles/PMC8874145/),
  [surface antigen reference](https://pmc.ncbi.nlm.nih.gov/articles/PMC7162164/).
  A CD designation identifies a molecule, not a unique cell type or necessarily
  a receptor. A short panel cannot establish an identity or diagnosis.
- Queries: human dendritic subsets, ILC, tissue memory and PVS markers.
  [DC diversity](https://pmc.ncbi.nlm.nih.gov/articles/PMC9790408/),
  [helper ILC diversity](https://pmc.ncbi.nlm.nih.gov/articles/PMC11634355/),
  [type 2 markers](https://pmc.ncbi.nlm.nih.gov/articles/PMC7398840/),
  [resident memory](https://pmc.ncbi.nlm.nih.gov/articles/PMC4491028/),
  [microglia](https://pmc.ncbi.nlm.nih.gov/articles/PMC7424058/) and
  [human cortex](https://pmc.ncbi.nlm.nih.gov/articles/PMC7366669/).
  CD141 and CD1c illustrate cDC1 and cDC2. The CD103-positive memory cell,
  CD127-positive ILCs and CD163/CD206-positive PVS macrophage are examples,
  not universal combinations. Inflammation, maturation and tissue matter.
- Queries: human B-cell memory and plasma-cell markers.
  [B-cell classification](https://pmc.ncbi.nlm.nih.gov/articles/PMC6813733/)
  and [antibody-secreting cells](https://pmc.ncbi.nlm.nih.gov/articles/PMC6749102/).
  Not all memory B cells express CD27. A mature plasma-cell example emphasizes
  CD38 and CD138 rather than inferring that every plasma cell retains CD20.

## Interaction references and limits

- Queries: paracortex, high endothelial venules, reticular cells, follicles.
  [Node architecture](https://pmc.ncbi.nlm.nih.gov/articles/PMC2785037/),
  [reticular networks](https://pmc.ncbi.nlm.nih.gov/articles/PMC8324561/).
  Lymphocytes enter from blood at high endothelial venules; the paracortex
  is not the lumen of an artery or a vein. Separate viewpoints show nearby
  cells rather than turning a T cell into a B cell.
- Queries: CD4 priming, MHC II, CD28/B7, CD40 ligand, T-B border, CXCR5.
  [Tfh development](https://pmc.ncbi.nlm.nih.gov/articles/PMC3405510/),
  [CD40/CD40L](https://pmc.ncbi.nlm.nih.gov/articles/PMC3826168/),
  [Tfh review](https://pmc.ncbi.nlm.nih.gov/articles/PMC6532429/),
  [antigen encounter](https://pmc.ncbi.nlm.nih.gov/articles/PMC12203416/),
  [germinal center stroma](https://pmc.ncbi.nlm.nih.gov/articles/PMC10234181/)
  and [B-cell fates](https://pmc.ncbi.nlm.nih.gov/articles/PMC6538279/).
  The TCR recognizes peptide-MHC; CD4 is a coreceptor and CD3 transmits
  signals. A BCR recognizes intact antigen. In linked recognition the peptide
  can come from a different part of the same captured material. A follicular
  dendritic cell retains native antigen and is stromal, not a conventional DC.
  A few contacts compress division, selection and differentiation over days.
  Neither an affinity-maturation model nor a single compulsory fate is implied.
- Queries: helper T cells and macrophage activation, complement receptors.
  [Helper responses](https://www.ncbi.nlm.nih.gov/books/NBK26827/),
  [macrophage activation](https://www.ncbi.nlm.nih.gov/books/NBK27153/),
  [complement receptor review](https://pmc.ncbi.nlm.nih.gov/articles/PMC7905230/).
  IFN-gamma, CD40 contact and particle coating illustrate different kinds of help.
- Queries: NK inhibitory and activating signals. [NK signaling](https://pmc.ncbi.nlm.nih.gov/articles/PMC3857016/)
  and [inhibition](https://pmc.ncbi.nlm.nih.gov/articles/PMC5666811/).
  The CD16a-positive NK example integrates a stress cue and inhibitory
  recognition. Low class I alone is not a killing instruction.
- Queries: human mast cells, basophils, IgE, eosinophils and allergy.
  [IgE review](https://pmc.ncbi.nlm.nih.gov/articles/PMC2847274/),
  [basophils](https://pmc.ncbi.nlm.nih.gov/articles/PMC3924595/),
  [allergic airway](https://pmc.ncbi.nlm.nih.gov/articles/PMC12001016/).
  An already sensitized tissue is assumed; IgE crosslinking and a later
  eosinophil response are distinct. Basophils are not blood-borne mast cells.
- Queries: human double-positive thymocytes and epithelial selection.
  [Human development](https://pmc.ncbi.nlm.nih.gov/articles/PMC11113765/)
  and [thymic architecture](https://pmc.ncbi.nlm.nih.gov/articles/PMC10134747/).
  The cortex/medulla example omits many checkpoints and alternative fates.

## UniProt name cross-check

GET `https://rest.uniprot.org/uniprotkb/search`, release `2026_04`.
Two bounded TSV requests, `query=organism_id:9606 AND reviewed:true AND
(gene_exact:SYMBOL OR ...)`; expand one `gene_exact:` clause for each
symbol in the respective list. No local exclusion or identifier inference.

1. `size=75`, `fields=accession,gene_names,protein_name`. 46 expected,
   X-Total-Results 46, returned 46 in one page:
   `CD3E CD4 CD8A CD28 CD40 CD40LG CD86 CXCR3 CCR2 CXCR5 CCR7 PTPRC NCAM1
   FCGR3A FCGR3B GYPA CD19 MS4A1 SDC1 CD27 CR2 CD38 IL2RA KLRB1 CD69 ITGAE
   CD1C THBD CD163 MRC1 ITGAM ITGAX KIT IL3RA IL5RA IL7R PTGDR2 PECAM1 THY1
   CD44 CD47 ICAM1 CD14 FCER1A CD79A ICOS`.
2. `size=25`, `fields=accession,gene_primary,protein_name`. 20 expected,
   X-Total-Results 20, returned 20 in one page:
   `CLEC4C CR1 CD34 ITGA2B ITGB3 KLRK1 CD2 CD80 CD1A FCGR1A CDH5 SELL CD274
   CD79B CXCR3 EPCAM PDPN CD40LG SIGLEC1 CTLA4`.

Two repeat symbols (CXCR3, CD40LG), 64 distinct gene names. Examples:
P49682 CXCR3/CD183, P41597 CCR2/CD192, P32302 CXCR5/CD185,
P29965 CD40LG/CD154, P42081 CD86, P25942 CD40, P01730 CD4,
P01732 CD8 alpha, P07766 CD3 epsilon, P02724 glycophorin A/CD235a.
These lookups verify names, not expression in a particular cell. The game
groups complexes, uses false colors and enlarges sparse protein cartoons;
copy counts, relative abundance, spatial distribution and structures are
not measurements. Other membrane proteins are labeled separately from CDs.
