from solve32 import *
P=np.fromfile("v2.bin","d").reshape(-1,3)
Q=np.fromfile("quads.bin","I").reshape(-1,4)
sol=np.load('solution.npz')
cams=sol['c']
# x borders from high-resolution and three quarter images (exclude hair/beard and collars)
bounds=[
[(97,61,404),(135,55,410),(310,72,399),(330,76,397),(350,79,393),(375,86,386),(400,97,375),(420,109,357),(440,129,339),(460,157,319)],
[(82,40,254),(99,34,263),(220,38,262),(239,43,257),(255,51,250),(270,62,242),(285,79,228),(300,94,218)],
[(110,37,0),(140,25,0),(160,17,0),(185,10,0),(200,14,0),(220,33,0),(242,37,0),(268,42,0),(282,46,0),(311,50,0),(343,49,0),(370,61,0),(392,58,0),(420,46,0),(440,52,0)],
[(440,561,1100),(540,536,1150),(952,552,1126),(985,562,1118),(1030,575,1103),(1080,604,1075),(1130,644,1033),(1180,684,994)]
]
face=P[(P[:,2]>23)&(P[:,1]>-111)&(abs(P[:,0])<79)]
def borders(points,cams,show=False):
 out=[]
 for j,c in enumerate(cams):
  a=project(points,c)
  for y,x1,x2 in bounds[j]:
   candidates=a[abs(a[:,1]-y)<c[3]*1.1,0]
   l,r=candidates.min(),candidates.max()
   if show:print(j,y,round(l),round(r),round((x1-l)/c[3],1),round((x2-r)/c[3],1) if x2 else '')
   out.append((l-x1)/c[3])
   if x2:out.append((r-x2)/c[3])
 return np.array(out)
if __name__=='__main__':borders(face,cams,True)
