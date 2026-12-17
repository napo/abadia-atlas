# Abadía Atlas

**How much of an abbey can you reconstruct from an isometric game?** Abadía Atlas is an interactive study of *La Abadía del Crimen* (1987) for the Amstrad CPC, the game inspired by Umberto Eco’s *The Name of the Rose*. It connects the movement grid, drawing instructions and a three-dimensional interpretation of the building, and lets you compare the library with the one described in the novel. It is an atlas and an exploration tool, not a game: there is nothing to win, only an abbey to visit.

**[Visit the abbey online](https://napo.github.io/abadia-atlas)** · [Source code](https://github.com/napo/abadia-atlas) · Italian and English interface

![The medieval abbey in the Three.js view](docs/social-preview.png)

![The abbey with the library roof removed and a path traced in coral](screenshots/library.png)

*The open library in Firefox. The towers and roof profiles are architectural hypotheses. The path follows the movement grid.*

The [Python decoder](CPC.md) reads block instructions directly from an authorised CPC disk. Only rebuilding requires that file.

## Open the atlas

Visit [napo.github.io/abadia-atlas](https://napo.github.io/abadia-atlas): the web variant loads a light page plus cacheable assets, and heavy sections (Three.js, the entrance study, the library comparison, the illustrated visitor sprites, the English dictionary) only when you open them. For offline use download [docs/offline.html](docs/offline.html), the same app as one self-contained file, and open it directly in a modern browser. The interface is available in Italian and English (switch at the top right; `?lang=en` also works). A short welcome guide appears on the first visit, and **Il progetto** explains the method and the rights. The graphics engine is chosen automatically at start-up (Three.js on real GPUs, otherwise the lightweight Canvas renderer). External reference links need a connection.

To serve the viewer from the repository root, run

```sh
python3 -m http.server 8000 --directory docs
```

Open [localhost:8000](http://localhost:8000/). If your server already serves the repository root, open [localhost:8000/docs/](http://localhost:8000/docs/).

## Guided path

In **Esplora** a five-step path leads from the outside to the inside: **Fuori** (the abbey on its mountain), **Sezioni** (roofs off, floors, cuts), **Mappe** (plans and spaces), **Stanze** (single rooms) and **Visita** (first person). Each step explains what you are looking at and which parts are original, deduced, hypothetical or literary. **Laboratorio** keeps the technical tabs and shows the same scene: the step card offers **Strumenti avanzati · Laboratorio** (and **Torna a Esplora**), and the Laboratory shows the same groups of controls as Explore for the current step, plus the expert ones (openings, vaults, geometry, downloads); **Mostra gli strumenti di tutte le tappe** reveals everything.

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

The five original screenshots were captured in Firefox from the web app. The graphics engine is chosen automatically at start-up: **Three.js** (WebGL 2, textured lighting and shadows) when the hardware is real and fast enough, otherwise the lightweight **Canvas** software renderer. The **Motore** button shows the active engine and lets you override the choice (`?engine=canvas|three|auto` also works); **Valuta prestazioni** re-tests WebGL 2 locally. No hardware details are sent to a server.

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

In **Modello 3D**, click **Realistico medievale → Valuta prestazioni → Attiva Realistico medievale**. Choose **Mattino**, **Vespro** or **Notte** in the toolbar. For a close-up open **Facciate interne → Costoloni**. The adaptive Three.js profile uses locally generated stone, limestone, oak, iron, terracotta and paving materials. The lighting and finishes are illustrative. Classic Three.js and the Canvas renderer remain available from the **Motore** button.

![Canvas preview of the same vault in morning, evening and night lighting](screenshots/medieval.png)

This comparison uses **Anteprima Canvas**, a software preview that also works without WebGL. It does not show the Three.js shadow maps or physically based shading. See INSTRUCTION.md for quality thresholds and tests.

## First-person visit

In **Modello 3D**, click **Visita in prima persona**. Use WASD to walk, drag to look around, E to operate a nearby door and Esc to exit. The on-screen buttons also work by touch. The north-up minimap shows stairs in blue and the route in gold. **Segui percorso** follows your selected route or takes you from the entrance to the library. You can pause, take over or jump to a landmark. Movement follows the measured navigation grid. The atlas shows one floor at a time and decorative elements can intersect the camera.

In the visit, **Camera** (or the C key) switches between first person, third person, isometric and top-down views, and **Personaggio** chooses between William of Baskerville and Adso of Melk. **Aspetto** chooses between the textured 3D models of William and Adso generated with Hyper3D Rodin (default on a web server; `assets/characters/*-3d.glb`, with a walk cycle that swings the habit hem and arms) and the illustrated drawings of the two monks (always available, used from `file://`); see `assets/characters/README.md` for provenance and licence notes. The figure is neither a copy of the game sprite nor the likeness of an actor. The high cameras cut the scene away above the figure so the rooms stay readable. The figure only follows the walker and never changes the routing graph. **Scarica GLB** saves the model in use (for Blender); **Carica modello…** loads a better GLB in its place.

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

## Abbey church

![Nave](screenshots/church.png)

Select **Visita in prima persona → Chiesa · navata centrale** to explore the nave, side aisles, timber choir, raised sanctuary and ribbed vaults. The proposed church extends from the possible chapel in zone 0-015. Its placement and decoration are interpretive. The **Chiesa abbaziale** switch lets you compare the reconstruction with the underlying model.

[Standalone church model](models/Church.glb) · [Four viewpoints](screenshots/church-views.png)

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

## Natural environment

**Modello 3D → Abbazia · paesaggio naturale** places the abbey on a procedural rocky promontory with an access road, forest, distant ridges, mist, optional frost and four times of day. Open the collapsible **Paesaggio** panel for the controls, eight camera presets and GLB/GeoJSON export. **Esplora il sentiero** walks outdoors from the gate; walking back through the gate re-enters the unchanged interior graph. Switching the layer off restores the analytical model. Everything in it is hypothetical, deterministic for a given seed and expressed in local Atlas coordinates (no real geographic coordinates). See [LANDSCAPE.md](LANDSCAPE.md) for method, parameters and measurements, and [ROADMAP.md](ROADMAP.md) for status.

## Atmosphere

In **Visita in prima persona**, the **Atmosfera** menu adds volumetric light shafts through the windows (church aisles and end glazing, the portal windows), drifting dust inside the beams, flickering candle flames and depth haze. Morning, vespers and night differ in direction, colour and strength; animation can be switched off. It works in the Canvas and Three.js renderers and never alters the geometry or the routing graph. See [ATMOSPHERE.md](ATMOSPHERE.md).
