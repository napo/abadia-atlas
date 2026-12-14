"""Parametric profiles for the inferred wall apertures. Local grid units."""
from tools.spatial import save

def fit(sp):
    profiles=[]
    for i,(f,kind,axis,x,y,w,d,z,h,score) in enumerate(sp['holes']):
        sill=z+(.8 if kind=='window' else 0)
        crown=min(h-.42,z+(4.3 if kind=='window' else 4.5))
        jamb=.17
        radius=w/2-jamb
        if kind=='door':
            style,rise='lintel',0
        elif kind=='window':
            style,rise='pointed',1.45*radius
        else:
            rise=min(radius,crown-sill-2.25)
            style='round' if rise==radius else 'segmental'
        profiles.append([i+1,f,kind,axis,x,y,w,d,round(sill,4),round(crown-rise,4),
                         round(crown,4),h,jamb,.28 if kind=='window' else 0,style,score])
    save('Portals','id floor kind axis x y width depth sill spring crown cap jamb splay profile mask_coverage',profiles)
    sp['portals']=profiles
