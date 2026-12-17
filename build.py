"""Reproduce the atlas from local, hash-checked inputs. Python 3.11+."""
from pathlib import Path
import json,csv,hashlib,re,os,sys,collections
os.chdir(Path(__file__).resolve().parent)
P=Path
if '--cached' in sys.argv:
    from tools.cached_build import rebuild
    rebuild()
    sys.exit(0)
for directory in ['docs','work']:P(directory).mkdir(exist_ok=True)
for line in P('SHA256SUMS').read_text().splitlines():
    digest,name=line.split()
    if not P(name).exists() or hashlib.sha256(P(name).read_bytes()).hexdigest()!=digest:
        sys.exit('Missing or unexpected file: '+name+' (see INSTRUCTION.md)')
d=P('input/abadia.dsk').read_bytes()
from tools.cpc import read_banks, screen_index, write_trace
m,bank=read_banks(d)
rows=screen_index(m)
blocks=[]
for p in (0x18a00,0x18f00,0x19080):
    layer=[]
    while m[p]!=255:
        t,x,y,w,h=m[p:p+5]
        if not t&8:w,h=w>>4,w&15
        layer.append([t&7,t>>4,x,y,w+1,h+1])
        p+=5 if t&8 else 4
    blocks.append(layer)
graph=[]
a=0x1c000
for n in range(116):
    i=a+1;layer=[]
    while i<a+m[a] and m[i]!=255:
        t,x,y,h=m[i:i+4]
        layer.append([t>>1,x&31,y&31,x>>5,y>>5,h if t&1 else None])
        i+=3+(t&1)
    a+=m[a];graph.append(layer)
for name,obj in [('blocks',blocks),('rows',rows),('graph',graph)]:
    P('work/'+name+'.json').write_text(json.dumps(obj))
write_trace(m,graph,'work/trace')
def _round(o):
 if isinstance(o,float):return round(o,4)
 if isinstance(o,list):return [_round(v) for v in o]
 if isinstance(o,dict):return {k:_round(v) for k,v in o.items()}
 return o
def compact(o):return json.dumps(_round(o),ensure_ascii=False,separators=(',',':'))
rooms=[];maps=[];instances=[];trace={}
for line in P('work/trace').read_text().splitlines():
    key,*args=line.split()
    if key=='R':seq=trace[int(args[0])]=[]
    elif key=='B':seq.append((int(args[0]),[]))
    else:seq[-1][1].append(tuple(map(int,line.split())))
roomcsv=['floor,room,x,y,camera,viewer']
for f,layer in enumerate(blocks):
    g={}
    for t,h,x,y,w,l in layer:
        for i in range(w):
            for j in range(l):g[x+i,y+j]=h+[0,i,-j,-i,j,0][t]
    cells=[]
    for y,row in enumerate(rows[f*15:f*15+15]):
        for x,n in enumerate(row):
            if not n and (f,x,y)!=(0,4,3):continue
            show=n not in (58,59) and (f,x,y)!=(0,5,5)
            cam=2*(x%2)+(x%2^y%2)
            roomcsv.append(f'{f},{n},{x},{y},{cam},{int(show)}')
            if not show:continue
            rooms.append([f,x,y,n])
            cells.extend([i,j,g.get((i,j),0)] for i in range(x*16,x*16+16) for j in range(y*16,y*16+16))
            assert len(graph[n])==len(trace[n])
            for o,(t,u,v,a,b,h) in enumerate(graph[n]):
                typ,pts=trace[n][o];assert t==typ
                xy=sorted(set((i,j) for i,j,z in pts))
                instances.append([t,n,f,o+1,cam,u,v,a,b,h,len(pts),xy])
    maps.append(cells)
P('docs/Schermate.csv').write_text('\n'.join(roomcsv))
labels={}
for line in P('src/labels.txt').read_text().splitlines():
    ids,family,confidence,name=line.split('|')
    for i in ids.split():labels[int(i)]=[family,confidence,name]
assert set(labels)=={r[0] for r in instances}
assert (len(rooms),len(instances),len(labels),sum(i[10] for i in instances))==(93,2493,82,60002)
with open('docs/Blocchi.csv','w',newline='') as fp:
    writer=csv.writer(fp);writer.writerow('tipo stanza piano ordine camera x y p1 p2 quota operazioni celle_distinte famiglia confidenza interpretazione'.split())
    for r in instances:writer.writerow(r[:-1]+[len(r[-1])]+labels[r[0]])
with open('docs/Tipi.csv','w',newline='') as fp:
    writer=csv.writer(fp);writer.writerow('tipo famiglia confidenza interpretazione istanze stanze piani con_quota forme_distinte operazioni min_larghezza max_larghezza min_altezza max_altezza esempio ordine'.split())
    for t in sorted(labels):
        l=[i for i in instances if i[0]==t]
        shapes=set()
        for i in l:
            x,y=zip(*i[-1]);shapes.add(tuple((u-min(x),v-min(y)) for u,v in i[-1]))
        wh=[[max(p[j] for p in shape)+1 for shape in shapes] for j in (0,1)]
        ex=sorted(l,key=lambda i:i[10])[3*len(l)//4]
        writer.writerow([t,*labels[t],len(l),len(set(i[1] for i in l)),'/'.join(map(str,sorted(set(i[2] for i in l)))),sum(i[9]!=None for i in l),len(shapes),sum(i[10] for i in l),*sum(([min(h),max(h)] for h in wh),[]),ex[1],ex[3]])
from src.entrance import T
geo=compact([rooms,maps])
overview=P('src/overview.html').read_text().replace('@@MAPS@@',geo)
from tools.solve import calculate
fits=calculate(compact(instances),geo,compact(labels))
with open('src/previous.csv') as old,open('docs/Calibration.csv','w',newline='') as report:
    writer=csv.writer(report)
    writer.writerow('screen order type old_iou new_iou delta old_status new_status'.split())
    for row in csv.DictReader(old):
        fit=fits[row['screen']+'-'+row['order']]
        fit['prior']=float(row['iou'])
        writer.writerow([fit['n'],fit['o'],fit['t'],fit['prior'],fit['score'],round(fit['score']-fit['prior'],5),row['status'],fit['status']])
html=P('src/viewer.html').read_text()
for name,value in dict(CAMERA=P("src/camera.js").read_text(),COMPARE=P("src/compare.js").read_text().replace("@@FITS@@",compact(fits)),MAPS=geo,OVERVIEW=compact(overview).replace('</','<\\/'),INSTANCES=compact(instances),ENTRANCE=compact(T),ARCH=P('src/architecture.js').read_text(),COMPONENTS=P('src/components.js').read_text(),LABELS=compact(labels)).items():
    assert '@@'+name+'@@' in html
    html=html.replace('@@'+name+'@@',value)

print('OK',collections.Counter(v[1] for v in labels.values()),len(set(v[0] for v in labels.values())),'families')
# Reproduce the analytical evidence for manual review without saving game sprites.
def inspect_tile(n):
    tile=bank[0x300+32*n:0x320+32*n]
    return [(v>>(7-j)&1)+2*(v>>(3-j)&1) for v in tile for j in range(4)]
palette=[inspect_tile(i) for i in range(256)]
def inspect_block(ops):
    visible={}
    for x,y,n in ops:
        for i,k in enumerate(palette[n]):
            if k!=(1 if n>=128 else 2):
                visible[(x*16+i%16,y*8+i//16)]=k
    return visible
targets={}
with open('docs/Evidenze.csv','w',newline='') as stream:
    writer=csv.writer(stream)
    writer.writerow('tipo stanza ordine pixel0 pixel1 pixel2 pixel3 area_bbox larghezza_px altezza_px'.split())
    for r in instances:
        vis=inspect_block(trace[r[1]][r[3]-1][1])
        targets[str(r[1])+'-'+str(r[3])]=sorted({(x//4-4*r[5],y//2-4*r[6]) for x,y in vis})
        freq=collections.Counter(vis.values())
        w=h=0
        if vis:
            x,y=zip(*vis)
            w=max(x)-min(x)+1;h=max(y)-min(y)+1
        writer.writerow([r[0],r[1],r[3],*[freq[i] for i in range(4)],w*h,w,h])
import runpy;runpy.run_path('tools/review.py')

from tools.geometry import run
geometry=run(targets)
html=html.replace('@@GEOMETRY_UI@@',P('src/geometry-ui.js').read_text().replace('@@GEOMETRY@@',compact(geometry)))
from tools.spatial import solve
spatial=solve(rooms,maps,instances,geometry)
from tools.walls import run as fit_walls
fit_walls(rooms,spatial,instances,targets)
from tools.facades import fit as profile_fit
profile_fit(spatial)
from tools.continuity import audit
audit(rooms,spatial)
from tools.spaces import run as segment
from tools.gis import export
from tools.roofs import fit as roof_fit
roof_fit(spatial)
from tools.ceilings import fit as ceiling_fit
ceiling_fit(spatial)
from tools.surfaces import run as surfaces
surfaces(spatial,rooms,instances,trace,inspect_block)
plan=P('src/spaces.html').read_text().replace('@@DATA@@',segment(rooms,maps,spatial,instances))
P('docs/Spaces.html').write_text(plan)
export()
from tools.continuity import reconstruct
reconstruct(spatial)
from tools.interiors import fit as fit_interior
fit_interior(spatial)
from tools.weather import fit as fit_weather
fit_weather(spatial)
html=html.replace('@@SPACES@@',compact(plan).replace('</','<\\/'))
html=html.replace('@@GLOBAL@@',P('src/global.js').read_text().replace('@@SPATIAL@@',compact(spatial)))
html=html.replace("function globalModel(refit,joined=-1){",P("src/routes.js").read_text()+"\nfunction globalModel(refit,joined=-1){")
html=html.replace('@@SURFACE@@',P('src/surface.js').read_text())
html=html.replace('@@EXTERIOR@@',P('src/exterior.js').read_text())
html=html.replace('@@WORKSPACE@@',P('src/workspace.js').read_text())
html=html.replace('@@UX@@',P('src/atlas.css').read_text())
html=html.replace('@@CRAFT@@',P('src/craft.js').read_text()+'\n'+P('src/glb.js').read_text()).replace('function column(x,y,z,h){','function column(x,y,z,h){if(stoneDetail)return carvedColumn(x,y,z,h);')
from tools.library_plan import run as library_plan
dialog,libjs=library_plan().split('@@SPLIT@@')
from tools.labyrinth import run as maze_run
maze=maze_run(spatial['routing'])
libjs=P('src/symbols.js').read_text()+'\n'+P('src/maze.js').read_text().replace('@@MAZEDATA@@',compact(maze))+'\n'+libjs
dialog=dialog.replace('<g id="libGrid"',P('src/maze.svg').read_text()+'<g id="libGrid"')
html=html.replace('@@LIBDIALOG@@' ,dialog).replace('@@LIBJS@@',libjs)
html=html.replace('@@UNITYHTML@@',(P('src/unified.html').read_text()+P('src/landscape.html').read_text()+P('src/welcome.html').read_text())).replace('@@UNITYJS@@',(P('src/unified.js').read_text()+'\n'+P('src/ceilings.js').read_text()+'\n'+P('src/facades.js').read_text()))
import base64
three=P('vendor/three.module.min.js').read_text().replace('</script','<\\/script')  # plain text, no base64 overhead
panel=P('src/engine.html').read_text().replace('@@THREE@@',three)
html=html.replace('@@ENGINEPANEL@@',panel).replace('@@ENGINEJS@@',(P('src/furniture.js').read_text()+'\n'+P('src/stone.js').read_text()+'\n'+P('src/lighting.js').read_text()+'\n'+P('src/atmosphere.js').read_text()+'\n'+P('src/weather.js').read_text()+'\n'+P('src/medieval.js').read_text()+'\n'+P('src/engine.js').read_text()+'\n'+P('src/i18n-en.js').read_text()+'\n'+P('src/i18n.js').read_text()+'\n'+P('src/welcome.js').read_text()+'\n'+P('src/registry.js').read_text()+'\n'+P('src/journey.js').read_text()))
html=html.replace('@@ROUTEPANEL@@',P('src/route-map.html').read_text()).replace('const routing=spatial.routing;',P('src/route-map.js').read_text()+'\nconst routing=spatial.routing;')
html=html.replace('@@PANJS@@',P('src/pan.js').read_text()).replace('@@VISIT@@',P('src/visit.html').read_text()).replace('@@VISITJS@@',(P('src/refectory.js').read_text()+'\n'+P('src/church.js').read_text()+'\n'+P('src/courts.js').read_text()+'\n'+P('src/landings.js').read_text()+'\n'+P('src/stairs.js').read_text()+'\n'+P('src/interiors.js').read_text()+'\n'+P('src/visit.js').read_text()+'\n'+P('src/terrain.js').read_text()+'\n'+P('src/landscape.js').read_text()+'\n'+P('src/visitor.js').read_text()+'\n'+P('src/visitor-sprites.js').read_text()))
from html import escape as escape_notice
notice='Abadía Atlas · original software · SPDX-License-Identifier: AGPL-3.0-or-later\nSee the accompanying release ZIP for corresponding source and build instructions. Third-party works and derived data are excluded from this grant.\n\nThree.js\n'+P('vendor/THREE-LICENSE.txt').read_text()+'\n'+P('LICENSE').read_text()
html=html.replace('@@NOTICES@@',escape_notice(notice))
from tools.source_bundle import archive
icon=P('src/favicon.svg').read_bytes()
P('docs/favicon.svg').write_bytes(icon)
html=html.replace('@@FAVICON@@',base64.b64encode(icon).decode()).replace('@@SOURCES@@',base64.b64encode(archive()).decode())
P('docs/offline.html').write_text(html)
from tools.web_build import build_web
build_web()
# the painted 3D visitor models are fetched by the page on a web server (see assets/characters/README.md)
P('docs/assets/characters').mkdir(parents=True,exist_ok=True)
for g in P('assets/characters').glob('*-3d.glb'):P('docs/assets/characters',g.name).write_bytes(g.read_bytes())
runpy.run_path('tools/report.py')
