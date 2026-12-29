import assert from 'node:assert/strict'
import {preserveEyeContact32 as fix} from '../../src/sapiens/eyeContact32.ts'
// Same optical surface formula as gozYuzey, without loading the engine.
const radius=fi=>{const s=4.8*Math.sin(fi);return fi<Math.PI/2&&Math.abs(s)<7.8?Math.max(11.6,4.8*Math.cos(fi)+Math.sqrt(60.84-s*s)):11.6}
const gap=(p,c)=>{const q=p.map((v,i)=>v-c[i]), l=Math.hypot(...q);return l-radius(Math.acos(Math.max(-1,Math.min(1,q[2]/l))))}
let tested=0,corrected=0,maxError=0
for(const side of [-1,1]) for(let a=.05;a<2.95;a+=.07) for(let t=0;t<6.28;t+=.19) for(const clearance of [-.15,0,.1,.3,.8,2]){
 const c=[32*side,16,74], r=radius(a)+clearance
 const p=[c[0]+r*Math.sin(a)*Math.cos(t),c[1]+r*Math.sin(a)*Math.sin(t),c[2]+r*Math.cos(a)]
 for(const d of [[-.4,.2,-.7],[.5,-.3,.8],[0,0,0],[1.5,-1.2,-2.0]]){
  const after=p.map((v,i)=>v+d[i]), floor=Math.min(.3,gap(p,c)), actual=fix(...p,[...d],c,radius), q=p.map((v,i)=>v+actual[i])
  assert(actual.every(Number.isFinite))
  const err=floor-gap(q,c);maxError=Math.max(maxError,err);assert(err<1e-9)
  if(gap(after,c)>=floor-1e-9) assert.deepEqual(actual,d); else corrected++
  tested++
 }
}
assert.deepEqual(fix(32,16,87,[0,0,-13],[32,16,74],radius),[0,0,0])
console.log(JSON.stringify({tested,corrected,maxClearanceViolation_mm:maxError}))
