"""Check whether fitted anatomy survives plausible annotation and lens uncertainty."""
from pathlib import Path
from datetime import datetime, timezone
import time, copy, os
import solve32 as camera
import shape as surface
import numpy as np
from scipy.optimize import least_squares
import json, hashlib
out=Path(os.environ.get('FIT_OUTPUT','ensemble'))
out.mkdir(exist_ok=True)
cutoff=datetime.fromisoformat(os.environ['FIT_UNTIL']).timestamp()
obs=copy.deepcopy(camera.marks)
prior=camera.cams.copy()
initial=np.r_[surface.cams.ravel(),surface.sol['p'].ravel()]
orig=copy.deepcopy(surface.bounds)
limit=int(os.environ.get('FIT_MAX_TRIALS','0'))
# Never combine checkpoints from different model/annotation versions.
seed_offset=int(os.environ.get('FIT_SEED_OFFSET','0'))
if seed_offset<0:raise ValueError('FIT_SEED_OFFSET must be nonnegative')
digest=hashlib.sha256()
for name in ('ensemble.py','shape.py','outline.py','solve32.py','v2.bin','solution.npz'):
 with open(name,'rb') as f:
  for block in iter(lambda:f.read(1<<20),b''):digest.update(block)
metadata={'input_sha256':digest.hexdigest(),'seed_offset':seed_offset}
meta=out/'input.json'
if meta.exists():
 if json.loads(meta.read_text())!=metadata:raise ValueError('Checkpoint inputs changed; choose a fresh FIT_OUTPUT')
elif (out/'samples.jsonl').exists():
 raise ValueError('Legacy checkpoint without input signature; choose a fresh FIT_OUTPUT')
else:
 meta.write_text(json.dumps(metadata)+'\n')
samples=[]
if (out/'samples.jsonl').exists():
 samples=[json.loads(s) for s in (out/'samples.jsonl').read_text().splitlines() if s]
if any(row.get('seed')!=seed_offset+i for i,row in enumerate(samples)):
 raise ValueError('Checkpoint seed sequence is inconsistent')
print('ensemble seed offset',seed_offset,'prior trials',len(samples),flush=True)
while time.time()<cutoff-12 and (not limit or len(samples)<limit):
 seed=seed_offset+len(samples)
 rng=np.random.default_rng(seed)
 camera.cams[:,6]=prior[:,6]*np.exp(rng.normal(0,.115,4))
 for i,(_,_,_,views) in enumerate(obs):
  for j,xy in enumerate(views):
   sd=prior[j,3]*(.48 if i<3 else 1.05 if i<7 else 1.9)
   camera.marks[i][3][j]=tuple(np.where(np.array(xy)==0,0,np.array(xy)+rng.normal(0,sd,len(xy))))
 fit=least_squares(camera.loss,initial,loss='soft_l1',max_nfev=18)
 c=fit.x[:28].reshape(4,7)
 if time.time()>=cutoff-5:break
 target=fit.x[28:].reshape(-1,3)
 for j,rows in enumerate(orig[:3]):
  # Correlated error along an occluding edge plus per-row marking noise.
  bias=rng.normal(0,.7,2)
  surface.bounds[j]=[(y,*np.where(np.array([l,r])==0,0,np.array([l,r])+c[j,3]*(bias+rng.normal(0,.55,2)))) for y,l,r in rows]
 x=surface.fit_surface(c,target)
 if not np.isfinite(x).all():raise ValueError('invalid fit')
 with (out/'samples.jsonl').open('a') as f:
  row=dict(seed=seed,controls=x.tolist(),landmarks=target.tolist(),cameras=c.tolist())
  f.write(json.dumps(row)+'\n')
 samples.append(row)
 if len(samples)<=5 or len(samples)%20==0 or (limit and len(samples)==limit):
  vals=np.array([s['controls'] for s in samples])
  stats=np.percentile(vals,[5,50,95],axis=0).T
  np.savetxt(out/'summary.tmp',stats,fmt='%.5f',header=f'{len(samples)} samples, p05 median p95')
  (out/'summary.tmp').replace(out/'summary.txt')
  print(datetime.now(timezone.utc),len(samples),flush=True)
