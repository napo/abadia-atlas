"""Generate a schematic, register it on the Atlas grid, and sample cell centres."""
import csv,json
from pathlib import Path
from collections import Counter
def run():
    root=Path('docs')
    screens={(int(r['x']),int(r['y'])):r['room'] for r in csv.DictReader(open(root/'Schermate.csv')) if r['floor']=='2'}
    zones=[f for f in json.loads((root/'Spaces.geojson').read_text())['features'] if f['properties']['level_id']==2]
    shapes=[]
    for k in range(4):
        def add(kind,ps):
            shapes.append((kind,[(56+a,72+b) for x,y in ps for a,b in [[(x,y),(-y,x),(-x,-y),(y,-x)][k]]]))
        hull=[(24,16),(38,20),(40,32),(32,40),(20,38),(16,24)]
        centre=[(22,16),(28,20),(30,26),(26,30),(20,28),(16,22),(16,16)]
        add('Eptagono',centre)
        for i in range(5):add('Esterno',[hull[i],hull[i+1],centre[i+1],centre[i]])
        for sign in (-1,1):
            add('Esterno',[(16,0),(24,0),(24,16*sign),(16,8*sign)])
            add('Pozzo',[(8,0),(16,0),(16,8*sign),(8,4*sign)])
        for swap in (False,True):
            def reflect(ps):return [(y,x) if swap else (x,y) for x,y in ps]
            add('Cieca',reflect([(16,8),(24,16),(16,16),(12,12)]))
            add('Pozzo',reflect([(8,4),(16,8),(12,12),(6,6)]))
    assert Counter(t for t,p in shapes)==dict(Eptagono=4,Esterno=28,Pozzo=16,Cieca=8)
    def cells(poly):
        xs,ys=zip(*poly)
        for j in range(int(min(ys)),int(max(ys))):
            y=j+.5
            hits=sorted(a+(y-b)*(c-a)/(d-b) for (a,b),(c,d) in zip(poly,poly[1:]+poly[:1]) if (b>y)!=(d>y))
            for l,r in zip(hits[::2],hits[1::2]):
                for i in range(int(l),int(r)+1):
                    if l<=i+.5<r:yield (i,j)
    game=set()
    for f in zones:
        g=f['geometry']
        for rings in ([g['coordinates']] if g['type']=='Polygon' else g['coordinates']):
            patch=set()
            for ring in rings:patch.symmetric_difference_update(cells([(x,-y) for x,y in ring]))
            game.update(patch)
    assert len(game)==sum(z['properties']['cells'] for z in zones)
    def path(p):return 'M'+' '.join(f'{x},{y}' for x,y in p)+'Z'
    labels=[];eco=set();rows=[];lines=[];features=[]
    for n,(kind,p) in enumerate(shapes,1):
        a=set(cells(p));assert not eco&a;eco.update(a)
        ids=sorted({screens[x//16,y//16] for x,y in a if (x//16,y//16) in screens})
        row=dict(id=n,kind=kind,cells=len(a),shared=len(game&a),screens=' '.join(ids))
        rows.append(row)
        features.append(dict(type='Feature',properties=row,geometry=dict(type='Polygon',coordinates=[[[x,-y] for x,y in p+[p[0]]]])))
        x,y=[sum(v)/len(v) for v in zip(*p)]
        labels.append((x,y))
        lines.append(f'<g><title>{n} · {kind} · {len(a&game)}/{len(a)} celle in comune</title><path d="{path(p)}" fill="#ffca72" fill-opacity="{.34 if kind=="Eptagono" else .05}" stroke="#ffca72" stroke-width=".27"/><text x="{x}" y="{y+.55}">{n}</text></g>')
    (root/'EcoPlan.geojson').write_text(json.dumps(dict(type='FeatureCollection',features=features)))
    with open(root/'EcoComparison.csv','w') as stream:
        w=csv.DictWriter(stream,fieldnames=rows[0]);w.writeheader();w.writerows(rows)
    def raster(mask):
        return ''.join(f'M{x},{y}h1v1h-1Z' for x,y in sorted(mask))
    grid=''
    for (x,y),v in screens.items():
        u,w=max(((16*x+a,16*y+b) for a,b in [(3,2),(13,2),(3,14),(13,14)]),key=lambda pt:min(((pt[0]-i)/2)**2+(pt[1]-j)**2 for i,j in labels))
        grid+=f'<rect x="{16*x}" y="{16*y}" width="16" height="16" fill="none" stroke="#bfd3df" stroke-width=".18"/><rect x="{u-2.5}" y="{w-1.3}" width="5" height="2.6" rx=".45" fill="#163548"/><text x="{u}" y="{w+.55}" fill="#9fe7ff">{v}</text>'
    svg=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="14 30 84 84" font-family="sans-serif" font-size="1.75" text-anchor="middle" fill="#fff5df" role="img" aria-label="Pianta comparata della biblioteca">
    <rect x="14" y="30" width="84" height="84" fill="#10242e"/>
    <g id="libGame" fill="#267e7c"><path d="{raster(game)}"/></g>
    <g id="libEco">{''.join(lines)}</g><g id="libGrid" pointer-events="none">{grid}</g></svg>'''
    (root/'Library.svg').write_text(svg)
    totals=[len(game),len(eco),len(game&eco),len(game-eco),len(eco-game),len(zones)]
    print('Library',totals)
    return (Path('src/library.html').read_text()+'@@SPLIT@@'+Path('src/library.js').read_text()).replace('@@PLAN@@',svg).replace('@@ROWS@@',json.dumps(rows)).replace('@@TOTALS@@',json.dumps(totals))
