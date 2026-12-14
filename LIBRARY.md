# Library comparison

Open docs/index.html and select **Modello 3D → Biblioteca · Eco e gioco**. The three layers toggle independently. Select a numbered room or use the menu. The screen list includes screens intersecting the schematic room by at least one sampled cell, even where the Atlas surface is absent. The direct roof buttons restore visibility, hide the grid and frame the Edificio. The default exterior now has steep roofs. Eco1 and Eco2 mean low and steep respectively. The other abbey roofs are unchanged.

## Interpretation

Umberto Eco, Il nome della rosa, opening of Primo giorno, Prima and the later library counting dialogue. See [the counting passage](https://ru.djvu.online/file/3YbFNTd5F1mn0) and [the alternate transcription](https://unitesi.unive.it/retrieve/5ba05b6f-e2d3-44ef-a89a-f7e1d0f57205/Tesi%20Pin_pdfA.pdf#page=111). The four versus eight discrepancy for windowless rooms is resolved here as two per tower. Four heptagons, 28 outward-facing rooms, 16 well-facing rooms and eight blind rooms give 56. This is an original diagram of those constraints. IDs are local. Adjacency does not assert passage. The perimeter follows the Eco exterior variant by construction.

## Measurement

tools/library_plan.py rotates one sector four times around (56,72). Atlas units, positive south in the SVG and negative south in local GeoJSON. No geographic CRS. Compare the 56 polygons with the union of level 2 Spaces.geojson polygons using cell-centre inclusion, half-open intervals and even-odd rings. The fixed registration uses an 80 by 80 bounding square. No fitted rotation or scale. Intersection 3156, Atlas only 790, scheme only 460. IoU = 3156 / 4406. A conceptual gross footprint and estimated usable surfaces differ by construction. The number cannot establish game fidelity. See SPACES.md for segmentation limits.

Follow INSTRUCTION.md to regenerate docs/Library.svg, docs/EcoPlan.geojson and docs/EcoComparison.csv as part of python build.py. Then run node tests/library.cjs and node scripts/library-preview.cjs with the existing Canvas dependency.
