# Reprojection experiment

[Camera calibration](CALIBRATION.md) · [Paired results](docs/Calibration.csv)


In **Schermata 3D**, open **Riproiezione** and choose a screen/order pair. The viewer switches to the selected hypothesis alone. Compare it with **Solo candidate** or **Metodo precedente**. The inspector compares engine cells (orange), shared cells (green) and projected-only cells (purple). The score is intersection area divided by union area on this tile grid. The original drawing mask includes off-screen operations and transparent parts of tiles.

## Method

The Python build runs the geometry in Node.js using the same prototype functions as the browser. The 97 eligible instances belong to types 19, 20, 30–32, 59–61, 69, 70, 74, 76 and 77. See [the results](docs/Reprojection.csv).

1. Centre the mesh horizontally. Try both horizontal axis orders and uniform scale factors 1, 1.25, 1.5, 0.75 and 2. Search centres at half-unit intervals within the screen.
2. Reject a bounding rectangle extending outside the screen, on an obstacle or crossing different floor heights. When a graphic height exists, allow a difference of up to two game units from the floor.
3. Rotate local coordinates according to the screen camera to obtain P and Q. Project to tile coordinates using u = (P − Q + 32)/2 and v = (P + Q + 25 − z/0.6)/2, where z uses the viewer’s display units. The origin follows the entity anchor in the Java port.
4. Sample each projected triangle on a 4 × 4 lattice per tile. A tile counts if at least one sample is covered. Compare the union of the projected tiles with the engine’s recorded drawing cells. No scene occlusion or RGB comparison is performed.
5. Keep the highest IoU. The margin compares against the best centre at least two units away, or zero when absent. Other rotations or scales at the same centre do not count as competing positions. Equal scores use search order.

## Results and limitations

| Status | Count | First applicable rule |
|---|---:|---|
| excluded | 7 | No feasible placement with positive overlap |
| weak | 74 | IoU below 0.50 |
| ambiguous | 4 | Margin below 0.10 |
| no_depth | 4 | Graphic height absent |
| candidate | 8 | All filters passed |

Only candidates appear by default. Thresholds are exploratory. Candidate 38/9 barely passes the margin test. Screen 21/order 26 reaches exactly 0.50 at the maximum scale. Screen 35/order 26 scores 0.60 at scale 1. Inspect these before accepting any placement. A tiny mask can match perfectly by chance.

The baseline flag marks the five previously displayed instances. Their mean IoU was 0.2177 at the previous placements, 0.3665 after searching at fixed scale and 0.4856 with scale search. These are in-sample maxima, including rejected hypotheses. They measure agreement with the tile masks used to fit the model. They cannot establish 3D accuracy. Only one of these five is a new candidate.

CSV fields previous, fixed_iou and iou correspond to those three scores. Blank previous means no previous placement. Coordinates x and y are local mesh centres, floor_height is unscaled, and swap exchanges horizontal axes. Scores are rounded after filtering. The solver checks each instance independently. It does not prevent intersections between different props or infer wall mounting.

Run node tests/reprojection.cjs after installing the Canvas test dependency. The test recomputes all 97 scores and checks the 90 non-empty projected masks against the actual placed triangles using an independent edge test. It checks implementation consistency, not historical fidelity.
