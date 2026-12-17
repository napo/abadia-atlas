// The web variant is derived from the single-file page by tools/web_build.py:
// a light shell plus hashed, cacheable assets and on-demand chunks, while
// docs/offline.html keeps everything embedded for file:// use.
const fs = require('fs');
const assert = require('assert');

const index = fs.readFileSync('docs/index.html', 'utf8');
const offline = fs.readFileSync('docs/offline.html', 'utf8');

assert(index.length < 250000, 'web shell stays light: ' + index.length);
assert(offline.length > 5000000, 'offline page stays self-contained');
for (const page of [index, offline]) {
  assert(page.includes('property="og:image"'), 'og:image meta present');
  assert(page.includes('https://napo.github.io/abadia-atlas/social-preview.png'));
}
assert(offline.includes('data:application/zip;base64,'), 'offline source offer embedded');
assert(!index.includes('data:application/zip;base64,'), 'web source offer is a link');

// Every referenced hashed asset exists; lazy chunks are not loaded up front.
const refs = [...index.matchAll(/(?:src|href)="(assets\/[^"]+)"/g)].map(m => m[1]);
assert(refs.length >= 3, 'css, data and core assets referenced');
for (const ref of refs) assert(fs.existsSync('docs/' + ref), 'missing asset ' + ref);
const chunks = JSON.parse(index.match(/window\.ATLAS_CHUNKS=(\{[^}]+\})/)[1]);
for (const name of ['entrance', 'pages', 'library', 'sprites', 'i18n-en']) {
  assert(chunks[name], 'lazy chunk declared: ' + name);
  assert(fs.existsSync('docs/' + chunks[name]), 'lazy chunk exists: ' + name);
  assert(!refs.includes(chunks[name]), 'lazy chunk not loaded up front: ' + name);
}
// Start-up opens the guided stage synchronously, before the first paint:
// the default section view must never flash before the Fuori stage.
const coreRef = refs.find(ref => ref.includes('atlas-core'));
const core = fs.readFileSync('docs/' + coreRef, 'utf8');
for (const code of [core, offline]) {
  assert(code.includes('if(!journeyStart())mode(4)'), 'synchronous journey start');
  assert(!code.includes('setTimeout(journeyStart'), 'no delayed journey start');
}
const three = index.match(/id="threeCode" data-src="([^"]+)"/);
assert(three && fs.existsSync('docs/' + three[1]), 'Three.js lazy asset exists');
console.log('web-build ok', index.length, 'byte shell,', refs.length, 'initial assets,',
            Object.keys(chunks).length, 'lazy chunks');
