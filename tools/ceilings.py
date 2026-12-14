"""Interior hypotheses in local height units, separate from exterior roofs."""
from collections import Counter
from tools.spatial import save

def fit(sp):
    floors=[{(x,y):round(.6*h,3) for x,y,h in layer} for layer in sp['floors']]
    blocked={(l,x+i,y+j) for f,x,y,*_ in sp['stairs'] for l in (f,f+1)
             for i in range(-2,3) for j in range(-2,3)}
    blocked.update((f,x,y) for f,x,y,*_ in sp['coincident'])
    rows=[]
    for f,a,x,y,w,d,h in sp['roofs']:
        if any((f,x+i,y+j) in blocked for i in range(d if a else w) for j in range(w if a else d)):continue
        g=floors[f][x,y]
        rise=round(min(2.6,.32*w),3)
        kind='groin' if max(w,d)<=1.35*min(w,d) and min(w,d)>=4 else 'barrel'
        rows.append([f,a,x,y,w,d,g,h,rise,.24,kind])
    for f in range(2):
        cells={}
        for (x,y),g in floors[f].items():
            if (x,y) not in floors[f+1] or (f,x,y) in blocked:continue
            h=round(6.6+floors[f+1][x,y]-.32,3)
            if not 4.2<=h-g<=10:continue
            cells[x,y]=(g,h)
        for l,_,_,_,_,b in sp['refined']:
            if l!=f:continue
            for x in range(int(b[0]),int(b[3])+1):
                for y in range(int(b[1]),int(b[4])+1):
                    if (x,y) in cells and b[5]-6.6*f>cells[x,y][1]-.3:del cells[x,y]
        for x,y in sorted(cells):
            if (x,y) not in cells:continue
            v=cells[x,y];width=16;best=(0,0,0)
            for d in range(1,17):
                width=next((i for i in range(width) if cells.get((x+i,y+d-1))!=v),width)
                if width<3:break
                if d>=3:best=max(best,(width*d,width,d))
            area,w,d=best
            if not area:continue
            for i in range(w):
                for j in range(d):del cells[x+i,y+j]
            a=int(w>d)
            rows.append([f,a,x,y,min(w,d),max(w,d),*v,0,.2,'flat'])
    sp['ceilings']=rows
    save('Ceilings','floor axis x y span length ground spring rise thickness kind',rows)
    print(Counter((r[0],r[-1]) for r in rows),sum(r[4]*r[5] for r in rows))
