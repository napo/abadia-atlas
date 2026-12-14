"""Orthographic surface evidence, kept separate from obstacle and routing data."""
from collections import Counter,defaultdict
from tools.spatial import save
import math

def run(sp,rooms,data,trace,inspect_block):
    groups=defaultdict(list)
    for r in data:groups[r[1]].append(r)
    audits=[];placements=[];floorcells=[];byroom={};comparison=[]
    masks=[{(x,y):h for x,y,h in layer} for layer in sp['floors']]
    caps=[{(x,y):z for x,y,z in layer} for layer in sp['facades']]
    exclude={(f,x+i,y+j) for f,k,a,x,y,w,d,*_ in sp['holes'] for i in range(d if a else w) for j in range(w if a else d)}
    for f,rx,ry,n in rooms:
        X,Y=16*rx,16*ry;c=groups[n][0][4]
        floor={};rails=set();trim=set();votes=Counter()
        for t,_,_,o,*_ in groups[n]:
            if t not in (1,2,3,4,7,8,13,14,15,16,21,22,36,38,52,54):continue
            pixels=inspect_block(trace[n][o-1][1])
            if 13<=t<=16:floor.update(dict.fromkeys(pixels,t))
            elif t in (7,8,36,38,54):rails.update(pixels)
            elif t in (3,4):
                # Estimate the vertical period of masonry using distinct color pairs.
                sample=list(pixels.items())[::13]
                scores=[]
                for lag in (3,4,5,6,7,8):
                    vals=[pixels[x,y+lag]==v for (x,y),v in sample if (x,y+lag) in pixels]
                    if len(vals)>=48:scores.append((sum(vals)/len(vals),-lag))
                if scores:votes[-max(scores)[1]]+=len(sample)
            else:trim.update(pixels)
        period=votes.most_common(1)[0][0] if votes else 0
        def project(i,j,z):
            i-=X;j-=Y
            p,q=((i,j),(16-j,i),(16-i,16-j),(j,16-i))[c]
            return math.floor(256+8*(p-q)),math.floor(100+4*(p+q-z/.6))
        G=masks[f];W=caps[f];counts=Counter();before=after=tests=0;added=Counter()
        rendered={}
        for x in range(X,X+16):
            for y in range(Y,Y+16):
                p=x,y
                if p in G:
                    z=G[p]*.6
                    samples=Counter(floor.get(project(x+i,y+j,z)) for i in (.25,.75) for j in (.25,.75))
                    samples.pop(None,None)
                    motif=0
                    if samples and max(samples.values())>=2:
                        motif=samples.most_common(1)[0][0];counts[motif]+=1;floorcells.append([f,x,y,motif])
                    # Orthographic top-face raster at native resolution, nearest surface wins.
                    u0,v0=project(x+.5,y+.5,z)
                    for j in range(-4,4):
                        for i in range(-8,8):
                            if abs(i+.5)+2*abs(j+.5)>8:continue
                            key=u0+i,v0+j
                            if 128<=key[0]<384 and 64<=key[1]<224 and rendered.get(key,(-1,))[0]<=z:
                                rendered[key]=(z,motif or (0,14,16)[f])
                    for u,v in ((.5,.5),(.125,.375),(.875,.625)):
                        target=floor.get(project(x+u,y+v,z))
                        if target:
                            prior=(0,14,16)[f];tests+=1;before+=target==prior;after+=target==(motif or prior)
                if p in exclude:continue
                for dx,dy in ((1,0),(0,1),(-1,0),(0,-1)):
                    q=x+dx,y+dy
                    if q not in G or q in exclude:continue
                    start=x+(dx==1);side=y+(dy==1)
                    if p in G and G[p]-G[q]>=2:
                        kind='rail';mask=rails;low=G[p]*.6;high=low+1.05
                    elif p in W:
                        kind='trim';mask=trim;low=G[q]*.6+.45;high=W[p]-.12
                    else:continue
                    if not mask or high<=low:continue
                    scores=[]
                    for k in range(1+int((high-low)/.15)):
                        z=low+k*.15
                        score=sum(project(start+abs(dy)*t,side+abs(dx)*t,z) in mask for t in (.1,.3,.5,.7,.9))
                        scores.append((score,z))
                    hits,z=max(scores)
                    if hits<3 or sum(a>=2 for a,_ in scores)<2:continue
                    if kind=='rail':z=low
                    placements.append([f,n,kind,x,y,dx,dy,round(z,3),hits]);added[kind]+=1
        reference={k:v for k,v in floor.items() if 128<=k[0]<384 and 64<=k[1]<224}
        common=set(reference)&set(rendered)
        a=sum(reference[k]==(0,14,16)[f] for k in common)
        b=sum(reference[k]==rendered[k][1] for k in common)
        comparison.append([n,len(reference),len(rendered),len(common),a,b])
        audits.append([f,n,*[counts[t] for t in range(13,17)],period,added['rail'],added['trim'],tests,before,after])
        byroom[n]=period
    sp['floorCheck']={r[0]:r[1:] for r in comparison}
    sp['surface']=[floorcells,placements,byroom]
    save('FloorProjection','screen reference_pixels model_pixels common_pixels old_pattern_hits new_pattern_hits',comparison)
    save('Surfaces','floor screen stripes check grid rosette brick_period_px rail_edges trim_edges check_samples baseline_matches fitted_matches',audits)
    save('SurfaceEdges','floor screen kind x y dx dy base hits',placements)
    print('Surface',len(floorcells),Counter(r[2] for r in placements),Counter(byroom.values()),[sum(r[i] for r in audits) for i in (-3,-2,-1)])
