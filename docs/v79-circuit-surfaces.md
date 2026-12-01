# v79: circuit-specific surface profiles

Extends the Indianapolis surface-contact pilot to all 12 circuits. Each authored profile specifies joint spacing, joint height, rolling roughness and localized broad undulations. Indianapolis keeps its v78 values. High-speed ovals have gentler profiles; Steel Bowl emphasizes shallow concrete joints; Port Azur uses localized urban irregularities. These remain stylized interpretations, not measured replicas.

Geometry, axle sampling and sounds share the same surface profile. Urban relief respects the changing road width. The final pavement segment now interpolates to the exact track length, keeping non-integer lap lengths continuous. Joint indices remain monotonic across each lap. Audio joint volume scales with joint height. Pit lanes remain excluded and no additional steering forces or difficulty changes are introduced.

Validation: contact79 tests all 12 tracks for bounds, periodicity, pit exclusion, segment interpolation including final segments, suspension limits and joint crossings; contact78 regression; suspension regression; full track mesh finiteness and triangle budgets. No new shader changes. Physical-device visual/audio and performance confirmation remains pending. Browser WebGL was unavailable during prior QA. APK not rebuilt.
