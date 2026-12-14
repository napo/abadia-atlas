# Architectural study

Open docs/index.html locally. Choose Modello globale, then Finestre, Porticato or Campata. Select Volte a botte or Volte e tetti under Coperture ipotetiche. Enable Muri. The default hides all covers. Switch to Nessuna to compare the underlying evidence. A route hides walls and therefore covers.

## Model and rendering

The Architettonico view uses deterministic repeating brickwork, limestone, paving, checkerboard, rosette, clay tile and vault textures. The floor palette corresponds to the level. It does not reconstruct individual historical floor patterns. Edit finishes and texture() in src/craft.js to vary repeat distances and pigments. At low magnification the renderer uses mean colors to limit aliasing. Screen-space depth sampling approximates contact shadows. GLB uses embedded 128 × 128 PNGs, rough dielectric materials, double-sided faces and flat normals. Lighting, diagnostic color modes and screen-space shadows are viewer settings.

The optional global column model uses 24 radial samples, a fluted shaft, mouldings and corner ornaments. It replaces the simple prototype only at display time. Pointed window heads and the arch trim are interpretations. The earlier overlap metrics apply to the calibrated prototypes before these changes.

## Hypothetical covers

tools/roofs.py searches for level strips between parallel obstacle faces 3–12 cells apart. A strip must continue for at least four cells, have at least 3.6 units of wall height, avoid mapped upper-floor cells and stair anchors, and pass a fitted-object height check. Largest nonoverlapping candidates are retained. The 19 rows in docs/Roofs.csv include 18 ground-floor spans and one library span. Axis 0 spans X and axis 1 spans Y. Spring is relative to each level. The timberless tile shell, transverse ribs, gables and barrel vaults are geometric hypotheses. No roof is inferred for the middle floor. Supports and intersections have not been structurally verified.

## Export and inspection

Esporta GLB saves the current global geometry with architectural materials, including any visible route, exploded offsets or diagnostics. Use Tre piani in quota and clear route and markers for assembly. Coordinates map (X,Y,Z) to (X,Z,-Y) for glTF. Units are game units with no surveyed physical scale. The surface model can have open boundaries, internal faces and overlapping parts. Do not assume a printable solid.

The supplied Atlas.glb is assembled with covers. Level 0, Level 1 and Level 2 are separate objects. Hide Cover 0 and Cover 2 to remove conjectural work. Entrance.glb is a cropped study. Studio.blend has a camera, sun, backdrop and packed images. Frame 1 separates levels by 48 additional units each. Frame 65 restores the model coordinates. Render with F12. See INSTRUCTION.md for reproducible commands.
