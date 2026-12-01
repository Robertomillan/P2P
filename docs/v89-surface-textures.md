# v89: surface textures

Phase 2 after v88 materials. Reuses the existing deterministic 128x128 mipmapped grain, without external downloads or additional draw calls/geometry.

- Asphalt: low-contrast aggregate specks layered over existing binder/coarse variation, weather and progressive race rubber remain intact.
- Slick tyres: subtle abrasion at two scales; no road-car tread grooves. Existing dirt, grass and lettering preserved.
- Body paint: subtle finish variation in base coat and highlight, faded beyond close camera distances. Liveries retained.
- Grandstand seats: explicit material 7.1 on existing seat/back quads; gentle moulding bands and weathering. Generic detail material precedes overrides, preserving all other detail shading/fade.
- High-frequency detail fades with distance and grain uses existing mip filtering. Additional samples are confined to relevant material branches, but mobile performance is not measured here.

Validation: shader compilation/linking on GLES2; actual day/night offscreen material rendering with mipmapped grain (tests/textures89.py); geometry/material checks (tests/detail87.cjs); seat ranges on all 12 tracks (tests/seats89.cjs). Offscreen renders are material samples, not a browser or physical-phone run. Full phone visual/fluency validation remains with user. Lighting/shadows phase 3 is still pending. No APK rebuilt.
