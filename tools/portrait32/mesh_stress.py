"""Inspect local triangle compression; no reference images required."""
import json
import numpy as np
orig=np.fromfile('original.bin','d').reshape(-1,3)
base=np.fromfile('v2.bin','d').reshape(-1,3)
fitted=np.fromfile('runtime32.bin','d').reshape(-1,3)
tri=np.fromfile('triangles32.bin','I').reshape(-1,3)
region=np.fromfile('regions32.bin',dtype=np.uint16)
names=json.load(open('region_names32.json'))
def norm(p):
    a,b,c=p[tri].transpose(1,0,2)
    return np.cross(b-a,c-a)
a,b,c=map(norm,(orig,base,fitted))
area=lambda n:np.linalg.norm(n,axis=1)
A,B,C=map(area,(a,b,c))
# Tiny source triangles can produce extreme ratios without meaningful distortion.
valid=B>1e-7
ratio=C/np.maximum(B,1e-12)
bad=np.flatnonzero(valid&(ratio<.25))
print('triangles below 25 percent baseline area',len(bad))
assert len(bad)==0, 'Severe local triangle compression in portrait correction'
for k in bad[np.argsort(ratio[bad])[:12]]:
    p=base[tri[k]].mean(axis=0)
    print('compression',round(ratio[k],4),'base area mm2',round(B[k]/2,6),
          'center',p.round(2).tolist(),'region',[names[i] for i in region[tri[k]]],
          'original-relative ratio',round(C[k]/max(A[k],1e-12),4))
# Absolute angular changes and stretch relative to the original age blend.
for label,n0,n1 in [('base to final',b,c),('original to final',a,c)]:
    d=np.sum(n0*n1,axis=1)/np.maximum(area(n0)*area(n1),1e-12)
    ang=np.degrees(np.arccos(np.clip(d,-1,1)))
    print(label,'normal angle p95/p99/max',np.percentile(ang,[95,99,100]).round(2).tolist())
