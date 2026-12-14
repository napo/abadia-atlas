# Two offline renderers

Open docs/index.html in Modello 3D. Canvas is always the initial renderer. Choose **Motore · Canvas → Valuta prestazioni**. Testing is local and voluntary. After a successful trial, choose **Attiva Three.js** or stay with Canvas. To revert, use **Motore · Three.js → Usa Canvas**. The choice lasts only for this page session. Maps, the original screen and diagnostic views retain their existing renderers.

## What is measured

The test requests WebGL 2 only on demand. A detached surface draws the current mesh with directional shadows. It uses CSS pixel dimensions with a 1.5 megapixel ceiling. After one warmup, up to 20 slightly rotated frames are timed with a one-pixel synchronous readback for each frame. The loop ends after about 1.4 seconds of rendering or 20 frames. Shader compilation, first upload, pacing between frames and final 2D composition are outside the timing. The figure is a rendering cost estimate, not a live FPS or hardware identifier. There is no hardware fingerprint database or telemetry.

The recommendation uses heuristic thresholds. With at least eight samples, up to 33 ms suggests Three.js and up to 55 ms signals possible slowdown. Otherwise Canvas is recommended. A successful slow test still permits activation. Retest after changing scene or window size. A missing WebGL 2 context, an exception or a context loss keeps or restores Canvas.

## Shared scene

The GPU renderer reads the same triangles as Canvas, groups by material, reverses Y and winding, uses the same procedural texture coordinates and an orthographic camera with shared pan, orbit and zoom. Geometry is refreshed when the triangle array changes. A directional 1024 shadow map and hemisphere light approximate sunlight. Canvas retains its five styles. Three.js uses its own material shading. Shadows and tone differ from Blender. PNG export uses the composited view. The optional module is loaded from a local Blob and requires permission to execute blob modules.

## Reproduction

The MIT-licensed three 0.160.0 module and license are in vendor, from https://registry.npmjs.org/three/-/three-0.160.0.tgz (package/build/three.module.min.js and package/LICENSE). python build.py embeds the module as Base64, so the finished HTML needs no server, runtime package manager or external network.

For an optional offline browser check after installing Playwright and its browser binaries, run the following in the project directory.

    node tests/dual.cjs
    FF=1 node tests/dual.cjs

CHROME may specify a local Chromium executable. Tests use Chromium software rendering to check the WebGL path, capture screenshots, revert to Canvas and simulate a context loss. The Firefox run accepts an explicit WebGL-unavailable fallback in headless mode. The test recommendations are specific to the machine and browser used.
