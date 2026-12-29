// CPU reference deformation of actual V2 age-32 vertices; not a GPU test.
// Compare identical poses on the original age blend and exact fitted age field.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {kafaKur} from '../../src/kafes/kafa.ts';
import {ADAM} from '../../src/sozlesme/kisi.ts';
import {icYas} from '../../src/yas/yas.ts';
import {kurguAl,kurguEs,kapakKayma,kaymaUygula,halBul,geriMm} from '../../src/goz/kapak_oynat.ts';
import {yuzeyR} from '../../src/goz/olcu.ts';
const age=icYas(32), template=kafaKur({...ADAM,yas:age});
const base=kafaKur(ADAM), anchor=kurguAl(base);
const raw=fs.readFileSync('runtime32.bin');
const p=new Float64Array(raw.buffer,raw.byteOffset,raw.byteLength/8);
const orig=template.konum;
assert.equal(p.length%3,0);
// engine.mjs exports original index space; template.asil is a render seam
// mapping, not the original numbering. Rebuild original-to-render map.
const {temelKur}=await import('../../src/kafes/kafa.ts');
const b=temelKur();
assert.equal(b.asil.length,orig.length/3);
const fit=Float32Array.from(orig,(_,j)=>p[3*b.asil[Math.floor(j/3)]+j%3]/1000);
const K0={...template,konum:orig}, K1={...template,konum:fit};
const sets=[K0,K1].map(K=>({K,k:kurguEs(K,anchor,age)}));
const scenarios=[];
for(const x of [-18,0,18]) for(const y of [-12,0,12])
  for(const open of [1,.75,.5,.25,0]) scenarios.push({x,y,open,squint:0});
for(const squint of [.25,.5,.75]) scenarios.push({x:0,y:0,open:1,squint});
const report=[];
const quantile=(a,q)=>{a.sort((a,b)=>a-b);return a[Math.floor(q*(a.length-1))]};
for(const pose of scenarios){
 const h=Object.fromEntries(['L','R'].map(side=>[side,halBul(pose.open,[pose.x,pose.y],pose.squint,side)]));
 const measured=sets.map(({K,k})=>{
   const q=K.konum.slice();kaymaUygula(q,kapakKayma(K,h,k));
   assert(q.every(Number.isFinite),'Nonfinite deformed geometry');
   let gaps=[],closures=[],apertures={};
   for(const side of ['L','R']){
     const C=K.goz[side].merkez, axis=h[side].don[2], retract=geriMm(h[side]);
     const point=i=>[q[3*i]*1000-C[0]*1000,q[3*i+1]*1000-C[1]*1000,q[3*i+2]*1000-C[2]*1000+retract];
     // Central wet edge only; the tear duct and extreme canthi are not
     // expected to lie on the spherical contact surface.
     const rings=['ust_arka','alt_arka'].map(name=>Array.from(K.egri['kapak_'+name+'_'+side]).slice(15,58).map(point));
     // Straight-on orthographic central aperture: interpolate each visible
     // anterior margin at the eye centre, rather than assuming column 36.
     // Advisory only: reference image has a mild smile and camera perspective.
     const marginY=name=>{
       const a=Array.from(K.egri['kapak_'+name+'_'+side],point);
       const hit=[];
       for(let i=1;i<a.length;i++){
         const l=a[i-1],r=a[i];
         if(l[0]===r[0]||l[0]*r[0]>0)continue;
         const t=-l[0]/(r[0]-l[0]);hit.push([l[1]+t*(r[1]-l[1]),l[2]+t*(r[2]-l[2])]);
       }
       hit.sort((a,b)=>b[1]-a[1]);
       return hit[0]?.[0]??null;
     };
     if(pose.x===0&&pose.y===0&&pose.open===1){
       const u=marginY('ust_on'),l=marginY('alt_on');
       apertures[side]=u===null||l===null?null:u-l;
     }
     for(const ring of rings) for(const v of ring){
       const l=Math.hypot(...v); const cos=v.reduce((a,c,i)=>a+c*axis[i],0)/l;
       gaps.push(l-yuzeyR(cos));
     }
     if(pose.open===0) for(const v of rings[0]){
       closures.push(Math.min(...rings[1].map(w=>Math.hypot(...v.map((x,i)=>x-w[i])))));
     }
   }
   return {gapP05:quantile(gaps,.05),minGap:Math.min(...gaps),penetrations:gaps.filter(v=>v<-.25).length,
     closureP95:closures.length?quantile(closures,.95):null,apertures};
 });
 report.push({pose,original:measured[0],fitted:measured[1]});
}
// Regression threshold is explicitly relative to the original engine.
const maxAdded=Math.max(...report.map(r=>r.fitted.penetrations-r.original.penetrations));
const maxClosureRegression=Math.max(...report.filter(r=>r.pose.open===0).map(r=>r.fitted.closureP95-r.original.closureP95));
assert(maxAdded<=0,'Additional central wet-edge penetrations below -0.25 rig mm');
assert(maxClosureRegression<.1,'Full-closure separation worsened by more than 0.1 rig mm');
// Screen-right corresponds to anatomical left for a frontal portrait.
console.log('Central lid aperture advisory (screen left/right target approx 7.82 / 8.13 rig mm; uncertainty at least 1.25 mm)',JSON.stringify(report.filter(r=>r.pose.x===0&&r.pose.y===0&&r.pose.open===1).map(r=>({squint:r.pose.squint,original:r.original.apertures,fitted:r.fitted.apertures}))));
const worst=report.reduce((a,b)=>b.fitted.gapP05-b.original.gapP05<a.fitted.gapP05-a.original.gapP05?b:a);
console.log(JSON.stringify({poses:report.length,wetEdgeSamples:report.length*172*2,worstRelativeGap:worst,closures:report.filter(r=>r.pose.open===0),maxAddedPenetrations:Math.max(...report.map(r=>r.fitted.penetrations-r.original.penetrations))}));
