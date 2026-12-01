# v60: car geometry and materials

- Body normals now include longitudinal section slope, improving highlights over nose and engine cover.
- Paint regions explicitly tagged as paint, including alternate sidepod, wing and nose colors that were previously classified as matte by base-color heuristics.
- Wing elements have a closed airfoil cross-section, underside and tip caps; existing detached-wing tags retained.
- Deeper sidepod intake with inset dark back and lip. Rear gearbox, exhaust outlets, diffuser fences and heat-exit slats added.
- Smoother tires, recessed brake rotors, split spokes and center-lock nuts. Brake disc holes only on player detail level. Wheel rotation tags retained.
- Geometry generated once and cached. No added render passes or external textures. Player mesh 23,396 triangles versus 15,112 before; opponent LODs 4,628 / 2,974 / 2,374 versus 3,012 / 1,920 / 1,556. This is a rendering cost increase; no physical phone FPS claim.
- Before/after front/rear screenshots inspected in Chromium, all LOD coordinates finite, four wheel tags present. Continuous mobile menu/start test and pit/palette regressions verified. Phone validation still required.
