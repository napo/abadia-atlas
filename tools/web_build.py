"""Derive the lightweight web variant from the generated single-file app.

The Python pipeline assembles one authoritative single-file page
(``docs/offline.html``, works from ``file://``).  This module derives the
GitHub Pages variant (``docs/index.html``) from that exact page, so both
variants always carry identical code and data:

- CSS, the application code and the spatial data become separate,
  content-hashed, cacheable assets under ``docs/assets/``;
- heavy parts load on demand: Three.js, the entrance study geometry, the
  map/rooms iframe pages, the illustrated visitor sprites, the English
  dictionary and the library/labyrinth section;
- the AGPL source offer links the repository archive (the offline
  variant keeps the embedded source ZIP).

Everything is deterministic: asset names carry a content hash and stale
hashed assets are removed, so re-running the build is idempotent.
"""
from pathlib import Path
import hashlib
import json
import re

ASSETS = Path('docs/assets')
DECODER = json.JSONDecoder()


def _hash(text):
    return hashlib.sha256(text.encode()).hexdigest()[:10]


def _asset(name, text, written):
    """Write a content-hashed asset and return its page-relative URL."""
    suffix = '.css' if name.endswith('.css') else '.js'
    stem = name[:-len(suffix)]
    filename = '%s.%s%s' % (stem, _hash(text), suffix)
    ASSETS.mkdir(parents=True, exist_ok=True)
    (ASSETS / filename).write_text(text)
    written.add(filename)
    return 'assets/' + filename


def _extract_json(script, anchor):
    """Return (start, end, raw_json) for the JSON value after ``anchor``."""
    i = script.index(anchor) + len(anchor)
    _, end = DECODER.raw_decode(script, i)
    return i, end, script[i:end]


def _replace_span(script, span, replacement):
    start, end = span
    return script[:start] + replacement + script[end:]


def derive(html):
    """Build the web variant from the single-file page text. Returns stats."""
    if 'property="og:image"' not in html:
        raise SystemExit('Single-file page has no og:image meta; refusing web build')
    written = set()

    # --- CSS as a cacheable asset -------------------------------------------
    style = re.search(r'<style>(.*?)</style>', html, re.S)
    if not style:
        raise SystemExit('Missing <style> block')
    css_url = _asset('atlas.css', style.group(1), written)
    html = html[:style.start()] + '<link rel="stylesheet" href="%s">' % css_url + html[style.end():]

    # --- Three.js as a lazy module asset ------------------------------------
    three = re.search(r'<script type="text/plain" id="threeCode">(.*?)</script>', html, re.S)
    if not three:
        raise SystemExit('Missing embedded Three.js block')
    three_url = _asset('three.js', three.group(1).replace('<\\/script', '</script'), written)
    html = (html[:three.start()]
            + '<script type="text/plain" id="threeCode" data-src="%s"></script>' % three_url
            + html[three.end():])

    # --- AGPL source offer as a plain file ----------------------------------
    sources = re.search(r'href="data:application/zip;base64,([^"]+)"', html)
    if not sources:
        raise SystemExit('Missing embedded source offer')
    html = (html[:sources.start()]
            + 'href="https://github.com/napo/abadia-atlas/archive/refs/heads/main.zip"'
            + html[sources.end():])

    # --- favicon as a plain file (already generated next to the page) -------
    html = re.sub(r'href="data:image/svg\+xml;base64,[^"]+"', 'href="favicon.svg"', html, count=1)

    # Inline handlers for the lazy library section go through the loader.
    html = html.replace('onclick="cmpOpen(', 'onclick="atlasOpenCompare(')
    html = html.replace('onclick="mazeOpen()"', 'onclick="atlasOpenMaze()"')

    # --- main script ---------------------------------------------------------
    main = re.search(r'<script>\nconst \$=.*</script></html>$', html, re.S)
    if not main:
        raise SystemExit('Missing main application script')
    script = main.group(0)[len('<script>\n'):-len('</script></html>')]

    # Spatial data -> one cacheable data asset, loaded before the code.
    data = {}
    for key, anchor in (('instances', 'data='), ('maps', ',[rooms,maps]='),
                        ('labels', 'const labels='), ('fits', 'const fits='),
                        ('geometry', 'const geometry='), ('spatial', 'const spatial=')):
        start, end, raw = _extract_json(script, anchor)
        data[key] = raw
        script = _replace_span(script, (start, end), 'window.ATLAS_DATA.%s' % key)
    data_text = 'window.ATLAS_DATA={%s};\n' % ','.join(
        '%s:%s' % (key, data[key]) for key in ('instances', 'maps', 'labels', 'fits', 'geometry', 'spatial'))
    data_url = _asset('atlas-data.js', data_text, written)

    chunks = {}

    # Entrance study geometry (only the Ingresso view needs it).
    start, end, raw = _extract_json(script, 'entrance=')
    chunks['entrance'] = _asset('atlas-entrance.js', 'window.ATLAS_ENTRANCE=%s;\n' % raw, written)
    script = _replace_span(script, (start, end), 'window.ATLAS_ENTRANCE||[]')
    if 'tris=entrance;' not in script:
        raise SystemExit('Entrance view anchor not found')
    script = script.replace('tris=entrance;', 'tris=window.ATLAS_ENTRANCE||entrance;', 1)
    if 'function mode(m){' not in script:
        raise SystemExit('mode() anchor not found')
    script = script.replace(
        'function mode(m){',
        "function mode(m){if(m===3&&window.atlasLoadChunk&&!window.ATLAS_ENTRANCE)"
        "{atlasLoadChunk('entrance').then(()=>mode(3));return}", 1)

    # Map / rooms iframe pages (only modes 0 and 5 need them).
    marker = "$('iframe').srcdoc=m===5?"
    i = script.index(marker) + len(marker)
    _, end1 = DECODER.raw_decode(script, i)
    spaces = script[i:end1]
    _, end2 = DECODER.raw_decode(script, end1 + 1)
    overview = script[end1 + 1:end2]
    chunks['pages'] = _asset(
        'atlas-pages.js',
        'window.ATLAS_PAGES={spaces:%s,overview:%s};\n' % (spaces, overview), written)
    script = script[:i - len(marker)] + 'atlasShowPage(m)' + script[end2:]

    # Whole embedded modules that can load on demand, removed verbatim.
    for chunk, module in (('i18n-en', 'src/i18n-en.js'), ('sprites', 'src/visitor-sprites.js')):
        text = Path(module).read_text()
        if script.count(text) != 1:
            raise SystemExit('Cannot extract lazy module: ' + module)
        chunks[chunk] = _asset('atlas-%s.js' % chunk, text, written)
        script = script.replace(text, '/* lazy chunk: %s */' % chunk, 1)

    # Library / labyrinth section: maze + library, up to the
    # viewer code that follows it.
    maze = Path('src/maze.js').read_text().split('@@MAZEDATA@@')[0]
    start = script.index(maze)
    end = script.index('\nlet coarse=', start)
    chunks['library'] = _asset('atlas-library.js', script[start:end] + '\n', written)
    script = script[:start] + '/* lazy chunk: library */' + script[end:]

    core_url = _asset('atlas-core.js', script, written)


    loader = """<script>
window.ATLAS_CHUNKS=%s;
const atlasChunkPromises={};
window.atlasLoadChunk=function(name){
 if(!atlasChunkPromises[name])atlasChunkPromises[name]=new Promise((resolve,reject)=>{
  const s=document.createElement('script');s.src=window.ATLAS_CHUNKS[name];
  s.onload=resolve;s.onerror=reject;document.head.append(s)});
 return atlasChunkPromises[name]};
window.atlasShowPage=function(m){
 const show=()=>{const f=document.querySelector('iframe');
  if(f&&window.ATLAS_PAGES)f.srcdoc=m===5?window.ATLAS_PAGES.spaces:window.ATLAS_PAGES.overview};
 if(window.ATLAS_PAGES)show();else atlasLoadChunk('pages').then(show)};
window.atlasOpenCompare=function(n){atlasLoadChunk('library').then(()=>cmpOpen(n))};
window.atlasOpenMaze=function(){atlasLoadChunk('library').then(()=>mazeOpen())};
window.ecoRoof=function(v){atlasLoadChunk('library').then(()=>ecoRoof(v))};
</script>
""" % json.dumps(chunks, sort_keys=True)

    html = (html[:main.start()] + loader
            + '<script src="%s"></script>\n' % data_url
            + '<script src="%s"></script></html>' % core_url)

    # Remove stale hashed assets from previous builds (keep characters/).
    for old in ASSETS.iterdir():
        if old.is_file() and re.fullmatch(r'(atlas(-[a-z-]+)?|three)\.[0-9a-f]{10}\.(js|css)', old.name) \
                and old.name not in written:
            old.unlink()

    Path('docs/index.html').write_text(html)
    return {'index': len(html), 'css': css_url, 'data': data_url, 'core': core_url,
            'three': three_url, 'chunks': chunks}


def build_web(single='docs/offline.html'):
    stats = derive(Path(single).read_text())
    print('Web variant: docs/index.html (%d bytes) + hashed assets in docs/assets/' % stats['index'])
    return stats
