"""Audit cardinal contacts across 16-cell screen boundaries."""
import csv
from collections import Counter

def audit(rooms, sp):
    grid={(f,x,y):n for f,x,y,n in rooms}
    walls=[{(x,y):h for x,y,h in layer} for layer in sp['walls']]
    rows=[]
    for (f,x,y),n in sorted(grid.items()):
        for dx,dy in [(1,0),(0,1)]:
            other=grid.get((f,x+dx,y+dy))
            if other is None: continue
            for k in range(16):
                i,j=x*16+15*dx+k*dy,y*16+15*dy+k*dx
                a,b=walls[f].get((i,j)),walls[f].get((i+dx,j+dy))
                if a is None and b is None: continue
                kind='end' if None in (a,b) else 'level' if a==b else 'step'
                rows.append([f,n,other,i,j,dx,dy,a,b,kind])
    with open('docs/Continuity.csv','w',newline='') as out:
        writer=csv.writer(out)
        writer.writerow('floor room_a room_b x y dx dy cap_a cap_b contact'.split())
        writer.writerows(rows)
    sp['contacts']=rows
    print('Wall contacts',Counter(r[-1] for r in rows))

def reconstruct(sp):
    from tools.routes import leaf
    walls={(f,x,y):h for f,L in enumerate(sp['walls']) for x,y,h in L}
    floors={(f,x,y):h for f,L in enumerate(sp['floors']) for x,y,h in L}
    masks=Counter()
    for f,x,y,_,_,mask,_ in sp['routing']['points']:
        for i in (0,1):
            for j in (0,1):
                masks[f,x-i,y-j]|=mask
    doors=set()
    for x,y,d,t in sp['routing']['doors']:
        for turn in (0,t):
            doors.update(leaf(x,y,d+turn))
    openings={(f,x+i,y+j) for f,k,a,x,y,w,d,*_ in sp['holes']
              for i in range(d if a else w) for j in range(w if a else d)}
    stairs={(l,x+i,y+j) for f,x,y,*_ in sp['stairs'] for l in (f,f+1)
            for i in range(-2,3) for j in range(-2,3)}
    cases=[]; candidates={}
    for f,n,m,x,y,dx,dy,a,b,k in sp['contacts']:
        if k!='end':continue
        if a is None:
            x+=dx;y+=dy;dx=-dx;dy=-dy;n,m=m,n;a=b
        def at(i):return f,x+i*dx,y+i*dy
        p=at(1)
        gap=next((i-1 for i in range(2,7) if at(i) in walls),None)
        around={p,(f,x,y)}
        if around & doors:kind='door'
        elif around & openings:kind='opening'
        elif around & stairs:kind='stair'
        elif masks[p]:kind='walkable'
        elif p in floors:kind='floor'
        else:kind='unknown'
        cases.append([f,n,m,x,y,*p[1:],a,floors.get(p),gap,kind,masks[p].bit_count()])
        if gap!=2 or kind!='walkable' or walls[at(3)]!=a:continue
        span={p,at(2)}
        if any(q not in floors or not masks[q] for q in span):continue
        if len({floors[q] for q in span})!=1:continue
        if any((l,i+u,j+v) in doors|openings|stairs for l,i,j in span
               for u in (-1,0,1) for v in (-1,0,1)):continue
        if a-.5<.6*floors[p]+4.4:continue
        if any((f+1,i,j) in floors or (f+1,i,j) in walls for _,i,j in span):continue
        if any(l==f and any(B[0]<i+1 and B[3]>i and B[1]<j+1 and B[4]>j
               for _,i,j in span) for l,_,_,_,_,B in sp['refined']):continue
        candidates[f,x,y,dx,dy]=a
    # Require two adjacent parallel spans with the same cap.
    beams=[];used=set()
    for (f,x,y,dx,dy),h in sorted(candidates.items()):
        if candidates.get((f,x+abs(dy),y+abs(dx),dx,dy))!=h:continue
        i=min(x+dx,x+2*dx);j=min(y+dy,y+2*dy)
        cells={(f,i+u,j+v) for u in (0,1) for v in (0,1)}
        if cells&used:continue
        used.update(cells)
        beams.append([f,i,j,round(h-.5,3),h])
    for row in cases:
        row.append(int((row[0],row[5],row[6]) in used))
    with open('docs/Discontinuities.csv','w',newline='') as out:
        w=csv.writer(out)
        w.writerow('floor wall_room adjacent_room wall_x wall_y floor_x floor_y cap floor_height_raw gap_up_to_5 evidence scenarios overhead'.split())
        w.writerows(cases)
    sp['beams']=beams
    sp['ends']=cases
    print(Counter(r[10] for r in cases),beams)
