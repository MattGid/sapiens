import {shape32} from '../../src/sapiens/shape32.ts'
import {preserveEyeContact32, protectOrbit32} from '../../src/sapiens/eyeContact32.ts'
import {gozYuzey} from '../../src/kafes/yuzey.ts'
import fs from 'node:fs'
import assert from 'node:assert/strict'
function read64(path) {
 const buf=fs.readFileSync(path)
 assert.equal(buf.byteLength%8,0)
 return new Float64Array(Uint8Array.from(buf).buffer)
}
const original=read64('original.bin'), a=read64('v2.bin')
const eyes=JSON.parse(fs.readFileSync('eyes32.json','utf8'))
const lid=fs.readFileSync('lid32.bin')
assert.equal(original.length,a.length)
assert.equal(lid.length*3,a.length)
let checked=0, corrected=0, maxCorrection=0, maxViolation=0
function gap(p,c) {
 const q=p.map((v,i)=>v-c[i]), l=Math.hypot(...q)
 return l-gozYuzey(Math.acos(Math.max(-1,Math.min(1,q[2]/l))))
}
for(let i=0;i<a.length;i+=3) {
 const p=[original[i],original[i+1],original[i+2]]
 const d=[a[i]-p[0],a[i+1]-p[1],a[i+2]-p[2]]
 shape32(a[i],a[i+1],a[i+2],d)
 protectOrbit32(...p,d,eyes[p[0]>0?0:1]);
 if(lid[i/3]) {
  const before=[...d], c=eyes[p[0]>0?0:1]
  preserveEyeContact32(...p,d,c,gozYuzey)
  const correction=Math.hypot(...d.map((v,j)=>v-before[j]))
  maxCorrection=Math.max(maxCorrection,correction)
  if(correction>1e-9) corrected++
  maxViolation=Math.max(maxViolation,Math.min(.3,gap(p,c))-gap(p.map((v,j)=>v+d[j]),c))
  checked++
 }
 for(let j=0;j<3;j++) a[i+j]=p[j]+d[j]
}
assert(checked>0,'No eyelid contact vertices were extracted')
assert(maxViolation<1e-7,'New eyelid/cornea penetration')
console.log({checked,corrected,maxCorrection_mm:maxCorrection,maxClearanceViolation_mm:maxViolation})
fs.writeFileSync('projected.bin',Buffer.from(a.buffer))
