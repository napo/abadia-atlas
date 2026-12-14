# Static route analysis

In Modello globale, choose a source and destination and press Calcola. Iniziali closes the five movable leaves. Tutte aperte rotates them. Each checkbox changes one leaf. The last two leaves stay fixed open. Routing hides architectural layers to reveal the line. Use the floor selector to inspect each section. Cancella clears the line. The GeoJSON button exports the entire route in the local grid described in SPACES.md, independent of the camera and exploded spacing. A zero-step result is a Point.

## Evidence and limits

The reference is the [pinned Java port](https://github.com/ibaca/la-abadia-del-crimen/tree/0ff782451ff2ee513b7195d647ab95d69868ec66/src/main/java/com/lavacablasa/ladc/abadia).

* BuscadorRutas.java lines 696–820 supply cardinal adjacency and the 2 by 2 destination test. The anchor at x,y includes the cells west, north and northwest. The two rows or two columns must be constant, with at most one tick between them. The anchor also differs from the preceding anchor by at most one tick. The Java comparison covers 38,416 arrangements of heights 0 through 13 before floor selection. Values 14, 15 and missing neighbors are excluded separately.
* MotorGrafico.java lines 371–375 give level thresholds 13 and 24. A lower tick 12 leads to upper tick 2 at an adjacent cell on a previously inferred stair, with an absolute rise of one tick. Nine anchor pairs survive on four runs. We retain the 93 displayed screens and raw heights, including the obstacle strips on screen 23. Missing height records within screens still default to zero in the upstream atlas build.
* Logica.java lines 864–866 and 953–1014 supply the initial position (136,168,0) and seven door settings. Puerta.java lines 107–159 supply rotation and the three occupied cells. The leaf direction codes are east, north, west and south in order from zero. P0 is the least significant bit of the scenario mask. The 20 architectural door hypotheses from Walls do not control movement.
* Personaje.java lines 241–315 distinguish slope states and changes of center. This model applies the search predicate to a static world. It omits animation states, full character movement, scripted changes, inventory permissions, other characters and pathfinding across the original screen table. Door combinations are experiments and may be impossible during play. Furniture affects routes only through recorded height values.

## Outputs

tools/routes.py checks all 32 masks. docs/Doors.csv lists the seven hinges. docs/Scenarios.csv counts admissible and reachable positions. docs/Access.csv counts these by zone, retaining the Spaces isolation flag. A zone is reached if any valid anchor in it is reached. Of 80 previously isolated zones, 24 have no valid anchor and 56 have disconnected anchors with all doors open. Zone 0-035 also remains unreachable. P2 enables zones 0-023, 0-033 and 0-088. A rotated leaf can block other cells, so the total position count need not increase.

src/routes.js uses multi-source breadth-first search on the scenario graph. A zone endpoint can be any valid anchor in it. The cost is cardinal grid steps, including one per level transition. The default 371 steps end on the first reachable cell of 2-164. The 3D trace has a display offset. Exported coordinates use anchor cell centers, inverted Y and absolute height times 0.6. In QGIS assign the local Atlas CPC CRS from Atlas.gpkg. The original Spaces layers remain a separate geometric comparison.
