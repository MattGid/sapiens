import {temelKur} from '../../src/kafes/kafa.ts'
import {icYas} from '../../src/yas/yas.ts'
import {portraitFit} from '../../src/sapiens/fit32.ts'
import fs from 'node:fs'
const b=temelKur(),age=icYas(32),p=b.kur(age),f=portraitFit(),q=b.q
console.log(age,b.goz(age),p.length,q.length)
fs.writeFileSync('original.bin',Buffer.from(p.buffer))
// Original vertex ordering, not the UV-expanded ordering.
fs.writeFileSync('eyes32.json',JSON.stringify(b.goz(age)))
fs.writeFileSync('lid32.bin',Uint8Array.from(b.parca,k=>Number(/^goz\/[BF]/.test(b.adlar[k]))))
fs.writeFileSync('quads.bin',Buffer.from(q.buffer,q.byteOffset,q.byteLength))
for(let i=0;i<p.length;i+=3){let a=f(p[i],p[i+1],p[i+2]);for(let j=0;j<3;j++)p[i+j]+=a[j]}
fs.writeFileSync('v2.bin',Buffer.from(p.buffer))
