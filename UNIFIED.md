# Unified 3D sections

Open docs/index.html locally and choose **Modello 3D → Abbazia unificata · sezioni 3D**. The first view opens the library and the static path from the staircase to screen 114. Switching levels preserves the camera. Use Panorama for the full site or Dall’alto for a plan. The Specchio and Scala shortcuts clear vertical cuts. Change the section axis and release the slider to rebuild the mesh. In Laboratorio, Scarica modello exports the current section, including the route when visible.

## Construction

Both sources share the Atlas XY coordinates. The western Edificio uses a vertical factor of 6.6 / 9 to match the internal floor spacing. The upper and lower storeys use the existing global mesh builder, including their fitted surfaces, stairs, objects and ground-floor doors. A closed view includes the internal meshes under the roof. Horizontal cuts at 17.1, 10.5 and 3.9 reveal the library, scriptorium and ground floor respectively. Upper cuts retain the other wings. A second plane can cut the combined scene along X or Y. Clipping is per triangle, without capping.

The north and south ranges stop at the edge of the upper screen grid in this study. Optional perimeter walls and flat infill decks are generated from the 16 library screens. They are speculative additions to support the grid corners outside the literary footprint. Disable Raccordi ipotetici su griglia to see the mismatch or Involucro esterno to isolate the internal geometry. The architectural solids overlap. Screens are not surveyed wall boundaries. This is not a watertight building model. Decorative exterior openings cannot be treated as traversable portals.

The coral route follows the same static grid as MAZE.md at sampled elevations. It ends at the first reachable position of the selected screen. It can pass behind walls. The extension to 115 assumes the boundary is accessible. Door controls affect interior ground-floor geometry only. The mesh contains no mechanism for the mirror.

## Build and verification

Follow INSTRUCTION.md to regenerate the site and install the Node canvas dependency. Run from the repository root.

    python build.py
    node tests/unified.cjs
    blender -b --python-exit-code 1 --python scripts/united.py

The test exports work/United.glb and work/Library3D.glb plus Canvas views. Blender produces Abbazia and Biblioteca3D PNG and blend files in work. Packaged outputs are under models. Both GLBs have separate named groups for the three levels. The open version contains the route. The Blender previews use directional lighting and shadows that differ from Canvas.
