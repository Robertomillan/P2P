# v94: optional race fluency diagnostics

Settings now includes an opt-in diagnostics field, also accessible from pause settings. No racing HUD overlay. Start/restart capture, stop, inspect and download a JSON report. Measurements are in memory only; no network transmission, persistence, account data or device fingerprint collection.

Reports frame cadence (mean FPS/interval, approximate 1 ms-bin p95/p99, maximum interval, >33.4 ms and >100 ms counts), synchronous JS frame work (not GPU timing), discarded simulation catch-up time, starting/latest track-camera-quality-resolution-scale context, and the last 20 >100 ms intervals with context. A fixed 2002-bin histogram and bounded event list prevent capture growth. Percentiles above 2000 ms are null, explained in JSON notes; maximum remains exact.

Only running and visible frames count. Pause/reset/visibility transitions clear timing baseline. New race resets the capture when enabled, without disabling it. Track transitions do not count their loading interval. First active frame establishes a baseline. Display refreshes only when opening/synchronizing menus or clicking diagnostic controls; no per-frame DOM writes or percentile sorting.

Also corrected the stale main version label and asset query tags to 94. Offline shell includes diagnostics.js.

Validation: diagnostics94 synthetic clocks cover opt-in, 60Hz, percentile bounds, stalls, pause/background, track switching, bounded events, stop/reset and cache/script wiring. systems80 runs ten seconds with 32 rivals and audio mocks. restart75 and pace90 pass. These are not physical-phone frame-rate measurements; full browser UI and actual-device validation pending. No APK rebuilt.

Suggested device capture: Settings > Diagnostics > Start; complete a Port Azur race, pause and download before starting the next race; repeat on a 33-car oval with the same graphics setting. Include observed device model separately when sharing reports. Inspect frame-time spikes and comparison before increasing graphical complexity or changing performance adaptation.
