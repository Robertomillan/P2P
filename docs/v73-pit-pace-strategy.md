# v73: limiter, pace-car pit route and rival strategy

- LIM 80 / L progressively brakes to 80 km/h without changing steering. Manual braking retains priority. Active P2P is cancelled. The in-pit limiter cannot be disengaged; it releases at pit exit. Entry penalty still uses actual speed.
- Pace car dispatches from the pit exit ahead of the field, merges through the exit, collects the leaders, approaches the next entry and parks within pit lane. Yellow persists until it is behind the divider. Traffic in pit lane respects its occupied corridor. Restart lamps turn off before return.
- Rival fuel decisions compare worst-case remaining range with the next gate, another lap and a safety reserve. Tire preferences and yellow opportunities vary with rival profile. Rivals brake before pit entry and retain a P2P reserve until the final two laps. Caution fuel use follows lower throttle effort.

## Validation
Node VM tests cover limiter behavior, continuous pace route on all 12 tracks, fuel/pit lifecycles for 32 profiles over 10 and 20 laps on all tracks (768 runs), and yellow/P2P decisions. Fuel lifecycle runs use simplified motion and real pit/service logic, not full traffic races. Existing handling and racecraft regression tests retained. Browser and physical-phone verification unavailable in this run, so visual and device testing remain necessary.
