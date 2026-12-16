# Atmosphere

Open **Visita in prima persona**, choose **Chiesa · navata centrale**, pick **Mattino**, **Vespro** or
**Notte** and open the **Atmosfera** menu in the visit bar. Everything here is an interpretive visual
layer drawn by both renderers (Canvas and Three.js). It never changes the geometry, the routing graph
or the evidence layers.

## Controls

Atmosfera volumetrica (master switch) · Raggi di luce dalle finestre · Polvere sospesa · Fiamme vive ·
Animazione · Foschia (0–100, default 45). All defaults are on.

## What it does

| Element | Method (src/atmosphere.js) |
| --- | --- |
| Light shafts | Each window opening of the reconstruction is a source: the six portal windows plus the church's aisle lancets and end glazing. For the time of day the sun (or moon) travel direction is taken from `timesOfDay`; a window lights only when it faces the light. The beam is the prism from the opening to the floor, capped at 18 units. Both renderers draw it additively with the scene's own depth test, so walls and columns occlude it. |
| Dust | Deterministic motes inside every nearby beam: they drift along the beam, wobble sideways and twinkle. A seed derived from the beam gives identical motes on every run. |
| Flames | Each candle gets a flickering glow (three incommensurate sines, bounded 0.8–1.16). The same flicker modulates the baked warm light on walls in both renderers, so the surroundings breathe with the flames. |
| Haze | Distance-dependent air light blended toward a per-hour air colour; Canvas post-pass over the depth buffer, `FogExp2` in Three.js. Outdoors it adds to the landscape fog. |
| Night | The moon uses the same machinery at 22 % strength with a blue tint, so night shafts are faint. |

## Performance and animation

Animation is throttled (about 8 fps, slower when a frame is expensive), pauses while the tab is hidden,
and switches itself off if a frame costs more than 0.9 s. With **Animazione** off the layer is static and
nothing repaints while you stand still. Measured Canvas cost on the church view at Vespro:

| Browser | No atmosphere | Haze | Shafts + dust + flames + haze |
| --- | --- | --- | --- |
| Firefox 162 | 429 ms | 427 ms | 437 ms |
| Chromium (software GL) | 458 ms | 473 ms | 580 ms |

WebGL (software GL, functional check only): 100 draw calls without, 109 with the atmosphere
(6 beams plus dust points and glow sprites). A real GPU was not tested.

## Limits

Beams are not clipped by interior walls other than through the depth test; a beam that would be
blocked by a thin interior partition is still drawn in front of it. The only sources are
the existing window openings, so rooms without windows have no shafts; the sun direction comes from the
three fixed times of day. Dust is confined to beams. No shafts in the exterior views and no god rays
through trees. The orbit (non-first-person) model view has no atmosphere layer.

## Tests

```sh
node tests/atmosphere.cjs                                    # flicker, sources, beam geometry, dust
NODE_PATH=~/node_modules node tests/atmosphere-browser.cjs   # Chromium, Canvas + WebGL
python3 tests/atmosphere-firefox.py                          # system Firefox, Canvas
```

The weathering tests `visit.cjs` and `aging.cjs` compare pixels between paints and therefore run with
`atmosphere.enabled=false`; the atmosphere has its own tests above.
