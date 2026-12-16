# Visitor characters

## Illustrated sprites (default look, "Illustrato")
The default visitor is drawn from the maintainer's character sheets, kept in `reference/` (front, side and back view of each
character). `python3 tools/make_sprites.py` cuts the figures out (background removal, soft edge, floor shadow removal), puts all
views of a character on the same scale with the feet on one line, and writes `src/visitor-sprites.js` (WebP data URIs, about 170 KB;
the page stays a single file that works from `file://`). In the visit a sprite is two textured triangles that face the camera;
the view (front / side / back) depends on where the figure walks relative to the camera, and the side view is mirrored for
rightward motion. The Canvas rasteriser and Three.js draw it through the textured-model path (alpha cut-out), so both engines work.
Seen from the high cameras the card leans back instead of collapsing to a line.

Provenance and licence of `reference/`: images created by the maintainer with Meta MuSE (AI image generation) for this project and
given to it by the maintainer. They are original to the project (they do not reproduce the 1987 game sprites nor a real actor);
they are distributed with the repository under the maintainer's authorisation. Anyone reusing them should check the terms of the tool.

## Custom 3D models

Put `william.glb` and `adso.glb` here and the visit uses them in place of the procedural figures
(only when the page is served over HTTP; from `file://` use the **Carica modello…** button in the visit bar).

Requirements
- glTF binary (`.glb`), glTF 2.0. Meshes of triangles; skins and animations are ignored (the bind pose is shown with a small stride bob).
- Any orientation convention of glTF is fine: Y up, facing +Z (Blender's default export). The loader puts the feet on the ground,
  centres the model and scales it to the character's height (William 1.9, Adso 1.64 model units).
- Up to 40 000 triangles; the software renderer is the limit. Use Blender's Decimate modifier if needed.
- Colour comes from the material base colour and vertex colours. A **base colour texture** (embedded PNG/JPEG, with `TEXCOORD_0`) is used per pixel in both
  engines: the Canvas renderer samples it with perspective-correct UVs, Three.js uses one `MeshStandardMaterial` per texture. Textures larger than
  1024 px are downscaled on load. Other maps (normal, roughness, emissive) are ignored.

Provenance and licence
- Record the author, source and licence of every model you add here (CC0 or compatible with AGPL-3.0-or-later distribution).
- Do not add models derived from the 1987 game sprites, from other fan remakes, or from the likeness of real people.

Starting point: `node tools/export_visitor.cjs` writes `models/Guglielmo.glb` and `models/Adso.glb`, the current procedural
figures at the right scale, to open in Blender.
