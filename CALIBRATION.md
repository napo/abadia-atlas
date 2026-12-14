# Camera calibration

In **Schermata 3D**, select **Telecamera → CPC**. Compare **Precedente** without changing the model or the placement method. The selector changes the projection of the current mesh. The overlay scores compare two independent searches. These are different experiments. Use **Griglia** for a 16 × 20 tile overlay. The frame uses 256 × 160 logical pixels, before any browser scaling. Drag to pan, scroll to zoom, reset to centre. Switch back to **Libera** to orbit.

## Coordinate convention

The source is the [pinned Java port](https://github.com/ibaca/la-abadia-del-crimen/tree/0ff782451ff2ee513b7195d647ab95d69868ec66/src/main/java/com/lavacablasa/ladc/abadia). The test runs the orientation assignment, actualizaCoordCamara, transCoordLocalesACoordCamara and obtenerAlturaBasePlanta from MotorGrafico.java. It captures the coordinates passed to notificaVisibleEnPantalla before object-specific offsets.

Subtract the screen origin in world units to get x,y. Let h be the entity height minus the floor base. The viewer stores vertical distances as 0.6 h. For screen indices sx, sy the camera is 2 (sx mod 2) + ((sx mod 2) XOR (sy mod 2)).

| Camera | P | Q |
|---|---:|---:|
| 0 | x | y |
| 1 | 16 − y | x |
| 2 | 16 − x | 16 − y |
| 3 | y | 16 − x |

The engine adds 12 to each local coordinate before rotation about (20,20). Removing that offset gives the table above. Sprite.java specifies groups of four pixels horizontally. MezcladorSprites.java removes eight such groups horizontally and 40 pixels vertically. The resulting anchor in the viewport is

    u = 128 + 8 (P − Q)
    v = 36 + 4 (P + Q − h)

For known h, invert with D = (u − 128)/8 and S = (v − 36)/4 + h. Set P = (S+D)/2 and Q = (S−D)/2 then undo the rotation. Without a height, one pixel identifies a line of possible points.

GeneradorPantallas.java draws tiles starting at indices (8,8). Continuous tile coordinates are (8 + u/16, 8 + v/8). Compared with the previous projection, the shift is (+8,+4) logical pixels. This is a 2:1 dimetric projection. The Java visibility checks are separate from the viewport crop.

## Reproduction

Run the main build as documented in INSTRUCTION.md. With the verified MotorGrafico.java input, run:

    python3 tests/camera.py
    node tests/views.cjs
    node tests/reprojection.cjs

The first test needs a JDK and Node.js. The other tests also need the Canvas test dependency. The Java comparison covers four representative screen parities, x and y from −12 to 27 and local heights 0 through 12 on each of three floor bases, subject to floor membership and the Java visibility checks. Repeated local positions on different floors count separately. All 131,528 returned anchors agree exactly after the viewport conversion and invert to the input point. Of these, 89,526 lie inside the viewport. This checks the formula against the Java port, not against an original CPC emulator.

## What changed

The same 97 hypotheses and search settings give mean best IoU 0.28397 before and 0.30117 after, including zero scores. Of the 97, 33 improve, 32 decline and 32 tie. Candidates rise from 3 to 8. Screen 35, order 26 falls from 0.80 to 0.60. See docs/Calibration.csv. The frozen previous run is src/previous.csv. To recompute that baseline in a separate copy, subtract 0.5 from both coordinates returned by project in src/fit.js before building.

The calibration establishes an entity anchor. An architectural tile may have a different drawing origin. Sprite offsets, static-block depth, hidden surfaces and conventional component sizes can all affect agreement. Legacy floor motif and column placement heuristics remain separate. Scores are in-sample, and positions can compensate for shifts through the search. Do not treat the eight candidates as verified object locations.
