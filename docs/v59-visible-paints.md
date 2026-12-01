# v59: paint visibility

v58 offered presets only via the Garage dropdown, defaulted to custom paint and did not apply presets to opponents. This release adds selectable color cards to Garage and all pre-race setup screens. Existing custom color choice stays available. All 32 opponents use the five original paint patterns with cached geometry at three detail levels.

An independent continuous-render test reproduced startup failure because game.js scheduled rendering before experience.js had loaded (gfxQuality undefined). First frame now waits for DOMContentLoaded. The graphics failure handler records the error in the console.

Validated mobile-landscape UI click path from guest to race setup, Papaya card, start, player paint and all five opponent patterns. Tested with continuous requestAnimationFrame as well as deterministic rendering. Garage card screenshot inspected. v58 pit regression tests pass. No physical phone test performed.
