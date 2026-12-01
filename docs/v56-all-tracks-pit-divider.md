# v56: all-track detail and protected pit access

Extended pavement refinement, open garages and grandstand architectural details to all ten circuits. Preserve track-specific pavement colours (including Bristol concrete), roof types and palette; hospitality additions depend on suites and canopy beams on covered stands.

Pit layouts now define divider start/end, lateral position and width shared by rendering and collision constraints. Concrete divider leaves entry and merge corridors open. A common admission gate is used by player and AI; requests outside it remain pending until the next lap. Late admission interpolates from the actual admission position rather than snapping sideways based on the beginning of the gate. Corrected AI queue stopping to use the selected track's gate, replacing a hard-coded value.

Both track and pit sides enforce clearance, including contact separation that could push a car across the divider. The existing automatic pit approach is preserved. These are stylized layout rules, not surveyed replicas of real-world pit lanes.

Validation: Chromium software WebGL, 844×390 touch emulation; all ten tracks rendered without page errors. Behavioral checks on every track: rejected late admission for player/AI, pending request, admission on next lap, continuity of late approach, arrival at pit stall and divider clearance. Inspected Daytona, Bristol and Milwaukee screenshots. Physical-device performance and full-race endurance not tested. No APK build.
