# v64 Map orientation and Vale Verde detail

Fixed the minimap projection from [world z, -world x] to [world z, world x], a rotated top view with correct handedness relative to the chase camera. Player now has a directional arrow using the same projection. Both opponents and pace car share the corrected transform.

Vale Verde: white edge lines, rubber groove follows signed corner curvature, granular gravel material, 150/100/50 metre braking boards, nearby trees with clearance from every road segment, marshal shelters and protective barrier tire packs. Static meshes share the existing draw batches. No physics or track geometry changes.

Verified map right-side orientation at samples across all eleven circuits; mobile and desktop WebGL views, braking/runoff, 33-car grid and 120-second simulation. Physical phone performance not measured.
