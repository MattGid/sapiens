from shape import *
# Validate the real rendered triangulation, not an assumed quad diagonal.
actual=np.fromfile("projected.bin","d").reshape(-1,3)
runtime=np.fromfile("runtime32.bin","d").reshape(-1,3)
original=np.fromfile("original.bin","d").reshape(-1,3)
tri=np.fromfile("triangles32.bin","I").reshape(-1,3)
assert P.shape==actual.shape==runtime.shape==original.shape
assert len(tri)>0 and tri.max()<len(P)
used=np.unique(tri)
assert np.isfinite(actual).all() and np.isfinite(runtime).all()
runtime_error=np.max(np.abs(runtime[used]-actual[used]))
print('runtime vs offline max axis error, mm',runtime_error)
assert runtime_error<.0005,'Runtime field differs from verified portrait'
def area(p):
 a,b,c=p[tri].transpose(1,0,2);return np.cross(b-a,c-a)
a=area(P);b=area(actual);o=area(original)
norm=lambda v:np.linalg.norm(v,axis=1)
flips=((a*b).sum(1)<0).sum()
print('actual render triangle flips',flips,'area ratio',np.percentile(norm(b)/np.maximum(1.e-8,norm(a)),[0,1,50,99,100]),'max delta',abs(actual-P).max(0))
print('original-relative flips, pre-fit and final',((o*a).sum(1)<0).sum(),((o*b).sum(1)<0).sum())
assert flips==0,'Inverted render triangles relative to the pre-fit surface'
for label,surface in [('pre-fit',P),('deployed',actual)]:
 residual=abs(borders(surface[(P[:,2]>23)&(P[:,1]>-111)&(abs(P[:,0])<79)],cams))
 print(label,'mean absolute error in rig units',residual.mean(),'by view',[round(float(e.mean()),3) for e in np.split(residual,[20,36,51])])
