"""Camera/landmark stress test when expression cannot be identified independently.

Uses the existing hand marks, not photographs or a dense mesh. Runs a finite
ensemble of paired fits, comparing all marks with a neutral-safe selection.
No resulting parameters are automatically applied to the rig.
"""
import argparse, copy, json
from pathlib import Path
import numpy as np
from scipy.optimize import least_squares
from solve32 import base, sigma, cams, marks, project

# Existing view ordering: broad, mild, oblique partly open mouth, broad.
# Avoid using smile-dependent or beard-dependent landmarks to estimate neutral
# anatomy. The nose wings and nostrils can shift with facial expression.
# Test sensitivity, not statistical confidence in the unseen neutral surface.
EXPRESSION = np.ones((len(marks),len(cams)))
EXPRESSION[4:7,:] = [[.35,1,.6,.35],[.55,1,.65,.55],[.55,1,.65,.55]]
EXPRESSION[10:,:] = 0

def fit(prior, annotations, weights, initial=None):
    def residual(x, lock=False):
        c=x[:28].reshape(4,7); p=base if lock else x[28:].reshape(-1,3)
        result=[*((c-prior)/[.16,.22,.07,.35,15,12,500]).ravel(),*((p-base)/sigma).ravel()]
        for j,cam in enumerate(c):
            a=project(p,cam);b=project(p*[-1,1,1],cam)
            for i,(_,_,_,obs) in enumerate(annotations):
                if not weights[i,j]:continue
                o=obs[j];w=cam[3]*(1.2 if i<3 else 2.3 if i<7 else 4.5)
                if i in (11,12):w*=1.4
                w/=weights[i,j]
                if len(o)==4 and o[0]:result.extend((b[i]-o[:2])/w)
                result.extend((a[i]-o[-2:])/w)
        return np.asarray(result)
    if initial is None:
        c=least_squares(lambda x:residual(x,True),prior.ravel(),loss='soft_l1',max_nfev=50)
        initial=np.r_[c.x,base.ravel()]
    f=least_squares(residual,initial,loss='soft_l1',max_nfev=30)
    return f.x, f.cost

def main():
    parser=argparse.ArgumentParser();parser.add_argument('--trials',type=int,default=32)
    parser.add_argument('--output',type=Path,default=Path('pose_sensitivity.json'))
    args=parser.parse_args()
    if args.trials<1:parser.error('trials must be positive')
    all_weights=np.ones_like(EXPRESSION)
    nominal=[fit(cams,marks,w)[0] for w in (all_weights,EXPRESSION)]
    samples=[]
    for seed in range(args.trials):
        rng=np.random.default_rng(seed)
        prior=cams.copy();prior[:,6]*=np.exp(rng.normal(0,.115,4))
        obs=copy.deepcopy(marks)
        for i,(_,_,_,views) in enumerate(marks):
            for j,xy in enumerate(views):
                xy=np.array(xy);sd=cams[j,3]*(.48 if i<3 else 1.05 if i<7 else 1.9)
                obs[i][3][j]=tuple(np.where(xy==0,0,xy+rng.normal(0,sd,len(xy))))
        samples.append([fit(prior,obs,w,x)[0][28:].reshape(-1,3) for w,x in zip((all_weights,EXPRESSION),nominal)])
    s=np.asarray(samples);d=s-base[None,None,:,:]
    data={}
    for i,(name,*_) in enumerate(marks):
        a=np.percentile(d[:,0,i,:],[5,50,95],axis=0);b=np.percentile(d[:,1,i,:],[5,50,95],axis=0)
        data[name]={'all_marks_delta_p05_p50_p95':a.round(3).tolist(),'neutral_safe_delta_p05_p50_p95':b.round(3).tolist(),'neutral_safe_minus_all_median':np.median(d[:,1,i,:]-d[:,0,i,:],axis=0).round(3).tolist()}
        print(f'{name:9} all {a[1].round(2)} safe {b[1].round(2)}  safe 90% span {(b[2]-b[0]).round(2)}')
    args.output.write_text(json.dumps({'trials':args.trials,'note':'Sensitivity to assumed marking/lens noise and expression selection, not actual anatomical uncertainty. x=half width, y=height, z=depth. Units rig mm.','landmarks':data},indent=2)+'\n')

if __name__=='__main__':main()
