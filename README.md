# Abadía Atlas

**How much of an abbey can you reconstruct from an isometric game?** Abadía Atlas is an interactive study of *La Abadía del Crimen* for the Amstrad CPC. It connects the movement grid, drawing instructions and a three-dimensional interpretation of the building. A second plan lets you compare the library with the one described in Umberto Eco’s *The Name of the Rose*.

![The abbey with the library roof removed and a path traced in coral](screenshots/library.png)

*The open library in Firefox. The towers and roof profiles are architectural hypotheses. The path follows the movement grid.*

The [Python decoder](CPC.md) reads block instructions directly from an authorised CPC disk. Only rebuilding requires that file.

## Open the atlas

Download [docs/index.html](docs/index.html) and open it directly in a modern browser. The app works offline. The interface is in Italian. External reference links need a connection.

To serve the viewer from the repository root, run

```sh
python3 -m http.server 8000 --directory docs
```

Open [localhost:8000](http://localhost:8000/). If your server already serves the repository root, open [localhost:8000/docs/](http://localhost:8000/docs/).

## Pick two points

1. Open **Modello 3D → Trova un percorso**. Choose **Ingrandisci** for a larger map.
2. Click the ivory floor to place **A**, or use **Da ingresso** to start at the gate.
3. Choose **Terra**, **Scriptorium** or **Biblioteca** and click **B**. You can change floors between clicks.
4. Follow the yellow line. Blue diamonds mark stairs. Click **A** or **B** to move a point, **⇄** to reverse the trip or **Azzera** to restore the previous view.

![The route from the entrance through the three stacked floors, with a clickable floor plan in the sidebar](screenshots/routing.png)

The search minimises grid steps between the selected positions. Each click snaps to a nearby available position. Change a door under **Porte** to recalculate the route. **Scarica GeoJSON** exports local grid coordinates. The static model omits scripted events and character behaviour.

![Enlarged ground-floor map with the first leg of the route](screenshots/plan.png)

## Explore the building

| Where to go | What to look for |
| --- | --- |
| **Abbazia unificata · sezioni 3D** | Remove the roof, switch floors or cut through the building along either horizontal axis. |
| **Esterno · abbazia completa** | Compare the first design with low and steep roofs on the Edificio. |
| **Labirinto** | Follow the route from the stairs to the mirror. Test what happens if the boundary between screens 114 and 115 is blocked. |
| **Biblioteca · Eco e gioco** | Overlay the 56-room literary diagram on the 16 library screens. A screen can contain parts of several rooms. |
| **Laboratorio** | Inspect block types, camera calibration and reconstruction assumptions. Export the visible geometry as GLB or OBJ. |

![Exterior study with the steep roof option](screenshots/abbey.png)

![Library traversal from the stairs to the mirror in the labyrinth study](screenshots/maze.png)

The five original screenshots were captured in Firefox from the web app. **Canvas** is the default renderer. Under **Motore · Canvas**, choose **Valuta prestazioni** to test WebGL 2 locally. **Attiva Three.js** enables textured lighting and shadows for the 3D view. No hardware details are sent to a server.

## Evidence and limits

The movement grid and block placements constrain the model. Segmentation, room functions and fitted openings involve inference. The roof shapes, exterior joins and literary room dimensions are proposals. Adjoining polygons do not prove a doorway exists. The model can contain intersections and open section edges.

- [Build and verification](INSTRUCTION.md) · [Offline rendering](DUAL.md) · [Unified sections](UNIFIED.md)
- [Camera](CALIBRATION.md) · [Geometry](GEOMETRY.md) · [Spatial constraints](SPATIAL.md) · [Inverse projection](INVERSE.md)
- [Routing](ROUTES.md) · [Library comparison](LIBRARY.md) · [Labyrinth](MAZE.md) · [Exterior](EXTERIOR.md)
- [GeoPackage](docs/Atlas.gpkg) · [Screen index](docs/Schermate.csv) · [Door scenarios](docs/Scenarios.csv)

To report a mismatch, include the floor, screen number, current door settings and a screenshot. For geometry corrections, add the block type and instance where possible.

## Credits and licensing

Paco Menéndez programmed *La Abadía del Crimen* and Juan Delcán created its graphics. Opera Soft published it in 1987. This independent study references [Manuel Pazos’s viewer](https://visor.abadiadelcrimenextensum.com/) and Umberto Eco’s novel.

Original Atlas software is licensed under the [GNU Affero General Public License](LICENSE), version 3 or any later version at your option (`AGPL-3.0-or-later`). Download matching source from **Codice sorgente · AGPL 3+** in the viewer. Three.js retains its [MIT license](vendor/THREE-LICENSE.txt).

The grant does not cover third-party works or establish permission to redistribute extracted data, reconstructions or screenshots. See [rights and provenance](RIGHTS.md) before building or publishing. The disk image, third-party game source files and original game screenshots are excluded from this package.

## Wall continuity

Open **Modello 3D → Laboratorio → Geometria e controlli**. Toggle **Unisci pareti contigue** to compare vertical wall strips with the original unit faces. **Raccordi tra schermate** highlights base wall contacts in the interior model. Teal marks matching heights, gold marks height changes and pink marks one-sided walls. These are review candidates, including intentional corners and openings. See [the boundary audit](docs/Continuity.csv).

![Exploded model with wall contacts](screenshots/continuity.png)

## Reviewing one-sided wall contacts

Under **Laboratorio → Modello 3D → Geometria e controlli → Discontinuità**, select **Inquadra l’architrave** to inspect a possible overhead connection in the library. Toggle it to compare with the baseline. This is an optional interpretation. The [audit](docs/Discontinuities.csv) lists all 445 contacts. See INSTRUCTION.md for units and assumptions.

![Library passage before and after the hypothetical lintel](screenshots/lintel.png)

## Interior ceilings and vaults

Open **Modello 3D → Soffitti e volte · sezioni**. Choose **Travi**, **Botte** or **Crociera** and use **Dal basso** to inspect the underside. Move the coverage slider to zero for the uncovered model. **Tutte le coperture interne** shows the exploded assembly. The unified model has its own optional interior switch.

![Barrel vault, groin vault and timber ceiling](screenshots/ceilings.png)

The [111 candidate coverings](docs/Ceilings.csv) are optional interpretations. The [assembled GLB](models/Interiors.glb) includes them. See INSTRUCTION.md for assumptions and reproduction.

## Interior façades

Open **Modello 3D → Facciate interne · 45 aperture**. Select a profile and use **Dettagli architettonici** to compare it with the original reconstruction. **Nel modello** restores its surroundings. **Anta P0** opens a close-up of the first moving door. **Costoloni** shows a groin vault from below.

![Round and segmental arches, pointed window and lintel](screenshots/facades.png)

Download [the assembled model with architectural details](models/Facades.glb) or inspect the [45 parametric profiles](docs/Portals.csv). These are optional architectural hypotheses. The legacy viewer presets and route masks are preserved.

## Realistico medievale

In **Modello 3D**, click **Realistico medievale → Valuta prestazioni → Attiva Realistico medievale**. Choose **Mattino**, **Vespro** or **Notte** in the toolbar. For a close-up open **Facciate interne → Costoloni**. The adaptive Three.js profile uses locally generated stone, limestone, oak, iron, terracotta and paving materials. The lighting and finishes are illustrative. Classic Three.js and the default Canvas renderer remain available.

![Canvas preview of the same vault in morning, evening and night lighting](screenshots/medieval.png)

This comparison uses **Anteprima Canvas**, a software preview that also works without WebGL. It does not show the Three.js shadow maps or physically based shading. See INSTRUCTION.md for quality thresholds and tests.

## First-person visit

In **Modello 3D**, click **Visita in prima persona**. Use WASD to walk, drag to look around, E to operate a nearby door and Esc to exit. The on-screen buttons also work by touch. The north-up minimap shows stairs in blue and the route in gold. **Segui percorso** follows your selected route or takes you from the entrance to the library. You can pause, take over or jump to a landmark. Movement follows the measured navigation grid. The atlas shows one floor at a time and decorative elements can intersect the camera.

![Entrance, vaulted hall and door P0 in Canvas](screenshots/visit.png)

Use **PAN** on the drawing toolbar, Shift-drag or hold the middle mouse button. On the main canvas, use two fingers to move and pinch to zoom. **Ricentra** clears translation while keeping zoom and orientation. Mappa and Ambienti have their own PAN controls. First-person dragging always turns the camera.
