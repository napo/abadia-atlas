# Wall reconstruction

Open docs/index.html in Modello globale. Select Finestre, Porticato or Porta near the end of the view menu. Keep Muri enabled and toggle Pareti con aperture ipotizzate to compare against Inverse. Rotate or zoom to inspect the reveals. Disable diagnostic marks before exporting OBJ. The preview uses a wider camera than the initial detail views.

## Reproduction

Follow INSTRUCTION.md. The build calls tools/walls.py after the joint fit and embeds its results in the offline viewer. Run python3 tests/walls.py and node tests/spatial.cjs after building. The latter also writes work/Walls.png. No new dependencies are needed.

## Reading the evidence

All dimensions use the grid described in SPATIAL.md. Z is relative to each floor. Axis 0 runs along X and axis 1 along Y. Depth extends along the other axis. Screen-derived masks describe isolated graphic blocks before clipping. They cannot establish depth or visibility in the assembled scene.

* WallRuns.csv contains 917 exposed runs split by screen, ground level and obstacle thickness. Outward gives the normal sign. Thickness counts contiguous obstacle cells and may include solid masses or furniture. Opposite faces can describe the same wall.
* WallNodes.csv contains 561 convex and 113 concave boundary vertices plus 17 three-way and 2 four-way candidate junctions. The latter are cell centers on a Zhang-Suen thinned copy of the obstacle mask. Thick regions may produce ambiguous branches.
* Openings.csv gives the lower grid corner, span, depth, ground, top and mask coverage of each proposal. Coverage measures the fraction of facade samples in the corresponding screen mask. It is not a probability.

## Heights and apertures

For each run, the fixed CPC camera projects vertical strips at half-cell intervals. Seven heights from 3 to 6.6 in steps of 0.6 compete against the union of wall masks in the adjacent screen. The original top is an upper bound. Runs at least three cells long with best IoU of 0.08 or more contribute a vote. Forty runs qualify. Median votes, ground clearance, a minimum target top of 4.8 and common window tops change 318 of 3,052 obstacle cells. The other cells retain the earlier estimates.

Door and arch hypotheses require level ground between solid jambs, clear ground on both sides and mask coverage of at least 0.12. They span existing gaps. Windows require continuous masonry one to three cells thick, exposed faces and coverage of at least 0.24. A greedy pass prioritizes coverage and checks stair reservations, known overhead floor clearance and selected Inverse object footprints. A single block can support several proposals. The earlier window marker for screen 44 is suppressed in detailed mode, leaving 60 separate optimized groups. Screen 21 retains a surface marker.

The viewer lowers window cells to sill level and builds jambs, mullions and vaulted heads with visible undersides. Doors use straight lintels. Arch shape, trim and sill dimensions are modelling choices. The resulting 20 doors, 19 arches and 6 windows are hypotheses. No opening changes game navigation. The surface model can have internal faces and is unsuitable for watertight fabrication without further processing.
