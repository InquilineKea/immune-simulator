**Frame:** Choose a representation in which piloting a cell and inspecting the tissue show the same moving, three-dimensional system.

**Behavior axes:** spatial fidelity, interpretability, and cost per simulation tick.

**Option grid:**
- **Contact and navigation** - Explicit 3D agents let a pilot approach a specific junction or focus. They do not model every membrane contact.
- **Distributed cues** - A voxel lattice makes overlapping alarm and resolution gradients inspectable. A coarse lattice smooths sharp boundaries.
- **Flow** - A directed graph links organ microvessels, heart chambers, arteries and veins. A sliding window unfolds the current path into joined 3D lumens. A turn selects a downstream edge before the divider, never an upstream jump. The atlas, vehicle, route markers and walls use the same graph. A shared, enlarged local vessel with a separate flow law allows inspection of the endothelial boundary.
- **Handoffs** - Entering a local site parks the flight. Venous return resumes the draining branch with the circulating pilot, not a resident cell. Returning to a paused local case restores its position and tissue state. Choosing a fresh case replaces it.
- **Local stability** - A small nonlinear ODE separates transient growth from asymptotic stability. The triangular model excludes many real feedback loops.
- **Tissue organization** - A point graph supports interpretable contacts and topological summaries from labeled sections. A planar projection can connect cells separated in depth.

**Stepping stones:** A segmented table preserves the option to connect a larger imaging workflow later. The exported time series can support comparisons between repeated encounters without treating individual frames as independent biological replicates.

**Recommendation:** Combine agents, the lattice and analytic flow for flight, and keep the other representations as labeled analysis views. The minimum check is to fly through a junction, locate the same cells in cutaway view, change a field law, and verify the pilot and tissue retain their state.
