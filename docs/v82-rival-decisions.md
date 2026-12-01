# v82: condition-aware rival decisions

Rivals use the weaker axle's condition, axle temperatures and aerodynamic damage when choosing overtakes, defense and P2P. Worn/damaged/hot cars leave more following room and anticipate corner braking with a reduced braking budget. Healthy cars retain the existing difficulty pace and stable driving personalities.

Pit planning projects tire condition through the next entry opportunity, rather than using only average current wear. Fuel planning retains the conservative missed-entry reserve. In the last two laps, rivals may save fuel if 12% lower modeled consumption covers the remaining distance plus reserve: 4% lower cruise target, reduced throttle effort in actual consumption, no attacking/P2P. Damage still triggers repairs; yellow-flag opportunities remain.

Validation: rivals82 checks all 12 tracks for worst-axle tire decisions, repairs, hot-tire attack restriction, fuel economy, emergency fuel and corner approach limits. Includes a ten-lap eight-car traffic/strategy simulation using real pit and traffic functions; this is not a full collision simulation. systems80 checks real integrated physics with 32 rivals; pit80 tests traffic/service across 12 tracks; racecraft72 checks existing overtaking and lane safety. JS syntax checks pass.

No new on-screen communications. No physical phone or browser playtest performed. Online only; no APK generated.
