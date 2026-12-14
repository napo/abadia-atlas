"""Finite pose search with joint binary assignment."""
import json,subprocess,csv
from pathlib import Path
import numpy as np
from scipy.optimize import milp,LinearConstraint,Bounds
from scipy.sparse import coo_matrix

def optimize(pool,audit,chosen,js):
    old={(n,o):shift for f,n,o,k,shift,b in chosen}
    payload=[[r[1],r[2],[p[2] for p in opts]+([old[r[1],r[2]]] if (r[1],r[2]) in old else [])] for r,opts in zip(audit,pool)]
    Path('work/options.json').write_text(json.dumps(payload))
    targets=Path('work/geometry.cjs').read_text().split('const targets=')[1].split(';')[0]
    raster=Path('src/calibrate.js').read_text().split('const seen=new Set()')[1].split('const nativeU=')[0]
    Path('work/inverse.cjs').write_text(js+'\nconst targets='+targets+';\nfunction raster(mesh,points){const seen=new Set()'+raster.replace('row.mesh','mesh')+'return seen}\n'+Path('src/inverse.js').read_text())
    scores=json.loads(subprocess.check_output(['node','work/inverse.cjs']))
    Path('work/scores.json').write_text(json.dumps([pool,audit,chosen,scores]))
    return assign(pool,audit,old,scores)

def assign(pool,audit,old,scores):
    groups=[]; choices=[]; before=[]
    for i,(r,opts,vals) in enumerate(zip(audit,pool,scores)):
        anchor=old.get(tuple(r[1:3]))
        base=vals[-1] if anchor is not None else None
        before.append(base)
        unique={}
        for v,(cost,b,s) in zip(vals,opts):
            if v<(base if base is not None else .20):continue
            utility=v-.008*cost-.02*abs(s[3]/r[5]-1)
            key=tuple(b)
            if key not in unique or utility>unique[key][0]:unique[key]=(utility,v,b,s)
        ranked=sorted(unique.values(),reverse=True)
        picks=ranked[:24]+[p for p in ranked[24:] if p[3]==anchor]
        groups.append(list(range(len(choices),len(choices)+len(picks))))
        choices.extend((i,*p) for p in picks)
    rows=[];cols=[];lower=[]
    def add(indices,minimum=0):
        rows.extend([len(lower)]*len(indices));cols.extend(indices);lower.append(minimum)
    for i,group in enumerate(groups):add(group,int(before[i] is not None))
    for j,(i,_,_,b,_) in enumerate(choices):
        for k in range(j):
            other=choices[k]
            if i==other[0]:continue
            a=other[3]
            if all(a[d]<b[d+3]-1e-6 and b[d]<a[d+3]-1e-6 for d in range(3)):add([k,j])
    A=coo_matrix((np.ones(len(rows)),(rows,cols)),shape=(len(lower),len(choices)))
    sol=milp([-p[1] for p in choices],integrality=1,bounds=Bounds(0,1),
             constraints=LinearConstraint(A.tocsr(),lower,1),options={'mip_rel_gap':0})
    assert sol.success,sol.message
    result=[];report=[]
    for i,r in enumerate(audit):
        f,n,o,t,k=r[:5]; base=before[i]
        pick=next((choices[j] for j in groups[i] if sol.x[j]>.5),None)
        detail=[None]*6
        if pick:
            _,_,v,b,s=pick
            result.append([f,n,o,k,s,b])
            detail=[v,s[3],90*s[7],(b[0]+b[3])/2,(b[1]+b[4])/2,b[2]]
            status='retained' if base is not None else 'recovered'
        else:status='conflict' if groups[i] else 'low_iou' if pool[i] else 'unsupported'
        report.append([f,n,o,t,k,status,len(pool[i]),len(groups[i]),base,*detail])
    from tools.spatial import save
    save('Inverse','floor screen order type family status candidates shortlist old_iou new_iou scale rotation_deg x y z',report)
    print('Inverse',len(result),sum(map(len,pool)))
    return result
