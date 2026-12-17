import json,csv,collections
from pathlib import Path
s=Path('docs/offline.html').read_text()
model=json.JSONDecoder().raw_decode(s.split('const spatial=')[1])[0]
holes=model['holes']
assert len(holes)==len(list(csv.DictReader(open('docs/Openings.csv'))))
assert {h[1] for h in holes}=={'door','window','arch'}
taken=set()
for f,layer in enumerate(model['facades']):
    w={(x,y):h for x,y,h in layer}
    g={(x,y):round(.6*h,3) for x,y,h in model['floors'][f]}
    assert len(w)==len(model['walls'][f])
    for x,y,h in model['walls'][f]:assert 0<w[x,y]<=h
    for l,k,a,x,y,b,d,z,h,fit in holes:
        if l!=f:continue
        def p(i,j):return x+(j if a else i),y+(i if a else j)
        assert h-z>=3.6 and fit>=.12
        for i in range(b):
            for j in range(d):
                key=f,p(i,j)
                assert key not in taken
                taken.add(key)
                if k=='window':assert w[p(i,j)]==h
                else:assert g[p(i,j)]==z
            assert p(i,-1) in g and p(i,d) in g
        assert p(-1,0) in w and p(b,0) in w
print(collections.Counter(h[1] for h in holes))
print('changed',sum(a!=b for A,B in zip(model['walls'],model['facades']) for a,b in zip(A,B)))
