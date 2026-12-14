# The Edificio study

In Modello 3D select Esterno, then Inquadra l’Edificio. Compare the three options at fixed camera position. Eco · tetti ripidi is the initial exterior setting. Disable Tetti to inspect the octagonal court. For plan comparison enable the grid and then choose Dall’alto.

## Evidence

- Atlas data in docs/Schermate.csv places 16 library screens on a 5 by 5 grid with a gap in its centre. Screens are view units, not rooms.
- Umberto Eco, Il nome della rosa, Primo giorno, Prima, opening description of the Edificio. The octagonal main mass, four seven-sided towers with five projecting faces each and three window tiers inform both variants.
- The model centres this mass at (56,72) in Atlas coordinates. The court, corner geometry, window spacing, heights, roof pitches and materials are schematic interpretations. The ring has eight roof sectors. The towers have seven facets each. This is a parametric study, without a drainage solver or exact reconciliation of solid intersections. The adjacent ranges remain from Exterior. The grid overlay is a visual comparison, not a validation of interior alignment.

## Reproduce

Follow INSTRUCTION.md and EXTERIOR.md to build the standalone viewer and install the Node canvas dependency. Run from the repository root.

    node tests/eco.cjs
    blender -b --python-exit-code 1 --python scripts/eco.py

Eco1 denotes low roofs and Eco2 steep roofs. Both GLBs contain the whole complex. The Blender cameras focus on the Edificio. Original Exterior model files retain the first scheme. Generated outputs are in work and packaged copies in models.
