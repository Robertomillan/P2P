# Pistas

`dist/tracks.js` centraliza catálogo, comprimento, posição da chegada, geometria, inclinação e amostragem por distância. Física, minimapa e renderização 3D compartilham estas coordenadas. Indianapolis e Daytona mantêm sua geometria anterior.

Pocono é uma adaptação arcade de 4.023,36 m, com três curvas arredondadas e inclinações distintas. Não é um levantamento fiel do autódromo. Referência das inclinações 14°, 8° e 6°: https://www.poconoraceway.com/about/pocono-raceway-track-rental/

A decoração ainda está em `engine3d.js`; os três circuitos usam o mesmo arranjo operacional de boxes, com trânsito à direita e serviço à esquerda. Separar completamente decoração, posições individuais dos boxes e parâmetros de IA por pista é trabalho futuro, sobretudo para circuitos mistos.

Validação: geometria contínua e fechada, boxes planos, três regiões de curva; renderização com WebGL simulado; regressões de boxes, colisões, bandeiras e suspensão. Simulação Pocono Super Hard de dez voltas: 31 adversários terminaram, um abandonou, nenhum por falta de combustível. Não equivale a teste visual ou teste em celular real.

Milwaukee Mile (v38): 1,633.49 m arcade stadium oval, 480 m straights, 9.25-degree maximum turn banking. Geometry is an approximation, not a surveyed reproduction. Short-track AI uses curvature lookahead and difficulty-dependent corner pace. Shared pit configuration drives physics and world markings; Milwaukee uses 33 slots, a shorter docking maneuver, right-hand transit and left-hand service. Saved lap records include the new circuit. Friends/multiplayer remain deferred.

Architecture (v39): per-circuit visual profiles are shared between 3D and light mode. Milwaukee has low covered terraces, a wide press box, pitched-roof compact garages and a small control building. Pocono has open shallow terraces, spaced garage halls and a horizontal control building. Daytona has two seating tiers with rear suites and a broad glazed control deck; Indianapolis retains its pagoda and roofs, with a slender scoring pylon. These are stylized interpretations, not surveyed architectural replicas. Track geometry, physics and pit movement are unchanged. Static meshes remain batched; an architecture regression checks finite 3D/light-mode geometry and a maximum 1.5x mesh budget per circuit.

### Indianapolis detail pass (v40)

Indianapolis now has open seat meshes, deterministic seated crowd silhouettes, stepped aisles, handrails, canopy fascias and underside rafters, wall coping/joints/scuffs, garage shutter frames and slats, pit cabinets, fuel booms, and round tire stacks. Pagoda roof ledges and window mullions give the landmark a layered silhouette. These are stylized, not surveyed replicas.

Small fittings and seating use the existing distance-faded detail buffer. Geometry is built once per track; car/physics buffers and pit collision layout are unchanged. Asphalt uses a second scale of the existing grain texture, with distance fading to reduce shimmer. Light mode retains its inexpensive 2D scenery.

Validation: finite geometry and matrices on all four tracks; reused frame buffers; geometry budget relative to v39 (Indianapolis below 1.5x, other tracks unchanged). These checks do not measure Android frame rate.

### Race behavior v42

Arcade aerodynamic tuning, not calibrated real-world simulation: proximity/alignment produce a bounded tow and wake, blended over 0.45 s entering and 0.7 s leaving. Wake reduces the tire envelope by up to 14%; zero curvature has no lateral penalty. AI eases corner speed up to 4.5% with wake. Existing tow acceleration/top-speed allowance remains bounded. No wake stacks from several cars, pit/stopped/retired/spinning sources are excluded. No new driving controls or obstructing warnings.

Rivals use their existing aggression differences to select available passing space, commit to the maneuver, follow a tow, move into clean air, or make one defensive move with a nine-second cooldown. All changes use the existing swept traffic corridor checks; tactics are disabled under yellow and for planned pit entries. This intentionally does not add random collision events.

Tests cover distance/alignment/wrap, exclusions, fixed-step consistency, tire margin, tow/pass decisions, occupied lanes, caution, pit traffic and impact recovery. Device feel remains subject to play testing.

### Component damage v43

Every car has front/rear wing and left/right sidepod damage. Contact normals are transformed by yaw; damage uses closing impact rather than absolute speed, ignores impacts below 3 m/s and accumulates to 1. Front/rear wings deform then detach at full damage; sidepod surfaces deform/darken. Vertex part tags exclude tires and cockpit, preserve LOD and avoid mesh rebuilds. 2D fallback hides lost wings and marks damaged sides.

Wing loss creates a simple detached wing with a short hop/slide, at most 12 fragments and six seconds of lifetime. Track debris triggers an eight-second caution, except in qualifying under the existing rules. Debris is visual and does not cause secondary collisions yet. No wheel loss in this stage.

Structural damage reduces tire margin/steering response and imposes drag; AI slows and schedules repairs. Service adds up to 16 seconds to the normal eight, clears components only on completion and keeps the tire animation within its original eight-second phase. These are arcade repairs, including rear wing and sidepod, not real race repair rules.

Validated impact orientation/thresholds, AI repair planning, bounded debris/reset, extended service, existing pit traffic, aero behavior, GPU buffer reuse, and actual GLES shader compilation/linking. No device frame-rate or visual play test was performed here.
