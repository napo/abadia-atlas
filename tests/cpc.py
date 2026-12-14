"""Frozen numerical signatures from the last accepted RouteMap build."""
from pathlib import Path
from hashlib import sha256
root=Path(__file__).resolve().parents[1]
for entry in (root/'tests/cpc.sha256').read_text().splitlines():
    digest,name=entry.split()
    assert sha256((root/'work'/name).read_bytes()).hexdigest()==digest,name
lines=(root/'work/trace').read_text().splitlines()
assert [line for line in lines if line.startswith('R ')]==[f'R {i}' for i in range(116)]
assert sum(line.startswith('B ') for line in lines)==2493
assert len(lines)==116+2493+60002
print('CPC trace, index, block and placement tables passed')
