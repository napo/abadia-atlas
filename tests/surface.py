import csv,json
from html.parser import HTMLParser
from pathlib import Path
class Check(HTMLParser):
    def __init__(self):
        super().__init__();self.ids=set();self.tabs=set()
    def handle_starttag(self,tag,attrs):
        attrs=dict(attrs)
        if 'id' in attrs:
            assert attrs['id'] not in self.ids,attrs['id']
            self.ids.add(attrs['id'])
        if 'data-mode' in attrs:self.tabs.add(int(attrs['data-mode']))
page=Path('docs/offline.html').read_text()
check=Check();check.feed(page)
assert check.tabs==set(range(6))
assert {'extent','doorPanel','showDoors','doorSet','evidence','floorReport','routePanel'}<=check.ids
sp=json.JSONDecoder().raw_decode(page.split('const spatial=')[1])[0]
cells,edges,period=sp['surface']
assert len(set(tuple(c[:3]) for c in cells))==len(cells)
floors={(f,x,y) for f,level in enumerate(sp['floors']) for x,y,z in level}
assert all((f,x,y) in floors and 13<=m<=16 for f,x,y,m in cells)
assert all(3<=hits<=5 and abs(dx)+abs(dy)==1 for f,n,k,x,y,dx,dy,z,hits in edges)
with open('docs/FloorProjection.csv') as table:
    scores=list(csv.reader(table))[1:]
assert len(scores)==len(period)==93
for row in scores:
    n,a,b,c,d,e=map(int,row)
    assert c<=min(a,b) and max(d,e)<=c
    assert sp['floorCheck'][str(n)]==[a,b,c,d,e]
print('OK',len(cells),len(edges),len(scores))
