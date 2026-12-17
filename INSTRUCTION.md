# Reproducing Abadía Atlas

Use AbadiaAtlas-Patina-Abbazia.zip or substitute AbadiaAtlas-Patina-Abbazia-Source.zip below. Only the full package includes checksums.txt for all 46 outputs. The optional online reference comparison is separate from the offline build.

## 1. Prepare a clean workspace

These commands target Ubuntu with Python 3.12. Use Python 3.11 or later. Node.js is required for reprojection.

```bash
sudo apt update
sudo apt install gdal-bin python3 python3-venv nodejs npm unzip coreutils
python3 --version
```

From the directory containing the archive, extract it into a new folder. The archive has no enclosing project directory.

```bash
unzip AbadiaAtlas-Patina-Abbazia.zip -d abadia-atlas
cd abadia-atlas
mkdir -p input
```

If you already have the project files, start in the directory containing `build.py` and `SHA256SUMS`. Run the remaining commands there. The build overwrites generated files under `docs/` and `work/`. Save any local edits first.

## 2. Supply the CPC disk

Supply an authorised copy of the matching Amstrad CPC disk image. Replace the example path below with the path to your copy.

```bash
cp /path/to/abadia.dsk input/abadia.dsk
sha256sum -c SHA256SUMS
```

The single line must end in `OK`. The expected disk SHA-256 is `282d7263c5e0129d5f88b33afe890eb6188b0c79bed9344c4b8562135d49f6f5`.

If the hash differs, check the disk edition. The decoder only supports the listed layout.

## 3. Build and verify

```bash
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install -r requirements.txt
python3 build.py
python3 tests/cpc.py
python3 tests/camera.py
python3 tests/engine.py
if [ -f checksums.txt ]; then sha256sum -c checksums.txt; fi
```

Run Python with assertions enabled. The build checks input hashes, reads the disk tracks and height tables, uses tools/cpc.py to expand the block data and records drawing operations before clipping. It combines those records with the labels, component models and HTML templates in `src/`.

A successful reference build reports 30 families and 46 `OK` results.

| Generated file | Contents |
| --- | --- |
| `docs/index.html` | Lightweight web viewer (GitHub Pages): shell plus hashed assets in `docs/assets/`, heavy sections load on demand |
| `docs/offline.html` | Standalone single-file 3D viewer with embedded data, works from `file://` |
| `docs/review.html` | One example of each of the 82 graphic types |
| `docs/Schermate.csv` | Floor, camera, coordinates and viewer inclusion flag |
| `docs/Blocchi.csv` | Drawing instructions and interpretations for each instance |
| `docs/Tipi.csv` | Type frequencies, shape dimensions, labels and confidence |
| `docs/Evidenze.csv` | Pixel counts by palette index and bounding boxes before clipping |

`SHA256SUMS` checks the inputs. `checksums.txt` checks the generated outputs. The temporary `work/` directory holds the numeric trace and intermediate JSON files. Keep `input/` and `work/` out of version control.

### Check the counts independently

```bash
python3 - <<'PY'
import csv
from collections import Counter
from pathlib import Path

def read(name):
    with (Path("docs") / name).open(encoding="utf-8", newline="") as stream:
        return list(csv.DictReader(stream))

screens = [r for r in read("Schermate.csv") if r["viewer"] == "1"]
blocks = read("Blocchi.csv")
types = read("Tipi.csv")
evidence = read("Evidenze.csv")
assert Counter(r["floor"] for r in screens) == {"0": 61, "1": 16, "2": 16}
assert len(blocks) == len(evidence) == 2493
assert len(types) == len({r["tipo"] for r in blocks}) == 82
assert len({r["famiglia"] for r in types}) == 30
assert sum(int(r["operazioni"]) for r in blocks) == 60002
assert Counter(r["confidenza"] for r in types) == {"A": 51, "M": 28, "B": 3}
def keys(rows):
    return {(r["stanza"], r["ordine"]) for r in rows}
assert keys(blocks) == keys(evidence) and len(keys(blocks)) == 2493
print("Reference counts and instance keys verified.")
PY
```

Use `viewer=1` to count the 93 displayed screens. The engine table also contains positions for 58, 59 and a second 62. Screen 0 is valid at its known position. Join the block and evidence tables on both `stanza` and `ordine`. Drawing order starts at 1.

## 4. Inspect the result

```bash
python3 -m http.server 8000 --bind 127.0.0.1 --directory docs
```

Open [the atlas](http://127.0.0.1:8000/) and [the review page](http://127.0.0.1:8000/review.html). Stop the server with Ctrl+C. The interface uses Italian labels.

1. In **Mappa**, select a numbered screen. Start with 23.
2. In **Stanze**, turn **Architettura** off and on to compare the movement grid and the model. Toggle **Dettagli stimati dai blocchi** separately.
3. Compare the single screen, its 3 × 3 neighbourhood and the entire floor. Drag to rotate, Shift-drag to pan and scroll to zoom.
4. In **82 blocchi**, compare **Sagoma misurata** with **Calibrato per tipo**. Try types 9 and 10 for columns, 19 and 20 for arcades, and 31 and 32 for pointed windows.
5. In **Ingresso**, inspect the separately modelled entrance across screens 23, 22 and 21.
6. Use **PNG** to save a view or **Esporta OBJ** to export geometry where available. Record the screen, selection extent, enabled layers, wall height and rendering style alongside every export. OBJ coordinates use local game units with Z up. Materials are omitted.

## 5. Validate the renderer separately

These optional tests use Node.js and a Canvas adapter. The reference run used Node.js 24 and `@napi-rs/canvas` 0.1.100.

```bash
npm install --no-save @napi-rs/canvas@0.1.100
node tests/prototypes.cjs
node tests/geometry.cjs
node tests/spatial.cjs
python3 tests/inverse.py
python3 tests/walls.py
python3 tests/spaces.py
node tests/plan.cjs
python3 tests/stats.py
node tests/reprojection.cjs
node tests/check.cjs
```

Expect `2493 prototypes` and a final `93 82`. The tests exercise model generation and rendering. They do not verify architectural accuracy, browser events or external links.

## 6. Repeat the visual review

The geometry pipeline starts from the disk and the Python decoder. The [public CPC viewer](https://visor.abadiadelcrimenextensum.com/) provides an independent visual reference. The original workflow did not download 93 PNGs.

Open `docs/review.html` and follow a screen link. Move **Elementos** between the two indicated values to isolate a drawing operation. For the first operation, use 1 if the slider cannot reach 0. Check several occurrences before changing a label. Clipping and overlap may hide cells shown in the catalogue.

### Optional image comparison

This separate helper depends on the live site and has not been validated against its current interface. It records RGB fingerprints in `reference.csv` and does not retain screenshots. Each run replaces that CSV.

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install playwright pillow
python -m playwright install chromium
python tools/reference.py 23 22 21
deactivate
```

To compare your own PNGs, name them `references/abadia_room_23.png` and so on. While the environment is active, run `python tools/reference.py 23 22 21 --png-dir references`. Use `--all` instead of screen numbers to check every included screen. An empty comparison field means no matching local file was supplied. Different dimensions, palettes or browser scaling can change the fingerprint.

## 7. Revise the interpretation

| Source | What to edit |
| --- | --- |
| `src/labels.txt` | Type IDs, component family, confidence and Italian description |
| `src/components.js` | Component geometry and placement checks |
| `src/architecture.js` | Terrain, walls, stairs, projected floor patterns and optional arches |
| `src/entrance.py` | Manually constructed entrance study |
| `src/viewer.html`, `src/overview.html` | Interface templates |
| `tools/review.py` | Review page generation |

Confidence applies to visual recognition. A means high, M medium and B low. The assignments are manual. Types 28, 42 and 87 remain tentative. The build reproduces these judgements from `src/labels.txt`. It does not rediscover them automatically.

The previous method placed 5 items. Reprojection retains 8 of 97 candidates by default. The movement grid uses a vertical display multiplier of 0.6. Values 14 and 15 mark obstacles, and zero can represent missing data. A matching checksum confirms the same computational result, not a historically verified building.

After editing, run `python3 build.py` and repeat the renderer tests. Preserve the baseline manifests. To record a new experiment, save the project commit, input hashes, software versions and a separate output manifest.

```bash
sha256sum docs/*.csv docs/*.html > experiment-checksums.txt
```

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Missing disk | Supply your own matching disk following section 2. |
| A build succeeds but a file hash differs | Compare source edits, output line endings and the release of the checksum manifest. Rebuild in a fresh directory. |
| The viewer looks different from the entrance study | Compare the automatic layers with the manual geometry in `src/entrance.py`. |
| The whole floor is slow to rotate | Start with one screen or its 3 × 3 neighbourhood. |
| Browser comparison fails | Check the live viewer manually. This helper is independent of the offline build. |

## Reproduce the global model

The standard build invokes tools/spatial.py after component calibration. No additional downloads are needed. Check the four tables described in [SPATIAL.md](SPATIAL.md). Run `node tests/spatial.cjs` from the repository root with the same dependencies as the other viewer tests. It exercises ten views and writes temporary PNGs under /tmp.

Open docs/offline.html locally (or serve docs/ for the web variant). Select the assembled view and disable diagnostic overlays before exporting an OBJ for measurement. Exploded views include the displayed vertical offsets. Global exports use a view-dependent horizontal origin. Use the CSV coordinates for comparisons across crops.

## Routing checks

After building, run these checks from the project root.

```bash
python3 tests/routes.py
node tests/routes.cjs
```

Check the disk decoder signatures, camera matrices and movement templates.

```bash
python3 tests/cpc.py
python3 tests/camera.py
python3 tests/engine.py
```

Open Modello 3D → Trova un percorso, select two points and choose Scarica GeoJSON.

## Rebuild the textured models and Blender scene

After the standard build, install the Canvas adapter listed above. Run these commands from the project root using Node 24 and Blender 4.3.2.

```bash
node tests/model.cjs
blender -b --python-exit-code 1 --python scripts/validate.py
blender -b --python-exit-code 1 --python scripts/studio.py
```

The first command creates work/Atlas.glb, work/Entrance.glb and preview PNGs. The second imports both models. The last creates work/Studio.blend and work/Studio.png. The standard checksums cover docs only. Blender output and texture encoding may vary across machines. The prebuilt viewer can also export the visible mesh directly without installing Blender.

## Interface and surface checks

After building and installing the Canvas adapter, run the following commands.

```bash
node tests/doors.cjs
node scripts/door-preview.cjs
python3 tests/surface.py
```

The first two commands write the P2 comparison in work/Doors.png. The tests exercise the renderer, simulated UI controls and messages sent to the two maps. For a live browser check, open docs/offline.html, or serve docs/ and open the web variant. Select Porte, then Inquadra on P2. Toggle the leaf and check the room 61 view. Select Mappa and Ambienti, and check the blue line on the ground floor. Choose two points in Trova un percorso and change P2 in Porte to compare the results. The five checkboxes share state until the page reloads.

## Interface regression check

Run `node tests/workspace.cjs` after the standard build and Canvas adapter setup. The test uses simulated DOM elements to check navigation, mode changes, embedded messages, camera restoration and route state. For a manual browser check, switch between Esplora and Laboratorio on both desktop and mobile, then select a zone in Ambienti, request a route and cancel it. Verify that the door state stays unchanged.

## Interactive route checks and README captures

Run from the root after building. The interface and route map run offline. Installing the test browser requires network access.

    npm install --no-save playwright @napi-rs/canvas
    npx playwright install firefox
    mkdir -p screenshots
    node tests/route-map.cjs

The build embeds the SVG icon, notices and a ZIP of the matching software sources in the standalone viewer. Rebuild whenever the sources change. Both `python3 build.py` (full, needs the authorised disk) and `python3 build.py --cached` (no disk) regenerate `docs/offline.html` and then derive the web variant (`docs/index.html` plus content-hashed assets in `docs/assets/`) with `tools/web_build.py`; no manual step is needed and re-running is idempotent. Check [rights and provenance](RIGHTS.md) before publishing outputs.

## Wall continuity

Run node tests/continuity.cjs after building with the Canvas test dependencies installed. The test expands each strip back into unit faces and compares coverage, elevation and colour in the exploded view. It checks triangle savings, GLB output and overlay size. Run node tests/unified.cjs to regenerate work/United.glb and work/Library3D.glb.

docs/Continuity.csv records 16-cell screen boundaries with at least one base wall. The second cell is (x+dx,y+dy). A blank cap means no wall. Equal caps are level, unequal caps are step, and one-sided contacts are end. These are observations before inferred openings. Disable the overlay before exporting a plain model.

## One-sided contacts

After the build run node tests/lintel.cjs with the same Canvas dependency. Discontinuities.csv records one row per contact, oriented from wall to adjacent cell. Evidence priority is door leaf in either position, inferred opening, stair vicinity, potential walking footprint, other floor, unknown. Scenarios counts the 32 door masks allowing any 2 by 2 footprint over the cell, independent of reachability from the entrance. A blank gap means no opposite wall within five intervening cells. Multiply floor_height_raw by 0.6 for local elevation. The overhead flag identifies the proposed lintel.

tools/continuity.py requires two adjacent equal-cap spans over two level, walkable cells each. It excludes nearby doors, openings, stairs, overlapping refined objects and occupied cells one floor above. Minimum clearance is 4.4 units and thickness is 0.5. These are interpretive choices. The proposal is off by default and has no collision or routing effect.

## Interior coverings

Run node tests/ceilings.cjs after building with the Canvas dependencies. It writes work/Interiors.glb and three section views. The GLB uses the assembled interior frame and separate Interior hypothesis layers. The older GLB and Blender examples retain their original meshes.

tools/ceilings.py exports docs/Ceilings.csv. Axis 1 swaps span and length in world space. Coordinates are local grid units. Add 6.6 times the floor index to vertical coordinates for assembled heights. Flat panels are rectangles of 3 to 16 cells per side between two uniform floors. Their lower surface is 0.32 below the next floor, with a 0.20 slab and 0.28 deep joists. Adjacent spans can be parts of a single room. These panels imply no verified beam supports.

The 19 legacy wall spans use the lower support height as the spring line. A span at least four units on both axes with aspect ratio up to 1.35 takes a groin vault. All others take a barrel vault. Rise is the smaller of 2.6 and 32 percent of the span. Vertical thickness is 0.24. Groins use the upper envelope of two perpendicular half ellipses. These are geometric hypotheses. No structural assessment or attribution to the historical game is implied. Cells within two grid steps in either axis of stair anchors on either connected floor are excluded. The viewer leaves the original roof presets available as alternatives.

## Interior façades

Run node tests/facades.cjs after building with the Canvas dependencies. This renders the four opening types, checks the leaf flags for all 32 door masks and exports work/Facades.glb. Use node tests/doors.cjs to exercise the original door controls separately.

tools/facades.py assigns stable row numbers for this disk edition to docs/Openings.csv and writes docs/Portals.csv. Axis 1 exchanges world X and Y. Heights are relative to the floor datum. The 0.17 jamb leaves half-width r = width/2 - 0.17. A round arch becomes a circular segment if the spring would be below 2.25 units above the sill. The ogive uses mirrored arcs with a rise of 1.45r. At mid-depth the reveal narrows by 0.28 per side. These are interpretive rules. Mask coverage belongs to the source opening and cannot validate the style.

The 20 lintels have no assigned moving leaves. The seven independent leaves use the existing pivots and door masks. The 0.21-thick timber panels use the same three-cell footprints. The portal detail view isolates a component. Use Nel modello to inspect its location. The optional diagonal ribs follow the four groin vaults and the rich model is a separate export. No new collision or structural analysis is implied.

In detailed mode, 15 ground-floor wall cells overlap one or both recorded leaf poses. The model cuts a fixed opening through these cells up to 2.86 units above each threshold. This visual hypothesis preserves the upper wall. It covers the two discrete states, without modelling a continuous swing or altering the movement graph.

## Medieval renderer

Serve docs or open docs/offline.html locally. Choose Realistico medievale, then Valuta prestazioni. The test starts with 256 px textures, a 512 px sun shadow map, one local source and a 650,000 pixel limit. If eight samples average under 32 ms it tests 512 px textures, a 1024 px shadow map, three lights and 1.4 million pixels. Under 13 ms and with maximum texture size at least 4096, it tries 1024 px materials, a 2048 px shadow map, five lights and 2.4 million pixels. If a higher tier exceeds 48 ms the test steps back. This measures rendering after initialisation, not sustained frame rate. Run the test again after changing to a more demanding scene.

Activate the result explicitly. Three.js uses repeating albedo, bump, material occlusion and roughness maps from src/medieval.js. The direct sun casts shadows through geometry. Small local sources are unshadowed and can leak through partitions. Their positions are illustrative. No global illumination, time simulation or new collision geometry is implied. These renderer settings do not modify GLB exports.

Anteprima Canvas uses the same procedural colour recipes and simplified lighting without WebGL. Use Motore then Usa Canvas to return to the original. The preview is available even if the WebGL test fails.

Run node tests/medieval.cjs to generate Canvas previews and inspect Three.js geometry, textures and lighting with a test renderer. Run node tests/medieval-browser.cjs on a WebGL 2 machine using Playwright and set CHROME to a local Chromium executable if needed. This second check requires a real browser.

## First-person visit and pan

Run node tests/visit.cjs after building. It renders six first-person views with Canvas, exercises the door and stair controls, checks the 371 route edges, simulates guided navigation with drawing skipped during the long walk, and checks drag, middle-button pan, pinch and recentering. The test uses synthetic pointer events. Verify touch and WebGL separately in a browser.

Each move interpolates between adjacent valid anchors in the same 32-mask graph used by routing. The viewer places the eye 1.62 grid units above the local height. Stair edges change floors automatically. The default visit keeps the same level while looking around. With the optional envelope disabled, looking upstairs near an ascent previews the upper level. Furniture, arches and inferred details have no separate collision mesh. Some geometry is incomplete and sight lines can extend outside the reconstruction. The software renderer clips triangles at the near plane and uses perspective-correct texture coordinates. It approximates local light. The Three.js path uses the existing renderer after explicit activation.

Tour doors use the same flags as Atlas. A change that would invalidate the visitor position is rejected. Closing the visit returns the current door state to Atlas. The default destination is the library zone. A selected route overrides the starting point and destination.

## Walk-through envelope and finishes

Run python3 tests/interiors.py and node tests/visit.cjs after building. The two generated CSV files use absolute grid coordinates and world heights. InteriorPanels lists rectangular underside patches. The upper rule places the surface 0.32 units below a measured floor above, leaving between 3.6 and 14 units of space. The wing and level rules use the interpreted ground ranges or upper storeys where there is no floor directly above. The latter are hypotheses. The algorithm skips the 111 earlier ceiling patches, door and window footprints, stair buffers and conflicting objects. InteriorEdges records unit segments linking heights, wall tops and boundaries against missing cells. The CSV audit covers the generated panels and edges, not every decorative surface.

The additional junctions at vault ends, door heads and four stair groups are generated by src/interiors.js. Both views of each stair share three tread elevations across each of the 13 mapped strips. The lower view extends the landing using up to three upper-level samples. These additions are confined to the visit. The geometry is not watertight and portions of sky remain visible at incomplete boundaries. Disable Interni ricostruiti to compare the original shell. This switch does not undo the material adjustments.

The medieval albedo, bump and micro-occlusion recipes are in src/medieval.js. Three.js bump depth is set in src/engine.js. The classic procedural materials use src/craft.js. The prebuilt GLB and Blender files are unchanged historical snapshots. The GLB exported from the regular viewer uses its own classic material path.

## Material weathering

The selector shared by the model and walk-through offers no weathering, light, natural (default) and intense. The base geometry, routing, door state and the downloadable GLB files do not change. On the main Canvas use the architectural or medieval view. On the Three.js renderer either profile supports the control.

tools/weather.py uses two door masks (0 and 31). For each mask it builds a breadth-first tree from the entrance and traces one shortest route to the reachable anchor nearest the mean coordinates of each reachable zone. docs/Wear.csv lists the number of these paths visiting each anchor, including endpoints. An identical route in both scenarios is counted twice. These are synthetic counts, not measured historical traffic. The field spreads a count over the two-by-two footprint, applies Gaussian smoothing with sigma 0.95 grid units and uses a logarithmic intensity curve. No route means no route-specific polish.

The floor height used at a wall is taken from the nearest mapped floor cell on that level. Deterministic noise is sampled in world coordinates. src/weather.js applies a height-dependent damp band, irregular limewash, wear, oxidation and timber darkening. The two renderers use different lighting models. The amount is not a chronology or a dating tool.

Run node tests/visit.cjs to generate four comparison frames, check that changing the finish leaves the mesh intact and verify that the default is repeatable. Run node tests/medieval.cjs to test the Three.js material bindings with a recording renderer. The latter does not require a GPU. For a live WebGL check run node tests/medieval-browser.cjs on a host with Chromium and Playwright installed.

## Interior lighting

Open Modello 3D → Visita in prima persona → Galleria delle finestre. Toggle Luce interna and compare Mattino, Vespro and Notte. After the build, run `node tests/light.cjs` with the same Canvas dependency as the visit tests. It writes work/light0.png through work/light2.png and work/unlit.png.

The viewer computes four channels per floor cell at runtime from the reconstructed enclosure and openings. Door changes invalidate the field. The six ground-floor windows use an analytic projection with two assumed daylight directions. Candle placement, falloff, sky exposure and contact darkening are illustrative estimates. This is neither a solar survey nor a ray-traced simulation. The lighting is specific to the viewer and is absent from static GLB exports.

## Dressed stone

Run `node tests/stone.cjs` and `node tests/stone-visit.cjs` after rebuilding. They verify bounds, repeatability and camera position and save matching views in work/. Use `node tests/facades.cjs` to regenerate work/Facades.glb. The visit enables architectural detail automatically. In the 3D model enable Dettagli architettonici and leave Unisci pareti contigue on for wall relief.

Pietra lavorata changes display geometry. The relief is deterministic and limited to merged strips at least three units long and 1.6 units tall. The reconstructed mouldings and softened edges are artistic choices. The route graph and the underlying floor samples are unchanged.

## Room finishes

Build normally, then run `node tests/finishes.cjs` to capture four paired views in work/. In the first-person visit toggle Finiture per ambiente. In the 3D model use the textured or medieval renderer. This setting is independent of patina and lighting.

tools/spaces.py maps the same 186 zones as Spaces.csv to neutral stone, outdoor stone, sleeping quarters, possible chapel, scriptorium and library. tools/weather.py extends the palette up to two cells to reach adjacent faces. Each run in spatial.wear now stores five bytes (length minus one, height, traffic, floor mask and palette). Rebuild the viewer and data together. The palette and interpolated foot traffic are illustrative. No historical survey or visitor counts are implied. These procedural finishes are applied at runtime in Canvas and Three.js and are absent from static GLB models.

## Medieval furnishings

Run `node tests/furniture.cjs` after the build. It renders four views and a comparison, checks floor support and wall cells, tests nearby route segments against each footprint and exports work/Furniture.glb with one named node per assembly in atlas coordinates. Copy it into models/. Run `node tests/facades.cjs` for the furnished assembly.

The layout in src/furniture.js uses the screen numbers of reconstructed furniture as anchors. It moves the detailed models to platform edges to keep the graph clear. The bench and second bookcase are interpretive additions. The code creates the pages, markings, bindings, quills, inkwells and candleholders procedurally. The markings do not reproduce manuscript text. GLB exports use static colours and do not include the viewer's candle lighting. Furniture.glb is a separate subset of the furnished assembly. Do not overlay both files.

## Interior continuity

The soffit rule in tools/interiors.py propagates lower ceiling heights across up to six adjacent covered cells along each axis on the upper floors. It keeps 3.6 units of clearance, respects the recorded object bounds and never raises a ceiling through the floor above. The original upper rule remains in effect wherever the underside is unchanged. Run python tests/interiors.py and node tests/furniture.cjs to verify the result. In the first-person view src/interiors.js adds coved joints and connects the stair head to the adjacent ceilings. These inferred details belong to the visit. The detailed assembly and furniture exports include the revised scriptorium furniture.

Where a ceiling step borders a non-walkable cell, the vertical joint spans the full difference in height. Between two walkable cells the clearance safeguard takes priority. The edge checks in tests/interiors.py verify both conditions.

## Stone stairs

Open Modello 3D → Visita in prima persona → Rampa dello scriptorium. Keep Interni ricostruiti enabled for the stair vault. Toggle Scale in pietra for the original profile. The four flights group 13 strips by elevation and direction. Nine risers of 0.2 units preserve the three 0.6-unit transitions. The landing, barrel vault, sloping underside, mouldings and weathering are interpretive. The visit shows a simplified preview of the next floor beyond the landing before switching levels. The original route graph remains authoritative.

Run node tests/stairs.cjs to check the nine tread heights, reverse and forward edges on the four flights, and paired camera views. Copy work/Stairs.glb to models/. This standalone subset uses the same coordinates as the furnished model. Avoid overlaying both. Run node tests/facades.cjs to regenerate the complete assembly.

## Continuous landings

Select Visita in prima persona and Rampa dello scriptorium. Leave Interni ricostruiti, Scale in pietra and Piani continui on. Altro pianerottolo moves the camera to the opposite end and turns it around. Walking still follows the original floor graph.

The viewer joins the actual two floor meshes locally, clipping triangles against the vertical section at each flight. A single staircase bridges the section. Surface shading follows the source floor even after the route node changes. The adjoining space is bounded for performance. Outside the stair approach the viewer resumes ordinary single-floor rendering. The stone returns and blind arcades are hypotheses. The two-level sections are local studies, not whole buildings.

Run node tests/landings.cjs. It verifies that the same mesh survives both crossing directions, compares Canvas pixels at identical midpoint poses, and writes four Landing-*.glb files and matching PNG views under work/. Copy the four GLBs to models/. They are separate cutaways with overlapping coordinates, intended to be opened individually.

## Cloister and inner courts

Choose Modello 3D → Visita in prima persona → Chiostro del pozzo or Galleria del chiostro. Keep Interni ricostruiti and Luce interna enabled. Toggle Chiostro e cortili to compare the same view. Six additional destinations use the original zone IDs.

The central garden occupies the unassigned square [48,64) × [64,80) between covered galleries. It has no new navigation nodes. Visitors stay on the original perimeter. The three possible cloister zones 0-005 through 0-007 retain their upper floors. The six other porticoes use level subareas of the possible courts 0-004 and 0-008 through 0-012. src/courts.js records their coordinates. The landscaping, roof slopes, open sky and two directional daylight presets are interpretive. The shadows are approximate.

Run node tests/courts.cjs after building. The test checks upper-floor exclusions, clearance of solid objects from the route grid, repeatable views and the lighting toggle. Copy work/Courts.glb into models/. It contains the garden and six porticoes in atlas coordinates without surrounding rooms. The full model exported by node tests/facades.cjs includes these details. The viewer computes light at runtime. The static GLB uses material colours.

## Abbey church

Open Visita in prima persona and select Chiesa · navata centrale. Enable Chiesa abbaziale and Interni ricostruiti. The five church viewpoints cover the nave and a side aisle, choir, sanctuary and vaults. The longitudinal extension from possible chapel 0-015 along x=136 is an architectural hypothesis. The original route graph remains unchanged.

After building, run `node tests/church.cjs` and `node tests/facades.cjs`. Copy work/Church.glb and work/Facades.glb into models/ for distribution. The isolated church includes its stepped floor. GLB exports use static colours. Time-dependent lighting is available in the viewer.

## Refectory and kitchens

The interpretation of sector 0-002 uses the connected halls at elevation 1.2. Their original function is uncertain. Open Visita in prima persona and select Refettorio · sala or Cucina · focolare. Enable Interni ricostruiti for the trusses. Refettorio e cucine toggles furnishings and their navigation constraints. Recalculate active map routes after toggling. The original spatial data are unchanged.

Run `node tests/meals.cjs` after the build to render the five views and test the path with and without furniture. Copy work/Refectory.glb to models/ for the isolated study. Run `node tests/facades.cjs` for the integrated model. Lighting is simulated in the viewer.

![Refectory](screenshots/refectory.png)

## Scriptorium and labyrinth library

Open Visita in prima persona and select Scriptorium · miniatura, galleria or copisti, or Biblioteca · armadi or raccolte. Toggle Arredi medievali to compare with the base reconstruction. The paired lancets are inset decorative panels. They simulate daylight without cutting openings through the outer walls. New furnishing IDs 200–217 mark interpretive placements on existing floor cells. Shelf marks are illustrative.

Run `node tests/books.cjs` after rebuilding. It checks floor support and route clearances and writes Furniture.glb, Scriptorium.glb and Armaria.glb under work/. Copy these to models/ along with Facades.glb from `node tests/facades.cjs`. The two study files isolate furnishings by floor at local elevation. Open the viewer for dynamic lighting and the surrounding rooms.

![Scriptorium and library](screenshots/scriptorium-views.png)

## Symbolic library

Open Labirinto, select a screen and press Visita in 3D. Each entry lists the rooms intersecting that screen in the existing literary overlay. This is a geometric comparison only. The sixteen Latin words, colour bands, drapery and emblems are original Atlas interpretations. Screen 115 is a candidate for the Finis Africae.

The optional Labirinto · lettura letteraria layer starts off. In the first-person view select Biblioteca · specchio. Use Rivela passaggio to remove the stylised mirror screen across the nine crossing edges. A direct jump to 115 opens it automatically. The mirror has painted highlights, not real-time reflections. The map's separate boundary exclusion is analytical. The underlying route graph is unchanged and automatic walking pauses at a closed mirror.

Run `node tests/symbols.cjs` and `node tests/maze.cjs` after building. Copy work/Symbols.glb into models/ for distribution. It contains the optional layer alone at local library elevation, with the mirror closed. The standard assembly is unchanged.

![Library inscriptions and passage](screenshots/symbols.png)

## Manuscript lettering

The optional library signs use an original Gothic-inspired broad-nib alphabet with painted initials. The words are unchanged. The strokes are geometry shared by Canvas, Three.js and Symbols.glb. No system font or online asset is required. Edit bookHands and writeRubric in src/symbols.js, rebuild and run `node tests/symbols.cjs`. Generate the lettering proof with `node tests/lettering.cjs`.

![Sixteen rubrics](screenshots/iscrizioni.png)

## Pigments on plaster

The literary layer replaces all suspended signs with proposed stone arches and lime plaster. The strokes follow the crown of the arch. Each opening has its own fixed seed for flaking, fine fissures and pigment variation. These are interpretive portals, not documented historical fabric. The original route graph remains unchanged. The lettering sheet is a flat reference for the alphabet.

Run `node tests/symbols.cjs` after rebuilding to check the 16 centre crossings and camera destinations, render all screens and export work/Symbols.glb. Copy it to models/ for the optional layer. In the first-person tour open Biblioteca · specchio and select Rivela passaggio.

![Painted arches](screenshots/intonaco.png)

## Weathering throughout the abbey

Use the age selector in the first-person visit or the medieval material view. Compare Senza patina, Patina lieve, Patina naturale (default) and Patina intensa. Room finishes and lighting are independent controls. Senza patina retains the underlying material grain and painted inscriptions.

Wall damp, lime losses, stone polish, wood grain and deposits above flame sources use fixed world coordinates. Traffic is an estimate based on the existing wear grid. Surface aging is an interpretive runtime effect, not a reconstruction of historical damage. Standalone GLBs retain their base materials.

Run `node tests/aging.cjs` after rebuilding for comparisons of seven locations on all three levels. Run `node tests/medieval.cjs` for Three.js scene and shader checks and `node tests/medieval-browser.cjs` with a WebGL-enabled Chromium for browser rendering. The left column shows the underlying materials, the right shows natural weathering.

![Before and after](screenshots/patina-abbazia.jpg)

## Landscape

Sources are src/terrain.js (pure field, no DOM) and src/landscape.js (mesh, interface, outdoor walking, export). Both are embedded by build.py. Without the CPC disk run `python3 build.py --cached` to refresh docs/offline.html and regenerate the web variant after editing them. Run `node tests/landscape.cjs` for the field invariants, `NODE_PATH=$HOME/node_modules node tests/landscape-browser.cjs` for Chromium (set FF=1 for a matching Playwright Firefox) and `python3 tests/landscape-firefox.py` for the system Firefox through geckodriver and selenium (development-only dependencies). Screenshots and metrics are written to work/landscape. Parameters and limits are in LANDSCAPE.md. The routing graph is compared before and after every outdoor excursion.

## Atmosphere

Source: src/atmosphere.js, embedded by build.py after src/lighting.js (and by `python3 build.py --cached`). Run `node tests/atmosphere.cjs`, `NODE_PATH=$HOME/node_modules node tests/atmosphere-browser.cjs` (Chromium, Canvas and WebGL) and `python3 tests/atmosphere-firefox.py` (system Firefox via geckodriver and selenium, development-only). Screenshots and metrics go to work/atmosphere. Options, measurements and limits are in ATMOSPHERE.md.
