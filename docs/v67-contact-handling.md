# v67: contact handling

Shared speed- and lever-arm-dependent rotation for player and AI. Rear-quarter contact is more destabilizing; centered rear contact has no invented torque. Lower free-spin damping and longer grip-loss interval, countersteering changes angular velocity, braking helps recovery. Corrected AI lateral closing velocity in player contacts and mirrored torque direction. No random forced spins, new HUD alerts or changes to pit controls.

Validated with node tests/visible-spins.cjs: recovery, offset AI impact, centered bump, reset, speed dependence, countersteer, timestep consistency and mirrored collision directions. Browser QA unavailable under the current preview tooling; physical Android handling requires user testing.
