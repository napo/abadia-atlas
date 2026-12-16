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
- Next: visitor character (William / Adso: original procedural figures inspired by Eco's description, not copies of
  the game sprite or of a real actor) with top, isometric, third- and first-person cameras; per-group evidence
  badges in the panel headers.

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
