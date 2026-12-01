# v84: coherent contact response and recovery

One shared car-contact resolver now transfers longitudinal speed and applies proportional lateral impulses for player/rival and rival/rival collisions. Centered rear bumps do not invent yaw. Angular response depends on closing impact, lever arm, race speed and rear contact, with a small-impact dead zone and continuous transition to free rotation. Existing player handling assistance remains independent from rival difficulty.

Recovery now accounts for throttle release as well as countersteering and braking. Rivals react after a short delay, countersteer, lift and brake in larger spins. The existing recovery traction model still returns power as the car aligns. Sliding rivals' contact calculations use current slip/yaw motion rather than stale lane-change velocity.

Scope: refined arcade contact model, not a rigid-body vehicle simulator or rotated collision hulls. Existing hazard-based caution rules remain unchanged.

Validation: collision84 verifies centered momentum transfer, small rubs, mirrored responses, same raw-mode impulse for player/rival, smooth angular onset, throttle/countersteer and AI recovery. visible-spins, systems80, pit83, racecraft72 and restart75 pass. Syntax checked. No physical phone/browser playtest; online release only.
