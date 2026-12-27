# Lumen | Immune ecology in 3D

**Open `Lumen.html` in a WebGL 2 browser.** This one file contains the game and all three analysis tools. No server, account, package installation or internet connection is needed. `index.html` is the equivalent development version with separate source files.

![Choose a branch at the aortic root](previews/aorta.jpg)

## Where to start

The flight opens at the **aortic root** with a course to the brain. Four buttons there open the helper T zone, the BBB cutaway, a continuous capillary lap or a CD8 patrol. You can also start at a particular scene:

| Start | Try this |
| --- | --- |
| [BBB layers](Lumen.html#neural/bbb) | Switch between Capillary and Venule + PVS. Select a layer, then drag to orbit and zoom in. |
| [Capillary lap](Lumen.html#neural/loop) | Follow the highlighted stages back to the aorta. Press G immediately to see the two channels rejoin. |
| [Brain venule](Lumen.html#neural/blood) | Follow the junction, enter the PVS, survey its macrophage and hand off to microglia. |
| [Immune signals](Lumen.html#barrier/tissue) | Press Y to follow a macrophage call as a responder or track a recruit. |
| [Helper T zone](Lumen.html#node) | Press J for nine guided encounters, from dendritic-cell priming to B-cell memory, node entry, wound repair, interferon and tumor checkpoints. |
| [Cell atlas](Lumen.html#cells/helper) | Press Z to orbit any cell and select its enlarged surface proteins. |
| [Stray tumor cells](Lumen.html#tumor/tissue) | Pilot a primed killer T cell. Compare with the [infected-cell patrol](Lumen.html#infected/tissue). |
| [Circulating tumor cell](Lumen.html#tumor/blood) | Scan with Q before crossing the vessel wall. The sighting is separate from the tissue patrol. |

Press **I** for **Sites & infections**. The 76 cases comprise 72 infection scenarios, two training runs and two CD8 patrols. Search by name, agent or tissue, or filter for lesser-known examples. Each card separates the case description and its sources from the game rule. The library is curated, not exhaustive. For example, the lung and brain views of COVID-19 show different findings; inflammation near brain vessels does not establish neuronal infection.

## Fly a circuit

1. Press **B** to choose a destination. The map covers brain, lung, airway, intestine, liver, heart muscle, skin, joint and stroma. **F** rides the marked course or holds position. Steer or choose a branch before the divider. Once past it, changing course can require another lap.
2. At an [arteriole](previews/pulmonary-branch.jpg), choose either channel. Red cells pass single file, then both channels empty into the same venule. The local entry opens after the merge. At the selected stop, **E** enters the local scene and **F** continues downstream. Uncheck **Stop at the selected tissue** or choose **New lap** for continuous travel.
3. From a systemic bed, follow venules and veins to the right heart, pulmonary arteries, lung capillaries, pulmonary veins, left heart and aorta. Intestinal blood takes the portal vein through the liver first. **Lung** visits the gas-exchange circuit; **Airway** takes a bronchial artery off the aorta. Arteries carry blood away from the heart, not necessarily oxygen-rich blood.
4. From a local case, choose **Venous return** on the map to resume the circulating cell. A resident cell stays in its tissue. You can return to the paused local case or replace it with a new one.

![Two capillary channels share a venous outlet](previews/microcirculation.jpg)

## Explore the brain barrier

**N** pauses flight for a rotatable 3D cutaway. Work outward from the blood-facing glycocalyx to the endothelium, tight junctions, pericytes, vascular basement membrane, glial basement membrane and astrocyte endfeet. Endothelial cells form the tight seal. The two membranes are closely apposed at a [brain capillary](previews/bbb-capillary.jpg); the venule shows the enlarged perivascular space (PVS) between them.

![Postcapillary venule with its PVS macrophage](previews/bbb-venule.jpg)

In the playable brain venule, **F** approaches the teal marker and **E** starts adhesion and crossing. The white dot on the section shows your position relative to blood, PVS and brain tissue. [Patrol the sleeve](previews/pvs.jpg), survey the border macrophage, then hand control to resident [microglia](previews/neural.jpg) at the glia limitans. This is a change of viewpoint, not a cell changing identity or crossing the second boundary.

## Talk to immune cells

In tissue, choose [Signals](previews/signals.jpg) or press **Y**. A neighbor can call for help without player input. Cyan CXCL10 attracts CXCR3-positive CD8 cells. An IFN-&gamma; reply briefly reinforces that call. Pink CCL2 attracts CCR2-positive monocytes, which give a repair cue here. These are selected examples, not exclusive sources, receptors or outcomes.

- **Answer as** switches to the responder and starts the approach. Watch its receptor occupancy, then press **E** to answer at the source. **T** returns to your original target. A reply helps without clearing that target.
- **Ask** requests a nearby sender. Switch to a macrophage or microglia with **X** to release a pulse yourself. Voluntary calls cost inflammation points.
- **Watch field** shows the concentration in God mode. **Track recruit** follows an individual cell from blood through [adhesion and crossing](previews/recruit.jpg). Match its number in **Recent activity** to the tracking list. Entering tissue and [reaching the caller](previews/arrival.jpg) are separate events.
- In the brain model, blood recruits stop in the PVS. Try reducing systemic recruitment to zero: local responders can still reply. A colored trail shows a conversation, not an individual molecule.

![A macrophage calls CD8 cells over CXCL10](previews/call.jpg)

## Read the vessel wall

Open [barrier stroma](Lumen.html#barrier/tissue), press **G** and track a macrophage. Orbit toward the venule to see the flattened **pericytes** on its outer wall. Select a pericyte label to inspect CD90 and CD44. These markers are shared with other cells, so look at the cell's shape and position too.

The pericyte sheath has gaps. The model places the crossing used by migrating cells in one of them. In the brain, the BBB cutaway shows pericytes within the basement-membrane layers instead.

![Pericyte labeled CD90 and CD44 beside the venule crossing](previews/pericyte-scan.jpg)

## Visit the helper T zone

**J** opens nine guided encounters. In the [lymph node](Lumen.html#node), a migratory dendritic cell arrives in the paracortex carrying a peptide on MHC II. Switch partners with **T** to compare a mismatched peptide with a match that arrives without CD86 costimulation: only peptide recognition plus the CD28 second signal primes the CD4 cell.

You then follow the same clone to the B-cell follicle. As a B cell, your BCR tests the intact gold antigen held by a follicular dendritic cell; the wrong FDC carries a nonmatching antigen. Capture yields a processed peptide (mint) on MHC II. At the T&ndash;B border, the primed helper recognizes that peptide and grants help through CD154/CD40 plus IL-21. In the germinal center, helper support selects a clone; in the medullary cord, a plasma cell secretes antibodies against the matching antigen while a memory B cell retains its BCR.

![A B cell binds intact antigen on a follicular dendritic cell](previews/antigen-capture.jpg)

After the encounter ends, choose **Test memory** (**T**) to pilot the memory B cell on a later visit. It captures the same antigen from a follicular dendritic cell, presents a peptide and meets a CD4 central memory T cell descended from the first response. A nonmatching antigen still fails at the BCR.

The other journeys are [Tissue cleanup](Lumen.html#node/cleanup) (helper licensing, Fc and complement uptake, Treg control of costimulation), [NK patrol](Lumen.html#node/nk) (engage only on strong stress plus weak inhibition), [Allergy](Lumen.html#node/allergy) (IgE/Fc&epsilon;RI crosslinking on a sensitized mast cell, then basophil and eosinophil responders) and the [Thymus](Lumen.html#node/thymus) (a double-positive thymocyte's lineage decision, with deletion of a strongly self-reactive clone). Each is a compressed teaching scene, not a timeline or a complete list of cell types.

![Two memory cells check antigen and peptide](previews/memory.jpg)

## Enter the node, repair a wound, relay interferon

Four further encounters trace whole immune programs across several cell types.

[Node entry](Lumen.html#node/arrival) follows a naive helper T cell rolling out of a [high endothelial venule](previews/homing.jpg) as CD62L meets addressin-bearing CD34, then moves to the subcapsular sinus, where a CD169-positive [sinus macrophage](previews/sinus.jpg) filters incoming lymph and [hands intact antigen](previews/handoff.jpg) to a matching follicular B cell — the same antigen the helper journey later reads as a peptide. The node itself now shows its capsule, afferent and efferent lymphatics, sinus floor and medullary cords; scan to label them.

![A sinus macrophage filters lymph-borne antigen](previews/sinus.jpg)

[Wound repair](Lumen.html#node/wound) resolves inflammation in order: a neutrophil engulfs debris and undergoes apoptosis, a monocyte scavenges and matures into a tissue macrophage — compare its surface before and after — the matured macrophage asks a fibroblast to deposit [new matrix](previews/matrix.jpg), and a regulatory T cell resolves the scene. Inflammation protects tissue only because it also stops.

[Interferon relay](Lumen.html#node/virus) chains four cells against a viral infection: a plasmacytoid dendritic cell senses the pattern and broadcasts [type I interferon](previews/interferon.jpg), a cDC1 acquires dying-cell material, [cross-primes a naive CD8](previews/priming.jpg) through peptide-MHC I plus CD86 costimulation, and the armed killer returns to eliminate the infected cell while sparing the uninfected neighbor that lacks the viral peptide.

[Tumor checkpoint](Lumen.html#node/checkpoint) shows a single braking mechanism twice. A primed CD8 recognizes a tumor peptide, but the tumor's PD-L1 engages PD-1 and [the attack stalls](previews/checkpoint.jpg) into exhaustion — watch the surface gain TIM-3. Repeating the same contact with a blocking antibody occupying PD-1 [releases the brake](previews/blockade.jpg) and the tumor dies. Real checkpoint therapy varies greatly between patients and tumors; the scene isolates the mechanism, not the success rate.

## Inspect a cell's surface

**Z** or the CD tags under the pilot open the cell atlas: a rotatable membrane view for each of the 49 modeled profiles. Pin-shaped labels on the surface select individual proteins; the list shows 66 entries, including 62 CD molecules plus KIR, Fc&epsilon;RI and MHC I/II as named non-CD structures. Number keys select a protein, bracket keys change the cell profile and **R** resets the view. The same profiles decorate cells in the world and in contact scenes.

![Surface proteins on a CD4 helper T cell](previews/proteins.jpg)

Marker presence is a representative teaching panel, not a measured expression matrix. Proteins are enlarged and false-colored for visibility; the display makes no claim about receptor counts, exact molecular shape or localization.

## Patrol as a killer T cell

Approach with **F**. At contact, **Q** reads the peptide displayed on MHC I. A match enables **Engage**: press **E** once, then stay still while the synapse forms. Movement interrupts delivery. After a successful contact, a free local phagocyte can collect the remnant. A [nonmatch](previews/spare.jpg) enables **Spare**, leaving the stressed neighbor alive. Calling unnecessary backup near that cell can still cause [bystander injury](previews/bystander-injury.jpg) in the game.

![A CD8 T cell holds contact with a matching tumor cell](previews/synapse.jpg)

The tumor and [airway](previews/infected.jpg) patrols each have two matches and one nonmatch. Stress and appearance alone do not determine recognition. A [circulating tumor cell](previews/tumor-in-blood.jpg) does not establish metastasis. The patrols do not model cancer detection, treatment or prognosis.

In ordinary [barrier training](Lumen.html#barrier/blood), scan before acting on the three amber foci. A scan distinguishes stress from harmless blue remnants for ten model seconds. Finish at the repair site, then try **Next wave**: two addresses recur and one moves. The report records replies, arrivals, bystander events and, for patrols, matched and spared cells.

## Controls

| Input | Effect |
| --- | --- |
| Drag / arrow keys | Yaw and pitch |
| W / S, A / D | In circulation, advance / brake and steer; locally, move along the view and strafe |
| Space, C or left Shift | Rise, dive |
| V, scroll wheel | First-person / chase, zoom |
| F, E, Q | Ride / hold or follow / cancel, contextual action, scan |
| 1 / 2, T, R | Choose branch, change branch or target, reorient |
| B, I, N | Circulation map, sites and infections, BBB layers |
| X, Y | Switch cell, immune signals in tissue |
| J, Z | Immune encounters, cell surface atlas |
| G, L | Toggle God mode, open the analysis lab |
| H, M, Esc | Guide, sound, pause / close |

On a touchscreen use the left stick, drag with another finger to steer, pinch to zoom and use the right arrows for altitude. The waypoint and action strip are tappable. First-person view and sound are also in the pause menu.

![Entering the barrier stroma](previews/tissue.jpg)

## What is simulated

The vessel, aperture, red blood cells, migrating agents and tissue fibers are indexed three-dimensional meshes. Perspective, depth testing, a retractable chase camera and cell-local geometry are handled in WebGL 2. The HUD and mathematical plots are screen-space overlays. The player collides with the intact vessel and outer model boundary. Suspended cells yield around the camera and pilot, and some structures can intersect. This is not a deformable-body or fluid solver.

The game uses a fixed 30 Hz agent clock and 10 Hz field updates. Alarm, resolution, CXCL10 and CCL2 share a 27 x 15 x 29 lattice with reflecting outer boundaries. A six-neighbor stencil diffuses and decays each field; resolution damps the alarm. The brain model bounds the two named chemokines to parenchyma. A separate systemic relay recruits cells in blood. Hill occupancy, finite-difference gradients, stochastic drift and neighborhood anchoring determine local responses.

There are **16 playable roles**, ten available in circulation. Resident macrophages, cDC1, cDC2, resident memory T cells, PVS macrophages and microglia have compartment restrictions. ILC1/2/3, basophils, mast cells, plasmacytoid dendritic cells, fibroblasts and endothelium contribute as simulated neighbors. The encounter scenes add specialized states such as follicular helper T cells, plasma cells, memory cells, subcapsular sinus macrophages, exhausted CD8 cells and checkpoint-positive tumor cells. Each of the 49 cell profiles carries a named surface-protein panel; CD molecules are marked separately from receptors and other structures such as KIR, Fc&epsilon;RI, the BCR and MHC.

**God mode** cuts away the near vessel wall. Drag to orbit, scroll to zoom and move with WASD. In circulation, inspect two modeled heartbeats and change the flow scale. In tissue, track a cell, compare the four fields, vary the clock, switch feedback laws and change diffusion, sensing, drift, flow, recruitment, resolution or memory parameters. The controls are bounded and do not evaluate arbitrary code.

Export a CSV of vessel transitions during a flight or a local trajectory including parameters, field readings, the occupancy channel, three memory values and response counts. Local history retains the initial state and up to 3,600 subsequent samples or reports in memory. Recent activity shows the last 24 events, newest first.

![God mode and field controls](previews/cutaway.jpg)

### Limits

The 109 vessel and heart sections and 17 forks represent selected paths, not a body-scale reconstruction. Pulsatile throughways and a shared enlarged local vessel use different analytic flow profiles. Steering is a navigation aid, not a claim that cells swim against bulk flow. The BBB cutaway exaggerates separations for visibility. Surface proteins are enlarged, false-colored teaching symbols; UniProt was consulted only for human names, not for expression levels or structures. Encounter timelines compress days into seconds and simplify cell states. Distances, timings, oxygen labels, immune calls, injury, repair and memory are schematic, not clinical measurements or predictions. No real pathogen or sequence data is used.

## Analysis lab

The lab pauses flight. The first two models are independent teaching examples. The atlas also accepts the current extravascular cell snapshot.

- **Pseudospectrum:** solve a nonlinear seven-node equilibrium and display its analytic Jacobian. The feed-forward form makes its diagonal eigenvalues negative by construction. Compare eigenvalues to the smallest singular value of `zI - J`, sampled peak `||exp(tJ)||2`, and the nonlinear response to a finite pulse. At the default resting state the maximum real eigenvalue is -0.51, yet the sampled peak linear gain is about 2.48. This illustrates non-normal dynamics; it is not an estimate for human signaling.
- **Repertoire:** scrub a seeded, capacity-limited cohort from age 0 to 100. Compare familiar and held-out antigen regions, ranked clone masses, Shannon entropy, Hill diversity, redundancy, coverage, memory, senescence and exhaustion. Changing the model rebuilds the trajectory; changing only age selects a checkpoint.
- **Spatial atlas:** inspect a live-world snapshot or four synthetic patterns. Import a segmented CSV/TSV region (3 to 1,500 rows, up to 2 MB and 256 columns) with `x,y`, optional `z`, and cell type or numeric marker columns. Expression can be split at the upper median. Files are read locally. The importer does not segment raw microscopy images or open vendor containers.

```csv
x,y,z,cell_type,marker
0,0,1,Stroma,0.2
1,0,2,Myeloid,0.8
1,1,0,Myeloid,0.6
0,1,1,Stroma,0.3
```

Drag the atlas to orbit XYZ data. Quantitative analysis is explicitly **XY**: unique projected coordinates, Delaunay contacts, H0/H1 intervals on the edge-length filtration, uncorrected Ripley L minus radius, and 32-direction sliced Wasserstein distance. The optional graph classifier uses only geometry, a seeded node split within one section and a class-balanced loss. It is a demonstration, not a trained diagnostic model. A cutoff, crop, density or projection change can alter these summaries. No significance is implied by the examples.

## Source and verification

- `space.js`, `ecology.js`: geometry, camera math, fields, cell behavior, calls and mission state.
- `circulation.js`, `vasculature.js`, `navigation.js`: directed routes, branching lumens, traffic and map.
- `cases.js`, `library.js`, `anatomy.js`, `barrier.js`: scenario catalog, tissue structures and BBB dissection.
- `meshes.js`, `shaders.js`, `renderer.js`: original procedural geometry, lighting and WebGL passes.
- `markers.js`, `cellview.js`: surface-protein profiles, the rotatable cell atlas and the encounter stage.
- `relays.js`, `relayart.js`: guided encounters, actor identity and contact artwork.
- `game.js`, `style.css`, `index.html`, `mark.svg`: input, instrument panel, touch controls, audio and HUD.
- `analysis.js`, `spatial.js`, `lab.js`: numerical models and interactive views.
- `checks/pack.py`: standard-library packer. It inlines the local resources and hashes the script in the portable page's content security policy. After editing, regenerate `Lumen.html` with this script.
- `checks/models.js`, `checks/routes.js`, `checks/surfaces.js`: numerical, mission, route and surface/encounter regressions. Load `space.js`, `cases.js`, `ecology.js`, `markers.js`, `relays.js`, `meshes.js`, `circulation.js`, `vasculature.js`, `anatomy.js`, `barrier.js`, `analysis.js`, `spatial.js`, `relayart.js` and the three checks in a shared JavaScriptCore shell.
- `checks/Viewer.m` and the scenario JSON files: optional Apple WebKit harness. It uses an offscreen nonpersistent view, file URLs and a synthetic animation clock. Build with Apple Clang, ARC, AppKit and WebKit. Arguments are the absolute checks directory, width, height, scenario path (or `-` for an opening image), then `index` or `portable` to select the source or standalone edition. For encounters and membranes, stop there: the dimensions already set the viewport, and both suites start at the aortic root. An extra argument is a URL fragment, not a device name. For example, use `portable neural/bbb` with `checks/shortcuts.json` to test the BBB link.
- `checks/Previews.m`: optional guide image builder. Compile with Apple Clang, ARC, AppKit, ImageIO and CoreGraphics. Pass the project root to regenerate the JPEGs from the WebKit captures.
- `checks/preview.py`: optional loopback-only preview on port 8975. It reads `Lumen.html` on each request, not at server startup. Opening the file directly is sufficient.

The model checks cover all 76 scenarios, branch continuity, shared outlets, downstream reachability, repeated circuits, compartment boundaries, recruitment, CD8 contact, numerical lab results, 49 surface profiles, 66 protein entries and all nine encounters with negative controls. WebKit checks exercise the catalog, live controls, route choices, BBB layers, patrols, signals, helper-T priming and recall, the return to flight, the cell atlas, reports, labs and a synthetic cell-table import. The narrow viewport is 390 x 844 CSS pixels. This is not testing on a physical phone, profiling every GPU or validating the science empirically.

There are no imported code packages, CDN assets, telemetry or remote requests. WebKit and JavaScriptCore checks used system tools and the code in this directory. This does not audit the browser, OS or GPU drivers. Only import a table you are permitted to use. Reloading discards game progress and in-memory data.

Source notes: [biological and mathematical background](sources/reading-notes.md), [tissues and infections](sources/field-atlas.md), [circulation](sources/circulation.md), [neurovascular unit, signals and CD8 patrols](sources/neurovascular-patrol.md). Additional captures: [venule](previews/venule.jpg), [circulation map](previews/map.jpg), [portrait controls](previews/portrait.jpg), [helper T zone](previews/node.jpg), [linked help](previews/linked-help.jpg), [cell surface](previews/surface.jpg), [NK checkpoint](previews/nk.jpg), [allergy](previews/allergy.jpg), [regulation](previews/regulation.jpg), [thymus](previews/thymus.jpg).
