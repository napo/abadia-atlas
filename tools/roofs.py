"""Conservative roof candidates over flat strips between facing walls."""
from collections import defaultdict, Counter
from tools.spatial import save

def fit(sp):
    choices=[]
    for f,level in enumerate(sp['facades']):
        W={(x,y):h for x,y,h in level}
        G={(x,y):h*.6 for x,y,h in sp['floors'][f]}
        above={(x,y) for x,y,h in sp['floors'][f+1]+sp['walls'][f+1]} if f<2 else set()
        avoid={(x,y) for l,x,y,*_ in sp['stairs'] if f in (l,l+1)}
        for a in range(2):
            def pt(i,j):return (j,i) if a else (i,j)
            runs=defaultdict(list)
            for x,y in W:
                i,j=(y,x) if a else (x,y)
                for w in range(3,13):
                    end=pt(i+w+1,j)
                    if end not in W:continue
                    cells=[pt(i+k,j) for k in range(1,w+1)]
                    if any(p not in G or p in above or p in avoid for p in cells):continue
                    floor=G[cells[0]];z=min(W[x,y],W[end])
                    if any(G[p]!=floor for p in cells) or z-floor<3.6:continue
                    runs[i+1,w,floor].append((j,z))
            for (i,w,floor),seq in runs.items():
                group=[]
                for j,z in sorted(seq)+[(999,0)]:
                    if group and group[-1][0]!=j-1:
                        if len(group)>=4:
                            y=group[0][0];length=len(group)
                            choices.append((w*length,f,a,*pt(i,y),w,length,round(min(t[1] for t in group),3)))
                        group=[]
                    group.append((j,z))
    taken=set();out=[]
    for area,f,a,x,y,w,d,h in sorted(choices,reverse=True):
        cells={(f,x+(j if a else i),y+(i if a else j)) for i in range(w) for j in range(d)}
        if cells & taken:continue
        if any(F==f and b[5]-6.6*f>h-.1 and x<b[3] and x+(d if a else w)>b[0] and y<b[4] and y+(w if a else d)>b[1] for F,n,o,k,s,b in sp['refined']):continue
        taken.update(cells);out.append([f,a,x,y,w,d,h])
    save('Roofs','floor axis x y span length spring',out)
    sp['roofs']=out
    print('Roofs',len(out),Counter(v[0] for v in out))
