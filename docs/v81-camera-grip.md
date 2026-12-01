# v81: camera and progressive grip feedback

First testable batch in the agreed sequence: a damped camera response to body pitch, roll and heave, with Off / Subtle (default) / More perceptible settings persisted in the existing pilot settings. Applies to cockpit/chase during racing; no added movement in pit, showroom or TV replay. Existing high-frequency shake is reduced and follows the selected intensity.

Early tire scrub sound grows near the grip limit; higher intensity adds progressively stronger squeal. Front load and rear sliding signals have time-based attack/release. Visual skid effects remain tied to actual limit exceedance or rear slip rather than the early audio cue. No additional screen messages or changes to handling assistance/vehicle dynamics.

Checks: feedback81 verifies bounds, 30/120 Hz response, pause/off/reset and progressive signals. systems80 verifies integrated physics with 32 rivals, pit tire service, limiter and positional audio. EGL GLES2 shaders compile/link; modified JS syntax checks pass.

Physical phone/audio comfort and full browser visual validation pending. Next batches: condition-aware opponents, visual track/vehicle wear, then measured mobile performance tuning. Online only; no APK in this release.
