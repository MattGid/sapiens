from shape import *
x=np.load("coeff.npy")
d=np.fromfile("projected.bin","d").reshape(-1,3)-P
tri=Q[:,[0,1,2,2,3,0]].reshape(-1,3)
def area(p):
 a,b,c=p[tri].transpose(1,0,2);return np.cross(b-a,c-a)
a=area(P);b=area(P+d)
norm=lambda v:np.linalg.norm(v,axis=1)
print('flips',((a*b).sum(1)<0).sum(),'ratio',np.percentile(norm(b)/np.maximum(1.e-8,norm(a)),[0,1,50,99,100]),'max delta',abs(d).max(0))
if not np.all(np.isfinite(d)) or np.any((a*b).sum(1)<0):
 raise RuntimeError('non-finite positions or inverted triangles')
for label,surface in [('pre-fit',P),('deployed',P+d)]:
 residual=abs(borders(surface[(P[:,2]>23)&(P[:,1]>-111)&(abs(P[:,0])<79)],cams))
 print(label,'mean absolute error in rig units',residual.mean(),'by view',[round(float(e.mean()),3) for e in np.split(residual,[20,36,51])])
