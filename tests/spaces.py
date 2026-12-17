import json,sqlite3,subprocess
from pathlib import Path
from collections import Counter
def load(name):return json.loads(Path('docs/'+name+'.geojson').read_text())['features']
areas,nodes,edges=map(load,['Spaces','Nodes','Links'])
P={n['properties']['zone_id']:n['geometry']['coordinates'] for n in nodes}
F={n['properties']['zone_id']:n['properties']['level_id'] for n in nodes}
s=Path('docs/offline.html').read_text()
_,maps=json.loads(s.split(',[rooms,maps]=')[1].split(',entrance=')[0])
sp=json.JSONDecoder().raw_decode(s.split('const spatial=')[1])[0]
grid={(f,x,y):v for f,m in enumerate(maps) for x,y,v in m if v<14}
grid.update({(f,x,y):v for f,m in enumerate(sp['floors']) for x,y,v in m})
assert len(grid)==sum(a['properties']['cells'] for a in areas)
graph={i:set() for i in P}
for e in edges:
    r=e['properties'];i,j=r['src'],r['dst'];path=e['geometry']['coordinates']
    assert path[0]==P[i] and path[-1]==P[j]
    assert len(path)==r['steps']+1
    graph[i].add(j);graph[j].add(i)
    for k,(x,y,z) in enumerate(path):
        f=F[i] if k<=r['crossing'] else F[j]
        assert abs(.6*(grid[f,int(x),int(-y)]+11*f)-z)<.00001
        if k:
            X,Y,Z=path[k-1]
            assert abs(X-x)+abs(Y-y)==1 and abs(Z-z)<.601
            if k==r['crossing']+1 and f!=F[i]:
                assert any([F[i],int(X),int(-Y),int(x-X),int(Y-y)]==t[:5] for t in sp['stairs'])
for n in nodes:assert len(graph[n['properties']['zone_id']])==n['properties']['degree']
left=set(graph);counts=[]
while left:
    q=[left.pop()]
    for p in q:
        for v in graph[p]&left:q.append(v);left.remove(v)
    counts.append(len(q))
print('components',len(counts),'isolated',counts.count(1),'largest',max(counts))
with sqlite3.connect('docs/Atlas.gpkg') as db:
    assert db.execute('pragma integrity_check').fetchone()==('ok',)
    for table,features in zip(('Spaces','Nodes','Links'),(areas,nodes,edges)):
        assert db.execute('select count(*) from '+table).fetchone()[0]==len(features)
sql='SELECT COUNT(*) AS bad FROM Spaces WHERE NOT ST_IsValid(geom) OR ST_Area(geom)<>cells'
assert ' = 0' in subprocess.check_output(['ogrinfo','-q','docs/Atlas.gpkg','-dialect','SQLite','-sql',sql],text=True)
print(len(P),len(edges),'OK')
