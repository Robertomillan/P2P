# v116: Bellagio–Paris review segment

Bellagio: continuous curved wings, recessed windows, pilasters, cornices, central crown, crescent water, promenade and low balustrade. Fountain material 16 changes jet height in the vertex shader using the existing frame clock; geometry remains static.

Paris: mansard roof pavilions, denser four-leg tower lattice, observation decks, blue/gold balloon with illuminated red belt and boulevard frontage. Venetian and race physics unchanged.

Reduced thin facade panels to quads instead of boxes to retain the 120,000 triangle track budget. Promenade guardrail minimum sampled road centre clearance 23.5m; road boundary is 18m. Tests: neon115, tracks, JavaScript syntax, GLES2 shader compilation/link. Native shadow pass does not animate jets; default night rendering does not enable that pass.

Visual QA blocked: browser returns WebGL unavailable before renderer initialization. No gameplay screenshot or FPS measurement is claimed. This version is for user visual evaluation of the Bellagio–Paris segment before extending the treatment.
