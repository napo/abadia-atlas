# Roadmap

## Completed milestones
Spatial reconstruction (extraction, 82 block types, camera calibration, global fit, reprojection,
routing, doors) · exterior facades and roofs · interior shells, ceilings and vaults · stairs and
landings · cloisters · church · refectory and kitchens · scriptorium and library · labyrinth and
Finis Africae symbols · painted inscriptions · medieval rendering, procedural materials · dual
Canvas / Three.js engines · first-person visit · interior lighting · **Patina** (weathering, soot,
damp, wear) · furnishings.

## Current milestone: natural environment around the abbey
Status measured against the brief (phases A–L). "Done" = implemented, tested, visible in the app.

| Phase | Status | Notes |
| --- | --- | --- |
| A Footprint and constraints | Done | Distance field from measured cells + inferred facades; terrain capped under every building; entrance preserved. Footprint reused for vegetation, walkability and export. |
| B Procedural terrain | Done | Seeded domain-warped fBm + ridged noise, plateau, valley, ridge bands, cut-and-fill. Adaptive crack-free tessellation, 3 LOD profiles. Cliffs and terraces are emergent from noise, not authored. Procedural erosion is **not** implemented. |
| C Geological materials | Partly | Continuous blend of rock, soil, mud, moss, leaves, track, frost by slope, moisture, aspect, road distance. Canvas uses per-face colour (no triplanar); Three.js uses the same baked colours (no triplanar shader yet). |
| D Access road | Done | Hand-seeded switchback knots (not a least-cost search), smoothed, ≤ 10.5 % grade, width variation, retaining faces on the downhill side, drainage strips. |
| E Walls and foundations | Partly | Hypothetical perimeter and buttresses (off by default), foundation skirts. Gate connection is an opening only. Not carved to terrain beyond height following. |
| F Vegetation | Partly | Five species with seeded variation; nearby trees have branching; exclusion zones tested. No ferns, stumps, dead branches, fallen-leaf instances; no instancing or Poisson-disk (rejection sampling with spacing). |
| G Seasonal conditions | Partly | Frost/patchy snow on terrain, valley fog. No snow on roofs/walls, no low clouds, no wet-surface shader. |
| H Atmosphere | Partly | Four times of day, fog, desaturation, sky gradient, distant ridges, plus the Atmosfera layer (see below) whose haze also applies outdoors. Windows are not yet lit from outside at night. |
| I Exterior exploration | Done | Ground-following walk on the road, collision with trees and footprint, return to gate re-enters the unchanged interior graph, outdoor minimap. Touch input shares the existing tour controls. |
| J Interface | Done | Collapsible "Paesaggio" panel with the suggested controls and eight camera presets; layer off returns to the analytical model. |
| K Export | Partly | Terrain/Vegetation/Landscape/AbbeyLandscape GLB, local-CRS GeoJSON (footprints, road, vegetation, terrain samples with slope and walkability). CSV and grid raster export pending. |
| L Performance | Partly | Three profiles, adaptive LOD, cached field, lazy generation on demand. No instancing/frustum culling in the Canvas path. Numbers in README. |

## Milestone: Atmosfera (reconstructed)
The earlier "Atmosfera" milestone was missing from the repository and was rebuilt from scratch
(src/atmosphere.js, ATMOSPHERE.md). Implemented in both renderers: volumetric light shafts from window
openings for morning, vespers and night; deterministic animated dust in the beams; flickering flames
that also modulate the baked warm light; depth haze; throttled animation with a UI switch. Tested in
Node, Chromium (Canvas and WebGL) and Firefox 162 (Canvas). Not tested: a real GPU.

## Exterior follow-ups (done)
- Snow on the hypothetical roofs: shallow pitches keep it, steep ones shed it, deterministic patches; follows the
  "Neve e brina" switch (`landscapeRoofSnow`).
- Lit windows seen from outside at vespers, night and dawn: facade window recesses carry an id colour
  (`34 2e xx`, see `opening()` in exterior.js) and a deterministic share of them turns warm and emissive
  (`landscapeWindowGlow`). Switch "Finestre illuminate". Tested in Firefox 162.

## Interface milestone (in progress)
Plan agreed with the maintainer: guided Explore path (outside → sections → map → rooms → visit), Explore and
Laboratory generated from one control registry, welcome and project pages, IT/EN, a dedicated game-vs-novel
section, and a selectable visitor character (original figures of William and Adso inspired by Eco's novel; no copied
sprites, no real-person likeness).
- Done: IT/EN dictionary and switch (`src/i18n.js`, `src/i18n-en.js`, ~740 entries, Firefox coverage test);
  automatic engine choice; welcome dialog and "Il progetto" page; the guided Explore path
  (`src/journey.js`: Fuori → Sezioni → Mappe → Stanze → Visita, a stage card with the evidence levels and per-stage
  choices; opens on the abbey from outside; the Laboratory keeps the technical tabs).
- Done: control registry (`src/registry.js`): 22 groups with stages, evidence levels and workspace visibility; the
  layer switches (church, refectory, furnishings, literary labyrinth…) now have their own "Elementi e livelli" group
  instead of hiding inside "Facciate interne"; Explore shows only the current stage's groups (about 30-41 controls
  instead of 67-83), the Laboratory shows the same groups plus the expert ones, or every stage with "all tools".
  Measured with `tests/registry-firefox.py` (no orphan controls, Explore ⊆ Laboratory).
- Done: "Gioco e romanzo" as its own full-page section (header button; `src/library.html`, `library.js`): three tabs
  (library plan, labyrinth, Aedificium roofs), a legend of the three voices (game data / Eco / Atlas hypothesis), a
  per-room three-voice readout, room-type chips that highlight the 4/28/16/8 rooms on the plan, and the three roof
  variants with a hand-off to the 3D view. It only paraphrases Eco and cites the chapter already used in the repo.
  Test: `python3 tests/compare-firefox.py [en]`.
- Done: the visitor (`src/visitor.js`): William of Baskerville and Adso of Melk as original procedural figures (about
  590 faces each, walk cycle driven by the distance walked) inspired by Eco's description, not copies of the game sprite
  or of a real actor. Four cameras in the visit (key C): first person (figure hidden), third person (pulled in when the
  cells behind are blocked), isometric and top-down (scene cut away above the figure, warm ring on the ground). Works
  indoors and on the outdoor path, in Canvas and Three.js. The figure only follows the visit's walker: no goals, no
  routing change. Tests: `node tests/visitor.cjs`, `python3 tests/visitor-firefox.py [three]`.
- Done: cartoon look for the visitor (dark outline shell, three-band shading, sculpted head with big eyes, brows, smile,
  William with grey hair, beard, brown habit, rope belt with tassels and a book; Adso with tonsure and satchel; "Aspetto":
  Realistico / Puccioso). Lesson learned: near-realistic procedural faces fall into the uncanny valley and read as dolls;
  the quality bar of the reference illustrations needs authored art.
- Done: Blender round trip. "Scarica GLB" downloads the model in use; a better model made in Blender (or any tool) loads back with
  "Carica modello…", or from `assets/characters/<kind>.glb` over HTTP (see its README); it replaces the look in both engines
  (bind pose, small stride bob, up to 40 000 triangles). The earlier procedural figures ("Realistico", "Puccioso") were removed once
  the painted models and the sprites existed.
- Done: **illustrated visitor** (default look "Illustrato"): the maintainer's character sheets of William and Adso as camera-facing
  sprites (front / side / back by walking direction, side mirrored, leaning back from the high cameras, contact shadow). Built by
  `tools/make_sprites.py` into `src/visitor-sprites.js`; tests `node tests/visitor.cjs` (view selection) and `python3 tests/visitor-firefox.py`.
  Limits: four directions only, a sway/bob instead of a real walk cycle, no sprite for the stairs, flat shading (no scene light).
- Done: **painted 3D models** (look "Modello 3D", default on a web server): Hunyuan3D shapes + the maintainer's drawings projected by
  `tools/glb_paint.py` (Blender headless for decimation) into `assets/characters/<kind>-3d.glb`, 24 000 triangles each, fetched on http only
  (sprites as the `file://` fallback). Cost in Canvas about +20 ms per repaint over the sprites. Test: `python3 tests/visitor-painted-firefox.py [three]`.
  Open: seams between projected views, no skinned walk cycle, licence of the generator to confirm, Adso's hair is noisy.
- Done: base colour textures on loaded models (per-pixel in Canvas, one material per texture in Three.js) and a Three.js dollhouse cut
  that no longer clips the figure (local clipping planes on the scene materials only). Test: `python3 tests/visitor-texture-firefox.py [three]`.
- Next: commission or choose properly modelled characters (artist, CC0 base mesh with documented licence); skinned
  animation (walk cycle) from the GLB; per-group evidence badges in the panel headers; collision-aware third-person
  camera outdoors.

## Pending tasks
1. Snow accumulation on walls, ledges and the Three.js shader path (roofs are done: see below).
2. Ground mist and low clouds as layers.
3. Ferns, stumps, dead branches, fallen-leaf scatter; Poisson-disk placement; instanced trees in Three.js.
4. Hydraulic/thermal erosion pass and authored terraces.
5. Least-cost road planner over the final terrain (replace hand-placed knots).
6. Triplanar materials in the Three.js shader and a cheaper equivalent in Canvas.
7. Atmosphere follow-ups: shafts blocked by interior partitions, exterior god rays through trees, dust near candles, atmosphere in the orbit model view, sources beyond window openings.
8. Smoothing of distant terrain facets in the Canvas renderer (per-vertex colour interpolation).

## Known technical limitations
- The Canvas renderer is a CPU painter's algorithm: 100–170 ms per frame at ~100k triangles on this machine, drawn only on change.
- The orthographic Canvas orbit shows distant terrain with visible facets; the mountain ring hides its near side only in Canvas.
- The full build needs the authorised CPC disk; `python3 build.py --cached` only refreshes embedded JS modules.
- Playwright's bundled Firefox build does not match the installed Playwright; the Firefox test uses the system Firefox.
- All landscape is hypothetical and not georeferenced.

## Future opportunities
Standalone game reusing the spatial graph and landscape field · terrain-aware sound and weather ·
photogrammetric-style baking for the GLB exports · educational mode with evidence layers · real
georeferencing procedure if a documented site is chosen.
