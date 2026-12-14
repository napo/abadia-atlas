# Static route analysis

Open **Modello 3D → Trova un percorso**. Click the ivory floor to set A and then B. Switch floors between picks. The nearest available grid anchor within a small tolerance is selected. Click Ingrandisci for finer selection. Click A or B to edit an endpoint, ⇄ to reverse or Azzera to restore the previous scene. The route appears automatically. Amber traces the route, blue diamonds show stairs. Porte changes the graph. GeoJSON exports a 3D line in local Atlas coordinates or a point for a zero-length route. A path from Ambienti can still use a zone as its destination.

## Evidence and limits

The model uses cardinal adjacency and the following constraints.

* The anchor covers the cells at and immediately west, north and northwest of its position. Only flat footprints and one-tick axial slopes qualify. tests/engine.py checks 65,536 height combinations including blocked cells.
* The level thresholds are 13 and 24. A lower tick 12 leads to upper tick 2 at an adjacent cell on a stair.
* Initial position (136,168,0) and seven door settings are defined in tools/routes.py. The door mask starts with P0 at the least significant bit.
* The graph omits moving actors, scripted changes and inventory permissions.

## Outputs

tools/routes.py checks all 32 masks. docs/Doors.csv lists the seven hinges. docs/Scenarios.csv counts admissible and reachable positions. docs/Access.csv counts these by zone, retaining the Spaces isolation flag. A zone is reached if any valid anchor in it is reached. Of 80 previously isolated zones, 24 have no valid anchor and 56 have disconnected anchors with all doors open. Zone 0-035 also remains unreachable. P2 enables zones 0-023, 0-033 and 0-088. A rotated leaf can block other cells, so the total position count need not increase.

src/routes.js uses multi-source breadth-first search on the scenario graph. A zone endpoint can be any valid anchor in it. The cost is cardinal grid steps, including one per level transition. The default 371 steps end on the first reachable cell of 2-164. The 3D trace has a display offset. Exported coordinates use anchor cell centers, inverted Y and absolute height times 0.6. In QGIS assign the local Atlas CPC CRS from Atlas.gpkg. The original Spaces layers remain a separate geometric comparison.
