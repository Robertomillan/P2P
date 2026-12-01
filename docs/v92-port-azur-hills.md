# v92: Port Azur elevation

Authored hill, not surveyed Monaco data: raw track distance 760–1280 m climbs from 0 to 36 m, then descends smoothly to sea level at 1920 m. Cosine easing provides zero grade at endpoints and summit. Maximum uphill grade about 10.9%, downhill about 8.8%. Pit straight, tunnel and harbour stay level; other tracks retain their existing heights/banking.

Track points now carry macro elevation and longitudinal grade. Shared vehicle transform aligns player, rivals, pace car and existing transform consumers with the road plane, retaining banking. Wheel-contact suspension subtracts macro hill elevation so hills are not mistaken for sharp bumps. Follow camera accounts for elevation behind the car; aim already samples road ahead. Player and rivals receive the same gravity acceleration along slope. Existing surface joints and suspension remain separate.

Urban Armco, lamps and building details follow elevation. Raised building foundations and narrow roadside terraces/retaining walls support the climbing streets. Pavement, stripes and primary walls already sample track heights. No new per-frame render passes. Circuit timing/length still uses the established planar distance parameter.

Validation: elevation92 tests height, grade limits, seam, flat pits/harbour, gravity signs, pavement normals, transform orthonormality, tyre contact within 4 cm, suspension bounds, no elevation on other tracks. systems80 full simulation; suspension regression; pace90 regression; GLES2 shader compile. Inspected offline road-geometry/profile plot (not an in-game screenshot). Full browser/physical phone visual and frame-time checks pending. No APK rebuilt.
