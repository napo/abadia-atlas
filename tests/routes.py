import sys,json,csv
from pathlib import Path
sys.path.insert(0,'.')
from tools.routes import network,bfs,START
s=Path('docs/offline.html').read_text()
_,maps=json.loads(s.split(',[rooms,maps]=')[1].split(',entrance=')[0])
sp=json.JSONDecoder().raw_decode(s.split('const spatial=')[1])[0]
points=sp['routing']['points']
for r in csv.DictReader(open('docs/Scenarios.csv')):
    m=int(r['mask'])
    g,h=network(maps,sp,m)
    enabled={i for i,p in enumerate(points) if p[5]&(1<<m)}
    assert len(g)==len(enabled)
    for i in enabled:
        p=tuple(points[i][:3])
        assert set(g[p])=={tuple(points[j][:3]) for j in points[i][6] if j in enabled}
    d=bfs(g,START)
    assert len(d)==int(r['reached'])
    if m in (0,31):
        print(m,min(d[tuple(p[:3])] for p in points if p[4]=='2-164' and tuple(p[:3]) in d))
print('All 32 graphs match')
