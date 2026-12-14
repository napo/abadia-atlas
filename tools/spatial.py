"""Global constraint pass in CPC world coordinates. Joint assignment uses SciPy."""
import math,json,csv,subprocess,collections
from pathlib import Path
D=((1,0),(0,1),(-1,0),(0,-1))
def save(name,headers,rows):
    with open('docs/'+name+'.csv','w',newline='') as fp:
        w=csv.writer(fp);w.writerow(headers.split());w.writerows(rows)

def solve(rooms,maps,instances,geometry):
    # Collect actual calibrated prototype extents and their unconstrained anchors.
    js=Path('work/solver.cjs').read_text().split('console.log(JSON.stringify(fitAll()))')[0]
    js+='\nconst geometry='+json.dumps(geometry)+';\nfunction geometricModel'+Path('src/geometry-ui.js').read_text().split('function geometricModel')[1].split('function geometryInfo')[0]
    js+="""
    let candidates=[];
    for(const row of data){
      const [t,n,f,o,c,u,v,p,q,h]=row;
      if(![9,10,19,20,30,31,32,69,70,74,76,77].includes(t))continue;
      tris=[];geometricModel(row,true);
      const points=tris.flatMap(t=>t.slice(2)),bounds=[0,1,2].map(k=>{const values=points.map(pt=>pt[k]);return [Math.min(...values),Math.max(...values)]});
      const [a,b]=cpcAxes(0,0,(4-c)%4),[i,j]=cpcAxes(.5,.5,(4-c)%4);
      candidates.push([t,n,f,o,h,bounds,i-a,j-b])
    }
    console.log(JSON.stringify(candidates))
    """
    Path('work/anchors.cjs').write_text(js)
    cand=json.loads(subprocess.check_output(['node','work/anchors.cjs']))
    pos={n:(16*x,16*y) for f,x,y,n in rooms}
    ids={(f,x,y):n for f,x,y,n in rooms}
    def room(f,x,y):return ids.get((f,int(x//16),int(y//16)))
    G=[{(x,y):h for x,y,h in layer} for layer in maps]
    # The two strips on the entry platform are supports for the four columns.
    for p,v in G[0].items():
        if room(0,*p)==23 and v==15:G[0][p]=0
    zbase=[0,11,22]
    transitions=[];shared=set();landing=set()
    for f in (0,1):
        a,b=G[f:f+2]
        for (x,y),h in a.items():
            if h!=13 or b.get((x,y))!=2:continue
            for dx,dy in D:
                before=(x-dx,y-dy);after=(x+dx,y+dy)
                if a.get(before)==12 and b.get(before)==1 and b.get(after)==3:
                    transitions.append([f,x,y,dx,dy,room(f,x,y),room(f+1,x,y),zbase[f]+h])
                    shared.update([(f+1,x,y),(f+1,*before)])
                    landing.update([(f,x,y),(f,*before),(f+1,*after)])
                    break
    save('Stairs','floor x y dx dy from_screen to_screen absolute_level',transitions)
    coincident=[]
    for f in (0,1):
        for (x,y),h in G[f].items():
            if h<14 and h==11+G[f+1].get((x,y),99) and (f+1,x,y) not in shared:
                coincident.append([f,x,y,h,room(f,x,y),room(f+1,x,y)])
                shared.add((f+1,x,y))
    save('Coincident','lower_floor x y lower_height lower_screen upper_screen',coincident)
    seams=[];walls=[];floors=[];wallmaps=[]
    for f,g in enumerate(G):
        # Shared roofline for cardinally connected obstacle cells.
        heights={};left={p for p,v in g.items() if v>=14}
        for seed in sorted(left):
            if seed not in left:continue
            left.remove(seed);component=[seed];rim=[]
            for x,y in component:
                for dx,dy in D:
                    p=x+dx,y+dy
                    if p in left:left.remove(p);component.append(p)
                    elif g.get(p,14)<14:rim.append(g[p])
            top=max(rim,default=0)*.6+5
            for x,y in component:
                cap=top
                if f<2:
                    above=G[f+1].get((x,y),14)
                    if above<14:cap=min(cap,(11+above)*.6-.15)
                heights[x,y]=round(cap,3)
        wallmaps.append(heights)
        walls.append([[x,y,z] for (x,y),z in sorted(heights.items())])
        floors.append([[x,y,h] for (x,y),h in sorted(g.items()) if h<14 and (f,x,y) not in shared])
        for (x,y),a in g.items():
            for dx,dy in D[:2]:
                b=g.get((x+dx,y+dy))
                if b is None or room(f,x,y)==room(f,x+dx,y+dy):continue
                kind='wall' if min(a,b)>=14 else 'edge' if max(a,b)>=14 else 'level' if a==b else 'step' if abs(a-b)==1 else 'drop'
                seams.append([f,room(f,x,y),room(f,x+dx,y+dy),x,y,dx,dy,a,b,kind])
    save('Seams','floor screen_a screen_b x y dx dy height_a height_b kind',seams)
    # Generate alternatives near the calibrated camera ray, then pack the
    # candidates across all rooms, longest supported structural groups first.
    instances_by_key={(r[1],r[3]):r for r in instances}
    pool=[];proposals=[];audit=[];occupied=[];chosen=[]
    for t,n,f,o,h,bounds,sx,sy in cand:
        g=G[f];X,Y=pos[n];record=geometry['details'][str(n)+'-'+str(o)]
        x0,y0=[sum(v)/2 for v in bounds[:2]];w,d,H=[b-a for a,b in bounds]
        kind='columns' if t in (9,10) else 'arcade' if t in (19,20) else 'window' if t in (31,32) else 'furniture'
        # Floor-to-ceiling height for a window is constrained separately from the wall-top graphic.
        scale=0.88 if n==22 and t==10 else 1
        if kind=='window':scale=min(1,4/H)
        initial=scale;pool.append([]);old=[]
        for turn in (0,1):
            for factor in ((1,.9,.8,1.1) if turn else (0,1,.9,.8,1.1)):
                scale=initial*(factor or 1)
                w,d,H=[b-a for a,b in bounds]
                if turn:w,d=d,w
                options=pool[-1]
                w*=scale;d*=scale;H*=scale
        
                for z in range(14):
                    if h!=None and abs(h-z)>2 and kind!='window':continue
                    u=X+x0+sx*(z-(h or 0));v=Y+y0+sy*(z-(h or 0))
                    if n==23 and t==9:u=X+(12.5 if instances_by_key[n,o][5]==15 else 3.5);v=Y+12.5
                    if n==22 and t==10:u=X+(1 if instances_by_key[n,o][5]==20 else 15);v=Y+10.5
                    for a in range(round(2*u)-6,round(2*u)+7):
                        for b in range(round(2*v)-6,round(2*v)+7):
                            x,y=a/2,b/2
                            if g.get((int(x),int(y)))!=z:continue
                            dist=math.hypot(x-u,y-v)
                            if dist>3.1:continue
                            x1,x2=x-w/2,x+w/2;y1,y2=y-d/2,y+d/2
                            footprint=[(i,j) for i in range(math.floor(x1),math.ceil(x2)) for j in range(math.floor(y1),math.ceil(y2))]
                            if any(g.get(p)!=z or (f,*p) in shared or (f,*p) in landing for p in footprint):continue
                            lift=0
                            if kind=='window':
                                lift=.5
                                # Require backing along the entire long side.
                                horizontal=w>=d
                                backed=False
                                for sign in (-1,1):
                                    start,end=(x1,x2) if horizontal else (y1,y2)
                                    edge=(y1 if sign<0 else y2) if horizontal else (x1 if sign<0 else x2)
                                    row=math.floor(edge)+(-1 if sign<0 else 1)
                                    if sign<0 and edge==math.floor(edge):row=math.floor(edge)-1
                                    if abs((row+(sign<0))-edge)>.55:continue
                                    if all(wallmaps[f].get((i,row) if horizontal else (row,i),0)>=z*.6+lift+H for i in range(math.floor(start),math.ceil(end))):
                                        backed=True
                                        if factor:break
                                if not backed:continue
                                gap=(row+(sign<0))-edge-sign*.045
                                if horizontal:y+=gap;y1+=gap;y2+=gap
                                else:x+=gap;x1+=gap;x2+=gap
                                footprint=[(i,j) for i in range(math.floor(x1),math.ceil(x2)) for j in range(math.floor(y1),math.ceil(y2))]
                                if any(g.get(p)!=z or (f,*p) in shared or (f,*p) in landing for p in footprint):continue
                            bottom=(11*f+z)*.6+lift;top=bottom+H
                            if f<2 and any(G[f+1].get(p,14)<14 and (11*(f+1)+G[f+1][p])*.6-.12<top for p in footprint):continue
                            box=[x1,y1,bottom,x2,y2,top]
                            cost=dist+.25*abs(z-h) if h is not None else dist+.05*z
                            target_list=options if factor else []
                            target_list.append((cost,box,[x-X-x0,y-Y-y0,z*.6+lift-bounds[2][0],scale,x0,y0,bounds[2][0],turn]))
                            if not factor and dist<=1.8 and abs(a-round(2*u))<=3 and abs(b-round(2*v))<=3:old.append(target_list[-1])
        options=old;scale=initial
        audit.append([f,n,o,t,kind,scale,len(options),'unsupported',None,None,None,None])
        if options:proposals.append((kind=='furniture',len(options),-record['after'],len(audit)-1,options))
    for _,_,_,ix,options in sorted(proposals):
        r=audit[ix];f,n,o,t,kind=r[:5];r[7]='conflict'
        for cost,box,shift in sorted(options):
            if any(all(box[j]<other[j+3]-1e-6 and other[j]<box[j+3]-1e-6 for j in range(3)) for other in occupied):continue
            occupied.append(box)
            chosen.append([f,n,o,kind,shift,box])
            r[7:]=['placed',round(cost,4),round((box[0]+box[3])/2,4),round((box[1]+box[4])/2,4),round(box[2],4)]
            break
    save('Placements','floor screen order type family scale alternatives status cost centre_x centre_y base_z',audit)
    print('Global',len(transitions),collections.Counter(r[-1] for r in seams),collections.Counter(r[7] for r in audit),collections.Counter(r[3] for r in chosen))
    from tools.inverse import optimize
    refined=optimize(pool,audit,chosen,js.split('let candidates=[]')[0])
    return dict(refined=refined,coincident=coincident,walls=walls,floors=floors,stairs=transitions,objects=chosen,seams=seams)
