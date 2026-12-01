# v97: prepared passing attempts

Builds on v96. On straights, the attacker initially remains aligned with a leader within 100 m. The launch threshold uses current speed and closing speed (38–72 m). Existing corridor clearance, performance, fuel/tyre strategy and passing opportunity checks still decide whether the move can happen.

A chosen passing lane is retained for at most six seconds, including after the opponent leaves the attacker's aligned-leader search. Existing side-by-side constraints have final precedence. A blocked move cancels the attempt; an unsuccessful attempt incurs a three-second retry interval. Completed passes use a one-second interval. Caution, pit planning, disabled attack strategy and spins cancel the commitment. Existing defence/clean-air/yield/alongside commitments take precedence over draft preparation.

No power or grip bonus, extra random mistakes, HUD messages or new assets. Diagnostics version 97.

Checks: attack97 state scenarios, duel96 clearance, systems80 integrated simulation with 32 rivals, pace90, restart75, diagnostics94 and JS syntax. These checks do not establish mobile frame timing or subjective racing quality; user validation remains necessary.
