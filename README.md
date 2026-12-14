# Abadía Atlas

**Dual rendering.** Open Modello 3D and choose Motore · Canvas to test optional Three.js. See [the offline renderer guide](DUAL.md).

**Unified 3D release.** See [combined model and section controls](UNIFIED.md).

**Labyrinth study.** See [method and sources](MAZE.md). Open Modello 3D → Labirinto.

**Library release.** See [library comparison](LIBRARY.md). Use Modello 3D → Tetti ripidi for the steep roof view.

**Edificio study.** See [Eco comparison](ECO.md) for the new exterior variants and their sources.

**Exterior release.** Select **Modello 3D → Esterno · abbazia completa**. See [the exterior study and reproduction steps](EXTERIOR.md).

**Dual release.** Open [Abadía Atlas](docs/index.html). Esplora is the default. Choose Laboratorio to access all analysis, calibration and export commands described below. See [the interface guide](INTERFACE.md).

**Surfaces release.** Open [the viewer](docs/index.html), select **Porte** and use **Inquadra** to inspect a leaf. See [interface and evidence](SURFACES.md) and [per-screen results](docs/FloorProjection.csv). The new Modello 3D tab replaces Modello globale in earlier instructions.

**Studio release.** [Material and roof guide](STUDIO.md) · [Roof candidates](docs/Roofs.csv). In Modello globale choose Architettonico and use Esporta GLB.

**Routes release.** Open Modello globale and choose Calcola. [Static movement model](ROUTES.md) · [Access audit](docs/Access.csv) · [Door scenarios](docs/Scenarios.csv).

**Spaces release.** [Interactive plan](docs/Spaces.html) · [GIS methods](SPACES.md) · [QGIS GeoPackage](docs/Atlas.gpkg). Building requires GDAL with SQLite and GEOS support (Ubuntu package gdal-bin).

**Walls release.** [Wall reconstruction](WALLS.md) · [Openings](docs/Openings.csv) · [Wall runs](docs/WallRuns.csv) · [Nodes](docs/WallNodes.csv). Choose **Modello 3D** and toggle **Pareti con aperture ipotizzate**.

**Inverse release.** [Method and results](INVERSE.md) · [Pose scores](docs/Inverse.csv). Toggle **Ottimizzazione inversa** in **Modello 3D** to compare poses.

**Spatial release.** Open [the atlas](docs/index.html) in **Modello 3D**. See [spatial constraints](SPATIAL.md) and [placement decisions](docs/Placements.csv).

**Geometry release.** [Per-type calibration](GEOMETRY.md) · [Interactive comparison](docs/Geometry.html) · [82 parameter sets](docs/Geometry.csv) · [2,493 instances](docs/GeometryInstances.csv). Choose **82 blocchi** to compare the fitted and original prototypes. The separate placement test for 97 items remains available.


[Camera calibration](CALIBRATION.md) · [Paired results](docs/Calibration.csv)


**Reprojection release.** Install Node.js 20+ before building (tested with Node 24). Check with `node --version`. No npm packages are needed for the build. See [method, thresholds and results](REPROJECTION.md) and [docs/Reprojection.csv](docs/Reprojection.csv). Use `python3 build.py` to regenerate the complete site. The Python script runs the solver in `src/fit.js` through `tools/solve.py`.


How much of a building can we recover from an isometric game? Abadía Atlas explores the abbey in *La Abadía del Crimen* (1987) through the Amstrad CPC version’s movement grid and drawing instructions.

Start with screen 23. The game marks two narrow strips near the entrance as obstacles. Its drawing instructions suggest two pairs of columns. Switch between the grid and the architectural interpretation to see what each source contributes.

## Run locally

Download [docs/index.html](docs/index.html) and open it in a modern browser. The viewer includes the data and runs offline. The **Vista CPC** links open an external site.

To serve the project locally, run the following command from the repository root and open [localhost:8000](http://localhost:8000/).

```sh
python3 -m http.server 8000 --directory docs
```

For GitHub Pages, publish the `docs` directory. The interface is in Italian.

## Explore the abbey

| View | What to try |
| --- | --- |
| **Modello 3D** | Explore floors, doors and routes. Switch to Laboratorio for analysis and model export. |
| **Ambienti** | Choose a destination on the floor plan. Export GIS layers in Laboratorio. |
| **Mappa** | Inspect the three floors, switch to the exploded view or select a numbered screen. |
| **Stanze** | Select a screen, its 3 × 3 neighbourhood or the entire floor. Turn **Architettura** off to inspect the movement grid. |
| **82 blocchi** | Compare instances of a drawing block. The orange dot marks its origin. Follow **Apri la schermata 3D** to see its context. |
| **Ingresso** | Inspect a separate, manually interpreted model of screens 23, 22 and 21. |

Drag to rotate, Shift-drag to pan and scroll to zoom. **Pianta** switches to a top view. **Ripristina** resets the camera. Choose stone and copper, plaster, CPC-inspired colours or elevation shading. Use **PNG** to save an image in a detail view.

In **Stanze**, use **Esporta OBJ** to export the current selection as a triangle mesh. Coordinates are local to the selected screen, with Z pointing up. The OBJ contains geometry only. It may include overlapping faces and open surfaces. Full floors can be large. Start with one screen when testing an import.

## Reading the evidence

The atlas covers **93 screens** across three floors (61, 16 and 16). Each screen occupies a 16 × 16 grid in the game world. A screen boundary can run through a room.

| Evidence | How the viewer uses it |
| --- | --- |
| Movement data | Local heights use a display multiplier of 0.6. Zero can also mean missing data. Values 14 and 15 mark obstacles. Their displayed height is a modelling choice. |
| Drawing instructions | 2,493 block instances across 82 types produce 60,002 drawing operations, including repeated positions and off-screen cells. Graphic depth helps sort sprites and does not determine physical height on its own. |
| Parametric architecture | Paving, masonry, stair edges and railings follow grid patterns. Optional arches span candidate gaps. These rules cannot establish that an opening is a door or that a route is accessible. |
| Manual interpretation | The entrance study includes estimated proportions and an external staircase. Its details can differ from the automatic model. |

**Types 9 and 10** are probable column groups. All 35 instances follow the same graphic rule. Each has `P2 + 1` vertical strips of `P1 + 3` cells each. The two types advance in opposite horizontal directions. The 3D interpretation estimates column dimensions and skips placements outside the screen or inside an obstacle. Screens 22 and 23 have manual placement adjustments.

## From graphic blocks to architecture

[Review all 82 types](docs/review.html) or open the [type table](docs/Tipi.csv). The catalogue pairs measured tile coverage with a manually assigned label and a parametric 3D hypothesis. Select **82 blocchi** and toggle **Calibrato per tipo** / **Sagoma misurata**. The orange dot in the inspector marks the drawing origin.

The 30 families have 51 high-confidence (A), 28 medium-confidence (M) and 3 low-confidence (B) **type labels**. These are expert judgements based on visual inspection, not calibrated probabilities. Types 28, 42 and 87 are tentative. Mirrored variants share prototype geometry. Dimensions and placement have separate uncertainties.

The automatic model projects floor motifs 13–16 onto candidate cells and estimates column locations. The optional detail pass considers types 19, 20, 30–32, 59–61, 69, 70, 74, 76 and 77. The reprojection experiment displays 8 of 97 hypotheses by default. A successful fit does not prove a correct placement. Toggle **Dettagli stimati dai blocchi** for comparison. The overview and the manual entrance study use separate geometry.

## Reproduce the build

The site runs directly from the included HTML. Rebuilding it requires Python 3.11+ and a JDK with the Java source launcher. Tested on Linux with Python 3.12 and OpenJDK 21. All commands below run from the project root.

The two Java files and the CPC disk are external inputs. Use the exact revision [0ff7824](https://github.com/ibaca/la-abadia-del-crimen/tree/0ff782451ff2ee513b7195d647ab95d69868ec66) of the Java port. Place an authorised copy of its matching disk image at `input/abadia.dsk`. The disk and the upstream Java files are excluded from this package. The optional fetch script retrieves only the two Java files. Alternatively copy them manually from `src/main/java/com/lavacablasa/ladc/abadia/` into `input/`, preserving the bytes.

```bash
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install -r requirements.txt
python3 tools/fetch.py
sha256sum -c SHA256SUMS
python3 build.py
sha256sum -c checksums.txt
```

The build verifies input hashes before launching the instrumented Java source. It reads CPC tracks, decodes the three height tables and the screen instructions, then records each drawing operation before clipping. It regenerates all 32 files in `docs/`. The temporary `work/` directory contains local intermediate data and should stay out of version control. The interpreter patch is specific to the pinned source revision. If you change annotations or geometry, output checksums will change.

| File | Purpose |
| --- | --- |
| [build.py](build.py) | Extract data, trace the Java interpreter and build the standalone viewer |
| [src/labels.txt](src/labels.txt) | Manually reviewed labels, confidence and component family |
| [src/components.js](src/components.js) | Parametric prototypes and placement checks |
| [src/architecture.js](src/architecture.js) | Grid geometry, projected floor patterns and candidate arches |
| [src/entrance.py](src/entrance.py) | Hand-authored entrance study |
| [docs/Schermate.csv](docs/Schermate.csv) | Screen coordinates, camera and viewer inclusion flag |
| [docs/Blocchi.csv](docs/Blocchi.csv) | Parameters, order and labels for every instance |
| [docs/Evidenze.csv](docs/Evidenze.csv) | Palette-index counts and bounding boxes from isolated blocks before clipping |

The 93-screen selection follows the CPC viewer. The engine table also contains positions for 58, 59 and a second 62. Zero is treated as an empty cell except at the known position of screen 0. Ordered instances use one-based indices. Join the evidence table using `stanza` and `ordine`. The build does not infer labels automatically. Change `src/labels.txt` to revise a label and run the build again.

## Compare with the public viewer

The original analysis used selected screens as visual references. It did not download 93 screenshots or reconstruct 3D geometry from pixels. To repeat a visual check, open `docs/review.html`, follow a link, and move **Elementos** by one step. The difference shows the contribution of the selected block, subject to clipping and overlap.

An optional browser helper records image fingerprints and compares them with local PNGs named `abadia_room_23.png`, etc. It does not save the screenshots or drive the main build. This helper depends on the live viewer UI and is untested against the live site. A mismatch can indicate scaling, palette or rendering differences.

```bash
python3 -m pip install playwright pillow
python3 -m playwright install chromium
python3 tools/reference.py 23 22 21 --png-dir ./references
```

For offline rendering tests, install Node.js and run the following commands. The tests use a Canvas adapter and do not test browser navigation or live links.

```bash
npm install --no-save @napi-rs/canvas@0.1.100
node tests/check.cjs
node tests/prototypes.cjs
node tests/geometry.cjs
python3 tests/stats.py
node tests/reprojection.cjs
```

## Sources and credits

Paco Menéndez programmed *La Abadía del Crimen* and Juan Delcán created its graphics. Opera Soft published it in 1987.

- [Java port by ibaca and contributors](https://github.com/ibaca/la-abadia-del-crimen) — see `MotorGrafico`, `RejillaPantalla` and `GeneradorPantallas` for camera orientation, movement heights and drawing instructions.
- [Manuel Pazos’s screen viewer](https://visor.abadiadelcrimenextensum.com/) — visual reference for individual CPC screens.

This independent study explores spatial reconstruction and digital archaeology. For corrections, please include the screen number, block type, instance order and the evidence supporting your interpretation.
