"""Ablate saturated jaw controls on the exact age-32 surface.

Do not treat a tiny bootstrap variance at a bound as evidence of anatomy.
This evaluates proposed relaxation only; no source images or runtime edits.
"""
import itertools
import re
from pathlib import Path
import numpy as np
from shape import P, cams, bounds, borders, basis
A=np.fromfile('runtime32.bin','d').reshape(-1,3)
tri=np.fromfile('triangles32.bin','I').reshape(-1,3)
rows=re.findall(r'^\s*\[([\d.,\s-]+)\],\s*$',Path('../../src/sapiens/shape32.ts').read_text(),re.M)
coeff=np.array([[float(x) for x in row.split(',')] for row in rows])
assert coeff.shape==(25,8)
# 2,3: lateral jaw, 8: vertical mandibular corner. All were saturated.
ids=[2,3,8]
# Basis is evaluated at the pre-shape mesh, matching the engine's field.
# Relaxation is outside the eye-contact zone; check exact rendered topology.
M=basis(P)[:,:,ids]*coeff[ids,7]
mask=(P[:,2]>23)&(P[:,1]>-111)&(np.abs(P[:,0])<79)
ends=np.cumsum([sum(1+bool(r) for _,l,r in view) for view in bounds])
def score(S):
    e=np.abs(borders(S[mask],cams))
    return np.array([x.mean() for x in np.split(e,ends[:-1])])
def normals(S):
    a,b,c=S[tri].transpose(1,0,2)
    return np.cross(b-a,c-a)
base=score(A)
n0=normals(A);area=np.linalg.norm(n0,axis=1)
assert np.isfinite(base).all()
results=[]
# Only test conservative relaxations; never widen the allowed correction.
for f in itertools.product([1.,.875,.75],repeat=3):
    S=A+M@(np.array(f)-1)
    e=score(S)
    n=normals(S)
    flips=int(((n*n0).sum(1)<0).sum())
    ratio=np.linalg.norm(n,axis=1)[area>1e-8]/area[area>1e-8]
    safe=flips==0 and ratio.min()>=.75 and np.isfinite(S).all()
    if safe:results.append((f,e,float(ratio.min())))
assert len(results)>0
print('jaw ablation baseline by view',base.round(3).tolist(),'safe candidates',len(results))
held=[]
for j in range(4):
    train=np.arange(4)!=j
    # Prefer baseline when the gain is smaller than annotation precision.
    f,e,r=min(results,key=lambda x:np.mean(x[1][train])+.1*sum(1-v for v in x[0]))
    held.append(e[j])
    print('jaw held-out',j,'strength',f,'before/after',round(base[j],3),round(e[j],3))
f,e,r=min(results,key=lambda x:np.mean(x[1])+.1*sum(1-v for v in x[0]))
print('jaw full-view candidate',f,e.round(3).tolist(),'min relative area',round(r,4))
print('jaw eligible for visual review', bool(np.mean(held)<np.mean(base)-.1 and sum(np.array(held)<base-.05)>=3 and np.max(e-base)<.1 and f!=(1.,1.,1.)))
