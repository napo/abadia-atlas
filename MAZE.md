# Labyrinth study

Choose Modello 3D → Labirinto. Destinations are first reachable positions inside a screen, never a specific item. Coral shows one shortest path from the library landing. Cyan marks cross-screen transitions. Select Pianta to inspect the literary plan or enable Eco in Labirinto to inspect geometric neighbours. The 100 contacts in EcoContacts.csv derive from positive-length collinear overlaps in the schematic diagram. They do not establish which doors open.

## Inputs and uncertainty

The upper stair in Stairs.csv connects 73 to 100. Only (95,38) qualifies as a landing under the static movement assumptions in ROUTES.md. MotorGrafico.java, lines 163–169, identifies the mirror screen by (0x20,0x60), corresponding to 114. Screen 115 is inferred from its location and sole connection. A [game guide](https://la-aventura.eu/foro/viewtopic.php?f=2&t=19077&view=print) describes a secret space behind the mirror. Eco, Il nome della rosa, the final ascent from the ossuary and the approach to the southern tower, describes another possible access. No coordinate correspondence with that tower is assumed.

## Computation

tools/labyrinth.py filters the Atlas static movement graph to floor 2. Breadth-first search runs on individual positions before summarising by screen. Each connected set inside a screen gets an ID in MazeLinks.csv. Crossings count adjacent position pairs, not doors. A terminal sector has one distinct neighbouring sector. MazeScreens.csv lists minimum distances in grid moves and keeps repeated visits. Sector totals refer to the base graph. Excluding 114–115 removes the only connection of 115 to the reachable network. The option shows the route to 114 instead. It does not simulate game events or identify the exact mirror trigger.

Follow INSTRUCTION.md and run python build.py, node tests/maze.cjs and node scripts/maze-preview.cjs from the repository root. Coordinates for the overlay use the centre of each grid cell. The preview shows the route to 114.
