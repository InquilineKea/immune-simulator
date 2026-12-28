# Immune Simulator: reading notes

Lookups: 2026-12-12, built-in web search, publisher and academic domains. These are links and paraphrased notes from search results and abstracts, not a systematic review, downloaded code, reproduced figures, or fitted parameters. No publication validates the game constants, role costs or encounter rules.

## Venule and tissue

Query: leukocyte adhesion cascade transmigration venules endothelium review (PubMed).

- [Getting to the site of inflammation: the leukocyte adhesion cascade updated](https://pubmed.ncbi.nlm.nih.gov/17717539/). Recruitment includes rolling, arrest, adhesion and transmigration. The animated crossing compresses these stages.
- [Mechanisms and consequences of neutrophil interaction with the endothelium](https://pubmed.ncbi.nlm.nih.gov/18079440/). The setting is a postcapillary venule. The large glowing opening is a visual marker, not a measured anatomical gap.

Query: tissue resident immune cells ILC1 ILC2 ILC3 gamma delta MAIT tissue repair review.

- [Maintenance of barrier tissue integrity by unconventional lymphocytes](https://www.frontiersin.org/journals/immunology/articles/10.3389/fimmu.2021.670471/full). Unconventional lymphocytes and innate lymphoid cells can have context-dependent barrier and inflammatory roles.
- [Tissue-resident immune cells in humans](https://www.annualreviews.org/content/journals/10.1146/annurev-immunol-093019-112809). Tissue residency spans both myeloid and lymphoid lineages.
- [Both Horatio and Polonius: innate lymphoid cells in tissue homeostasis and repair](https://pmc.ncbi.nlm.nih.gov/articles/PMC10695417/). ILC1/2/3 are distinct helper-like populations rather than interchangeable effectors.

Query: tissue resident memory T cells regulatory T cells dendritic cell subsets cross presentation review (PMC).

- [Genealogy, dendritic cell priming, and differentiation of tissue-resident memory CD8+ T cells](https://pmc.ncbi.nlm.nih.gov/articles/PMC6079237/). cDC1 cross-presentation and priming motivate the simplified cDC1 relay.
- [The fellowship of regulatory and tissue-resident memory cells](https://pmc.ncbi.nlm.nih.gov/articles/PMC8488068/). Regulation and local recall have different roles.
- [Tissue-resident memory T cells in diseases and therapeutic strategies](https://pmc.ncbi.nlm.nih.gov/articles/PMC11725047/). Local memory is represented only by a small spatial state, not a mechanistic priming model.

Additional targeted lookups:

- MAIT recognition of microbial metabolites (PubMed): [MR1 presents microbial vitamin B metabolites to MAIT cells](https://pubmed.ncbi.nlm.nih.gov/23051753/). A site flag substitutes for biochemical recognition.
- Microglia and tissue maintenance (PMC): [Roles of microglia in brain development, tissue maintenance and repair](https://pmc.ncbi.nlm.nih.gov/articles/PMC5963417/). The neural setting is distinct from the barrier setting.
- Fibroblasts, immune niches and remodeling: [Fibroblasts as immune regulators in infection, inflammation and cancer](https://www.nature.com/articles/s41577-021-00540-z). Stroma affects immune organization, not just background scenery.
- Eosinophils and inflammation (PubMed): [Eosinophils in homeostasis and their contrasting roles during inflammation and helminth infections](https://pubmed.ncbi.nlm.nih.gov/28008805/). Context matters; there is no universal biological cost score.

## Repertoire, stability and geometry

Query: human T cell repertoire diversity age naive memory thymus homeostatic proliferation aging (PMC).

- [Mechanisms underlying T cell ageing](https://pmc.ncbi.nlm.nih.gov/articles/PMC7584388/). Thymic involution coexists with peripheral self-renewal. Declining output does not establish the shape of a diversity curve.
- [Mechanisms shaping the naive T cell repertoire in the elderly](https://pmc.ncbi.nlm.nih.gov/articles/PMC4096164/). Sampling, proliferation and clonality complicate any inference about loss of diversity. The app uses a synthetic cohort, not human observations.

Query: pseudospectra nonnormal transient growth resolvent norm Trefethen.

- [Hydrodynamic stability without eigenvalues](https://people.maths.ox.ac.uk/trefethen/publication/PDF/1993_57.pdf). A mathematical analogy for finite-time growth of stable, non-normal systems, not evidence about any particular immune pathway.
- [Pseudospectra of linear operators](https://people.maths.ox.ac.uk/trefethen/publication/PDF/1997_72.pdf). The resolvent 2-norm is the reciprocal smallest singular value for the nonsingular shifted matrix.

Query: spatial tissue cell neighborhoods Delaunay spatial transcriptomics graph neural networks tissue microenvironment.

- [TrimNN: characterizing cellular community motifs for studying multicellular topological organization in complex tissues](https://www.nature.com/articles/s41467-025-63141-7). Background on cell graphs built from spatially indexed cells.
- [SpaCEy links spatial tissue patterns to clinical outcomes using explainable graph neural networks](https://doi.org/10.1038/s41467-026-77924-z). Another example of spatial tissue graphs. Immune Simulator does not import or reproduce either network, its weights, training data or clinical claims.
