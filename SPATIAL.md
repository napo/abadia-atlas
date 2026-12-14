# Spatial reconstruction

Open [Modello globale](docs/index.html). Compare the exploded and assembled floors, isolate each floor or inspect the entrance and four stair regions. Hide walls to see the paths underneath. Turn on the checks to inspect the gold stair runs, purple overlaps and red boundary jumps. Markers are diagnostic surfaces and can enter OBJ exports.

## Fixed grid and inferred surfaces

Each screen occupies 16 × 16 cells. Multiply screen grid coordinates by 16 and add the local cell coordinates. The three floor bases are 0, 11 and 22 height ticks. Each tick adds 0.6 model units to Z. The solver keeps this grid fixed. No screen translations are fitted.

Values 14 and 15 normally indicate obstacles. Screen 23 uses a manual exception that reads 15 as ground to accommodate the entrance columns. A connected obstacle region gets a conventional top five units above its highest adjacent ground, subject to overhead clearance. Wall heights and missing ground data remain uncertain. This is a surface mesh for inspection, with no guarantee of watertight solids.

## Boundary and vertical checks

* [Seams](docs/Seams.csv) covers 1,824 pairs across adjacent screen borders. There are 990 level pairs, 48 single steps, 228 wall pairs, 445 one-sided obstacles and 113 jumps larger than a step. A jump may represent an intentional ledge. The model preserves these differences.
* [Stairs](docs/Stairs.csv) identifies 13 cells across screen pairs 10→69, 12→63, 6→78 and 73→100. A lower height of 13 matches an upper height of 2. Along one cardinal direction the preceding cell must read 12 below and 1 above, and the next upper cell must read 3. This supports a continuous ascent without proving a route is traversable.
* [Coincident](docs/Coincident.csv) lists 35 additional equal-height cells without that evidence. Assembled floors suppress redundant coplanar surfaces. Single-floor views retain the individual grids.

## Component fitting

[Placements](docs/Placements.csv) tracks 128 selected groups from the calibrated catalog. The remaining drawing instructions are outside this placement pass. The solver searches around projected anchors, requires level support across the footprint, reserves landings, checks clearance against known upper ground and rejects overlapping bounding boxes greedily. Results depend on candidate order. There is no global optimality guarantee.

Manual anchors apply to column groups on screens 22 and 23. Screen 22 type 10 uses scale 0.88. Windows require continuous backing, have a half-unit sill and are scaled to at most four units tall. They mark facades without cutting openings.

The reference build places 23 column groups, 8 arcades, 9 furniture groups and 2 windows. Of the excluded groups, 74 have no feasible candidate in the search range and 12 conflict with earlier placements. These counts describe grid consistency, not measured visual accuracy. Review rejected cases by screen and order against [geometry instances](docs/GeometryInstances.csv) before changing tolerances.
