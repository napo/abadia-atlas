"""Illustrative wear from representative shortest routes, in local cell units."""
from collections import Counter, defaultdict
from base64 import b64encode
import numpy as np
from scipy.ndimage import distance_transform_edt, gaussian_filter
from tools.spatial import save

def fit(sp):
    P=sp['routing']['points']
    start=sp['routing']['start']
    hits=Counter()
    for mask in (0,31):
        prev={start:None}
        order=[start]
        byzone=defaultdict(list)
        for i in order:
            byzone[P[i][4]].append(i)
            for j in P[i][6]:
                if j not in prev and P[j][5]&(1<<mask):
                    prev[j]=i
                    order.append(j)
        for ids in byzone.values():
            x,y=[sum(P[i][a] for i in ids)/len(ids) for a in (1,2)]
            i=min(ids,key=lambda i:(P[i][1]-x)**2+(P[i][2]-y)**2)
            while i is not None:
                f,X,Y=P[i][:3]
                hits[f,X,Y]+=1
                i=prev[i]
    out=np.zeros((3,256,256,4),dtype='uint8')
    zones=np.full(out.shape[:3],-1,dtype='int16')
    for f,x,y,kind in sp.pop('_finishes'):zones[f,y,x]=kind
    for f,L in enumerate(sp['floors']):
        h=np.full((256,256),-1,dtype=float)
        for x,y,z in L:h[y,x]=z
        nearest=distance_transform_edt(h<0,return_distances=False,return_indices=True)
        out[f,:,:,0]=h[tuple(nearest)]
        density=np.zeros_like(h)
        for (l,x,y),v in hits.items():
            if l==f:density[y-1:y+1,x-1:x+1]+=v*.25
        density=gaussian_filter(density,.95)
        out[f,:,:,1]=np.rint(255*np.minimum(1,np.log1p(density)/3))
        out[f,:,:,2]=np.where(h>=0,255,0)
        # Extend the finish to adjacent wall faces, without filling distant voids.
        dist,idx=distance_transform_edt(zones[f]<0,return_indices=True)
        out[f,:,:,3]=np.where(dist<=2,zones[f][tuple(idx)],0)
    # Sparse scanline runs keep the source offer small.
    runs=[]
    for f,level in enumerate(out):
        for y,row in enumerate(level):
            ends=np.nonzero(np.any(row[1:]!=row[:-1],axis=1))[0]+1
            start=0
            for end in [*ends,256]:
                runs.extend([int(end-start-1),*map(int,row[start])])
                start=end
    sp['wear']=b64encode(bytes(runs)).decode()
    save('Wear','floor x y route_count',[[*key,v] for key,v in sorted(hits.items())])
    print('Wear anchors',len(hits),len(sp['wear']))
