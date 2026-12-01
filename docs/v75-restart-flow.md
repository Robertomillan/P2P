# v75: smoother caution queue and restart

Caution speed follows actual distance and speed of the car ahead, with progressive braking. The final no-passing position guard remains for safety and now synchronizes displayed speed with constrained movement. Player braking retains priority. The player keeps throttle and steering control.

Double-file targets go through traffic clearance and normal steering dynamics instead of direct lateral position changes. Pit approaches retain precedence. Rivals have deterministic 0.12–0.42 s reaction windows after green, then resume their existing acceleration model.

The existing single HUD message lane displays caution, restart preparation or pace-car collection, without adding another banner.

Validation: four dedicated Node VM restart scenarios plus the pit/pace regression suite (including eight pit requests on all twelve circuits), existing racecraft and handling suites, JavaScript syntax and diff checks. Browser and physical-device validation were unavailable; responsiveness and visual comfort still require user testing.
