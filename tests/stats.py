import csv,statistics
r=list(csv.DictReader(open('docs/Geometry.csv')))
i=list(csv.DictReader(open('docs/GeometryInstances.csv')))
for l,a,b in [(r,'test_baseline','test_iou'),([x for x in i if x['split']=='test'],'baseline_iou','calibrated_iou')]:
 l=[x for x in l if x[b]]
 d=[float(x[b])-float(x[a]) for x in l]
 print(len(l),statistics.mean(float(x[a]) for x in l),statistics.mean(float(x[b]) for x in l),sum(x>0 for x in d),sum(x<0 for x in d))
for t in r:
 assert not {x['screen'] for x in i if x['type']==t['type'] and x['split']=='train'} & set(t['held_out_screens'].split('/'))
