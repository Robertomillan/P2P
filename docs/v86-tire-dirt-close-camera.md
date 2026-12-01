# v86: tyre contamination and close rear camera

Adds ATRÁS · PERTO to the existing camera button cycle, between the normal rear camera and cockpit. The preset uses a 6.5 m trailing offset and 2.4 m height, retaining the existing FOV and motion settings. Normal rear, cockpit and aerial modes remain available; the saved camera setting accepts the new mode. A projection check verifies the complete car bounding box fits a 65 degree landscape view at rest.

Each axle samples both tyre contact locations with longitudinal offset and car yaw. Asphalt aprons, kerbs, pit paving and urban tracks do not add contamination. Gravel and grass add different colours. Contamination rises exponentially with rolling distance and cleans linearly over up to 210 m of paved travel. Stationary tyres keep their dirt. Dirt is part of the tyre state, so a selected tyre replacement clears it; fuel-only service preserves it.

Contamination reduces front grip and rear drive progressively, capped at 5.775% in Smooth and 10% in Raw. Rivals share the contamination helpers and account for dirty tyres in their condition-based pace. This does not add forced spin triggers or HUD messages. Existing AI usually stays on asphalt and is not deliberately sent off track to show the effect.

The tyre shader adds bounded colour patches without geometry or texture additions. Per-car uniforms reset on each draw, preventing dirt leaking onto other meshes. Replay records player and rival contamination. The close camera is a live driving mode; replay cameras are unchanged.

Validation: tires86.cjs covers ground classification, pit/asphalt exclusion, yaw-dependent axle contact, 30/120 Hz equality, cleaning, stationary state, assistance bounds, tyre reset and camera cycle/projection. pit83.cjs verifies retained dirt for fuel-only service and clean replacements. systems80.cjs runs ten seconds of actual simulation with 32 rivals; collision84.cjs passes; GLES2 shaders compile and link. Full browser visual QA and a physical phone playtest remain pending.
