"""Optional download of the two pinned Java sources. Supply the disk separately."""
import urllib.request,hashlib
from pathlib import Path
root=Path(__file__).resolve().parents[1]
(root/'input').mkdir(exist_ok=True)
for line in (root/'SHA256SUMS').read_text().splitlines():
    sha,name=line.split()
    if not name.endswith('.java'):continue
    dest=root/name
    url='https://raw.githubusercontent.com/ibaca/la-abadia-del-crimen/0ff782451ff2ee513b7195d647ab95d69868ec66/src/main/java/com/lavacablasa/ladc/abadia/'+dest.name
    with urllib.request.urlopen(url,timeout=30) as f:data=f.read()
    if hashlib.sha256(data).hexdigest()!=sha:raise ValueError(name)
    dest.write_bytes(data)
    print(dest)
