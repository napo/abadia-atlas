# Reproducing Abadía Atlas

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

**Spatial release.** See [global constraints](SPATIAL.md) and the final section of this guide.

**Geometry release.** [Per-type calibration](GEOMETRY.md) · [Interactive comparison](docs/Geometry.html) · [82 parameter sets](docs/Geometry.csv) · [2,493 instances](docs/GeometryInstances.csv). Choose **82 blocchi** to compare the fitted and original prototypes. The separate placement test for 97 items remains available.


[Camera calibration](CALIBRATION.md) · [Paired results](docs/Calibration.csv)


**Reprojection release.** Install Node.js 20+ before building (tested with Node 24). Check with `node --version`. No npm packages are needed for the build. See [method, thresholds and results](REPROJECTION.md) and [docs/Reprojection.csv](docs/Reprojection.csv). Use `python3 build.py` to regenerate the complete site. The Python script runs the solver in `src/fit.js` through `tools/solve.py`.


This guide covers the `AbadiaAtlas-Dual.zip` release. It explains how to rebuild the interactive 3D atlas, the block review page and 24 CSV datasets, three GeoJSON layers, the interactive plan and the GeoPackage, then check whether all 32 files match the release byte for byte.

**To explore the atlas without rebuilding it**, open `docs/index.html` in a browser. The embedded data work offline. The links to the original CPC screen viewer require internet access.

## 1. Prepare a clean workspace

These commands target Ubuntu. The reference build used Python 3.12 and OpenJDK 21. Use Python 3.11 or later and a full JDK with the Java source launcher. Install the pinned packages below. Node.js is required for reprojection.

```bash
sudo apt update
sudo apt install gdal-bin python3 python3-venv openjdk-21-jdk-headless nodejs npm unzip coreutils
python3 --version
java --version
```

From the directory containing the archive, extract it into a new folder. The archive has no enclosing project directory.

```bash
unzip AbadiaAtlas-Dual.zip -d abadia-atlas
cd abadia-atlas
mkdir -p input
```

If you already have the project files, start in the directory containing `build.py`, `SHA256SUMS` and `checksums.txt`. Run the remaining commands there. The build overwrites generated files under `docs/` and `work/`. Save any local edits first.

## 2. Supply the three external inputs

The reference revision of [ibaca/la-abadia-del-crimen](https://github.com/ibaca/la-abadia-del-crimen/tree/0ff782451ff2ee513b7195d647ab95d69868ec66) is `0ff782451ff2ee513b7195d647ab95d69868ec66`. The archive excludes the upstream Java files and disk image.

### Java sources

```bash
python3 tools/fetch.py
```

This helper downloads and checks two Java files from the pinned revision. For an offline build, copy the same two files from a local checkout of that revision. Preserve their original bytes, including line endings.

| Upstream path | Local destination |
| --- | --- |
| `src/main/java/com/lavacablasa/ladc/abadia/GeneradorPantallas.java` | `input/GeneradorPantallas.java` |
| `src/main/java/com/lavacablasa/ladc/abadia/MotorGrafico.java` | `input/MotorGrafico.java` |
| `src/main/resources/abadia.dsk` | `input/abadia.dsk` |

### CPC disk image

Supply an authorised copy of the matching Amstrad CPC disk image. The fetch helper does not retrieve it. Replace the example path below with the path to your copy.

```bash
cp /path/to/abadia.dsk input/abadia.dsk
sha256sum -c SHA256SUMS
```

All three lines must end in `OK`. The expected disk SHA-256 is `282d7263c5e0129d5f88b33afe890eb6188b0c79bed9344c4b8562135d49f6f5`.

If a hash differs, check the revision, disk edition and line endings. Keep the original manifest unchanged. The extraction code depends on the disk layout and specific lines of the pinned Java source.

## 3. Build and verify

```bash
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install -r requirements.txt
python3 build.py && sha256sum -c checksums.txt
```

Run Python with assertions enabled. The build checks input hashes, reads the disk tracks and height tables, instruments the Java interpreter and records drawing operations before clipping. It combines those records with the labels, component models and HTML templates in `src/`.

A successful reference build reports 30 families and 32 `OK` results.

| Generated file | Contents |
| --- | --- |
| `docs/index.html` | Standalone 3D viewer with embedded data |
| `docs/review.html` | One example of each of the 82 graphic types |
| `docs/Schermate.csv` | Floor, camera, coordinates and viewer inclusion flag |
| `docs/Blocchi.csv` | Drawing instructions and interpretations for each instance |
| `docs/Tipi.csv` | Type frequencies, shape dimensions, labels and confidence |
| `docs/Evidenze.csv` | Pixel counts by palette index and bounding boxes before clipping |

`SHA256SUMS` checks the inputs. `checksums.txt` checks the generated outputs. The temporary `work/` directory holds the memory buffer, instrumented Java source, trace and intermediate JSON files. Keep `input/` and `work/` out of version control.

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

The geometry pipeline starts from the disk and the Java interpreter. The [public CPC viewer](https://visor.abadiadelcrimenextensum.com/) provides an independent visual reference. The original workflow did not download 93 PNGs.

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
| Java cannot run `work/Probe.java` | Check that `java --version` points to a full JDK with the compiler module. |
| A source download fails | Use the manual checkout paths in section 2 and verify all three hashes. |
| A build succeeds but a file hash differs | Compare source edits, output line endings and the release of the checksum manifest. Rebuild in a fresh directory. |
| The viewer looks different from the entrance study | Compare the automatic layers with the manual geometry in `src/entrance.py`. |
| The whole floor is slow to rotate | Start with one screen or its 3 × 3 neighbourhood. |
| Browser comparison fails | Check the live viewer manually. This helper is independent of the offline build. |

## Reproduce the global model

The standard build invokes tools/spatial.py after component calibration. No additional downloads are needed. Check the four tables described in [SPATIAL.md](SPATIAL.md). Run `node tests/spatial.cjs` from the repository root with the same dependencies as the other viewer tests. It exercises ten views and writes temporary PNGs under /tmp.

Open docs/index.html locally. Select the assembled view and disable diagnostic overlays before exporting an OBJ for measurement. Exploded views include the displayed vertical offsets. Global exports use a view-dependent horizontal origin. Use the CSV coordinates for comparisons across crops.

## Routing checks

After building, run these checks from the project root.

```bash
python3 tests/routes.py
node tests/routes.cjs
```

The optional Java comparison needs one extra file from the same pinned revision. The test verifies its SHA-256 before compiling just the movement predicate in a temporary harness.

```bash
curl -fL https://raw.githubusercontent.com/ibaca/la-abadia-del-crimen/0ff782451ff2ee513b7195d647ab95d69868ec66/src/main/java/com/lavacablasa/ladc/abadia/BuscadorRutas.java -o work/BuscadorRutas.java
python3 tests/engine.py
```

To reproduce the sample GeoJSON, open docs/index.html, select Modello 3D, leave the default entrance and 2-164 selected, choose Iniziali and then GeoJSON.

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

The first two commands write the P2 comparison in work/Doors.png. The tests exercise the renderer, simulated UI controls and messages sent to the two maps. For a live browser check, open docs/index.html. Select Porte, then Inquadra on P2. Toggle the leaf and check the room 61 view. Select Mappa and Ambienti, and check the blue line on the ground floor. Return to Modello 3D and set the route destination to 0-023. Select Iniziali and enable P2 to compare the results. The five checkboxes share state until the page reloads.

## Interface regression check

Run `node tests/workspace.cjs` after the standard build and Canvas adapter setup. The test uses simulated DOM elements to check navigation, mode changes, embedded messages, camera restoration and route state. For a manual browser check, switch between Esplora and Laboratorio on both desktop and mobile, then select a zone in Ambienti, request a route and cancel it. Verify that the door state stays unchanged.
