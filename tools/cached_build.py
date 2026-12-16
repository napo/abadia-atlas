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
    for name in ('src/engine.js', 'src/visit.js', 'src/visit.html', 'src/lighting.js', 'src/exterior.js'):
        old, new = previous.read(name).decode(), Path(name).read_text()
        if old != new:
            if html.count(old) != 1:
                raise SystemExit('Cannot safely refresh module: ' + name)
            html = html.replace(old, new, 1)
    # viewer.html is a template; apply only its changed line blocks, each of which must be unique.
    if 'src/viewer.html' in names:
        old_lines = previous.read('src/viewer.html').decode().splitlines(keepends=True)
        new_lines = Path('src/viewer.html').read_text().splitlines(keepends=True)
        for tag, i1, i2, j1, j2 in reversed(difflib.SequenceMatcher(None, old_lines, new_lines, autojunk=False).get_opcodes()):
            if tag == 'equal':
                continue
            old, new = ''.join(old_lines[i1:i2]), ''.join(new_lines[j1:j2])
            if not old or html.count(old) != 1:
                raise SystemExit('Cannot safely refresh viewer block at line %d' % (i1 + 1))
            html = html.replace(old, new, 1)
    for name, anchor in (('src/landscape.html', 'src/unified.html'),
                         ('src/atmosphere.js', 'src/lighting.js'),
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
    from tools.source_bundle import archive
    html = re.sub(pattern, lambda m: m[1] + base64.b64encode(archive()).decode(), html)
    p.write_text(html)
    print('Refreshed docs/index.html using distributed spatial data (no CPC extraction).')
