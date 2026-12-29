"""Measure nose landmarks on the exact V2 runtime mesh, not the template prior.

Camera alignment uses eye corners and approximate ear landmarks only; the nose
is never used to calibrate a camera in this diagnostic. No photos are loaded.
The 4-view leave-one-out fit tests generalization, not anatomical ground truth.
"""
import json
import numpy as np
from scipy.optimize import least_squares
from solve32 import cams, marks, project

idx=json.load(open('landmarks32.json'))
P=np.fromfile('runtime32.bin','d').reshape(-1,3)
pre=np.fromfile('v2.bin','d').reshape(-1,3)
# bilateral landmark order = screen-left (negative x), then screen-right.
anchors={1:['en_R','en_L'],2:['ex_R','ex_L'],7:['k_sa_R','k_sa_L'],
         8:['k_pa_R','k_pa_L'],9:['k_sba_R','k_sba_L']}
nose={3:['prn'],4:['al_R','al_L'],6:['sn']}
# Avoid pupil-as-skeletal-anchor: gaze differs across the portraits.
def observations(groups,j):
    for i,names in groups.items():
        xy=np.asarray(marks[i][3][j],float).reshape(-1,2)
        if len(xy)!=len(names):raise ValueError((i,j))
        for name,obs in zip(names,xy):
            if not obs[0]:continue
            yield i,idx[name],obs

def align(j):
    prior=cams[j]; data=list(observations(anchors,j))
    # Ear annotations are weaker correspondences than canthi; account for that.
    def fun(c):
        r=[*((c-prior)/[.18,.25,.08,.5,22,18,550])]
        for i,k,o in data:
            err=(project(P[k:k+1],c)[0]-o)/prior[3]
            r.extend(err/(1.8 if i<3 else 6.0))
        return np.asarray(r)
    lo=prior+[-.6,-.7,-.3,-prior[3]*.5,-120,-120,-prior[6]*.6]
    hi=prior+[.6,.7,.3,prior[3]*.6,120,120,prior[6]*1.5]
    return least_squares(fun,prior,bounds=(lo,hi),loss='soft_l1',max_nfev=100).x
C=np.array([align(j) for j in range(4)])
# Limited, independent perturbations around the nose. No changes to runtime.
# y,z of tip; lateral width and depth of alae; y,z of columella/base.
def basis(points):
    x,y,z=points.T
    a=np.abs(x); t=np.minimum(a/4,1); u=a*t*(2-t)
    fade=lambda q: np.clip(q,0,1)**2*(3-2*np.clip(q,0,1))
    gate=fade((z-86)/14)*fade((5-y)/13)*fade((y+43)/12)
    rows=[(0,-17,124,12,12,16,1),(0,-17,124,12,12,16,2),
          (17,-22,103,9,9,13,0),(17,-22,103,9,9,13,2),
          (0,-28,108,9,8,13,1),(0,-28,108,9,8,13,2)]
    out=np.zeros((len(points),3,len(rows)))
    for i,(cx,cy,cz,wx,wy,wz,d) in enumerate(rows):
        v=np.exp(-((u-cx)/wx)**2-((y-cy)/wy)**2-((z-cz)/wz)**2)*gate
        if d==0:v*=np.sign(x)*fade(a/10)
        out[:,d,i]=v
    return out

data=[(j,i,k,o) for j in range(4) for i,k,o in observations(nose,j)]
ids=np.array([k for _,_,k,_ in data])
pts=P[ids]; M=basis(pts)
# Mild frontal and oblique views have stronger evidential weight for nose shape.
view_w=np.array([.5,1.,.9,.5])
def errors(x,point_set=pts):
    p=point_set+M@x
    return np.array([(project(p[n:n+1],C[j])[0]-o)/C[j,3]
                     for n,(j,i,k,o) in enumerate(data)])
def score(e,mask):
    return float(np.mean(np.linalg.norm(e[mask],axis=1)))
def fit(mask):
    w=np.array([view_w[j]*(.7 if i in (4,6) else 1.) for j,i,k,o in data])
    def fun(x):
        return np.r_[(errors(x)[mask]*w[mask,None]/2.0).ravel(),x/1.25]
    return least_squares(fun,np.zeros(6),bounds=(-2,2),loss='soft_l1').x
zero=np.zeros(6); allmask=np.ones(len(data),bool); base_error=errors(zero)
print('nose projection error, actual runtime vs previous field',
      round(score(base_error,allmask),3),round(score(errors(zero,pre[ids]),allmask),3))
held=[]
for j in range(4):
    mask=np.array([d[0]!=j for d in data]); x=fit(mask)
    before=score(base_error,~mask);after=score(errors(x),~mask)
    held.append((before,after))
    print('held-out view',j,'baseline/candidate',round(before,3),round(after,3))
x=fit(allmask)
candidate=P+basis(P)@x
tri=np.fromfile('triangles32.bin','I').reshape(-1,3)
def normals(p):
    a,b,c=p[tri].transpose(1,0,2)
    return np.cross(b-a,c-a)
flips=int(np.sum(np.sum(normals(candidate)*normals(P),axis=1)<0))
assert np.isfinite(candidate).all()
print('candidate controls',np.round(x,3).tolist(),'triangle flips',flips)
print('held-out mean',np.mean(held,axis=0).round(3).tolist(),
      'full fit',round(score(errors(x),allmask),3))
# Advisory only: the neutral mesh is not an exact match for photographed smiles.
# Require multiple independent improvements, no flips, and visual animation review.
print('candidate eligible for further review',
      flips==0 and sum(a>b for a,b in held)>=3 and np.mean(held,axis=0)[1]<np.mean(held,axis=0)[0])
