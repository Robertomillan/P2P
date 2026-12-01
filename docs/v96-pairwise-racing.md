# v96: pairwise racing

Builds on existing drafting, passing commitments, four driver profiles and condition-aware mistakes. No speed boost or difficulty change was added.

Aggressive drivers may protect the inside ahead of a bend when a faster opponent is 18–65 m behind and the corridor is clear. One defensive move per encounter, with the existing cooldown. The encounter rearms after separation greater than 85 m is observed for three seconds of eligible tactical planning. Late moves with longitudinal overlap are rejected.

An additional target constraint reserves 0.25 lane units alongside an opponent, considering 0.35 seconds of relative motion. This follows the snapshot used for both player and AI. Opposing lateral velocity is damped; positions are not teleported. Existing physical collisions remain possible. Pit and neutralized-race planning retain precedence.

Checks: duel96 (both directions, one defense, blocked corridor, overlap spacing, player/AI parity and lap seam), systems80 full simulation with 32 rivals, pace90, restart75, diagnostics94 and JS syntax. Actual phone handling and longer race performance remain user validation, with diagnostic exports updated to v96.
