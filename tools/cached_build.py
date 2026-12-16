"""Refresh exact embedded source modules without reinterpreting protected inputs.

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
    p = Path('docs/index.html')
    html = p.read_text()
    pattern = r'(download="AbadiaAtlas-source.zip" href="data:application/zip;base64,)([^"]+)'
    match = re.search(pattern, html)
    if not match:
        raise SystemExit('Missing matching embedded source offer')
    previous = ZipFile(BytesIO(base64.b64decode(match[2])))
    names = set(previous.namelist())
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
    for name, anchor in (('src/landscape.html', 'src/unified.html'),
                         ('src/welcome.html', 'src/landscape.html'),
                         ('src/atmosphere.js', 'src/lighting.js'),
                         ('src/i18n-en.js', 'src/engine.js'),
                         ('src/i18n.js', 'src/i18n-en.js'),
                         ('src/welcome.js', 'src/i18n.js'),
                         ('src/registry.js', 'src/welcome.js'),
                         ('src/journey.js', 'src/registry.js'),
                         ('src/terrain.js', 'src/visit.js'),
                         ('src/landscape.js', 'src/terrain.js')):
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
                 'src/atmosphere.js', 'src/i18n.js', 'src/i18n-en.js', 'src/terrain.js', 'src/landscape.js', 'src/landscape.html', 'src/welcome.js', 'src/welcome.html', 'src/journey.js', 'src/registry.js', 'src/unified.html'):
        if Path(name).read_text() not in html:
            raise SystemExit('Embedded copy of %s is stale; refusing to write' % name)
    from tools.source_bundle import archive
    html = re.sub(pattern, lambda m: m[1] + base64.b64encode(archive()).decode(), html)
    p.write_text(html)
    print('Refreshed docs/index.html using distributed spatial data (no CPC extraction).')
