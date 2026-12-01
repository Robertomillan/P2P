# v85: progressive racing-line rubber

Adds subtle race-local rubber accumulation to the existing asphalt vertex colours on all 12 circuits. Deposits follow the player and all rivals, not a predefined ideal line. Exposure is sampled by travelled distance, with interpolated lateral position; stationary cars, pit phases, removed cars, off-track travel and teleports are excluded. New races reset the exposure. Replays do not add deposits.

The renderer retains the original asphalt colours, progressively reduces brightness by at most 22%, and updates dirty road patches at most twice per simulation second. The patch grid is bounded by track length; there are no new textures, polygons, shader operations or draw calls. Track markings, scenery and pit pavement are untouched. Existing fixed rubber shading and skid marks remain. This release is visual only; dirt pickup and tyre wear visuals are subsequent work.

Checks: rubber85.cjs covers 30/120 Hz equivalence, real trajectory placement, lap seam, paused/stationary/pit/grass exclusion, teleport handling, saturation, reset, and asphalt-only RGB modifications across all 12 track meshes. systems80.cjs, collision84.cjs and pit83.cjs pass; shaders compile/link on EGL GLES2. Physical phone performance and full browser visual appearance have not been verified in this release.
