# Immune Simulator

**[Play Immune Simulator](https://inquilinekea.github.io/immune-simulator/)** | [Follow an immune response](https://inquilinekea.github.io/immune-simulator/#response) | [All destinations](https://inquilinekea.github.io/immune-simulator/#menu)

Watch a dendritic cell leave an airway, find the T cell that recognizes its cargo and follow a descendant back through the bloodstream.

![D4 presenting peptide to naive CD8 cell T7 in the lymph node](previews/response-priming.jpg)

**Play offline:** On GitHub, open [ImmuneSimulator.html](ImmuneSimulator.html) and choose **Download raw file**. Open the downloaded file in a WebGL 2 browser. This one file contains the game and all three analysis tools. No server, account, package installation or internet connection is needed. `index.html` loads the same game from separate source files. Old `Lumen.html` bookmarks, including scene fragments, open an identical offline copy.

The scene links in the guide below target the local standalone file. On GitHub, use the play links at the top instead of the HTML code viewer. To share a scene, append its `#` fragment to the play URL.

## Follow one response

Press **K** or choose **Follow immune response** in [Menu](ImmuneSimulator.html#menu). Let the cells act on their own or use **P** to pause, **E** for the displayed action, **Z** to inspect a membrane and the speed button to cycle between 1x, 2x and 0.5x.

1. **Airway to lymph.** A [stressed ciliated cell](previews/response-airway.jpg) raises the alarm. Watch a macrophage signal, a neutrophil cross the venule and dendritic cell **D4** collect antigen. Follow [D4 in the draining lymphatic](previews/response-lymph.jpg). The gold flecks are cargo, not live viruses.
2. **Lymph node.** D4 arrives in lymph. Naive T cells enter separately from blood. A CD4 helper licenses D4 through CD40L and CD40. CD8 cell **T7** checks a different peptide on that same cell. It needs a match and enough costimulation in this example.
3. **Exit and circulation.** D4 stays behind. After expansion, daughter **T7.1** leaves in efferent lymph and enters a vein near the neck. Follow the right heart, pulmonary circulation, left heart, [aorta](previews/response-aorta.jpg) and bronchial supply. **G** switches between chase and cutaway. The cell stays in blood at the air sacs and exits at the airway wall.
4. **Recognition.** At each [airway contact](previews/response-target.jpg), choose **Spare (1)** or **Engage (2)**. A mismatch prevents a hit even if you engage. Spare the matching cell and the alarm persists until you **Re-engage**. If you wait, the cell acts on its own.
5. **Repair and memory.** A macrophage clears the dying cell and a new cell fills the gap. Inspect [T7.1 as a resident memory cell](previews/response-memory.jpg), then choose **Test recall** to see the same receptor recognize a later target.

**Try a detour.** At *Follow the daughter*, open **Menu (U)** and visit **Brain & PVS**. Leave the menu closed for a few seconds, then [rejoin the same lineage](previews/rejoin.jpg) with **K**. In **Timeline**, [gold entries](previews/while-away.jpg) began while you were away. Select an entry or a reached phase to review it. **Go live** restores the live cell, not a copy of the earlier event.

The menu, timeline, review and direct inspection of the tracked response hold its clock. Exploring another tissue, flying or running a local case does not. **Restart** in the [timeline](previews/response-timeline.jpg) replaces the run. Compare [no CD40 signal](ImmuneSimulator.html#response/unlicensed) and [wrong CD8 peptide](ImmuneSimulator.html#response/mismatch): neither sends an effector out of this node. Reloading clears the session.

This journey connects selected tissue cutaways to the vessel network. The route and decisions are illustrative, not a real-time model of a person. Long distances, intervening nodes, cell divisions and days of tissue repair are compressed. The separate pilot missions do not cause or cure the tracked infection.

## Where to start

The default flight opens at the [aortic root](previews/aorta.jpg) with a course to the brain. Open **Menu (U)** from any view, including a cell inspection or a search. **Esc** or the close button dismisses the menu without moving you. Choosing a new brain run or starting a case replaces the pilot run, not the tracked response.

![Destinations with the response route, flight, vessels, infections, brain, tissues and atlas](previews/destinations.jpg)

| Start | Try this |
| --- | --- |
| [Blood vessels](ImmuneSimulator.html#circulation) | Plot a course to any of nine tissue beds or two waypoints (Foot, Kidney), or ride a continuous lap. |
| [Brain & PVS](ImmuneSimulator.html#neural/pvs) | Start beside a venule and patrol the perivascular space as a border macrophage. |
| [Sites & infections](ImmuneSimulator.html#infections) | Filter for viral cases, bacterial cases or CD8 patrols. Choose a starting compartment. |
| [Living tissues](ImmuneSimulator.html#explore) | Press G for the whole lymph node. Choose a region or press F to ride lymph. |
| [Airway lining](ImmuneSimulator.html#explore/airway) | Watch a goblet cell secrete mucins, then compare beating and stalled cilia. |
| [Thymus](ImmuneSimulator.html#explore/thymus) | Follow a developing T cell through selection and take a survivor to a lymph node. |
| [BBB layers](ImmuneSimulator.html#neural/bbb) | Switch between Capillary and Venule + PVS. Select a layer, then drag to orbit and zoom in. |
| [Capillary lap](ImmuneSimulator.html#neural/loop) | Follow the highlighted stages back to the aorta. Press G immediately to see the two channels rejoin. |
| [Brain venule](ImmuneSimulator.html#neural/blood) | Follow the junction, enter the PVS, survey its macrophage and hand off to microglia. |
| [Immune signals](ImmuneSimulator.html#barrier/tissue) | Press Y to follow a macrophage call as a responder or track a recruit. |
| [Helper T zone](ImmuneSimulator.html#node) | Press J for nine guided encounters, from dendritic-cell priming to B-cell memory, node entry, wound repair, interferon and tumor checkpoints. |
| [Cell atlas](ImmuneSimulator.html#cells/helper) | Press Z to orbit any cell and select its enlarged surface proteins. |
| [Stray tumor cells](ImmuneSimulator.html#tumor/tissue) | Pilot a primed killer T cell. Compare with the [infected-cell patrol](ImmuneSimulator.html#infected/tissue). |
| [Circulating tumor cell](ImmuneSimulator.html#tumor/blood) | Scan with Q before crossing the vessel wall. The sighting is separate from the tissue patrol. |

## Compare host responses

Open **Menu > Sites & infections** or press **I** in flight. The **78 entries** comprise **72 viral or virus-associated scenarios**, **two bacterial examples**, **two training runs** and **two [CD8 patrols](ImmuneSimulator.html#infections/patrol)**. Filter by type and tissue, search by name or agent, or try **Lesser-known**. Each card separates the case description, **Game rule** and **Scene & source**. The library is curated, not exhaustive.

![Bacterial cases filtered to one lung and one wound example](previews/bacterial-library.jpg)

- **[Bacterial lung infection](ImmuneSimulator.html#bacterial-lung/tissue).** Approach with **F** and scan up close with **Q**. A macrophage can use CR3 to recognize the green [iC3b coating](previews/bacterial-coat.jpg). Choose **Engulf** and [hold contact](previews/bacterial-uptake.jpg). Moving interrupts uptake.
- **[Bacterial wound infection](ImmuneSimulator.html#bacterial-wound/tissue).** Start as a neutrophil. Two targets are tagged particles; one is a dying neutrophil. Choose **Macrophage** to take control of another cell, then **Engulf** to [clear the dying cell](previews/wound-cleanup.jpg). This second process is called efferocytosis. Visit both cases with the [Bacterial filter](ImmuneSimulator.html#infections/bacterial).
- **[Viral scenarios](ImmuneSimulator.html#infections/viral).** Try [influenza A in the lung](ImmuneSimulator.html#flua/tissue) for a local stress response. Choose the related [interferon encounter](ImmuneSimulator.html#node/virus) for cross-priming, or the infected-cell patrol to read peptides on host cells instead of engulfing particles.

These are host-response examples. Finishing a mission does not establish that an infection has cleared. For example, the lung and brain views of COVID-19 show different findings; inflammation near brain vessels does not establish neuronal infection.

## Explore living tissues

Start with **O**, then **G** for an overview. Choose a region on the cutaway or in the region menu. Try **Ride lymph**: follow a tracer from the inlet, under the capsule, through the sinuses and out of the node. The red vessel is a separate blood supply. Leave the tracer anywhere and fly through the surrounding tissue.

![Lymph node cutaway with a lymph route, follicles, paracortex and high endothelial venule](previews/node-map.jpg)

The five tissues have **30 regions, 51 autonomous activities and 16 trace variants**. Only the tissue you are visiting advances. In that tissue, cells keep moving, sampling, signaling and responding when you leave the trace. Select a **Local activity** or use **Find cells** to go straight to a live interaction. The numbers of cells and the frequency of events are illustrative.

| Tissue | What to follow |
| --- | --- |
| [Lymph node](ImmuneSimulator.html#explore/node) | [Ride lymph](previews/lymph-ride.jpg), enter a B-cell follicle or watch a [CD4 helper license a dendritic cell](previews/dc-license.jpg) in the paracortex. Remove the CD40 signal or change the CD8 peptide for two different failures. |
| [Thymus](ImmuneSimulator.html#explore/thymus/cd4) | Locate the [cortex and medulla](previews/thymus-map.jpg). Compare CD4 and CD8 selection, death by neglect, clonal deletion and a [regulatory fate](ImmuneSimulator.html#explore/thymus/treg). |
| [Spleen](ImmuneSimulator.html#explore/spleen) | A flexible red cell deforms at a sinus slit. A rigid one is [retained and cleared](previews/red-pulp.jpg). Switch to the B-cell response to see how white pulp handles blood-borne material. |
| [Airway](ImmuneSimulator.html#explore/airway) | A [goblet cell](previews/goblet-surface.jpg) releases [mucins](previews/mucins.jpg) into the lumen. Neighboring cilia carry the mucus and trapped dust toward the throat. With [stalled cilia](ImmuneSimulator.html#explore/airway/still), the particle is caught but retained. |
| [Marrow](ImmuneSimulator.html#explore/marrow) | Visit lymphoid and myeloid precursor niches. Watch a [megakaryocyte extend proplatelets](previews/platelet-release.jpg) into a sinusoid. Platelets are fragments of its cytoplasm, not tiny white blood cells. |

### Follow the same T cell

Choose a lineage in the thymus. The clone number stays with the cell as it gains CD4 and CD8, meets a [cortical epithelial cell](previews/cortex-selection.jpg) and encounters medullary epithelium and a dendritic cell. These cells test developing thymocytes; a mature helper does **not** train them here. The traces show separate possible outcomes, not a formula for predicting fate.

At the blood exit, choose **Follow to node**. The intervening circulation and maturation are skipped, not replaced with a direct lymph vessel. A conventional survivor arrives as a naive T cell. In this help-dependent example a primed CD4 helper engages CD40 on the dendritic cell through CD154. That same dendritic cell can then [prime a matching naive CD8 cell](previews/graduate-priming.jpg). A regulatory graduate instead uses CTLA-4 to reduce costimulation. Inspect the dendritic cell before and after: it can still present peptide.

For the longer route, take the default [CD8 graduate](ImmuneSimulator.html#explore/thymus) to the blood exit and choose [New response](previews/graduate-route.jpg). This replaces the response timeline. **T08** now arrives at the draining node, and **T08.1** keeps that lineage through circulation, memory and recall.

### Find cells in action

![Goblet and ciliated cells above immune sentinels in the airway](previews/airway-lining.jpg)

- **Follow a signal.** Find [ILC2](ImmuneSimulator.html#explore/airway/ilc2) and choose **Follow reply** while the signal is active. Follow the blue trail to the [responding eosinophil](previews/ilc2-reply.jpg), then **View sender**. Nearby goblet cells also respond. The trail represents a local interaction, not the path of an individual molecule.
- **Inspect a contact.** Find [MAIT](ImmuneSimulator.html#explore/airway/mait) and pause during [sampling](previews/mait-contact.jpg). Tap the dendritic cell's label to inspect MR1. Compare that with CD154 and CD40 at a [helper contact](previews/contact-marker.jpg). The atlas suspends the tissue, so **Back to tissue** restores your view and the same instant.
- **Change the outcome.** Find an [adaptive NK cell](ImmuneSimulator.html#explore/spleen/adaptive). Remove the [IgG coat](previews/nk-coat.jpg), then try a match. This compares one antibody-dependent route, not every way an NK cell can respond.

**Find cells** searches names, families, markers and activities. Try `T cell`, `CD4`, `CD16`, `gamma delta`, `pDC` or `MUC5AC`. **Here** limits results to the current tissue. **[ImYoo labels](previews/blood-labels.jpg)** covers 32 names from public blood-label examples: 25 have a corresponding modeled example and seven are marked **Proxy**. A proxy illustrates a broader population, not a confirmed lineage. For instance, [asDC](ImmuneSimulator.html#explore/spleen/reportdc) is ambiguous; [AXL and SIGLEC6](ImmuneSimulator.html#explore/node/asdc) lead to a separate dendritic example. A processing artifact is explained, not animated. Goblet cells are epithelial cells, not blood immune cells.

The [source notes](sources/immune-tissues.md) explain the labels, caveats and exclusions. The tissue locations, contacts and marker panels are illustrations by the simulator, not measurements from ImYoo or a claim to cover a private atlas.

### Explorer controls

| Input | In the explorer |
| --- | --- |
| Drag or arrows, wheel or pinch, R | Turn, zoom, reset the view |
| WASD, Space / C | Leave tracking and fly freely, rise / dive. On touchscreens use the pad and altitude arrows. |
| G, F, Q | Overview, ride or leave flow, scan nearby cells |
| Tap a cell, tap its label or Z | Track the cell, inspect its membrane |
| /, P | Open the finder, pause or resume tissue time. You can move the camera while paused. |
| E, T, B | Use the displayed action, rejoin the trace, retrace your views |
| Esc | Close the finder or atlas first, then leave the explorer and return to flight |

**Back** restores the previous viewpoint, not the past. If a contact ends while you watch a neighbor, Back follows the original cell when it is still present. Pause first to preserve a contact. Use the trace menu to compare outcomes or the restart arrow to repeat one.

## Fly a circuit

1. Press **B** to choose a destination. The map covers nine tissue beds (brain, lung, airway, intestine, liver, heart muscle, skin, joint and stroma) and two waypoints, Foot and Kidney. Waypoints stop the pilot but have no local scene. **F** rides the marked course or holds position. Steer or choose a branch before the divider. Once past it, changing course can require another lap.
2. At an [arteriole](previews/pulmonary-branch.jpg), choose either channel. Red cells pass single file, then both channels empty into the same venule. The local entry opens after the merge. At the selected stop, **E** enters the local scene and **F** continues downstream. Uncheck **Stop at the selected tissue** or choose **New lap** for continuous travel.
3. From a systemic bed, follow venules and veins to the right heart, pulmonary arteries, lung capillaries, pulmonary veins, left heart and aorta. Intestinal blood takes the portal vein through the liver first. **Lung** visits the gas-exchange circuit; **Airway** takes a bronchial artery off the aorta. Arteries carry blood away from the heart, not necessarily oxygen-rich blood.
4. From a local case, choose **Venous return** on the map to resume the circulating cell. A resident cell stays in its tissue. You can return to the paused local case or replace it with a new one.

![Two capillary channels share a venous outlet](previews/microcirculation.jpg)

### Brain to foot

Open **Menu > Blood vessels**, start at **Brain**, then choose **Foot** as the destination. The path leaves by the jugular vein, crosses the right heart, lungs and left heart, then follows the aorta, iliac, femoral, popliteal and tibial arteries. **Kidney** works the same way through the renal artery.

Covered: the brain by the left carotid route, both arms, heart, lungs, airway, liver, intestine, the left kidney, and the left leg to the knee and foot. Not covered: the right leg, vertebral and basilar supply, hands, spleen, right kidney, pelvic organs, lymph and many smaller branches. Lengths, calibers, speeds and the unfolded geometry are schematic, and the journey does not model a patient.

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

Open [barrier stroma](ImmuneSimulator.html#barrier/tissue), press **G** and track a macrophage. Orbit toward the venule to see the flattened **pericytes** on its outer wall. Select a pericyte label to inspect CD90 and CD44. These markers are shared with other cells, so look at the cell's shape and position too.

The pericyte sheath has gaps. The model places the crossing used by migrating cells in one of them. In the brain, the BBB cutaway shows pericytes within the basement-membrane layers instead.

![Pericyte labeled CD90 and CD44 beside the venule crossing](previews/pericyte-scan.jpg)

## Visit the helper T zone

**J** opens nine guided encounters. In the [lymph node](ImmuneSimulator.html#node), a migratory dendritic cell arrives in the paracortex carrying a peptide on MHC II. Switch partners with **T** to compare a mismatched peptide with a match that arrives without CD86 costimulation: only peptide recognition plus the CD28 second signal primes the CD4 cell.

You then follow the same clone to the B-cell follicle. As a B cell, your BCR tests the intact gold antigen held by a follicular dendritic cell; the wrong FDC carries a nonmatching antigen. Capture yields a processed peptide (mint) on MHC II. At the T&ndash;B border, the primed helper recognizes that peptide and grants help through CD154/CD40 plus IL-21. In the germinal center, helper support selects a clone; in the medullary cord, a plasma cell secretes antibodies against the matching antigen while a memory B cell retains its BCR.

![A B cell binds intact antigen on a follicular dendritic cell](previews/antigen-capture.jpg)

After the encounter ends, choose [Test memory](previews/fates.jpg) (**T**) to pilot the memory B cell on a later visit. It captures the same antigen from a follicular dendritic cell, presents a peptide and meets a CD4 central memory T cell descended from the first response. A nonmatching antigen still fails at the BCR. See the phone controls for [priming](previews/node-portrait.jpg) and [recall](previews/memory-portrait.jpg).

The other journeys are [Tissue cleanup](ImmuneSimulator.html#node/cleanup) (helper licensing, Fc and complement uptake, Treg control of costimulation), [NK patrol](ImmuneSimulator.html#node/nk) (engage only on strong stress plus weak inhibition), [Allergy](ImmuneSimulator.html#node/allergy) (IgE/Fc&epsilon;RI crosslinking on a sensitized mast cell, then basophil and [eosinophil](previews/eosinophil.jpg) responders) and the [Thymus](ImmuneSimulator.html#node/thymus) (a double-positive thymocyte's lineage decision, with deletion of a strongly self-reactive clone). Each is a compressed teaching scene, not a timeline or a complete list of cell types.

![Two memory cells check antigen and peptide](previews/memory.jpg)

## Enter the node, repair a wound, relay interferon

Four further encounters trace whole immune programs across several cell types.

[Node entry](ImmuneSimulator.html#node/arrival) follows a naive helper T cell rolling out of a [high endothelial venule](previews/homing.jpg) as CD62L meets addressin-bearing CD34, then moves to the subcapsular sinus, where a CD169-positive [sinus macrophage](previews/sinus.jpg) filters incoming lymph and [hands intact antigen](previews/handoff.jpg) to a matching follicular B cell — the same antigen the helper journey later reads as a peptide. The node itself now shows its capsule, afferent and efferent lymphatics, sinus floor and medullary cords; scan to label them.

![A sinus macrophage filters lymph-borne antigen](previews/sinus.jpg)

[Wound repair](ImmuneSimulator.html#node/wound) is a separate guided encounter. A [neutrophil engulfs debris](previews/wound.jpg) and undergoes apoptosis. A monocyte scavenges and matures into a tissue macrophage. Compare its surface before and after. The macrophage asks a fibroblast to deposit [new matrix](previews/matrix.jpg), and a regulatory T cell helps resolve inflammation.

[Interferon relay](ImmuneSimulator.html#node/virus) chains four cells against a viral infection: a plasmacytoid dendritic cell senses the pattern and broadcasts [type I interferon](previews/interferon.jpg), a cDC1 acquires dying-cell material, [cross-primes a naive CD8](previews/priming.jpg) through peptide-MHC I plus CD86 costimulation, and the armed killer returns to eliminate the infected cell while sparing the uninfected neighbor that lacks the viral peptide.

[Tumor checkpoint](ImmuneSimulator.html#node/checkpoint) shows a single braking mechanism twice. A primed CD8 recognizes a tumor peptide, but the tumor's PD-L1 engages PD-1 and [the attack stalls](previews/checkpoint.jpg) into exhaustion — watch the surface gain TIM-3. Repeating the same contact with a blocking antibody occupying PD-1 [releases the brake](previews/blockade.jpg) and the tumor dies. Real checkpoint therapy varies greatly between patients and tumors; the scene isolates the mechanism, not the success rate.

## Inspect a cell's surface

**Z** or the CD tags under the pilot open the cell atlas: a rotatable membrane view for each of the **79 modeled profiles**. Select proteins on the surface or in the list. The atlas has **82 entries**: 73 CD markers plus KIR, Fc&epsilon;RI, AXL, MR1, CX3CR1, IgM, ST2 and MHC I/II. Number keys select a protein, bracket keys change the cell profile and **R** resets the view. The same profiles decorate cells in the world and in contact scenes.

![Surface proteins on a CD4 helper T cell](previews/proteins.jpg)

Marker presence is a representative teaching panel, not a measured expression matrix. Proteins are enlarged and false-colored for visibility; the display makes no claim about receptor counts, exact molecular shape or localization.

## Patrol as a killer T cell

Approach with **F**. At contact, **Q** reads the peptide displayed on MHC I. A match enables **Engage**: press **E** once, then stay still while the synapse forms. Movement interrupts delivery. After a successful contact, a free local phagocyte can collect the remnant. A [nonmatch](previews/spare.jpg) enables **Spare**, leaving the stressed neighbor alive. Calling unnecessary backup near that cell can still cause [bystander injury](previews/bystander-injury.jpg) in the game.

![A CD8 T cell holds contact with a matching tumor cell](previews/synapse.jpg)

The tumor and [airway](previews/infected.jpg) patrols each have two matches and one nonmatch. Stress and appearance alone do not determine recognition. A [circulating tumor cell](previews/tumor-in-blood.jpg) does not establish metastasis. The patrols do not model cancer detection, treatment or prognosis.

In ordinary [barrier training](ImmuneSimulator.html#barrier/blood), scan before acting on the three amber foci. A scan distinguishes stress from harmless blue remnants for ten model seconds. Finish at the repair site, then try **Next wave**: two addresses recur and one moves. The report records replies, arrivals, bystander events and, for patrols, matched and spared cells.

## Flight controls

| Input | Effect |
| --- | --- |
| U, K | Open the shared menu, start or rejoin the response |
| Drag / arrow keys | Yaw and pitch |
| W / S, A / D | In circulation, advance / brake and steer; locally, move along the view and strafe |
| Space, C or left Shift | Rise, dive |
| V, scroll wheel | First-person / chase, zoom |
| F, E, Q | Ride / hold or follow / cancel, contextual action, scan |
| 1 / 2, T, R | Choose branch, change branch or target, reorient |
| B, I, N | Circulation map, sites and infections, BBB layers |
| X, Y | Switch cell, immune signals in tissue |
| O, J, Z | Tissue explorer, guided encounters, cell surface atlas |
| G, L | Toggle God mode, open the analysis lab |
| H, M, Esc | Guide, sound, pause / close |

On a touchscreen use the left stick, drag with another finger to steer, pinch to zoom and use the right arrows for altitude. The waypoint and action strip are tappable. First-person view and sound are also in the pause menu.

![Entering the barrier stroma](previews/tissue.jpg)

## What is simulated

The vessel, aperture, red blood cells, migrating agents and tissue fibers are indexed three-dimensional meshes. Perspective, depth testing, a retractable chase camera and cell-local geometry are handled in WebGL 2. The HUD and mathematical plots are screen-space overlays. The player collides with the intact vessel and outer model boundary. Suspended cells yield around the camera and pilot, and some structures can intersect. This is not a deformable-body or fluid solver.

The game uses a fixed 30 Hz agent clock and 10 Hz field updates. Alarm, resolution, CXCL10 and CCL2 share a 27 x 15 x 29 lattice with reflecting outer boundaries. A six-neighbor stencil diffuses and decays each field; resolution damps the alarm. The brain model bounds the two named chemokines to parenchyma. A separate systemic relay recruits cells in blood. Hill occupancy, finite-difference gradients, stochastic drift and neighborhood anchoring determine local responses.

There are **16 playable roles**, ten available in circulation. Resident macrophages, cDC1, cDC2, resident memory T cells, PVS macrophages and microglia have compartment restrictions. ILC1/2/3, basophils, mast cells, plasmacytoid dendritic cells, fibroblasts and endothelium contribute as simulated neighbors. Profiles include developmental and activation states, tissue cells and platelets. Tracking an object does not make it a pilot.

The explorer has a separate 30 Hz clock. Each tissue combines a cutaway, a stream of tracers, resident cells and repeated interactions. A compatible bystander can move toward a signal source. These local cues are not the flight model's diffusion fields. The camera can travel through structures and cut away foreground detail. A tracer returning to an inlet represents another pass, not a closed lymphatic or mucus circuit.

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
- `tissues.js`, `traces.js`, `residents.js`: tissue regions, flows, linked journeys and autonomous contacts.
- `response.js`, `responseview.js`: airway-to-memory journey, vessel handoffs, live clock, decisions and timeline review.
- `tissueart.js`, `explorer.js`, `tissuefinder.js`: cutaways, tracking, controls and the searchable population index.
- `game.js`, `style.css`, `index.html`, `mark.svg`: input, instrument panel, touch controls, audio and HUD.
- `analysis.js`, `spatial.js`, `lab.js`: numerical models and interactive views.
- `checks/pack.py`: standard-library packer. It inlines the local resources and hashes the script in the portable page's content security policy. It generates both `ImmuneSimulator.html` and the identical `Lumen.html` compatibility file.
- `checks/models.js`, `checks/routes.js`, `checks/surfaces.js`, `checks/tissues.js`, `checks/response.js`: numerical, mission, route, surface, encounter, tissue and lineage regressions. Load `space.js`, `cases.js`, `ecology.js`, `markers.js`, `relays.js`, `meshes.js`, `circulation.js`, `vasculature.js`, `anatomy.js`, `barrier.js`, `analysis.js`, `spatial.js`, `relayart.js`, `tissues.js`, `traces.js`, `response.js`, `residents.js`, `tissueart.js`, `tissuefinder.js`, `navigation.js` and the five checks in a shared JavaScriptCore shell.
- `checks/Viewer.m` and the scenario JSON files: optional Apple WebKit harness. It uses an offscreen nonpersistent view, file URLs and a synthetic animation clock. Build with Apple Clang, ARC, AppKit and WebKit. Arguments are the absolute checks directory, width, height, scenario path (or `-` for an opening image), then `index`, `portable` or `legacy` to select the page. For encounters and membranes, stop there: the dimensions already set the viewport, and both suites start at the aortic root. An extra argument is a URL fragment, not a device name. For example, use `portable neural/bbb` with `checks/shortcuts.json` to test the BBB link.
- `checks/Previews.m`: optional guide image builder. Compile with Apple Clang, ARC, AppKit, ImageIO and CoreGraphics. Pass the project root to regenerate the JPEGs from the WebKit captures.
- `checks/preview.py`: optional loopback-only preview on port 8975. It reads `ImmuneSimulator.html` on each request, not at server startup. Opening the file directly is sufficient.

The model checks cover all 78 scenarios, circuit continuity, compartment boundaries, recruitment, numerical lab results, the surface panels, nine encounters and all five tissues. They check that nonmatches interrupt responses, only surviving thymocytes can leave, all public labels lead to examples and local signals reach compatible responders.

`response.json` exercises recognition, review, recall and a blocked route. `graduate.json` follows the thymic clone; `tracking.json` checks that a freely selected cell stays in view across tissue boundaries. `navigation.json` checks detours, missed events and menu access. `infections.json` checks the viral encounter link and completes both bacterial examples.

WebKit scenarios exercise both editions. `explorer.json` covers the five tissues, movement, inspection and return; `finder.json` covers label scope, live contacts and following a reply. Run these, `encounters.json` and `membranes.json` at 1440 x 900, 900 x 760, 390 x 844, 350 x 668 and 844 x 390 CSS pixels. Run `gestures.json` at the last three sizes. Its pinch check dispatches two synthetic pointers and records capture requests because WebKit cannot capture a second synthetic finger. This is not a physical phone test. Other scenarios exercise circulation, patrols, signals, the BBB, the catalog, reports, labs and a synthetic cell-table import.

There are no imported code packages, CDN assets, telemetry or remote requests. WebKit and JavaScriptCore checks used system tools and the code in this directory. This does not audit the browser, OS or GPU drivers. Only import a table you are permitted to use. Reloading discards game progress and in-memory data.

Source notes: [living tissues and public blood labels](sources/immune-tissues.md), [cell surfaces and encounters](sources/cell-surfaces.md), [biological and mathematical background](sources/reading-notes.md), [tissues and infections](sources/field-atlas.md), [circulation](sources/circulation.md), [neurovascular unit, signals and CD8 patrols](sources/neurovascular-patrol.md). Additional captures: [venule](previews/venule.jpg), [circulation map](previews/map.jpg), [portrait controls](previews/portrait.jpg), [helper T zone](previews/node.jpg), [linked help](previews/linked-help.jpg), [cell surface](previews/surface.jpg), [NK checkpoint](previews/nk.jpg), [allergy](previews/allergy.jpg), [regulation](previews/regulation.jpg), [thymus](previews/thymus.jpg).
