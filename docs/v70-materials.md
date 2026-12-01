# v70 paint and cavity shading

Restrained paint clear-coat and carbon highlights. Car-only analytical cavity shading at cockpit and sidepod undercut, including low and medium quality, without extra meshes, texture fetches or render passes. Existing dynamic shadows retained. These are approximate local shading terms, not ray-traced ambient occlusion or scene reflections. Driving and geometry unchanged.

Validation: GLES fragment compiled in a surfaceless Mesa EGL context; syntax, mesh/LOD tests and ten handling tests passed. Real-browser appearance and real-phone FPS not verified in this environment.
