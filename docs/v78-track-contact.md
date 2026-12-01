# v78: Indianapolis surface contact pilot

The Crossroads/Indianapolis-inspired track has authored broad undulations of up to 3.5 cm plus shallow 1.2 cm joint crests. These are stylized, not survey data. Height sampling is periodic and interpolates the same 8 m segments used by the pavement mesh. Relief tapers at the road edges; pit-lane heights remain unchanged.

Front/rear axle samples drive sprung-body pitch and heave, replacing the generic ripple on this circuit. Player and rival bodies respond; cockpit heave is attenuated. This is a visual suspension approximation, not a four-wheel force/contact solver or a new handling difficulty. Wheels retain the existing rigid axle presentation. No random steering impulse is added.

A low-volume filtered rolling layer follows speed and surface, and a brief low-frequency joint sound triggers when crossing the visible joints. Pause, mute, service and leaving the pilot surface suppress this layer. Existing engine audio is preserved. New sound is synthesized, not recorded samples.

Validation: contact78 (periodicity, limits, mesh interpolation, pit exclusion, 30/120 Hz comparison, audio scheduling/pause); existing suspension suite; all 12 track geometry budgets; GLES2 shader compilation/linking; JS syntax. Cloud browser previously failed WebGL initialization, so no browser visual or physical-device audio/FPS validation is claimed. User should test Crossroads with sound, including cockpit, pause and pit service. APK not rebuilt.
