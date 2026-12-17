"""Reproducible, self-contained source offer without original game media."""
from pathlib import Path
from zipfile import ZipFile,ZipInfo,ZIP_DEFLATED
from io import BytesIO
def archive():
    output=BytesIO()
    paths=[Path(n) for n in ('LICENSE','RIGHTS.md','INSTRUCTION.md','requirements.txt','build.py','SHA256SUMS','.gitignore')]
    for d in ('tools','src','scripts','tests','vendor'):
        paths.extend(p for p in Path(d).iterdir() if p.is_file() and p.suffix in {'.py','.js','.cjs','.css','.txt','.html','.svg','.csv','.sha256'} and p.name!='three.module.min.js')  # Three.js ships plain in the page; its MIT notice stays in vendor/
    with ZipFile(output,'w') as z:
        for p in sorted(paths):
            z.writestr(ZipInfo(p.as_posix()),p.read_bytes(),compress_type=ZIP_DEFLATED)
    return output.getvalue()
