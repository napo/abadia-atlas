"""Segment walkable surfaces and trace edges through their cell graph."""
from collections import Counter, defaultdict, deque
from pathlib import Path
import json, csv, subprocess, math

def dump(obj):
    return json.dumps(obj,ensure_ascii=False,separators=(',',':'))

def feature(kind,coords,props):
    return dict(type='Feature',geometry=dict(type=kind,coordinates=coords),properties=props)

def write(name,features):
    Path(name).write_text(dump(dict(type='FeatureCollection',name=Path(name).stem,features=features)))

def run(rooms,maps,sp,data):
    screen={(f,x,y):n for f,x,y,n in rooms}
    def room(p):return screen[p[0],p[1]//16,p[2]//16]
    H={(f,x,y):v for f,m in enumerate(maps) for x,y,v in m if v<14}
    for x,y,h in sp['floors'][0]:
        if (0,x,y) not in H:H[0,x,y]=h
    def adj(p):
        f,x,y=p
        for dx,dy in ((1,0),(0,1),(-1,0),(0,-1)):
            q=f,x+dx,y+dy
            if q in H and abs(H[p]-H[q])<=1:yield q
    def xyz(p):
        f,x,y=p
        return [x+.5,-y-.5,round(.6*(H[p]+11*f),2)]
    links={p:list(adj(p)) for p in sorted(H)}
    cuts={}
    for f,k,a,x,y,w,d,*_ in sp['holes']:
        if k=='window':continue
        for i in range(w):
            p=(f,x+i*(1-a),y+i*a);q=(f,p[1]+a,p[2]+1-a)
            if q in links[p]:cuts[p,q]=cuts[q,p]=k
    near={p:[q for q in ns if (p,q) not in cuts] for p,ns in links.items()}
    def components(domain):
        left=set(domain)
        for p in sorted(domain):
            if p not in left:continue
            left.remove(p);part=[p]
            for u in part:
                for v in near[u]:
                    if v in left:left.remove(v);part.append(v)
            yield part
    core=set(H)
    for _ in range(2):core={p for p in core if len(near[p])==4 and all(v in core for v in near[p])}
    zones=[c for c in components(core) if len(c)>=4]
    assigned={p:i for i,c in enumerate(zones) for p in c}
    for _ in range(2):
        for i,c in enumerate(zones):
            for p in c[:]:
                for q in near[p]:
                    if q not in assigned:assigned[q]=i;c.append(q)
    for c in components(set(H)-assigned.keys()):
        border=Counter(assigned[q] for p in c for q in near[p] if q in assigned)
        if border and len(c)<12:
            i=border.most_common(1)[0][0];zones[i].extend(c)
        else:i=len(zones);zones.append(c)
        for p in c:assigned[p]=i
    labels={i:f'{c[0][0]}-{j:03}' for j,i in enumerate(sorted(range(len(zones)),key=lambda i:(zones[i][0][0],-len(zones[i]),min(zones[i]))),1) for c in [zones[i]]}
    Z={p:labels[i] for p,i in assigned.items()}
    groups={labels[i]:c for i,c in enumerate(zones)}
    pairs=defaultdict(list)
    for p,ns in links.items():
        for q in ns:
            if Z[p]<Z[q]:pairs[Z[p],Z[q]].append((p,q,cuts.get((p,q),'contact')))
    for f,x,y,dx,dy,*_ in sp['stairs']:
        p=f,x,y;q=f+1,x+dx,y+dy
        assert H[p]==13 and H[q]==3
        pairs[Z[p],Z[q]].append((p,q,'stairs'))
    beds=set()
    types={(r[1],r[3]):r[0] for r in data}
    for f,n,o,k,s,b in sp['refined']:
        if types[n,o]==30:beds.add(Z.get((f,int((b[0]+b[3])/2),int((b[1]+b[4])/2))))
    beds.discard(None)
    sleeping=set()
    for bed in sorted(beds):
        border=Counter(Z[q] for f,x,y in groups[bed] for q in [(f,x+1,y),(f,x-1,y),(f,x,y+1),(f,x,y-1)] if q in Z and 25<=len(groups[Z[q]])<=180)
        if border:sleeping.add(border.most_common(1)[0][0])
    candles={r[1] for r in data if r[0] in (59,60,61)}
    degrees=Counter(i for pair in pairs for i in pair)
    rows={};parents={};parts=[]
    for key,c in sorted(groups.items()):
        f=c[0][0];xs=[x for _,x,y in c];ys=[y for _,x,y in c]
        mx=sum(xs)/len(c);my=sum(ys)/len(c)
        anchor=min(c,key=lambda p:((p[1]-mx)**2+(p[2]-my)**2,p))
        parents[anchor]=None;queue=[anchor]
        for p in queue:
            for q in near[p]:
                if Z[q]==key and q not in parents:parents[q]=p;queue.append(q)
        assert len(queue)==len(c)
        w=max(xs)-min(xs)+1;h=max(ys)-min(ys)+1
        ns=Counter(map(room,c));n=ns.most_common(1)[0][0]
        area=len(c);deg=degrees[key]
        kind='settore esteso' if area>700 else 'residuo' if area<12 else 'corridoio' if max(w,h)>=3*min(w,h) or area/(w*h)<.36 else 'sala' if area>=130 else 'stanza'
        use='indeterminato'
        if key in beds:use='zona letto'
        elif area>=12:
            if f:use=['','zona scriptorium','zona biblioteca'][f]
            elif key in sleeping:use='cella possibile'
            elif n in candles and 60<=area<=400 and kind!='corridoio':use='cappella possibile'
            elif area>=240 and kind=='sala':
                arc=sum(1 for l,k,a,x,y,*_ in sp['holes'] if l==f and k=='arch' and any(Z.get((l,x+dx,y+dy))==key for dx in range(-4,5) for dy in range(-4,5)))
                use='chiostro possibile' if arc>=2 else 'cortile possibile'
        rows[key]=dict(zone_id=key,level_id=f,form=kind,hypothesis=use,cells=area,degree=deg,isolated=int(deg==0),
            screens=','.join(map(str,sorted(ns))),main_room=n,z_min=min(xyz(p)[2] for p in c),z_max=max(xyz(p)[2] for p in c))
        for y in sorted(set(ys)):
            xx=sorted(x for _,x,j in c if j==y)
            start=end=xx[0]
            for v in xx[1:]+[999]:
                if v==end+1:end=v;continue
                parts.append(feature('Polygon',[[[start,-y],[start,-y-1],[end+1,-y-1],[end+1,-y],[start,-y]]],dict(zone_id=key)))
                start=end=v
    # Map the same cells used by Spaces.geojson, including small isolated zones.
    palette={'cortile possibile':1,'chiostro possibile':1,'zona letto':2,
             'cella possibile':2,'cappella possibile':3,'zona scriptorium':4,'zona biblioteca':5}
    sp['_finishes']=[(f,x,y,palette.get(rows[key]['hypothesis'],0)) for (f,x,y),key in Z.items()]
    write('work/strips.geojson',parts)
    Path('work/out.geojson').unlink(missing_ok=True)
    subprocess.run(['ogr2ogr','-overwrite','-f','GeoJSON','work/out.geojson','work/strips.geojson','-dialect','SQLite','-sql','SELECT zone_id, ST_Union(geometry) AS geometry FROM strips GROUP BY zone_id ORDER BY zone_id'],check=True)
    polys=json.loads(Path('work/out.geojson').read_text())['features']
    for p in polys:p['properties']=rows[p['properties']['zone_id']]
    def path(p):
        route=[p]
        while parents[route[-1]] is not None:route.append(parents[route[-1]])
        return route
    edges=[]
    for (i,j),opts in sorted(pairs.items()):
        p,q,k=min(opts,key=lambda r:(r[2]=='contact',len(path(r[0]))+len(path(r[1])),r))
        route=path(p)[::-1]+path(q)
        edges.append(feature('LineString',list(map(xyz,route)),dict(src=i,dst=j,kind=k,contacts=len(opts),steps=len(route)-1,crossing=len(path(p))-1)))
    nodes=[feature('Point',xyz(p),rows[Z[p]]) for p,v in parents.items() if v is None]
    for name,l in [('Spaces',polys),('Nodes',nodes),('Links',edges)]:write('docs/'+name+'.geojson',l)
    with open('docs/Spaces.csv','w',newline='') as fp:
        out=csv.DictWriter(fp,fieldnames=next(iter(rows.values())).keys());out.writeheader();out.writerows(rows.values())
    print(len(H),len(rows),Counter(r['form'] for r in rows.values()),Counter(r['hypothesis'] for r in rows.values()),Counter(e['properties']['kind'] for e in edges))
    from tools.routes import run as route_analysis
    route_analysis(maps,sp,Z,rows)
    return dump([polys,nodes,edges])
