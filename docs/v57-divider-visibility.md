# v57: divider visibility and update handoff

Divider raised from 1.05 to 1.30 m, with light concrete, bright coping and contrasting lower stripe offset to avoid coplanar flicker. Longitudinal access windows and lateral collision width unchanged.

Added visible revision text inside menu. Service-worker controller changes reload only from ready/menu state; during a race a reload button is added inside the menu instead. Cache lookup is scoped to the active cache rather than all cache generations. This addresses stale code persisting through a worker update; no remote claim is made about the user's actual cached state.

Validated all ten tracks' gate/collision behavior and rendering in Chromium. Screenshots taken from within divider span. No physical phone or production cache migration test performed.
