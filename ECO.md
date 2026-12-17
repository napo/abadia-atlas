# The Edificio study

In Modello 3D select Esterno, then Inquadra l’Edificio. Compare the three options at fixed camera position. Eco · tetti ripidi is the initial exterior setting. Disable Tetti to inspect the octagonal court. For plan comparison enable the grid and then choose Dall’alto.

## Evidence

- Atlas data in docs/Schermate.csv places 16 library screens on a 5 by 5 grid with a gap in its centre. Screens are view units, not rooms.
- Umberto Eco, Il nome della rosa, Primo giorno, Prima, opening description of the Edificio. The octagonal main mass, four seven-sided towers with five projecting faces each and three window tiers inform both variants.
- The model centres this mass at (56,72) in Atlas coordinates. The court, corner geometry, window spacing, heights, roof pitches and materials are schematic interpretations. The ring has eight roof sectors. The towers have seven facets each. This is a parametric study, without a drainage solver or exact reconciliation of solid intersections. The adjacent ranges remain from Exterior. The grid overlay is a visual comparison, not a validation of interior alignment.

## Three abbeys as visual reference (levels 3–4)

A secondary source (Luoghi nei libri, "Tre abbazie e un romanzo: Il nome della rosa",
2015, https://luoghineilibri.wordpress.com/2015/01/12/tre-abbazie-e-un-romanzo-il-nome-della-rosa/)
associates Eco's abbey with three real places. This is **not verified against Eco's
primary sources** and is used here only as historical/visual inspiration for procedural
geometry, materials, light and atmosphere — never as evidence, and with no copied
photographs or assets:

- **Sacra di San Michele** (Monte Pirchiriano): the inaccessible position, the steep
  mule track and the tremendous mass of the Edificio. It informs the landscape reading:
  abbey anchored to its shoulder, switchback track with dry-stone retaining work and
  parapets, mist pooled below the walls (LANDSCAPE.md).
- **San Colombano, Bobbio**: the luminous scriptorium, colourless glazing and *claritas*.
  It informs the interior light: the scriptorium floor reads brighter and neutral,
  with candle warmth suppressed (src/lighting.js).
- **St Gallen**: the great library. It informs the opposite pole: the library floor
  reads darker and warmer, guarded and labyrinthine, against the scriptorium's clarity.

## Reproduce

Follow INSTRUCTION.md and EXTERIOR.md to build the standalone viewer and install the Node canvas dependency. Run from the repository root.

    node tests/eco.cjs
    blender -b --python-exit-code 1 --python scripts/eco.py

Eco1 denotes low roofs and Eco2 steep roofs. Both GLBs contain the whole complex. The Blender cameras focus on the Edificio. Original Exterior model files retain the first scheme. Generated outputs are in work and packaged copies in models.
