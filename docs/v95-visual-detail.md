# v95: shallow kerbs and tyre sidewalls

Road-course and urban red/white kerbs now have two sloping faces (18–58 mm visual height), sampled against track elevation. Existing placement and colour cadence stay intact. Oval layouts without kerbs are unchanged. Contact physics is unchanged.

Near car models have a subtle moulded sidewall bead. Geometry belongs to the wheel range, so it follows wheel rotation, tyre changes and damage. Distant models are unchanged. Player geometry adds 384 triangles; existing LOD budgets pass. No new textures, render passes or per-frame geometry generation.

Validation: detail87, detail95, car69, wing71, riviera93, elevation92, diagnostics94, shader77 and systems80. Actual mobile appearance and frame timing still require user testing. Diagnostics exports identify version 95; compare identical track/camera/quality and similar race duration with v94.
