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

## Interior continuity

In **Visita in prima persona**, toggle **Interni ricostruiti** to compare the inferred ceilings, wall junctions and stair transitions. The view defaults to the reconstructed interior. The new stone and terracotta finishes use thinner, lower-contrast joints in both views. The screenshot compares the previous release on the left with the new one on the right, with the same Canvas camera and morning light.

![Entrance before and after the revised materials and interior shell](screenshots/interiors.png)

See [the panel inventory](docs/InteriorPanels.csv), [the edge inventory](docs/InteriorEdges.csv) and INSTRUCTION.md for assumptions. The inferred shell does not change the routing graph.

## Surface weathering

In **Modello 3D** or **Visita in prima persona**, choose **Senza patina**, **Patina lieve**, **Patina naturale** or **Patina intensa**. The choice carries over between the two views. The default is **Patina naturale**.

![Entrance without weathering and with the natural finish](screenshots/patina.png)

Both frames use the same Canvas camera and morning light. The damp band follows local floor heights. Worn limewash, timber stains and oxidation are illustrative. Floor wear uses [simulated route counts](docs/Wear.csv). See INSTRUCTION.md for the assumptions.

## Interior lighting

Choose **Modello 3D → Visita in prima persona → Galleria delle finestre**. Compare morning, vespers and night from the same position. **Luce interna** toggles the effect independently of surface wear. Daylight follows the reconstructed window shapes. The sun angles and candle positions are interpretive.

![Canvas gallery at morning, vespers and night](screenshots/lighting.png)

![Entrance with lighting disabled and enabled](screenshots/lighting-compare.png)

## Dressed stone

In **Visita in prima persona → Galleria delle finestre**, toggle **Pietra lavorata** to compare the original profiles with chamfered sills, moulded jambs and revised columns. The detailed model also adds shallow relief to long walls and supports under vault ribs. The comparison uses the same Canvas camera and morning light.

![Window detail with the option off and on](screenshots/stone.png)

## Room finishes

In **Visita in prima persona** select **Scriptorium** and toggle **Finiture per ambiente**. The gallery below compares the same view with this option off and on. Limewash, limestone, oak and polished floor areas follow the room hypotheses and simulated paths. Unclassified zones use a neutral finish. The procedural treatment is specific to the interactive viewer.

![Scriptorium before and after the room finishes](screenshots/finishes.png)

## Medieval furnishings

Open **Modello 3D → Visita in prima persona** and select **Banco dell’amanuense**, **Scaffali dei codici** or **Cella monastica**. Toggle **Arredi medievali** for a comparison from the same viewpoint. The layouts interpret existing furniture anchors and are not documented historical interiors.

![Scribe’s desk in the interactive viewer](screenshots/desk.png)

[Download the furniture alone](models/Furniture.glb) for thirteen individually selectable assemblies. The [detailed abbey](models/Facades.glb) already includes them.

## Interior continuity

In **Visita in prima persona**, choose **Scriptorium** or **Biblioteca** with **Interni ricostruiti** enabled. Upper-floor ceilings share heights where clearance permits. Stair heads meet adjacent ceiling panels, and four more writing desks replace generic blocks at the scriptorium.

![Matching views before and after the interior revision](screenshots/junctions.png)

## Stone stairs

Select **Visita in prima persona → Rampa dello scriptorium**. Compare the same camera with **Scale in pietra** disabled and enabled. The detailed geometry includes sloped parapets, worn nosings and vaulted transitions. The four flights share the original route anchors.

![Scriptorium stairs before and after](screenshots/stairs.png)

[Four flights in a separate GLB](models/Stairs.glb)

## Continuous landings

In **Visita in prima persona**, choose **Rampa dello scriptorium**, **Scala della biblioteca**, **Scala orientale** or **Scala occidentale**. With **Interni ricostruiti**, **Scale in pietra** and **Piani continui** enabled, walk up or down and turn around on the stairs. **Altro pianerottolo** jumps to the opposite end of the same flight. The paired scene is local to the approach and stairwell.

![Views from opposite landings of the same scriptorium stairs](screenshots/landings.png)

Open the local GLB sections separately in Blender. [Scriptorium](models/Landing-flight.glb) · [Library](models/Landing-books.glb) · [East](models/Landing-east.glb) · [West](models/Landing-west.glb)

## Cloister and inner courts

Select **Visita in prima persona → Chiostro del pozzo**. Follow the surrounding gallery or choose **Galleria del chiostro** for a second angle. Switch between morning, vespers and night. **Chiostro e cortili** toggles the new geometry and sky exposure.

![Cloister seen from the south gallery](screenshots/cloister.png)

The cloister is a proposed interpretation of a square gap in the map. The original routes remain on its perimeter. Six other courts have covered arcades. [Download the seven courtyard assemblies](models/Courts.glb).
