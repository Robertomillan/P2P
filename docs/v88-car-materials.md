# v88: material separation, phase 1 of the visual roadmap

Refines the existing material classes in the car fragment shader. Paint has a pigmented base and a restrained neutral varnish layer; the base gives up a small amount of brightness as reflected varnish grows. Satin metal is dominated by tinted environment reflection with broader distance-filtered highlights. Carbon has a subdued resin sheen and close-range weave modulation. Rubber tread stays matte with only a faint broad sidewall sheen. Existing tyre contamination, decals, brake heat, P2P, lighting presets, shadows and geometry are preserved.

No new textures, polygons, draw passes or uniforms. This is a tuned lightweight shading approximation, not a complete physically based material pipeline. Track texturing and the lighting/shadow upgrade remain later phases of the agreed order.

Validation: materials88.py compiles and draws the actual game shaders into a GLES2 framebuffer using four curved material samples under day and night presets. Checks cover light/shade variation, metal versus carbon contrast, restrained rubber brightness, lack of blown-out highlights and GL errors. The resulting material sheet was inspected. tires86.cjs and wing71.cjs pass; JS syntax passes. This is offscreen shader validation, not a full in-game browser screenshot or a physical mobile performance test.
