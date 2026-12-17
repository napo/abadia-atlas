# AGENTS.md — stable conventions for Abadía Atlas

Read this first. It replaces the long task prompts used so far.

## Language
- Talk to the maintainer in **Italian**. The application interface is **Italian**.
- Source comments and technical documentation are in **English**.
- Do not mention Java in the public-facing site.

## What the project is
Interactive architectural, archaeological and computational reconstruction of the spaces of
*La Abadía del Crimen* (1987), inspired by Eco's *The Name of the Rose*. It is an atlas and an
exploration tool, **not a game**: do not implement gameplay. A future standalone game may reuse
the models, spatial graph and renderers.

## Repository map
| Path | Role |
| --- | --- |
| `src/*.js, *.html, atlas.css` | **Authoritative** browser sources, embedded verbatim into one HTML file |
| `src/viewer.html` | Template of the app; `@@PLACEHOLDERS@@` are replaced by `build.py` |
| `src/terrain.js` | Landscape field (pure, DOM-free, testable in Node): terrain, road, vegetation, queries |
| `src/landscape.js` | Landscape adapter: mesh, UI wiring, outdoor walking, GeoJSON/GLB export |
| `tools/*.py`, `build.py` | Python generation pipeline (decodes the authorised CPC disk, fits geometry) |
| `tools/cached_build.py` | `python3 build.py --cached`: refreshes embedded JS modules without the disk |
| `tools/web_build.py` | Derives the web variant (`docs/index.html` + hashed assets) from `docs/offline.html`; run by both builds |
| `docs/offline.html` | **Generated** single-file app, works offline from `file://`. Do not hand-edit |
| `docs/index.html` + `docs/assets/atlas*` | **Generated** lightweight web variant (GitHub Pages entry), derived from the single file by `tools/web_build.py`: hashed cacheable CSS/JS/data assets, lazy chunks (Three.js, entrance, map/rooms pages, library, sprites, English dictionary). Do not hand-edit |
| `docs/*.csv, *.geojson, Atlas.gpkg` | Generated spatial datasets |
| `models/`, `screenshots/`, `previews/` | Generated release assets |
| `work/`, `input/` | Local scratch / protected input. **Never publish** (git-ignored) |
| `tests/` | `*.cjs` (Node), `*.py`, browser tests (`*-browser.cjs`, `landscape-firefox.py`) |
| `vendor/` | Three.js 0.160.0 (MIT) bundled; no CDN |

## Coordinate system and units
Local Atlas XY, Z up, in model units (**not** surveyed metres, **not** georeferenced; never invent
geographic coordinates). Screens are 16×16 unit cells; ground floor at z≈0 (floor height ×0.6 for
walk points); entrance = `walkPoints[routing.start]`. Room IDs and the routing graph
(`routing`) are authoritative and must never be modified by landscape code.

## Build and test
```sh
python3 build.py              # full rebuild, needs input/abadia.dsk (see INSTRUCTION.md)
python3 build.py --cached     # refresh docs/offline.html + web variant, no disk required
python3 -m http.server 8000 --directory docs
node tests/landscape.cjs                                   # terrain invariants (no browser)
NODE_PATH=~/node_modules node tests/landscape-browser.cjs  # Chromium; FF=1 for Playwright Firefox
python3 tests/landscape-firefox.py                         # system Firefox via geckodriver+selenium
for t in tests/*.cjs; do node $t; done                     # regression suite (skip *-browser)
```
After editing anything in `src/`, run `python3 build.py --cached` (or the full build) before any
browser test: browsers load `docs/offline.html` (or serve `docs/` for the web variant), not `src/`.
`cached_build.py` applies changed line blocks of `src/viewer.html` by exact unique match; if it
refuses, use the full build.
Playwright's bundled Firefox may not match the installed version; the Selenium script drives the
system Firefox (snap geckodriver at `/snap/bin/geckodriver`).

## Architecture rules
- **Dual rendering**: lightweight Canvas software renderer (default) and optional Three.js/WebGL
  (user-activated after hardware evaluation). Keep both working. Meshes are arrays
  `[label, 'rrggbb', p, q, r]`; vertices are `[x,y,z]` or `[x,y,z,nx,ny,nz]` (analytic normal,
  used for smooth ground by both renderers).
- No new framework, no CDN, no mandatory Node at runtime, works offline from `file://` and GitHub Pages.
- Python pipeline stays. Generated files stay separate from sources.
- Prefer original procedural assets. Document provenance/licence of any external asset.
- Licence: AGPL-3.0-or-later for original code; keep RIGHTS.md separation (third-party game works,
  extracted data and screenshots are not granted).
- Do not commit, push or change the git remote unless asked. No ZIP after each change.

## Evidence layers (always distinguish)
1. Geometry supported by the original spatial data. 2. Geometry inferred from constraints.
3. Hypothetical historical reconstruction. 4. Literary interpretation (Eco).
Hypothetical and literary layers must be independently switchable; record origin and confidence.
The whole landscape is **hypothetical**.

## Visual direction
Large Benedictine abbey, northern Italy, late autumn 1327; cold, remote, isolated. Avoid LEGO /
Minecraft look, visible tile seams, uniform surfaces, saturated colours, cartoon vegetation, clean
architecture, cone trees. Prefer irregular natural forms and historically plausible materials.
Must hold at isometric and first-person scale.

## Atmosphere module — essentials
`src/atmosphere.js` (pure functions + Canvas rasteriser + Three.js rig). Sources are window openings;
beams, dust and flicker are deterministic functions of time. `atmoTick()` runs at each first-person
paint, `atmoSchedule()` throttles animation, `atmosphere.enabled=false` makes paints deterministic
(the weathering tests `visit.cjs`/`aging.cjs` rely on it). Details in ATMOSPHERE.md.

## Language (i18n) — essentials
- Italian is the **source language of every string** in code, tests and generated pages. English is applied at
  run time by `src/i18n.js` through the dictionary `src/i18n-en.js` (exact text, `{0}` patterns, `{#}` numbers,
  ` · ` / ` → ` segments, sentences). A MutationObserver translates text created later; Italian restores exactly.
- **When you add or change UI text, add its English entry** to `src/i18n-en.js` (keys are the Italian text with
  whitespace normalised; numbers become `{#}`). Run `python3 tests/i18n-firefox.py --harvest` to list the texts that
  still lack English (`work/i18n/missing.json`), then `python3 tests/i18n-firefox.py` and `node tests/i18n.cjs`.
- Text drawn on a canvas is not in the DOM: wrap it with `t('Italian text')`. Mark non-translatable text
  (licence texts, names) with `translate="no"`.
- The language is chosen by `?lang=`, then the saved choice, then the browser language (automated browsers stay Italian).
- `tools/cached_build.py` refuses to write when an embedded module is stale; add new embedded files to its lists.

## Game and novel (comparison section)
`#libStudy` is a full-page dialog (`dialog.cmp`), opened by the header button `cmpOpen(n)`; tabs `cmpTab(0|1|2)` = library,
labyrinth (`mazeOpen()`), Aedificium. Every claim carries one of three voices: Gioco, Romanzo, Ipotesi Atlas. Paraphrase
Eco, never quote at length. `tests/library.cjs`/`maze.cjs` stub `showModal`; browser test `tests/compare-firefox.py`.
`cached_build.py` refreshes `library.html`/`library.js` by matching the previous template with placeholders as wildcards.

## Visitor (character)
`src/visitor.js`: `visitorEye(body)` (orbit camera + figure faces, called by every `tourPaint`), `visitorCamera(0..3)`,
`visitorWho('william'|'adso')`, `visitorStyle(0|1)`. Two looks: 1 (default) = painted 3D models `assets/characters/<kind>-3d.glb`, fetched on http
(`visitorPaintedLoad`, built by `tools/glb_paint.py`, copied to docs by the build); 0 = illustrated sprites (`visitorSpriteFigure`, generated
`src/visitor-sprites.js` from `assets/characters/reference/` via `python3 tools/make_sprites.py`, always available, also the `file://` fallback).
No procedural figures any more. Never copy the game sprite or a real actor's likeness (RIGHTS.md); the figure follows the visit's walker
only, no gameplay, never touch the routing graph. Faces: `VisitorModel` (a GLB or sprite card, alpha cut-out) and `Visitor` (ground shadow, ring).
GLB in/out: `visitorParseGLB`, `visitorExport` (downloads the model in use), `assets/characters/README.md`; record provenance and licence of any model.
The high cameras pass `eye.cut` (z cutaway) to `tourRaster` and to Three's clipping plane; the figure is drawn via `eye.figure`.

## Guided path (Explore)
`src/journey.js`: five stages that open existing views (`journeyGo`), a stage card and per-stage choices. Explore hides the
technical `nav`; the Laboratory shows it and hides the path. Test: `python3 tests/journey-firefox.py`.
Automated browsers do not auto-open the landscape (use `?stage=outside|sections|maps|rooms`).

## Control registry (side panel)
`src/registry.js` declares every group of side-panel controls once: stages, who sees it (Explore / Laboratory),
evidence levels. A group is an element (`data-group` or an id) and `registryApply()` hides the groups that do not
belong to the current workspace and stage (`data-nofit`). Rules: no control outside a registered group; whatever Explore
shows the Laboratory shows too; expert groups (openings, bays, geometry, downloads, method) never appear in Explore.
**When you add a control, put it inside a registered group (or register a new one) and re-run**
`node tests/registry.cjs` and `python3 tests/registry-firefox.py`. The stage card carries the bridge between the
workspaces ("Strumenti avanzati · Laboratorio" / "Torna a Esplora" / "all tools").

## Start-up behaviour
- The engine is chosen automatically at start (`engineStartup` in `src/engine.js`): Three.js only if WebGL 2 is
  real hardware and smooth, else Canvas. `?engine=canvas|three|auto` and the Motore dialog override it.
  Automated browsers (`navigator.webdriver`) stay on Canvas, and the welcome dialog is skipped (`?welcome=1` forces it).

## Landscape module — essentials
- Deterministic from `seed` (default 1327). `terrain.js` exposes `terrainHeight/Normal/Slope/Material`,
  `distanceFromAbbey`, `isWalkableTerrain`, `roadAt`, plus `road`, `vegetation`, `bounds`.
- Footprint: conservative union of measured screen cells and inferred facade envelope, rasterised to
  a 2-unit distance field. The ground never exceeds the building's ceiling (-0.18).
- Road: Catmull–Rom through switchback knots from the gate, ≤ 10.5 % grade; terrain is carved around
  it by a cut-and-fill blend (`roadAt(x,y,true)` blends neighbouring legs with compact support).
- Mesh: warped jittered grid + per-cell adaptive subdivision, conforming edges (no cracks).
  `landscapeIntegrity()` verifies it. Quality profiles 0/1/2 = Leggera/Bilanciata/Alta.
- Outdoor navigation is a separate layer (`landscape.outdoor`) joined to the interior at the gate;
  the routing graph is never edited (tests compare it byte-for-byte).
- See LANDSCAPE.md for parameters, ROADMAP.md for status and open work.
