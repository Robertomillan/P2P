# v54: pavement and lighting refinement

Indianapolis and Daytona now have individually tinted pavement, smooth rubber accumulation through vertex colours, faint paired braking traces before turns, and subtle edge shading. Hard repeated rubber strips were replaced. Colours are baked when a track is built; there are no extra road draw calls. Pavement tessellation adds roughly 40–50k vertices per pilot track before subtracting removed strip geometry.

The two asphalt texture reads remain mipmapped, with separate fine grain and broad surface variation. Fine detail fades with distance. High-quality car shadows retain four depth reads but interpolate comparisons to avoid the old four hard opacity levels. Sign shadows on the two pilot tracks follow the selected sunlight direction; their baked sunlight shadow is suppressed in rain and at night. Contact shadows remain.

Validation: Chromium/WebGL compilation and rendering with 32 opponents, both pilot tracks in daylight, Daytona at night and Indianapolis in rainy dusk. Screenshots compared to v53. Physical phone performance remains unmeasured; software-rendered browser timings are not representative of a phone GPU. No APK generated.

Portrait emulation (390×844, touch, DPR 2): initial attempt hit graphics error without diagnostic logging; retry with logging passed the actual menu/start flow, rendered all 33 cars, and passed simulated context-loss / unavailable-WebGL handling without page errors. Initial failure was not reproduced or attributed to a specific cause. Physical-device validation still required.
