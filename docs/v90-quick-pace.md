# v90: quick pace-car dispatch and release

Pace car no longer travels through the pit lane. Dispatch searches 80–320 m ahead of the active field leader for a physical gap, checking lapped cars too. It leads at 110 km/h and is removed directly after a five-second restart phase once the incident timer expires. No mandatory lap, next pit-entry wait, pit admission, or service-lane queue.

Existing incident detection/removal and eight-second caution extension remain. New incidents cancel the release; red flags hold the pace car. Direct removal intentionally trades pit-lane realism for shorter interruptions. Pit speed limit and racing-car pit behavior unchanged.

Validation: tests/pace90.cjs covers all 12 circuit layouts, lap boundary, five-second release, repeated incident, red flag, lapped traffic and qualifying; restart75 covers progressive braking, pit order and safe formation (fixture now loads actual tyre dynamics); systems80 verifies simulation integration. Physical mobile validation pending. No APK rebuilt.
