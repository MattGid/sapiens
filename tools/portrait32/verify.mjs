import {shape32} from '../../src/sapiens/shape32.ts'
import fs from 'node:fs'
let a=new Float64Array(fs.readFileSync("v2.bin").buffer)
for(let i=0;i<a.length;i+=3) {
 let d=shape32(a[i],a[i+1],a[i+2],[0,0,0]);for(let j=0;j<3;j++)a[i+j]+=d[j]
}
fs.writeFileSync("projected.bin",Buffer.from(a.buffer))
