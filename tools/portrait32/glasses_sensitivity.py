"""Camera-only stress test, no images, no runtime writes.
Vary unknown apparent optical baseline in the two glasses views.
This is a deliberately bounded hypothetical sensitivity, not a prescription fit.
"""
import copy, itertools
import numpy as np
from scipy.optimize import least_squares
import solve32 as camera

original=copy.deepcopy(camera.marks)
c0=least_squares(lambda x:camera.loss(x,True),camera.cams.ravel(),loss='soft_l1',max_nfev=50)
nominal=least_squares(camera.loss,np.r_[c0.x,camera.base.ravel()],loss='soft_l1',max_nfev=70)
assert np.isfinite(nominal.x).all()
p0=nominal.x[28:].reshape(-1,3)

def perturb(j,ipd,mag):
    pupil=np.array(original[0][3][j],float).reshape(2,2)
    center=pupil.mean(axis=0)
    for i in range(3):
        xy=np.array(original[i][3][j],float).reshape(2,2)
        # Separate inter-eye apparent displacement and per-lens magnification.
        out=center+(pupil-center)*(1+ipd)+(xy-pupil)*(1+mag)
        camera.marks[i][3][j]=tuple(out.ravel())

def check_unmodified_views(x):
    cams=x[:28].reshape(4,7);pts=x[28:].reshape(-1,3)
    scores=[]
    for j in (1,2):
        a=camera.project(pts,cams[j]);b=camera.project(pts*[-1,1,1],cams[j]);errors=[]
        for i in range(3,11):
            o=original[i][3][j]
            if len(o)==4 and o[0]:errors.append(np.linalg.norm(b[i]-o[:2])/cams[j,3])
            errors.append(np.linalg.norm(a[i]-o[-2:])/cams[j,3])
        scores.append(float(np.mean(errors)))
    return scores
rows=[]
for d0,d3,mag in itertools.product((-.04,0,.04),(-.04,0,.04),(-.05,0,.05)):
    camera.marks=copy.deepcopy(original)
    perturb(0,d0,mag);perturb(3,d3,mag)
    fit=least_squares(camera.loss,nominal.x,loss='soft_l1',max_nfev=35)
    assert np.isfinite(fit.x).all()
    rows.append({'ipd0':d0,'ipd3':d3,'mag':mag,'cost':float(fit.cost),'delta':(fit.x[28:].reshape(-1,3)-p0).tolist(),'unglassed':check_unmodified_views(fit.x)})
camera.marks=original
D=np.array([r['delta'] for r in rows]);s=np.array([r['unglassed'] for r in rows]);names=[m[0] for m in original]
print('baseline',nominal.cost,'unglassed same-fit error',check_unmodified_views(nominal.x))
print('trials',len(rows),'unglassed min/max',s.min(axis=0).round(3),s.max(axis=0).round(3))
for i,name in enumerate(names):
    print(name,'nominal',p0[i].round(3),'delta min',D[:,i].min(axis=0).round(3),'max',D[:,i].max(axis=0).round(3))
print('No runtime modification; bounds are hypotheses, not measured optical corrections.')
