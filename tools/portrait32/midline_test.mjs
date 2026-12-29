import assert from 'node:assert/strict';
import {portraitFit} from '../../src/sapiens/fit32.ts';
import {shape32} from '../../src/sapiens/shape32.ts';

const fit=portraitFit();
const field=(x,y,z)=>{
  const d=fit(x,y,z);
  return shape32(x+d[0],y+d[1],z+d[2],d);
};
const det=a=>a[0][0]*(a[1][1]*a[2][2]-a[1][2]*a[2][1])-a[0][1]*(a[1][0]*a[2][2]-a[1][2]*a[2][0])+a[0][2]*(a[1][0]*a[2][1]-a[1][1]*a[2][0]);
let midlineJump=0,orbitalStep=0,minDet=Infinity,count=0;
const e=.001;
for(let y=-115;y<=110;y+=2)for(let z=20;z<=140;z+=2){
  const a=field(0,y,z),b=field(e,y,z),c=field(-e,y,z);
  midlineJump=Math.max(midlineJump,Math.hypot(...[1,2].map(i=>(b[i]+c[i]-2*a[i])/e)));
}
for(let x=0;x<=65;x++)for(let z=35;z<=120;z++)for(const y of [-14,80]){
  const a=shape32(x,y-e,z,[0,0,0]),b=shape32(x,y+e,z,[0,0,0]);
  orbitalStep=Math.max(orbitalStep,Math.hypot(...a.map((v,i)=>v-b[i])));
}
// Finite difference of the composed displacement map (not actual mesh triangles).
for(let x=-65;x<=65;x+=2)for(let y=-105;y<=75;y+=3)for(let z=50;z<=140;z+=3){
  const p=[x,y,z],J=Array.from({length:3},(_,j)=>{
    const a=[...p],b=[...p];a[j]+=.01;b[j]-=.01;
    const da=field(...a),db=field(...b);
    return da.map((v,i)=>(i===j?1:0)+(v-db[i])/.02);
  });
  const d=det(J);
  assert(Number.isFinite(d),'Non-finite local Jacobian');
  minDet=Math.min(minDet,d);count++;
}
assert(midlineJump<.002,'Sagittal derivative discontinuity');
assert(orbitalStep<.002,'Orbital cutoff discontinuity');
assert(minDet>.1,'Local field fold or severe compression');
console.log({midlineJump,orbitalStep_mm:orbitalStep,minDet,fieldSamples:count});
