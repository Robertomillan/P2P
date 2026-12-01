# v74: caution order and pit entry fixes

- Pace car targets the first pit entrance after leaving the pit, instead of waiting for the leader to catch it. An ongoing obstruction can require another circuit. Lights and double-file formation activate for the final 300 metres, not the entire caution.
- Caution order permanently removes pit entrants; they rejoin according to current progress. No original-position reservation, backward AI displacement or artificial forward creep.
- Rivals align toward pit entry in advance using the existing clear-corridor checks. Entry reserves the complete lateral sweep. Cars still crossing the racing surface remain visible to traffic planning. A blocked/missed gate means another lap rather than stopping across the entrance. Restart formation cannot override a planned pit approach.

Validated with Node VM: pit/rejoin position regression, pace returning without leader catch-up on all 12 tracks, occupied entry, missed gate, formation conflict, eight simultaneous service requests on each track with overlap checks, ongoing-obstruction extension. Existing handling and rival-racecraft tests pass. These are logic simulations, not visual browser or real-device tests; physical-phone validation remains pending.
