from pathlib import Path
import json,csv,subprocess,collections
def calculate(data,geo,labels):
    view=Path('src/viewer.html').read_text()
    primitives=view[view.index('function quad('):view.index('@@CAMERA@@')]
    script='let tris=[];const data='+data+',[rooms,maps]='+geo+',labels='+labels+';\n'
    script+='const lookup=maps.map(m=>new Map(m.map(([x,y,h])=>[x+256*y,h])));\n'
    script+=primitives+Path('src/camera.js').read_text()+Path('src/components.js').read_text()+Path('src/fit.js').read_text()
    Path('work/solver.cjs').write_text(script+'\nconsole.log(JSON.stringify(fitAll()))')
    result=json.loads(subprocess.check_output(['node','work/solver.cjs'],timeout=90))
    assert len(result)==97 and sum(i['baseline'] for i in result.values())==5
    with open('docs/Reprojection.csv','w',newline='') as f:
        w=csv.writer(f);fields='n o t h baseline previous x y z swap scale fixed score margin status'.split()
        w.writerow('screen order type graphic_height baseline previous x y floor_height swap scale fixed_iou iou margin status'.split())
        for row in result.values():w.writerow([row.get(k) for k in fields])
    print(collections.Counter(i['status'] for i in result.values()))
    return result
