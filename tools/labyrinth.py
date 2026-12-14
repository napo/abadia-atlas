"""Static Atlas graph. Keep disconnected components separate within each screen."""
from collections import Counter,deque,defaultdict
from pathlib import Path
import csv,json
def run(r):
    root=Path('docs')
    grid={(int(t['x']),int(t['y'])):int(t['room']) for t in csv.DictReader(open(root/'Schermate.csv')) if t['floor']=='2'}
    P=r['points']
    G={i:[j for j in p[6] if P[j][0]==2] for i,p in enumerate(P) if p[0]==2}
    starts=[i for i in G if any(P[j][0]==1 for j in P[i][6])]
    assert len(starts)==1
    def screen(i):return grid[P[i][1]//16,P[i][2]//16]
    def xy(i):return [v+.5 for v in P[i][1:3]]
    prev={starts[0]:None};q=deque(prev);targets={}
    while q:
        i=q.popleft();targets.setdefault(screen(i),i)
        for j in G[i]:
            if j not in prev:prev[j]=i;q.append(j)
    comp={};counts=Counter()
    for i in G:
        if i in comp:continue
        n=screen(i);counts[n]+=1;label=f'{n}.{counts[n]}'
        comp[i]=label;q=[i]
        while q:
            for j in G[q.pop()]:
                if j not in comp and screen(j)==n:comp[j]=label;q.append(j)
    edges=Counter();adj=defaultdict(set);cross=[]
    for i in G:
        for j in G[i]:
            if i>=j or screen(i)==screen(j):continue
            u,v=sorted([comp[i],comp[j]])
            edges[u,v]+=1;adj[u].add(v);adj[v].add(u)
            x,y=xy(i);a,b=xy(j)
            cross.append(f'M{(x+a)/2},{(y+b)/2}l{y-b},{a-x}')
    paths={};rows=[];seen=set(comp[i] for i in prev)
    for n in sorted(grid.values()):
        i=targets.get(n);path=[];seq=[]
        while i is not None:
            path.append(xy(i))
            if not seq or seq[-1]!=screen(i):seq.append(screen(i))
            i=prev[i]
        ids={comp[j] for j in G if screen(j)==n}
        near=sorted({int(v.split('.')[0]) for u in ids for v in adj[u]})
        paths[n]=dict(path=path[::-1],seq=seq[::-1],near=near,parts=len(ids),active=len(ids&seen),ends=sum(len(adj[u])==1 for u in ids&seen))
        rows.append([n,len(ids),len(ids&seen),paths[n]['ends'],len(path)-1 if path else '', ' '.join(map(str,seq[::-1]))])
    def save(name,fields,rows):
        with open(root/(name+'.csv'),'w') as f:
            w=csv.writer(f);w.writerow(fields.split());w.writerows(rows)
    save('MazeScreens','screen components reached terminal_components min_steps sequence',rows)
    save('MazeLinks','component_a component_b crossings reachable',[[u,v,c,int(u in seen)] for (u,v),c in sorted(edges.items())])
    # Collinear overlaps, including partial sides. No assumption about doors.
    polys=[f['geometry']['coordinates'][0] for f in json.loads((root/'EcoPlan.geojson').read_text())['features']]
    def contact(p,q):
        for (x,y),(a,b) in zip(p,p[1:]):
            for (u,v),(s,t) in zip(q,q[1:]):
                if (a-x)*(v-y)!=(b-y)*(u-x) or (a-x)*(t-y)!=(b-y)*(s-x):continue
                l,k=((x,a),(u,s)) if a!=x else ((y,b),(v,t))
                if min(max(l),max(k))>max(min(l),min(k)):return True
    pairs=[[i+1,j+1] for i,p in enumerate(polys) for j,q in enumerate(polys) if i<j and contact(p,q)]
    save('EcoContacts','room_a room_b',pairs)
    print('Maze',len(prev),len(G),len(edges),len(pairs),rows)
    return dict(paths=paths,marks=''.join(cross),contacts=pairs,reachable=len(prev),total=len(G))
