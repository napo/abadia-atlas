# Global inverse projection

Open docs/index.html locally. Select **Modello globale**, then the entrance or a floor. Enable objects. Toggle **Ottimizzazione inversa** to switch between the original Spatial assignment and the fitted scene. Disable diagnostic marks before OBJ export. Only the global model uses the new poses.

## Reproduction

Follow INSTRUCTION.md with Python 3.12 and the pinned NumPy and SciPy versions. Run python3 build.py, then python3 tests/inverse.py. The release preserves docs/Placements.csv as the original comparison. The zero factor in tools/spatial.py replays its legacy wall-side selection solely for scoring. New windows snap to the first qualifying wall face.

## Measurement

For the 128 selected groups in 62 screens, the same calibrated CPC camera projects actual mesh vertices into each group's own drawing coordinates. The reference is the nontransparent block mask extracted before clipping, sampled every four horizontal and two vertical CPC pixels. src/inverse.js rasterizes projected triangles on this grid without recentering. Intersection over union (IoU) divides shared samples by all samples in either mask. It ignores color, occlusion and other objects. Each group has one reference view. No independent image set was used for validation.

## Joint assignment

The fixed floors, entrance anchors and support rules are described in SPATIAL.md. The search uses half-cell positions up to 3.1 units from each height-dependent anchor, rotations of 0 or 90 degrees and scale multipliers of 0.8, 0.9, 1 or 1.1. Window heights may reach 4.4 units subject to backing. The solver scores 16,858 feasible samples before deduplication.

tools/inverse.py retains all previously placed groups and disallows decreases in individual IoU. New groups require IoU of at least 0.20, a heuristic. Utility equals IoU minus 0.008 times the spatial cost and 0.02 times the absolute change in relative scale. Identical boxes share a single best candidate. Each shortlist holds up to 24 choices plus the original pose where available. SciPy MILP maximizes total utility across screens with at most one pose per group and pairwise exclusion of overlapping boxes. Optimality applies only to the shortlisted candidates. Height, camera, wall and floor geometry stay fixed.

## Results

The mean IoU on the same 42 groups rises from 0.28754 to 0.46269. The 19 additional groups average 0.32203. Existing groups can still have low scores. The fit measures agreement on the optimization data and does not establish true 3D depth.

docs/Inverse.csv records each screen and drawing order. The 61 selected groups have world coordinates at the footprint center and base, with rotation relative to the calibrated model. The remaining rows distinguish 33 without feasible support, 17 below threshold and 17 excluded by joint assignment. The 19 additions include 10 furniture groups, 5 arcades and 4 column groups.
