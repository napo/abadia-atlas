# Exterior study

Open docs/index.html locally. In Modello 3D select **Esterno · abbazia completa**. Both Esplora and Laboratorio use the same scene. Drag to orbit and use the six camera presets to reset framing. The plan overlay draws the screen grids above the architecture. Disable it before exporting a clean model. Laboratorio exposes GLB and OBJ downloads.

## Evidence and limits

The layout uses the 16-unit screen grid as a reference. The stacked upper floors inform the tall western range. The manually authored rectangles, heights, chapel, bell tower, portal, fenestration, gardens and roof forms in src/exterior.js are architectural hypotheses. They are not measurements. The belfry (with bell openings and spire, south-east of the hypothetical nave) and the rose window on the nave's south gable belong to the same layer: neither the game data nor Eco's description, as reported in this project (ECO.md covers the Edificio's four towers), mentions a bell tower or a rose window. They are the historically plausible reading of a north-Italian Benedictine abbey church of 1327, not evidence; the church interior itself is an interpretive extension of the possible chapel zone (INSTRUCTION.md, "Abbey church"). The exterior consists of intersecting architectural masses. Removing roofs exposes their tops. It does not reveal the room model. Ingresso, Tre piani and Esploso switch to the detailed interior dataset. The decorative exterior openings do not represent the seven interactive doors.

## Reproduction

Follow INSTRUCTION.md to build the viewer and install the Node canvas dependency. Run from the repository root with Blender 4.3 available.

```sh
mkdir -p work
node tests/exterior.cjs
blender -b --python-exit-code 1 --python scripts/exterior.py
```

The test writes six Canvas previews and Exterior.glb in work. Blender imports that file, packs textures and writes Exterior.blend, Exterior.png and Gate.png there. The packaged copies are in models. Blender lighting and contact shadows differ from the offline Canvas renderer. Check hashes for docs separately with sha256sum -c checksums.txt.
