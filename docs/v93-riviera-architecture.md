# v93: Port Azur architecture

Replace repetitive generic buildings with three original Riviera-inspired styles: classical hotel, contemporary glass terraces and Mediterranean residence. Pale stone cornices, balcony rails, framed glazing, entrance columns/canopies, planters and roof terraces provide readable silhouettes. Rigid local building frames keep floors horizontal, with foundations down to ground on v92 hills.

Static geometry is merged into the existing track batch. No extra per-frame draw calls or external assets. Building spacing is 64 m rather than 48 m to limit geometry growth. Geometry budget is tested, but this does not establish mobile FPS.

Validation: riviera93 checks all building vertices/material ranges, three styles, foundations and a 180k base triangle ceiling; elevation92 regression; GLES2 shader compilation. Full in-game visual review and phone performance remain pending. No new APK.

Next proposed stabilization milestone: frame-time diagnostics outside normal HUD; device test matrix; full races and pit/caution/restart regressions; consistent menu/audio/art polish; reproducible Android signing/build process. These are proposed tasks, not implemented by this change.
