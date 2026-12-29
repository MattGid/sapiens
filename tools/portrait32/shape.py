from outline import *
# Gaussian centres, extents, displacement axis (0 lateral, 1 vertical, 2 depth), regularizer sigma
controls=np.array([
[50,50,80,28,30,45,0,2],[55,-17,68,22,27,34,0,3],[57,-49,55,26,26,41,0,4],[43,-73,63,27,23,46,0,3.7],[31,-89,73,24,21,41,0,2.2],
[36,-15,92,24,20,24,2,4],[33,-41,91,23,23,29,2,3],[33,-63,83,22,19,27,2,3],[42,-78,71,25,24,32,1,2.5],[0,-95,99,25,19,26,1,2],[0,-94,99,25,18,22,2,3],
[0,-10,124,13,13,14,1,3],[0,-12,124,13,15,14,2,3],[15,-20,106,10,10,15,0,2],[14,-22,107,11,9,15,2,3],[0,-28,108,8,7,12,1,2],[0,4,111,10,14,12,2,2],
[47,13,78,13,13,17,2,2],[44,15,80,14,10,14,0,1.2],[33,35,95,27,11,21,2,1.6],[0,-47,109,19,16,17,2,2],
[83,20,0,13,22,25,1,2],[82,8,-5,14,30,24,2,3],[78,-33,5,15,20,26,1,3],[78,-33,5,15,20,25,2,3],
],float)
def fade(t):t=t.clip(0,1);return t*t*(3-2*t)
def basis(points):
 a=np.abs(points[:,0]);b=points.copy();b[:,0]=a
 mask=fade((np.hypot((a-32)/14,(points[:,1]-16)/10)-.64)/.72)
 M=np.zeros((len(points),3,len(controls)))
 for i,row in enumerate(controls):
  axis=int(row[6]);q=b.copy();t=np.clip(a/4,0,1)
  if axis!=0:q[:,0]=a*t*(2-t)
  M[:,axis,i]=np.exp(-np.sum(((q-row[:3])/row[3:6])**2,axis=1))*mask
  if axis==0:M[:,axis,i]*=np.sign(points[:,0])*fade(a/10)
 return M
def fit_surface(cams, target, verbose=False):
 M=basis(face);L=basis(base)
 def move(p,M,x):return p+(M@x)
 # Select outer vertices from each calibrated view. Recompute correspondences between steps.
 x=np.zeros(len(controls))
 def evaluate(x):
  return borders(move(face,M,x),cams)
 def corr(x):
  pts=move(face,M,x);idx=[];targets=[];jacs=[]
  for j,c in enumerate(cams[:3]):
   a=project(pts,c)
   for y,left,right in bounds[j]:
    vs=np.flatnonzero(abs(a[:,1]-y)<2.4*c[3])
    for side,goal in [(-1,left),(1,right)]:
     if not goal:continue
     k=vs[np.argmax(side*a[vs,0]-.12*(a[vs,1]-y)**2/c[3])]
     slope=0
     for s in [-1,1]:
      z=a[np.abs(a[:,1]-y-4*s*c[3])<1.4*c[3],0]
      slope+=s*(side*z).max()*side/(8*c[3])
     grad=np.array([1,-np.clip(slope,-1,1)])
     factor=(.55 if j==2 and 215<y<375 else .85 if j==1 else 1)
     targets.append(factor*(grad@(a[k]-[goal,y]))/c[3])
     J=np.array([grad@((project(pts[k:k+1]+d,c)-a[k])[0])/c[3] for d in np.eye(3)])
     jacs.append(factor*J@M[k])
  return np.array(targets),np.array(jacs)
 for i in range(4):
  t,J=corr(x)
  def loss(u):
   return np.r_[(t+J@(u-x))/2.1,u*1.65/controls[:,7],((move(base,L,u)-target)/np.array([1.5,1.7,2.0]))[1:11].ravel(),(u-x)*.32]
  step=least_squares(loss,x,loss='soft_l1',bounds=(-0.96*controls[:,7],0.96*controls[:,7]))
  x+=.65*(step.x-x)
  if verbose:print(i,np.abs(evaluate(x)[:-16]).mean(),np.abs(evaluate(x)[-16:]).mean())
 return x

if __name__=='__main__':
 x=fit_surface(cams,sol['p'],True)
 def evaluate(x):return borders(face+basis(face)@x,cams)
 print('before',abs(evaluate(x*0)[:-16]).mean(),abs(evaluate(x*0)[-16:]).mean());print(x.round(2))
 np.save('coeff.npy',x)

 import json
 print(json.dumps(np.c_[controls[:,:7],x.round(4)].tolist()))
