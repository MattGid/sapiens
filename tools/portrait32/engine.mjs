import {temelKur,yasAlan} from '../../src/kafes/kafa.ts'
import {icYas,ADAM_YAS,agirlik,SIRA} from '../../src/yas/yas.ts'
import assert from 'node:assert/strict'
import {portraitFit} from '../../src/sapiens/fit32.ts'
import fs from 'node:fs'
const b=temelKur(),age=icYas(32),p=b.kur(age),f=portraitFit(),q=b.q
console.log(age,b.goz(age),p.length,q.length)
fs.writeFileSync('original.bin',Buffer.from(p.buffer))
// Original vertex ordering, not the UV-expanded ordering.
fs.writeFileSync('eyes32.json',JSON.stringify(b.goz(age)))
fs.writeFileSync('lid32.bin',Uint8Array.from(b.parca,k=>Number(/^goz\/[BF]/.test(b.adlar[k]))))
fs.writeFileSync('quads.bin',Buffer.from(q.buffer,q.byteOffset,q.byteLength))
// Use the actual render diagonals, mapped from UV-expanded indices.
const tri=Uint32Array.from(b.sabit.ucgen,i=>b.asil[i]);
fs.writeFileSync('triangles32.bin',Buffer.from(tri.buffer));
// Reconstruct the exact GPU age-field input in rig millimetres at display 32.
// The runtime field includes the portrait displacement and eye constraint.
const field=yasAlan(), n=b.asil.length*3, weights=agirlik(age), base58=b.kur(ADAM_YAS);
assert.equal(field.length,3*n);
const runtime=Float64Array.from(p), covered=new Uint8Array(p.length/3);
let seamError=0;
for(let i=0;i<b.asil.length;i++){
  const v=3*b.asil[i];
  for(let k=0;k<3;k++){
    const j=3*i+k;
    let pos=base58[v+k];
    for(let s=0;s<3;s++)pos+=1000*field[s*n+j]*weights[SIRA[s]];
    if(covered[v/3])seamError=Math.max(seamError,Math.abs(runtime[v+k]-pos));
    runtime[v+k]=pos;
  }
  covered[v/3]=1;
}
assert(seamError<.0005,'UV seam disagreement');
console.log({runtimeFieldSeamError_mm:seamError,renderTriangles:tri.length/3});
fs.writeFileSync('runtime32.bin',Buffer.from(runtime.buffer));
for(let i=0;i<p.length;i+=3){let a=f(p[i],p[i+1],p[i+2]);for(let j=0;j<3;j++)p[i+j]+=a[j]}
fs.writeFileSync('v2.bin',Buffer.from(p.buffer))

// Export named anatomical vertices in the same ordering as runtime32.bin.
const landmarks=Object.fromEntries(Object.entries(b.sabit.nokta).map(([name,i])=>[name,b.asil[i]]));
fs.writeFileSync('landmarks32.json',JSON.stringify(landmarks));

fs.writeFileSync('regions32.bin',Buffer.from(b.parca.buffer,b.parca.byteOffset,b.parca.byteLength));
fs.writeFileSync('region_names32.json',JSON.stringify(b.adlar));

fs.writeFileSync('curves32.json',JSON.stringify(Object.fromEntries(Object.entries(b.sabit.egri).map(([name,ids])=>[name,Array.from(ids,i=>b.asil[i])]))));
