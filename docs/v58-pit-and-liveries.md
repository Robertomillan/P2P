# v58: pit service and liveries

- Full P2P budget restored when service completes, for player and AI. Passing through pit lane does not recharge it.
- Player release waits for safe traffic, then yields steering, throttle and braking to the existing keyboard/touch/gamepad/tilt inputs. The 80 km/h limiter stays active through pit exit; automatic entry/docking remains. Sideways sweeps and longitudinal queues protect other cars. Divider blocks crossing before its end. Return to racing requires passing pit end and rejoining the track laterally.
- Pit entry sign and penalty threshold now use 80 km/h (existing 5 km/h tolerance retained).
- Reusable rounded crew geometry, animated arms/tools, fuel hose/operator, and a repair mechanic/replacement wing during additional repair time. Original stylized 3D renderer; not photorealistic. No new external dependencies.
- Five original paint presets inspired by supplied photos: Scarlet, Heritage, Papaya, Emerald, Midnight. Nose, wings and sidepods use distinct paint regions on the existing Indy chassis. Custom base colors remain. Selection persists locally and is used in race, garage and replay.
- Targeted Chromium mobile viewport tests: all ten tracks P2P replenishment, release, manual steering/throttle/braking, 80 cap, divider clearance, nearby-car exclusion and manual rejoin. All five paints render without JS errors and persisted selection survives reload. Existing all-track entry/divider tests pass. No physical Android/iOS validation or performance claim.
