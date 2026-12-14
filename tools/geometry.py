import csv,json,subprocess
from pathlib import Path
def run(targets):
    script=Path('work/solver.cjs').read_text().split('console.log(JSON.stringify(fitAll()))')[0]
    script+='\nconst targets='+json.dumps(targets,separators=(',',':'))+';\n'+Path('src/calibrate.js').read_text()
    Path('work/geometry.cjs').write_text(script+'\nconsole.log(JSON.stringify(calibrate()))')
    result=json.loads(subprocess.check_output(['node','work/geometry.cjs'],timeout=300))
    assert len(result['fitted'])==82 and len(result['details'])==2493
    with open('docs/Geometry.csv','w',newline='') as file:
        w=csv.writer(file)
        w.writerow('type screens train test sx sy sz swap u0 up uq v0 vp vq train_iou test_baseline test_iou held_out_screens'.split())
        for t,r in result['fitted'].items():
            w.writerow([t,r['screens'],r['train'],r['test'],*r['params'],*r['coeff'][0],*r['coeff'][1],r['trainIoU'],r['baseIoU'],r['testIoU'],'/'.join(map(str,r['hold']))])
    with open('docs/GeometryInstances.csv','w',newline='') as file:
        w=csv.writer(file);w.writerow('type screen order split baseline_iou calibrated_iou origin_u origin_v'.split())
        for r in result['details'].values():w.writerow(list(r.values()))
    return result
