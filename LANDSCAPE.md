# Natural environment (landscape)

Open docs/index.html, choose **Modello 3D → Abbazia · paesaggio naturale** or open the collapsible
**Paesaggio** panel and press **Abbazia sulla montagna**. Everything here is a **hypothetical**
reconstruction; no geographic coordinates are used or implied. Coordinates are local Atlas XY, Z up,
in model units (not surveyed metres, not WGS84).

## Controls

Ambiente naturale (master switch, off returns to the analytical model) · Terreno · Vegetazione · Rocce ·
Sentiero di accesso · Mura perimetrali (hypothetical, off by default) · Neve e brina discontinue ·
Nebbia nelle valli · Montagne lontane · Ora (mattino, vespro, notte, alba) · Densità della vegetazione ·
Qualità (Leggera, Bilanciata, Alta) · Seme di generazione · Rigenera paesaggio · eight camera presets ·
Esplora il sentiero (first person outdoors) · GLB and GeoJSON export.

## Method

| Stage | Implementation (src/terrain.js) |
| --- | --- |
| Footprint | Union of measured screen cells and inferred facade envelope, raster distance field (2 units). Ground is capped just below the floor under every building cell. |
| Relief | Domain-warped fBm + ridged noise + broad valley. The abbey shoulder blends over a noise-warped distance (organic spurs and hollows, no squared platform edge) and stays high against the walls before falling, with a rocky scree apron, dark rubble foundation skirts and a baked contact shadow down-sun of the mass (Canvas has no shadow map; without it the building hovers on a pale patch), and trees approaching along irregular stands. Relief rises again with distance into a real massif (strongest north and on the flanks, road valley open to the south), so the terrain itself climbs into the surrounding mountains; the mesh edge dissolves into valley fog over a misty ground band in the backdrop, never against bare sky. |
| Road | Catmull–Rom path from the gate (tangent along the gate axis), flat 24-unit threshold then ≤ 10.5 % grade, width 2.1–2.4. |
| Cut and fill | Ground departs from road level no faster than slope 0.85 (saturating blend), so there is no step beside the track. Neighbouring switchback legs share influence with compact support (22 units). |
| Materials | Rock, soil, mud, moss, leaf litter, track and frost blended continuously from slope, moisture, elevation, aspect and road distance (world-space noise, no tiles). |
| Vegetation | Rejection sampling with minimum spacing, coherent stands (noise), excluded near buildings, road, steep ground. Species: abete, peccio, faggio, castagno, spoglio (bare). Nearby trees get branching structure. |
| Mesh | Warped jittered grid, cells subdivided by distance to road and abbey (up to 8×8). Shared edges follow the coarser neighbour: no cracks. Vertices carry analytic normals for smooth shading. |
| Distant mountains | Five layers of ridge silhouettes (ridged noise, sharp peaks and saddles), nearer layers darker and greener, farther ones paler with mist between planes, snow on the highest crests (more with "Neve e brina"). Since the terrain itself now rises into a massif, the painted backdrop only carries the far horizon: lower, paler and mistier, meeting the real slopes. **Orbit views** (orthographic in both engines) paint them as a 2D backdrop scrolled by the viewing azimuth (`landscapeBackdrop`), drawn under the Canvas scene and under the transparent Three.js frame. **First person** (perspective) keeps five near-vertical curtains of 200 columns x 4 rows (`'Distant mountains'` triangles). |
| Atmosphere | Distance fog and desaturation toward a per-hour air colour; edge dissolve; sky gradient with low sun halo, deterministic cloud bands and mist strata between the ridge layers (Canvas backdrop) or fog/background (Three.js). |
| Cinematic grade | Painterly realism inside the evidence rules: warm directional key light with a soft wrap terminator and cool hemisphere fill per hour (Canvas), ACES filmic tone mapping and per-hour sun/sky rig in every Three.js profile, procedural lived-in surfaces by mesh label (`landscapeKind`: roof tile, limestone, masonry, ground, foliage) blended into the baked hour/fog colour, wheel ruts on the track, stone chimneys on the larger hypothetical ranges, and a final Canvas grade (S-curve, split tone, vignette). No external assets; everything is generated from the existing sources. |

Queries (also on `AtlasTerrain.create(...)`): `terrainHeight`, `terrainNormal`, `terrainSlope`,
`terrainMaterial` (colour + rock/soil/moisture/mud/moss/leaves/snow/path weights), `distanceFromAbbey`,
`isWalkableTerrain`, `roadAt`.

## Parameters

`seed` (uint32, default 1327) · `quality` 0/1/2 (tree budget 320/1050/2100, base grid 44/64/84, max
subdivision 1/2/3) · `density` 0–1 (default 0.65) · `snow` boolean · optional layers as listed above.
The same parameters always give the same terrain, road and vegetation (tested). Snow only changes
material weights (frost on exposed, moist, flat ground), never geometry.

## Navigation

Outdoor movement is a separate layer (`landscape.outdoor`) beginning at the gate. It samples
`isWalkableTerrain` (slope < 0.48 rad, building footprints blocked, trees blocked, gate corridor open)
and refuses height jumps above 0.35 per step. Walking back to the gate calls `tourJump('start')` and
enters the unchanged interior graph. The routing graph is never edited.

## Export (Terreno / Vegetazione / Paesaggio / Abbazia e paesaggio GLB, GeoJSON)

GLB files are generated in the browser from the same mesh. **Dati locali GeoJSON** holds footprints,
the road polyline, vegetation points and a 20-unit grid of terrain samples (height, slope, walkability,
material). Its `atlas` header states the local CRS, seed, quality and algorithm version.
Large outputs are not committed; regenerate them from the seed.

## Tests

```sh
node tests/landscape.cjs                                   # determinism, footprint, road, entrance, LOD, snow
NODE_PATH=~/node_modules node tests/landscape-browser.cjs  # Chromium end to end + mesh integrity
python3 tests/landscape-firefox.py                         # system Firefox end to end
```

## Limits

Hypothetical relief and road; not a survey. Trees are low-poly stand-ins in the Canvas renderer; the
far terrain keeps visible facets; the orbit-view backdrop is a painted impostor (no parallax with height) and in the Three.js orbit view
its near side is not culled. Snow on roofs and walls is not yet implemented. The atmospheric milestone
(volumetric light shafts, animated dust and flames) is not part of this repository.

## Measurements

Measured on the development laptop (headless, software GL in Chromium: SwiftShader), docs/index.html
loaded from disk, quiet machine. Reproduce with the two browser tests; raw JSON is written to
work/landscape. Frame times are single full Canvas redraws of the orbit view (drawn only on change).

| Profile | Triangles (total / landscape) | Trees | Field ms | Mesh ms (Chromium / Firefox 162) | Geometry |
| --- | --- | --- | --- | --- | --- |
| Leggera | 57,483 / 22,756 | 208 | 34 | 357 / 366 | 2.1 MB |
| Bilanciata (default) | 105,757 / 71,030 | 683 | 35 | 1003 / 964 | 3.8 MB |
| Alta | 172,611 / 137,884 | 1365 | 112 | 2028 / 1724 | 6.2 MB |

- Page load to interactive app: 1.38 s (Chromium), 1.11 s (Firefox 162).
- Canvas orbit redraw, Bilanciata: ~135 ms (Chromium), ~93 ms (Firefox).
- Three.js (SwiftShader, so not representative of a GPU): 166 draw calls, 105,755 triangles; the built-in
  benchmark measured ~99 ms per frame and recommends Canvas here. Real GPUs were not tested.
- Heap measurements are not reliable in these browsers (Chromium reports a coarse 131 MB figure); geometry
  bytes above are the mesh payload only. First-person frame times were not benchmarked separately.
- Regression suite: all Node tests pass except `dual.cjs` and `route-map.cjs`, which need Playwright browser
  builds that are not installed (they fail identically without these changes).

## Roof snow and lit windows
- **Roof snow** (`landscapeRoofSnow` in landscape.js): triangles labelled as roofs are blended towards cold white by
  how flat they are (steep pitches shed snow) and a deterministic per-triangle hash, only when "Neve e brina" is on.
- **Lit windows** (`landscapeWindowGlow`): the facade window recesses are drawn with colour `34 2e xx` (the last byte,
  `20..3f`, identifies the window; visually the same dark recess). At vespers 78 %, at night 38 % and at dawn 55 % of the
  windows glow warm, chosen deterministically per window, and are not darkened by the night tint. Controlled by
  the "Finestre illuminate" switch; nothing is lit in the morning.
