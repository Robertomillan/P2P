# v63 Vale Verde mixed circuit

Original 4.2 km road course, flat, seven rounded corners including a reverse-direction tight corner. Available in quick race and time trial; the saved ten-round oval season remains intact.

Uses the shared R01 model, minimap, pits and timing. Adds red/white kerbs and runoff with shared visible/physical boundary coordinates. Main straight keeps close barriers and a separated 33-stall pit lane. Road AI follows a signed-curvature racing line when traffic permits; a cached, closed-lap braking envelope anticipates corner speeds using tyre condition, weather and difficulty. Existing oval speed logic remains unchanged. The game retains its arcade, path-relative steering model.

Verification: both curvature signs; closed lap seam; finite points and geometry; corner targets 112 to 340 km/h in dry/medium; 33-car grid and 120 simulated seconds with all 32 rivals moving; braking and runoff collision check; mobile and desktop render inspected. All eleven circuits pass pit admission, missed entry, divider, service, P2P, manual steering, 80 km/h cap and rejoin regression tests. Actual phone performance requires device validation.
