# v98: inside-line corner speed

AI corner limits now also consider the actual lateral position. Inside radius uses lane × 14 metres and sampled signed curvature; speed scales with the square root of the radius ratio, bounded to sqrt(.78). Outside and straight lanes receive no boost or penalty. Existing tyre, thermal, damage, wet-weather, strategy and maximum-speed limits remain in force.

Samples at 0, 45 and 90 metres anticipate deceleration using the condition's existing braking budget. This is an incremental AI target-speed model, not a replacement vehicle dynamics model. Player handling, interface and graphics are unchanged. Existing pass commitments and overlap space rules remain active.

Validated: line98 tests both corner directions, inside/outside, actual versus target lane, thermal condition and braking approach. systems80 exercises 32 rivals, pit reset and sound. duel96, attack97, pace90, restart75 and diagnostics94 cover earlier behaviour. No real mobile frame timing or subjective racing validation was performed here; diagnostics identify v98 for comparison.
