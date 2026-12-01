# v77: terrain materials and scenery lighting

- Grass and Phoenix sand use separate material tags (1.6 / 1.7), three scales of the existing mipmapped grain, distance attenuation and wet darkening. PortAzur retains its urban ground.
- Both the ground plane and mowing strips carry the same material classification. No added geometry or draw passes.
- Refined asphalt grain amplitude reduced from .48 to .34. Optional EXT_texture_filter_anisotropic filtering capped at 4, with the existing mipmapped fallback.
- Material 7 scenery now uses the scene ambient, directional colour and shadows rather than constant white ambient. Existing distance fade retained.
- Corrected stale menu revision label (72) to 77 and refreshed asset/cache versions.

Validation: JS syntax; all 12 track meshes finite and within the existing geometry budget; main vertex/fragment shader compiled and linked in EGL GLES2 via tests/shader77.py. This test requires Mesa EGL and a surfaceless GLES context.

Browser preview reached the menu but could not initialize WebGL in the cloud browser, before these changes. No visual or device FPS validation claimed. Physical phone testing remains necessary. APK not rebuilt.
