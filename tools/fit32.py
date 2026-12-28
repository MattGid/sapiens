"""Run with Python, numpy, opencv-python and the original portrait directory as argument.
All coordinates in source pixels. Keep the source portraits outside the public build.
Output is a small set of proportions and material ratios, never portrait pixels.
"""
import numpy as np, cv2 as cv, sys,json,re
from pathlib import Path
root=Path(sys.argv[1])
def read(pattern):
    return cv.imread(str(next(root.glob(pattern))))[:,:,::-1].astype(float)
front=read('KA0A*.webp')
round_frame=read('Matt Profile*.webp')
bare=read('Profile pic*.webp')
side=read('WhatsApp*.webp')
# Pupils, nose alae, mouth corners, chin, mid hairline. Rectify roll and scale.
def face(l,r,n1,n2,m1,m2,chin,hair):
    l,r=np.array(l),np.array(r)
    u,v=r-l
    points=(np.array([n1,n2,m1,m2,chin,hair])-(r+l)/2)@np.array([[u,-v],[v,u]])/(u*u+v*v)
    a,b,c,d,e,f=points
    return np.array([b[0]-a[0],d[0]-c[0],e[1],-f[1],(c[1]+d[1])/2])
a=face([519,548],[725,555],[566,658],[691,660],[511,741],[734,744],[615,943],[622,300])
b=face([77,77],[110,78],[83,96],[103,96],[76,108],[108,108],[94,152],[94,34])
c=face([478,298],[580,297],[506,354],[562,355],[482,397],[580,399],[535,495],[529,175])
base=face([238,357],[393,353],[263,445],[358,445],[235,507],[395,506],[315,646],[316,170])
target=.40*a+.15*b+.45*c
# White backdrop permits silhouette sampling, reject flyaways and isolated noise.
fg=cv.medianBlur((np.min(front,axis=2)<207).astype('uint8'),9)
def span(y):
    row=np.flatnonzero(fg[y,260:950])+260
    return row[-1]-row[0]
width=[np.median([span(y) for y in range(i-4,i+5)])/206 for i in range(450,801,10)]
crown=[np.median([np.flatnonzero(fg[80:460,x])[0]+80 for x in range(i-4,i+5)]) for i in range(390,841,10)]
def color(img,x,y,r):
    return np.median(img[y-r:y+r,x-r:x+r],axis=(0,1))
ratios=[color(im,x,y,r)/color(im,i,j,r) for im,x,y,i,j,r in [(front,617,834,615,873,11),(bare,532,437,542,459,5),(side,828,713,832,762,12),(round_frame,94,124,95,131,2)]]
data=dict(deltaMM=(target-base)*63.8,width=width,crown=(551-np.array(crown))/206,patch=np.median(ratios,axis=0),hair=color(front,655,236,20)/color(front,629,403,20))
output=('export const photo32 = '+json.dumps({k:np.round(v,4).tolist() for k,v in data.items()})+' as const;')

# Run python tools/fit32.py /private/photos --apply from the repository root.
# Manual pixel anchors above correspond to the original four views only.
assert len(crown)==46 and len(width)==36
assert np.max(abs(data['deltaMM'])) < 10 and all(1.5<x<3 for x in width)
assert all(np.isfinite(v).all() for v in data.values())
if '--apply' in sys.argv:
    hair=Path('src/kil/kil.wgsl')
    skin=Path('src/cizici/cizim.wgsl')
    samples=np.round(data['crown'],4)
    curve=np.convolve(np.pad(samples,1,mode='edge'),np.ones(3)/3,mode='valid')
    values=','.join(f'{x:.3f}' for x in curve)
    h,n=re.subn(r'let silhouette32 = array<f32,46>\([^;]+\);',f'let silhouette32 = array<f32,46>({values});',hair.read_text())
    k,m=re.subn(r'[\d.]+ \* 2.35 \* patchP',f"{1-round(data['patch'][1],4):.3f} * 2.35 * patchP",skin.read_text())
    assert n==m==1
    hair.write_text(h)
    skin.write_text(k)
    Path('src/sapiens/photo32.ts').write_text(output+'\n')
else:
    print(output)
