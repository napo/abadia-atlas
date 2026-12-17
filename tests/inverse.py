import csv,json,statistics
from pathlib import Path
text=Path('docs/offline.html').read_text()
model=json.JSONDecoder().raw_decode(text.split('const spatial=')[1])[0]
rows=list(csv.DictReader(open('docs/Inverse.csv')))
old={(n,o) for f,n,o,*_ in model['objects']}
new={(n,o):b for f,n,o,k,s,b in model['refined']}
assert len(rows)==128 and len(old)==42 and old<=new.keys()
assert len(new)==len(model['refined'])==61
for r in rows:
    key=int(r['screen']),int(r['order'])
    assert bool(r['old_iou'])==(key in old)
    assert bool(r['new_iou'])==(key in new)
    if key in new:
        b=new[key]
        assert float(r['old_iou'] or .20)<=float(r['new_iou'])<=1
        for axis,v in zip('xyz',[(b[0]+b[3])/2,(b[1]+b[4])/2,b[2]]):
            assert abs(float(r[axis])-v)<1e-8
for field in ('old_iou','new_iou'):
    print(field,statistics.mean(float(r[field]) for r in rows if r['old_iou']))
