# v91: lighting and shadow depth

Third visual phase after materials/textures. Shared shader now uses hemisphere ambient illumination (brighter upward faces, darker undersides) plus a restrained sky/ground bounce term. Cars, road and opaque architecture use the same directional light and fill. No extra texture fetches or light render passes.

High quality: dynamic shadow-map translation snapped to the texel grid; shadow sampling fades at map bounds instead of cutting off. Wet weather reduces directional shadow contrast. Existing 1024px map and four depth comparisons retained.

Lower quality / shadow fallback: an additional soft car ellipse projects away from the world sun, converted through track tangent and vehicle yaw. Day/dusk/night/wet opacity differs. Existing ground-following body/wheel contacts remain; dynamic-map mode skips the additional projected ellipse to avoid doubling the main cast shadow. Shared contact buffer grows from five to six ellipses per car, at most 396 additional triangles for a full 33-car field, no extra draw calls.

Verification: GLES2 shader compile/link and day/night offscreen material renders (textures89.py); world direction/yaw/weather tests on all 12 tracks (lighting91.cjs); geometry budgets (detail87.cjs); pace90 regression. Material sample images inspected. No full browser, actual GPU frame-time or physical phone run; mobile visual/performance acceptance remains pending. No new APK.
