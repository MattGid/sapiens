"""Leave-one-view-out landmark calibration; camera fitted only to anchor marks.
No image files, mesh edits or runtime changes. All distances are model-scale.
"""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().with_name('portrait32')))
import numpy as np
from scipy.optimize import least_squares
import solve32 as camera

anchors=(0,1,2,7,8,9)
nasal=(3,4,5,6)
oral=(10,11,12)
cp=np.array([.16,.22,.07,.35,15,12,500])

def residual(c,p,j,ids,weighted=True):
    a=camera.project(p,c);b=camera.project(p*[-1,1,1],c)
    r=[]
    for i in ids:
        o=camera.marks[i][3][j]
        w=c[3]*(1.2 if i<3 else 2.3 if i<7 else 4.5) if weighted else c[3]
        if weighted and i in (11,12):w*=1.4
        if len(o)==4 and o[0]:r.append((b[i]-o[:2])/w)
        r.append((a[i]-o[-2:])/w)
    return np.asarray(r)

def train(views,ids):
    def f(x):
        c=x[:28].reshape(4,7);p=x[28:].reshape(-1,3)
        return np.r_[((c-camera.cams)/cp).ravel(),((p-camera.base)/camera.sigma).ravel(),*(residual(c[j],p,j,ids).ravel() for j in views)]
    return least_squares(f,np.r_[camera.cams.ravel(),camera.base.ravel()],loss='soft_l1',max_nfev=75).x[28:].reshape(-1,3)

def evaluate(p,j):
    def f(c):return np.r_[(c-camera.cams[j])/cp,residual(c,p,j,anchors).ravel()]
    c=least_squares(f,camera.cams[j],loss='soft_l1',max_nfev=50).x
    return [np.linalg.norm(residual(c,p,j,ids,False),axis=1).mean() for ids in (anchors,nasal,oral)]

full=train(range(4),range(len(camera.marks)))
for j in range(4):
    views=[i for i in range(4) if i!=j]
    fitted=train(views,range(len(camera.marks)))
    pose=train(views,range(10))
    print('held-out view',j,'anchor/nose/oral mean error')
    for tag,p in [('prior',camera.base),('all-view (not held out)',full),('three-view',fitted),('three-view no oral targets',pose)]:
        print(tag,np.round(evaluate(p,j),3),'nasal tip delta',np.round(p[3]-camera.base[3],3),'chin delta',np.round(p[10]-camera.base[10],3))
