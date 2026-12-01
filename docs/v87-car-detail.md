# v87: close-range car details

Refines the shared R01 car model used by the player and rivals on every circuit and paint layout. Adds elliptical suspension wishbones, front steering links, fixed brake calipers and hub fasteners, rotating hexagonal centre locks, curved engine-cover panel seams, exhaust collars, transmission-cover bolts and a rising diffuser roof with tapered channels. Existing wing width, lowered protective screen, P2P flap tags and body-damage tags remain intact.

At detail >= 0.3, wheels use at least 20 circumferential segments rather than 12 on nearby rivals; small fittings and panel seams are omitted at distant LODs. Player car changes from 33,786 to 35,354 triangles (+4.6%). Near rivals change from 5,622 to 7,374. Medium/far LODs increase by only 12 triangles each (3,412 / 2,880). No extra draw calls, textures or shader operations are introduced. This is a geometry/material update, not a physics change.

Validation: car69.cjs checks all layouts, finite geometry, wheels, damage tags and decreasing LOD counts; wing71.cjs checks width/screen dimensions and movable P2P flap; tires86.cjs checks camera framing and tyre systems; shader77.py compiles/links GLES2 shaders. An offline geometry preview was inspected from the rear, without the game's lighting, glass, decals or effects. Physical mobile performance and in-game browser appearance remain to be validated.
