"""Refresh exact embedded source modules without reinterpreting protected inputs.

The single-file page is docs/offline.html; docs/index.html is the derived
lightweight web variant (tools/web_build.py), regenerated on every build.

This mode preserves the distributed spatial datasets. It is not a disk rebuild.
The embedded matching source offer provides the previous module text; replacements
must match exactly, otherwise the operation stops before writing anything.
"""
from pathlib import Path
from io import BytesIO
from zipfile import ZipFile
import base64
import re
import difflib


def rebuild():
    p = Path('docs/offline.html')
    if not p.exists():  # migration: the single file used to be docs/index.html
        legacy = Path('docs/index.html').read_text()
        if 'data:application/zip;base64,' not in legacy:
            raise SystemExit('Missing docs/offline.html single-file page')
        p.write_text(legacy)
    html = p.read_text()
    pattern = r'(download="AbadiaAtlas-source.zip" href="data:application/zip;base64,)([^"]+)'
    match = re.search(pattern, html)
    if not match:
        raise SystemExit('Missing matching embedded source offer')
    previous = ZipFile(BytesIO(base64.b64decode(match[2])))
    names = set(previous.namelist())
    # Three.js ships as plain text (no base64 overhead) in a text/plain script block.
    three = Path('vendor/three.module.min.js').read_text().replace('</script', '<\\/script')
    html, replaced = re.subn(r'<(?:template|script type="text/plain") id="threeCode">.*?</(?:template|script)>',
                             lambda m: '<script type="text/plain" id="threeCode">' + three + '</script>', html, count=1, flags=re.S)
    if replaced != 1:
        raise SystemExit('Missing embedded Three.js block')
    # Round long decimal artefacts in the embedded spatial data to 4 decimals (the model's
    # real precision), outside the Three.js block and the base64 source offer.
    def rounded(text):
        def fix(m):
            value = round(float(m.group(0)), 4)
            out = ('%.4f' % value).rstrip('0').rstrip('.')
            return out if out not in ('-0', '') else '0'
        return re.sub(r'-?\d+\.\d{7,}', fix, text)
    parts = re.split(r'(<script type="text/plain" id="threeCode">.*?</script>|download="AbadiaAtlas-source\.zip" href="data:application/zip;base64,[^"]+")', html, flags=re.S)
    html = ''.join(part if i % 2 else rounded(part) for i, part in enumerate(parts))
    # Only independently embedded modules can be refreshed in this mode.
    for name in ('src/engine.js', 'src/visit.js', 'src/visit.html', 'src/lighting.js', 'src/exterior.js', 'src/atlas.css', 'src/unified.html'):
        old, new = previous.read(name).decode(), Path(name).read_text()
        if old != new:
            if html.count(old) != 1:
                raise SystemExit('Cannot safely refresh module: ' + name)
            html = html.replace(old, new, 1)
    # Templates: apply only their changed line blocks, each of which must be unique in the page.
    for template in ('src/viewer.html', 'src/engine.html'):
        if template not in names:
            continue
        old_lines = previous.read(template).decode().splitlines(keepends=True)
        new_lines = Path(template).read_text().splitlines(keepends=True)
        if template == 'src/engine.html':
            # The @@THREE@@ placeholder line is already expanded above; normalise both
            # sides to the expanded block so the line diff can match the page.
            block = '<script type="text/plain" id="threeCode">' + three + '</script>\n'
            old_lines = [block if '@@THREE@@' in line else line for line in old_lines]
            new_lines = [block if '@@THREE@@' in line else line for line in new_lines]
        for tag, i1, i2, j1, j2 in reversed(difflib.SequenceMatcher(None, old_lines, new_lines, autojunk=False).get_opcodes()):
            if tag == 'equal':
                continue
            # Grow the block with neighbouring unchanged lines until it identifies one place in the page.
            lo, hi = i1, i2
            for _ in range(6):
                old = ''.join(old_lines[lo:hi])
                new = ''.join(old_lines[lo:i1]) + ''.join(new_lines[j1:j2]) + ''.join(old_lines[i2:hi])
                if old and html.count(old) == 1:
                    break
                if old and html.count(new) == 1:
                    old = None  # already applied
                    break
                lo, hi = max(0, lo - 1), min(len(old_lines), hi + 1)
            else:
                raise SystemExit('Cannot safely refresh %s block at line %d' % (template, i1 + 1))
            if old is not None:
                html = html.replace(old, new, 1)
    # Templates with build-time placeholders (@@PLAN@@, @@ROWS@@ ...): match the previous template with each
    # placeholder as a wildcard, then refill the new template with the captured values.
    for name in ('src/library.html', 'src/library.js'):
        if name not in names:
            raise SystemExit('Missing previous template: ' + name)
        old_t, new_t = previous.read(name).decode(), Path(name).read_text()
        if old_t == new_t:
            continue
        parts = re.split(r'(@@[A-Z]+@@)', old_t)
        regex = ''.join('(?P<%s>.*?)' % part.strip('@') if part.startswith('@@') else re.escape(part) for part in parts)
        found = list(re.finditer(regex, html, re.S))
        if len(found) != 1:
            raise SystemExit('Cannot safely refresh template: %s (%d matches)' % (name, len(found)))
        values = found[0].groupdict()
        text = new_t
        for key, value in values.items():
            text = text.replace('@@%s@@' % key, value)
        if '@@' in text.replace('@@SPLIT@@', ''):
            raise SystemExit('New template %s needs a placeholder the page does not provide' % name)
        html = html[:found[0].start()] + text + html[found[0].end():]
    for name, anchor in (('src/landscape.html', 'src/unified.html'),
                         ('src/welcome.html', 'src/landscape.html'),
                         ('src/atmosphere.js', 'src/lighting.js'),
                         ('src/medieval.js', 'src/atmosphere.js'),
                         ('src/i18n-en.js', 'src/engine.js'),
                         ('src/i18n.js', 'src/i18n-en.js'),
                         ('src/welcome.js', 'src/i18n.js'),
                         ('src/registry.js', 'src/welcome.js'),
                         ('src/journey.js', 'src/registry.js'),
                         ('src/terrain.js', 'src/visit.js'),
                         ('src/landscape.js', 'src/terrain.js'),
                         ('src/visitor.js', 'src/landscape.js'),
                         ('src/visitor-sprites.js', 'src/visitor.js')):
        new = Path(name).read_text()
        if name in names and previous.read(name).decode() in html:
            old = previous.read(name).decode()
            if html.count(old) != 1:
                raise SystemExit('Ambiguous embedded module: ' + name)
            html = html.replace(old, new, 1)
        else:
            text = Path(anchor).read_text()
            if html.count(text) != 1:
                raise SystemExit('Missing insertion anchor: ' + anchor)
            html = html.replace(text, text + '\n' + new, 1)
    for name in ('src/engine.js', 'src/visit.js', 'src/visit.html', 'src/lighting.js', 'src/exterior.js', 'src/atlas.css',
                 'src/atmosphere.js', 'src/medieval.js', 'src/i18n.js', 'src/i18n-en.js', 'src/terrain.js', 'src/landscape.js', 'src/visitor.js', 'src/visitor-sprites.js', 'src/landscape.html', 'src/welcome.js', 'src/welcome.html', 'src/journey.js', 'src/registry.js', 'src/unified.html'):
        if Path(name).read_text() not in html:
            raise SystemExit('Embedded copy of %s is stale; refusing to write' % name)
    from tools.source_bundle import archive
    html = re.sub(pattern, lambda m: m[1] + base64.b64encode(archive()).decode(), html)
    p.write_text(html)
    # the painted 3D visitor models are fetched by the page on a web server (see assets/characters/README.md)
    out = Path('docs/assets/characters'); out.mkdir(parents=True, exist_ok=True)
    for g in Path('assets/characters').glob('*-3d.glb'):
        (out / g.name).write_bytes(g.read_bytes())
    from tools.web_build import build_web
    build_web()
    print('Refreshed docs/offline.html and the web variant using distributed spatial data (no CPC extraction).')
