"""Static accessibility audit. Engine coordinates, before display scaling."""
from collections import Counter,deque
from tools.spatial import save
import json
from pathlib import Path
DIR=((1,0),(0,-1),(-1,0),(0,1))
DOORS=[(97,55,3,-1),(183,30,2,-1),(102,95,0,1),(158,40,1,-1),(126,38,1,1),(96,118,2,0),(96,123,2,0)]
START=(0,136,168)
def leaf(x,y,d):
    dx,dy=DIR[d%4]
    return [(0,x+i*dx,y+i*dy) for i in range(3)]

def admissible(h,w,n,nw):
    return max(h,w,n,nw)<14 and ((h==n and w==nw and abs(h-w)<=1) or (h==w and n==nw and abs(h-n)<=1))

def network(maps,sp,mask):
    grid={(f,x,y):h for f,m in enumerate(maps) for x,y,h in m}
    for i,(x,y,d,turn) in enumerate(DOORS):
        for p in leaf(x,y,d+(turn if mask>>i&1 else 0)):grid[p]=15
    H={}
    for p,h in grid.items():
        f,x,y=p
        if h>=13 or (f and h<2):continue
        if admissible(h,grid.get((f,x-1,y),15),grid.get((f,x,y-1),15),grid.get((f,x-1,y-1),15)):
            H[p]=11*f+h
    graph={p:[] for p in sorted(H)}
    for p in graph:
        f,x,y=p
        for dx,dy in DIR:
            q=f,x+dx,y+dy
            if q in H and abs(H[p]-H[q])<=1:graph[p].append(q)
    for f,x,y,dx,dy,*_ in sp['stairs']:
        p=(f,x-dx,y-dy);q=(f+1,x,y)
        if p in H and q in H and H[q]==H[p]+1:
            graph[p].append(q);graph[q].append(p)
    return graph,H

def bfs(graph,start):
    if start not in graph:return {}
    dist={start:0};queue=deque([start])
    while queue:
        p=queue.popleft()
        for q in graph[p]:
            if q not in dist:dist[q]=dist[p]+1;queue.append(q)
    return dist

def run(maps,sp,Z,rows):
    valid=Counter();heights={};adj={};report=[];variants=[];counts={}
    for mask in range(32):
        graph,h=network(maps,sp,mask)
        dist=bfs(graph,START);heights.update(h)
        zones=Counter(Z[p] for p in graph)
        reached=Counter(Z[p] for p in dist)
        assert START in dist
        variants.append([mask,format(mask,'05b'),len(graph),len(dist),len(reached),*[sum(p[0]==f for p in dist) for f in range(3)]])
        counts[mask]=(zones,reached)
        for p,ns in graph.items():
            valid[p]|=1<<mask
            adj.setdefault(p,set()).update(ns)
    keys=sorted(valid);idx={p:i for i,p in enumerate(keys)}
    for k,r in rows.items():
        resolved=sum(bool(t[k]) for z,t in counts.values())
        report.append([k,r['form'],r['hypothesis'],r['isolated'],counts[0][0][k],counts[0][1][k],counts[31][0][k],counts[31][1][k],resolved])
    save('Access','zone_id form hypothesis spaces_isolated anchors_initial reached_initial anchors_open reached_open scenarios_reached',report)
    save('Scenarios','mask bits anchors reached zones ground scriptorium library',variants)
    save('Doors','index x y direction turn fixed_open',[[i,x,y,d,t,int(t==0)] for i,(x,y,d,t) in enumerate(DOORS)])
    print('Access',variants[0],variants[-1],Counter((r[3],bool(r[-1])) for r in report))
    sp['routing']=dict(start=idx[START],doors=DOORS,zones=[[k,r['form'],r['main_room']] for k,r in rows.items()],
        points=[[*p,heights[p],Z[p],valid[p],sorted(idx[q] for q in adj[p])] for p in keys])
