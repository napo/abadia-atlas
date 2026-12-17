"""Reproduce the geometry checks from the standalone viewer."""
import json,csv
from collections import Counter
from pathlib import Path
s=json.JSONDecoder().raw_decode(Path('docs/offline.html').read_text().split('const spatial=')[1])[0]
G={(f,x,y):(11*f+h)*.6 for f,L in enumerate(s['floors']) for x,y,h in L}
P={(f,x-i,y-j) for f,x,y,*_ in s['routing']['points'] for i in [0,1] for j in [0,1]}
exclude={(f,x+i,y+j) for f,a,x,y,w,d,*_ in s['ceilings'] for i in range(d if a else w) for j in range(w if a else d)}
exclude.update((l,x+i,y+j) for f,x,y,*_ in s['stairs'] for l in (f,f+1) for i in range(-2,3) for j in range(-2,3))
H={}
for f,x,y,w,d,z,r in s['shellPanels']:
    for i in range(w):
        for j in range(d):
            p=f,x+i,y+j
            assert p not in H and p not in exclude
            assert z-G[p]>=3.599
            if r=='upper':assert abs(z+.32-G[f+1,x+i,y+j])<.001
            H[p]=z
bad=[]
for f,x,y,dx,dy,z,Z,k in s['shellEdges']:
    assert Z>z
    pair=[(f,x,y),(f,x-dy,y-dx)]
    if k=='boundary':assert not all(p in P for p in pair)
    if all(p in P for p in pair) and any(z<G.get(p,-100)+2.05 for p in pair):bad.append((pair,k,z,Z))
print(len(H),'covered cells, suspect edges',len(bad),bad[:2])
assert not bad
for key,name in [('shellPanels','InteriorPanels'),('shellEdges','InteriorEdges')]:
    with open('docs/'+name+'.csv') as stream:
        assert len(list(csv.DictReader(stream)))==len(s[key])
# The inferred soffit may lower a ceiling, never raise it through the floor above.
for f,x,y,w,d,z,r in s['shellPanels']:
    if r!='soffit':continue
    for i in range(w):
        for j in range(d):
            assert f>0 and z<=G.get((f+1,x+i,y+j),100)-.3199
print('Upper floor step count',sum(abs(z-H[q])>.001 for (f,x,y),z in H.items() if f for q in [(f,x+1,y),(f,x,y+1)] if q in H))
for f,x,y,dx,dy,z,Z,k in s['shellEdges']:
    if k!='change':continue
    a,b=(f,x,y),(f,x-dy,y-dx)
    if a not in P or b not in P:assert abs(z-min(H[a],H[b]))<.001
