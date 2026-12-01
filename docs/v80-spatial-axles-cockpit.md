# v80: opponent audio, four wheel contact and digital cockpit

Four pooled positional opponent engine voices, distance attenuation and bounded Doppler; 12.5 Hz spatial updates, immediate pause/mute. Four contact samples drive individual wheel heights and damped body motion on player and rival cars. This bounded kinematic suspension is not a full tire load or airborne vehicle simulation.

Front/rear axle temperature and wear now affect player and AI grip. Braking heats front tires; low speed acceleration heats rear tires. Tire service restores both axles. Existing handling assistance remains effective.

Digital cockpit: RPM LEDs, gear, speed, fuel, front/rear temperature and wear, limiter/P2P status. Pit entry/circulation/limiter/help use 120 km/h; entry penalty above 120.5 km/h allows numerical tolerance. Approach limiter decelerates progressively; manual exit retains steering/braking.

Validation: systems80 includes real ten-second simulation with 32 rivals, tire service reset, limiter/entry penalty, four-wheel sampling and mocked positional audio nodes/mute. pit80 covers eight cars entering and servicing without overlap on all 12 tracks. suspension, contact79, restart75 and GLES2 shader compile/link passed. Actual cockpit canvas rendered in isolation and inspected.

Physical phone audio/performance and full browser visual checks remain pending. No APK generated. Online release only.
