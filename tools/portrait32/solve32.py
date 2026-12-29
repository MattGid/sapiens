import numpy as np
from scipy.spatial.transform import Rotation
from scipy.optimize import least_squares
# mm, positive toward camera. One midline or bilateral control.
# coords on 465px frontal, 290px unglassed, 600px three-quarter, full frontal.
marks=[
 ('pupil',[32,16,86.6],[.1,.1,.1],[(162,194,322,197),(113,138,215,137),(47,77,198,76),(689,716,966,720)]),
 ('canthus',[16,12,88],[1.2,1.5,1.3],[(201,201,284,204),(142,142,191,141),(0,0,150,87),(753,725,896,728)]),
 ('outer',[46,14,78],[2,2,2],[(124,195,365,202),(88,141,241,139),(24,83,241,84),(622,718,1032,724)]),
 ('nose',[0,-13,126.8],[.01,4,5],[(247,273),(168,189),(10,187),(823,847)]),
 ('wing',[20,-20,100],[2,3,4],[(198,280,296,282),(142,194,194,195),(0,0,135,210),(743,866,906,868)]),
 ('nostril',[11,-23,112],[2,3,4],[(223,287,275,291),(155,198,186,198),(0,0,92,215),(782,883,873,883)]),
 ('base',[0,-28,107],[.01,3,4],[(247,297),(169,203),(55,221),(825,894)]),
 ('earTop',[84,24,0],[3,4,5],[(26,195,431,204),(8,143,272,143),(0,0,542,60),(521,676,1189,729)]),
 ('earEdge',[90,10,-4],[3,4,5],[(16,234,441,230),(1,164,282,167),(0,0,585,121),(496,755,1216,765)]),
 ('lobe',[76,-33,5],[3,4,5],[(52,315,414,324),(30,219,268,220),(0,0,477,239),(542,921,1171,930)]),
 ('chin',[0,-95,105],[.01,4,5],[(244,482),(169,326),(49,424),(829,1240)]),
 ('lip',[0,-47,110],[.01,4,4],[(243,334),(166,226),(44,273),(827,956)]),
 ('labial',[0,-69,102],[.01,4,5],[(244,412),(167,278),(60,377),(828,1105)]),
]
base=np.array([m[1] for m in marks]);sigma=np.array([m[2] for m in marks])
cams=np.array([[0,.06,0,2.5,242,195,1900],[0,.22,0,1.62,164,137,1800],[0,-.9,0,3.6,120,76,2400],[0,-.08,0,4.34,828,718,1100]])
def project(p,cam):
 rx,ry,rz,s,u,v,d=cam
 a=(p-[0,16,86.6])@Rotation.from_euler('xyz',[rx,ry,rz]).as_matrix().T
 return a[:,:2]*[s,-s]*d/(d-a[:,2:])+[u,v]
def loss(x,lock=False):
 c=x[:28].reshape(4,7);p=base if lock else x[28:].reshape(-1,3)
 errs=[*((c-cams)/[.16,.22,.07,.35,15,12,500]).ravel(),*((p-base)/sigma).ravel()]
 for j,cam in enumerate(c):
  a=project(p,cam);b=project(p*[-1,1,1],cam)
  for i,(name,_,_,obs) in enumerate(marks):
   O=obs[j];w=cam[3]*(1.2 if i<3 else 2.3 if i<7 else 4.5)
   if i in (11,12):w*=1.4
   if len(O)==4 and O[0]:errs.extend((b[i]-O[:2])/w)
   errs.extend((a[i]-O[-2:])/w)
 return np.array(errs)
if __name__=='__main__':
 c=least_squares(lambda x:loss(x,True),cams.ravel(),loss='soft_l1',max_nfev=50)
 fit=least_squares(loss,np.r_[c.x,base.ravel()],loss='soft_l1',max_nfev=70)
 p=fit.x[28:].reshape(-1,3)
 print(c.cost,fit.cost,fit.x[:28].reshape(4,7).round(3))
 for i,m in enumerate(marks):print(m[0],p[i].round(2),(p[i]-base[i]).round(2))
 np.savez('solution.npz',p=p,c=fit.x[:28].reshape(4,7))
