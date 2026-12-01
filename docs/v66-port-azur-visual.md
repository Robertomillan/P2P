# v66 Port Azur visual upgrade

Shaped yacht hulls, bows, teak decks, rails, sloped glass and multiple roof levels replace box boats. Animated water uses analytic surface normals and environment highlights, not screen-space reflections. Facades add window frames, shutters, balcony railings, shop awnings and chimney details. Thin details use surface quads. Added Armco strips, lamp posts and tunnel lining; the tunnel darkens local surfaces and cars with smooth entry/exit blending and periodic warm illumination. Port Azur daylight uses a less saturated sky.

Main static mesh: v65 86,422 triangles; first draft 381,853; optimized final 115,297. Detail mesh unchanged at 28,164. Shared static draw batches retained. Geometry build timings measured in the development environment, not phone frame rate.

Browser validation: shader compilation, mobile/desktop street view and tunnel capture; 12-car field, simulation, wall and braking checks; continuous mobile start. Existing tracks checked for renderer regressions. Physical device performance remains unmeasured. Physics, course layout and flat elevation unchanged.
