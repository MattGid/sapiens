"""Independent posed-mouth observations from three frontal references.

No source images are loaded, embedded, or uploaded. Pixel marks are approximate
manual annotations, not a scan, and the unit scale is assumed rig IPD 63.8 mm.
The mild and broad smiles must not be treated as neutral mouth geometry.
"""
import math
from statistics import median

REFS = [
    # pupil L/R, commissure L/R, central upper/lower inner lip, incisor pair L/R
    dict(view='A', pose='broad', pupils=((518,550),(725,555)), corners=((508,741),(732,746)), aperture=((624,744),(624,787)), incisors=((594,762),(654,764))),
    dict(view='B', pose='broad', pupils=((689,716),(966,720)), corners=((692,974),(965,977)), aperture=((829,975),(829,1031)), incisors=((779,997),(860,1001))),
    # Re-marked at native resolution (972 x 1267), not from the thumbnail.
    dict(view='C', pose='mild', pupils=((477,297),(579,296)), corners=((481,396),(579,399)), aperture=((536,395),(536,409)), incisors=((518,402),(551,403))),
]

def measurements(row, ipd=63.8):
    l,r=row['pupils']; dx,dy=r[0]-l[0],r[1]-l[1]
    length=math.hypot(dx,dy)
    if length<=0: raise ValueError('Pupils must be distinct')
    ux,uy=dx/length,dy/length
    scale=ipd/length
    def orient(p):
        x,y=p[0]-l[0],p[1]-l[1]
        return ((x*ux+y*uy)*scale,(-x*uy+y*ux)*scale)
    a,b=map(orient,row['corners']); u,v=map(orient,row['aperture']); i,j=map(orient,row['incisors'])
    return dict(width=b[0]-a[0],aperture=v[1]-u[1],corner_lift=(u[1]+v[1]-a[1]-b[1])/2,incisor_pair=j[0]-i[0])

if __name__=='__main__':
    for row in REFS:
        out=measurements(row)
        print(row['view'],row['pose'],{k:round(v,2) for k,v in out.items()})
    for pose in ('broad','mild'):
        group=[measurements(r) for r in REFS if r['pose']==pose]
        print(pose,'median (rig mm)',{k:round(median(d[k] for d in group),2) for k in group[0]})
