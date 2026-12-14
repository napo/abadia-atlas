"""Measured edge runs, sampled facade fits and conservative opening proposals."""
from collections import defaultdict, Counter
from statistics import median
from tools.spatial import save
def junctions(walls):
    """Thin a copy of the binary footprint, count independent branches."""
    offsets=((0,-1),(1,-1),(1,0),(1,1),(0,1),(-1,1),(-1,0),(-1,-1))
    cells=set(walls)
    def ring(x,y):
        q=[(x+i,y+j) in cells for i,j in offsets]
        return q,sum(v and not q[i-1] for i,v in enumerate(q))
    while True:
        total=0
        for phase in (0,1):
            drop=set()
            for p in cells:
                q,n=ring(*p)
                if n!=1 or not 2<=sum(q)<=6:continue
                N,E,S,W=q[::2]
                preserve=(N and E and W or N and S and W) if phase else (N and E and S or E and S and W)
                if not preserve:drop.add(p)
            cells-=drop
            total+=len(drop)
        if not total:break
    for p in sorted(cells):
        n=ring(*p)[1]
        if n>=3:yield [p[0]+.5,p[1]+.5,'branch-'+str(n)]


def run(rooms,sp,data,targets):
    masks=defaultdict(set)
    origins={(f,x,y):n for f,x,y,n in rooms}
    cams={}
    for t,n,f,o,c,u,v,*rest in data:
        cams[n]=c
        kind=('wall' if t in (3,4,5,6,24,39,40,41,50) else 'window' if t in (31,32)
              else 'arch' if t in (17,18,19,20) else 'door' if t in (46,47,5,6,39,40,41,50) else None)
        if not kind:continue
        samples={(i+4*u,j+4*v) for i,j in targets[f'{n}-{o}']}
        masks[n,kind].update(samples)
        if t in (5,6,39,40,41,50):masks[n,'door'].update(samples)
    def score(f,x,y,a,w,z,h,kind):
        # a=0 along X, a=1 along Y. Orthographic strips are four samples wide per two cells.
        rx,ry=int(x//16),int(y//16)
        n=origins.get((f,rx,ry))
        if n is None:return 0
        mask=masks[n,kind]
        if not mask:return 0
        c=cams[n];hits=count=0
        for k in range(2*w):
            p=x-16*rx+(1-a)*(k+.5)/2
            q=y-16*ry+a*(k+.5)/2
            p,q=((p,q),(16-q,p),(16-p,16-q),(q,16-p))[c]
            i=int(64+2*(p-q));bottom=50+2*(p+q-z/.6)
            for j in range(round(bottom-h/.3),round(bottom)):
                hits+=(i,j) in mask;count+=1
        return hits/(count+len(mask)-hits or 1) if kind=='wall' else hits/(count or 1)
    runs=[];holes=[];levels=[];nodes=[]
    for f,layer in enumerate(sp['walls']):
        W={(x,y):h for x,y,h in layer}
        nodes.extend([[f,*p] for p in junctions(W)])
        G={(x,y):round(.6*h,3) for x,y,h in sp['floors'][f]}
        edges=defaultdict(list);est=defaultdict(list)
        for x,y in sorted(W):
            for a in range(2):
                i,j=(x,y) if not a else (y,x)
                for s in (-1,1):
                    pt=lambda u,v:(v,u) if a else (u,v)
                    side=pt(i,j+s)
                    if side not in G:continue
                    d=1
                    while pt(i,j-s*d) in W:d+=1
                    edges[a,j,s,d,G[side],i//16].append(i)
        def xy(i,j):return (j,i) if a else (i,j)
        for (a,j,s,d,z,_),seq in sorted(edges.items()):
            start=prev=seq[0]
            for i in seq[1:]+[999]:
                if i==prev+1:prev=i;continue
                w=prev-start+1
                x,y=xy(start,j+(s>0))
                # Evaluate just inside the viewing side to assign boundary faces.
                X,Y=xy(start,j+(s>0)+s*.001)
                pts=[xy(k,j) for k in range(start,prev+1)]
                base=median(W[p] for p in pts)
                trials=[(score(f,X,Y,a,w,z,h,'wall'),h) for h in (3,3.6,4.2,4.8,5.4,6,6.6) if z+h<=base+.001]
                fit,h=max(trials or [(0,0)])
                use=w>=3 and fit>=.08
                if use:
                    for p in pts:est[p].append(round(z+h,3))
                runs.append([f,x,y,a,s,w,d,z,base,round(fit,5),round(z+h,3) if use else None])
                start=prev=i
        # Preserve the original clearance cap and enough headroom for attached windows.
        H={p:min(v,max(4.8,median(est[p]))) if p in est else v for p,v in W.items()}
        for p,v in W.items():
            x,y=p
            adjacent=[G[x+i,y+j] for i,j in ((1,0),(-1,0),(0,1),(0,-1)) if (x+i,y+j) in G]
            if adjacent:H[p]=min(v,max(H[p],max(adjacent)+3))
        used=set();proposals=[]
        reserved={(x+k*dx,y+k*dy) for l,x,y,dx,dy,*_ in sp['stairs'] if f in (l,l+1) for k in (-1,0,1)}
        above={(x,y):6.6+.6*h for x,y,h in sp['floors'][f+1]} if f<2 else {}
        for a in (0,1):
            for x,y in sorted(W):
                i,j=(y,x) if a else (x,y)
                # A level throat must have open space on both sides and solid jambs.
                for w in range(2,7):
                    cells=[xy(k,j) for k in range(i+1,i+1+w)]
                    if xy(i+1+w,j) not in W or not all(p in G for p in cells):continue
                    z=G[cells[0]]
                    if any(G.get(xy(k,j+r))!=z for k in range(i+1,i+1+w) for r in (-1,0,1)):continue
                    top=min(H[x,y],H[xy(i+1+w,j)],z+5)
                    if top-z<3.6:continue
                    X,Y=xy(i+1,j)
                    kind_score=[(score(f,X,Y,a,w,z,top-z,k),k) for k in ('arch','door')]
                    fit,kind=max(kind_score)
                    if fit>=.12:proposals.append((fit,kind,a,X,Y,w,1,z,top,cells))
                # Windows require a thin section with exposed faces, away from corners.
                for d in (1,2,3):
                    if xy(i,j-1) not in G or xy(i,j+d) not in G:continue
                    for w in (2,3,4):
                        cells=[xy(k,j+r) for k in range(i,i+w) for r in range(d)]
                        if not all(p in W for p in cells):continue
                        if not all(xy(k,j+r) in W for k in (i-1,i+w) for r in range(d)):continue
                        rim=[xy(k,j+r) for k in range(i,i+w) for r in (-1,d)]
                        if not all(p in G for p in rim):continue
                        z=max(G[p] for p in rim);top=min(H[p] for p in cells)
                        if top-z<3.6:continue
                        fit=max(score(f,*xy(i,j+r),a,w,z+.8,top-z-1.2,'window') for r in (-.001,d+.001))
                        if fit>=.24:proposals.append((fit,'window',a,x,y,w,d,z,top,cells))
        for fit,kind,a,x,y,w,d,z,top,cells in sorted(proposals,reverse=True):
            if (used|reserved).intersection(cells):continue
            if any(above.get(p,100)<top+.12 for p in cells):continue
            if kind!='window' and any((i+dx,j+dy) in used for i,j in cells for dx,dy in ((1,0),(-1,0),(0,1),(0,-1))):continue
            if any(F==f and K!='window' and x<B[3] and x+(d if a else w)>B[0] and y<B[4] and y+(w if a else d)>B[1] for F,N,O,K,S,B in sp['refined']):continue
            used.update(cells)
            holes.append([f,kind,a,x,y,w,d,z,top,round(fit,4)])
        for l,k,a,x,y,w,d,z,top,fit in holes:
            if l==f and k=='window':
                for i in range(w):
                    for j in range(d):H[x+(j if a else i),y+(i if a else j)]=top
        levels.append([[x,y,h] for (x,y),h in H.items()])

        for x,y in sorted({(x+i,y+j) for x,y in W for i in (0,1) for j in (0,1)}):
            q=[(x+i,y+j) in W for i,j in ((0,0),(-1,0),(-1,-1),(0,-1))]
            label={1:'convex',3:'concave'}.get(sum(q))
            if sum(q)==2 and q[0]==q[2]:label='diagonal'
            if label:nodes.append([f,x,y,label])
    save('WallRuns','floor x y axis outward length thickness ground cap mask_iou suggested_top',runs)
    save('WallNodes','floor x y kind',nodes)
    save('Openings','floor kind axis x y width depth ground top mask_coverage',holes)
    print('Wall analysis',len(runs),len(nodes),Counter(h[1] for h in holes),sum(r[-1]!=None for r in runs))
    sp.update(facades=levels,holes=holes)
