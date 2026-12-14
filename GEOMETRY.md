# Per-type geometric calibration

Open [the viewer](docs/index.html), select **82 tipi**, choose an instance and compare **Calibrato per tipo**, **Prototipo iniziale** and **Sagoma misurata**. Use **Proietta nella schermata** to view the orange hypothesis through the CPC camera. Turn off **Isola ipotesi calibrata** to restore the normal detail layer. The orange preview can intersect walls, other geometry or adjacent screens. It does not overwrite the separate 97-item placement experiment.

[Sortable report](docs/Geometry.html) · [Type parameters](docs/Geometry.csv) · [Instance scores](docs/GeometryInstances.csv)

## Measurement and model

The pinned interpreter emits drawing commands before viewport cropping. For each isolated block we apply the palette transparency rule and keep a subcell if it contains any painted pixel. One 16 × 8 pixel tile becomes a 4 × 4 lattice of 4 × 2 pixel subcells. Triangle coverage uses the centre of each subcell. This introduces a discretisation difference near outlines. Other blocks and sprite occlusion are excluded. The viewer’s green thumbnail still shows the coarser tile footprint.

For each type the centre of the projected bounding box relative to the instruction origin is fitted independently in tile units. It is an affine function of the two encoded parameters. Ordinary least squares includes a 0.01 ridge penalty on the slopes. Coefficients are rounded to six decimal places.

    centre_u = u0 + up * P1 + uq * P2
    centre_v = v0 + vp * P1 + vq * P2

For the unscaled baseline and the calibrated model, the projected bounding box is centred on that same prediction. The baseline uses unit scale with no swap. The calibrated variant tries both horizontal axis orders, a uniform scale search and two coordinate descent passes over the three scales in the range 0.25–3. Round components in types 9, 10, 19, 20, 59–61, 75–77 and 87 share horizontal scales. This constraint was introduced during exploratory analysis to avoid elliptical shafts. A scale at a search bound may indicate a poor prototype. Parameters are relative to the current mesh axes, not metres.

The fit maximises average silhouette intersection over union on up to seven training instances sampled evenly by occupied area. The anchor regression uses all training instances. Counts in the report include the full training split. Scores use the same predicted centre for every occurrence of a given type and parameter pair. Native origin offsets in GeometryInstances.csv are relative to each block's tile origin. They account for the difference between mesh origin and bounding box centre. The single-block preview uses the inverse camera transform assuming the graphic height as the base, or zero when absent. A 2D silhouette alone cannot determine world depth.

## Evaluation

Within each type, sort unique screen IDs and hold out the first and then every fifth screen. A type present in only one screen uses all its instances for fitting. The same screen can train a different type. This is a deterministic exploratory split, not an independent external benchmark. A held-out screen may repeat a parameter combination seen in training. The classification and prototype design predate the split.

| Metric | Unit scale | Calibrated |
| --- | ---: | ---: |
| Mean across 561 held-out instances | 35.66% | 60.94% |
| Equal-weight mean across 76 evaluable types | 33.72% | 58.66% |

Of 2,493 instances, 1,932 were available for training. In the held-out split 508 improved and 53 declined. Type means improved for 73 types. Types 4, 55 and 66 declined. Types 28, 42, 60, 61, 77 and 87 have no held-out observations. Thirteen types have only one held-out observation. Read the counts before comparing percentages. These scores are not comparable with the whole-tile, position-search experiment in REPROJECTION.md.

## Reproduction

Run the normal build in INSTRUCTION.md. The additional stage uses Node.js without external packages. The Python wrapper is tools/geometry.py, the fitting algorithm is src/calibrate.js and the interactive transformation is src/geometry-ui.js. After installing the existing Canvas test dependency, run:

    python3 tests/stats.py
    node tests/geometry.cjs

The checks verify the per-type screen separation, summary scores, circular shaft constraint and projection of the fitted anchors for all 2,493 instances. They do not establish true dimensions or physical placement.
