"""Optional walk-through envelope. All coordinates use Atlas world units."""
from collections import Counter
from tools.spatial import save

# Ground-floor ranges from the exterior interpretation, excluding open courts.
WINGS=[(32,32,48,112),(64,32,80,112),(46,48,66,64),(46,80,66,96),
       (96,32,162,64),(128,16,144,34),(160,16,176,35),(160,32,208,64),
       (160,64,174,112),(194,64,208,112),(160,98,208,112),(48,112,112,126),
       (96,80,112,106),(96,125,176,144),(160,112,176,128),(128,52,144,131),
       (124,70,148,114),(117,60,155,73),(128,144,144,176)]
DIR=[(1,0),(0,1),(-1,0),(0,-1)]

def fit(sp):
    ground={(f,x,y):round((11*f+h)*.6,3) for f,L in enumerate(sp['floors']) for x,y,h in L}
    wall={(f,x,y):round(f*6.6+h,3) for f,L in enumerate(sp['facades']) for x,y,h in L}
    stairs={(l,x+i,y+j) for f,x,y,*_ in sp['stairs'] for l in (f,f+1)
            for i in range(-2,3) for j in range(-2,3)}
    holes={(f,x+i,y+j) for f,_,a,x,y,w,d,*_ in sp['holes']
           for i in range(d if a else w) for j in range(w if a else d)}
    walking={(f,x-i,y-j) for f,x,y,*_ in sp['routing']['points'] for i in [0,1] for j in [0,1]}
    known={(f,x+i,y+j) for f,a,x,y,w,d,*_ in sp['ceilings']
           for i in range(d if a else w) for j in range(w if a else d)}
    protected=stairs|holes|known
    for f,x,y,*_ in sp['beams']:
        protected.update((f,x+i,y+j) for i in (0,1) for j in (0,1))
    limits={}
    for f,n,o,k,shift,b in sp['refined']:
        for i in range(int(b[0]),int(b[3])+1):
            for j in range(int(b[1]),int(b[4])+1):
                p=f,i,j
                limits[p]=max(limits.get(p,0),b[5]+.15)
    roof={}
    for p,g in sorted(ground.items()):
        f,x,y=p
        if p in protected or p in wall:continue
        up=(f+1,x,y)
        if up in ground:
            cap=round(ground[up]-.32,3)
            if not 3.6<=cap-g<=14:continue
            rule='upper'
        elif f or any(a<=x<b and c<=y<d for a,c,b,d in WINGS):
            cap=round(max(6.6*f+6.2,g+4.8),3)
            rule='wing' if not f else 'level'
        else:continue
        if limits.get(p,0)>cap:continue
        roof[p]=(cap,rule)
    # Lower discontinuous upper-storey soffits to a shared datum. Each pass
    # crosses one shared edge only, never a wall, stair or known vault.
    original=dict(roof)
    for axis in [DIR[::2],DIR[1::2]]:
        for _ in range(6):
            next_roof=dict(roof)
            for p,(cap,rule) in roof.items():
                f,x,y=p
                if not f:continue
                minimum=max(round(ground[p]+3.6,3),limits.get(p,0))
                candidates=[roof[q][0] for dx,dy in axis if (q:=(f,x+dx,y+dy)) in roof
                            and minimum<=roof[q][0]<cap]
                if candidates:next_roof[p]=(min(candidates),'soffit')
            roof=next_roof
    def changes(data):
        return sum(z!=data[q][0] for (f,x,y),(z,_) in data.items() if f
                   for dx,dy in DIR[:2] if (q:=(f,x+dx,y+dy)) in data)
    print('Upper ceiling steps',changes(original),changes(roof))
    assert changes(roof)<=changes(original)
    rows=[];edges=[]
    for p,(cap,rule) in roof.items():
        f,x,y=p
        for dx,dy in DIR:
            q=f,x+dx,y+dy
            if q in stairs or q in holes:continue
            if q in wall:lo=wall[q];kind='wall-top'
            elif q in roof:lo=roof[q][0];kind='change'
            elif q not in ground and q not in walking and p not in stairs:
                lo=ground[p];kind='boundary'
            else:continue
            if kind=='change' and p in walking and q in walking:lo=max(lo,round(ground[p]+2.4,3))
            if lo>=cap:continue
            X=x+int(dx==1);Y=y+int(dy==1)
            edges.append([f,X,Y,abs(dy),abs(dx),lo,cap,kind])
    todo=dict(roof)
    for (f,x,y),v in roof.items():
        if (f,x,y) not in todo:continue
        w=d=1
        while todo.get((f,x+w,y))==v:w+=1
        while all(todo.get((f,x+i,y+d))==v for i in range(w)):d+=1
        for i in range(w):
            for j in range(d):del todo[f,x+i,y+j]
        rows.append([f,x,y,w,d,*v])
    assert not todo
    save('InteriorPanels','floor x y width depth underside evidence',rows)
    save('InteriorEdges','floor x y dx dy bottom top evidence',edges)
    sp['shellPanels']=rows
    sp['shellEdges']=edges
    print('Walk envelope',Counter(k for _,k in roof.values()),Counter(r[-1] for r in edges))
