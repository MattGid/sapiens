// CPU reference deformation of actual V2 age-32 vertices; not a GPU test.
// Compare identical poses on the original age blend and exact fitted age field.
import './smile_lids_runtime_guard.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {kafaKur} from '../../src/kafes/kafa.ts';
import {ADAM} from '../../src/sozlesme/kisi.ts';
import {icYas} from '../../src/yas/yas.ts';
import {kurguAl,kurguEs,kapakKayma,kaymaUygula,halBul,geriMm} from '../../src/goz/kapak_oynat.ts';
import {Canli} from '../../src/huy/canli.ts';
import {kasKanal} from '../../src/huy/kanal.ts';
import {halBakis} from '../../src/goz/kapak_oynat.ts';
import {smileLids32} from '../../src/sapiens/smileLids32.ts';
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
// Sample actual live controller frames at 10 Hz. Choose a deterministic
// representative per smile/gaze/blink bin, not the most flattering frame.
// The renderer's bakistan() calls halBakis() on these same per-eye fields.
const bins=new Map(), smileChannel=kasKanal('elmacik_buyuk',0);
for(const seed of [ADAM.tohum,ADAM.tohum+1,ADAM.tohum+2]){
  const live=new Canli({...ADAM,yas:age},seed);live.yasla(age);
  for(let i=0;i<3600;i++){
    const t=i/60;
    const c=live.adim(1/60,{isaret:t%12<4?null:[.12*Math.sin(t),.06*Math.cos(t*.7),.16],kamera:[0,.02,.8],F:40000,olay:[]});
    if(i%6)continue;
    const {L,R}=c.goz;
    const smile=(c.kas[smileChannel]+c.kas[smileChannel+1])/2;
    const closure=Math.max(L.kapali,R.kapali), gaze=Math.max(Math.abs(L.x),Math.abs(R.x),Math.abs(L.y),Math.abs(R.y));
    const key=[seed,Math.min(3,Math.floor(smile*4)),Math.min(3,Math.floor(closure*4)),gaze<7?0:1,i<1800?0:1].join(':');
    if(bins.has(key))continue;
    const h=halBakis({...c.bakis,L,R,ust:(L.ust+R.ust)/2,alt:(L.alt+R.alt)/2,altYan:(L.altYan+R.altYan)/2,kirpma:(L.kapali+R.kapali)/2});
    // Controller output is reused each frame; keep a deep copy.
    bins.set(key,{live:true,seed,frame:i,smile,closure,gaze,h:JSON.parse(JSON.stringify(h))});
  }
}
assert(bins.size>0,'No live controller poses');
scenarios.push(...bins.values());
// Candidate response only: add a bounded cheek-driven lower-lid lift,
// with a smaller upper-lid contribution and blink fade. It is NOT applied
// to runtime geometry; helper is quarantined offline. The mild-smile reference does not establish a
// unique controller strength, so test two plausible responses.
const candidateHal=(pose,base,strength,upperShare=.25)=>smileLids32(base,pose.smile,pose.closure,strength,upperShare);
const guard=halBul(1,[0,0],0,'L'), guardBase={L:guard,R:guard};
assert.equal(smileLids32(guardBase,0,0),guardBase,'Neutral expression changed');
assert.equal(smileLids32(guardBase,1,1),guardBase,'Full blink changed');
assert.equal(smileLids32(guardBase,NaN,0),guardBase,'Invalid activation changed lids');
const full=smileLids32(guardBase,1,0);
assert(Math.abs(full.L.ust-guard.ust-.425)<1e-9&&Math.abs(full.R.alt-guard.alt-1.725)<1e-9,'Comparison response changed');
assert.equal(guardBase.L,guard,'Input was mutated');
const detailedCandidates=[{strength:1.2,upperShare:0},{strength:1.2,upperShare:.25},{strength:1.2,upperShare:.5},{strength:1.2,upperShare:.75},{strength:2,upperShare:0},{strength:2,upperShare:.25},{strength:2,upperShare:.5},{strength:2,upperShare:.75}];
const report=[];
const quantile=(a,q)=>{a.sort((a,b)=>a-b);return a[Math.floor(q*(a.length-1))]};
for(const pose of scenarios){
 const h=pose.h??Object.fromEntries(['L','R'].map(side=>[side,halBul(pose.open,[pose.x,pose.y],pose.squint,side)]));
 const measure=({K,k},h)=>{
   const q=K.konum.slice();kaymaUygula(q,kapakKayma(K,h,k));
   assert(q.every(Number.isFinite),'Nonfinite deformed geometry');
   let gaps=[],closures=[],apertures={},pupilMargins={};
   for(const side of ['L','R']){
     const C=K.goz[side].merkez, axis=h[side].don[2], retract=geriMm(h[side]);
     const point=i=>[q[3*i]*1000-C[0]*1000,q[3*i+1]*1000-C[1]*1000,q[3*i+2]*1000-C[2]*1000+retract];
     // Central wet edge only; the tear duct and extreme canthi are not
     // expected to lie on the spherical contact surface.
     const rings=['ust_arka','alt_arka'].map(name=>Array.from(K.egri['kapak_'+name+'_'+side]).slice(15,58).map(point));
     // Straight-on orthographic central aperture: interpolate each visible
     // anterior margin at the eye centre, rather than assuming column 36.
     // Advisory only: reference image has a mild smile and camera perspective.
     const marginY=(name,x=0)=>{
       const a=Array.from(K.egri['kapak_'+name+'_'+side],point);
       const hit=[];
       for(let i=1;i<a.length;i++){
         const l=a[i-1],r=a[i];
         if(l[0]===r[0]||(l[0]-x)*(r[0]-x)>0)continue;
         const t=(x-l[0])/(r[0]-l[0]);hit.push([l[1]+t*(r[1]-l[1]),l[2]+t*(r[2]-l[2])]);
       }
       hit.sort((a,b)=>b[1]-a[1]);
       return hit[0]?.[0]??null;
     };
     if((pose.live&&pose.gaze<7&&pose.closure<.3)||(pose.x===0&&pose.y===0&&pose.open===1)){
       const u=marginY('ust_on'),l=marginY('alt_on');
       apertures[side]=u===null||l===null?null:u-l;
       // Approximate projected pupil centre along optical axis. Two depths
       // bracket the iris plane (~9.5 rig mm) and corneal apex (12.6).
       // These are head-local orthographic approximations, not refracted pixels.
       pupilMargins[side]=[9.5,12.6].map(depth=>{
         const x=depth*axis[0],y=depth*axis[1];
         const up=marginY('ust_on',x),lo=marginY('alt_on',x);
         return up===null||lo===null?null:[up-y,y-lo];
       });
     }
     for(const ring of rings) for(const v of ring){
       const l=Math.hypot(...v); const cos=v.reduce((a,c,i)=>a+c*axis[i],0)/l;
       gaps.push(l-yuzeyR(cos));
     }
     if(pose.open===0||(pose.live&&h[side].kirp>=.99)) for(const v of rings[0]){
       closures.push(Math.min(...rings[1].map(w=>Math.hypot(...v.map((x,i)=>x-w[i])))));
     }
   }
   return {gapP05:quantile(gaps,.05),minGap:Math.min(...gaps),penetrations:gaps.filter(v=>v<-.25).length,
     closureP95:closures.length?quantile(closures,.95):null,apertures,pupilMargins};
 };
 const measured=sets.map(set=>measure(set,h));
 const candidates=pose.live?[1.2,2.0].map(strength=>measure(sets[1],candidateHal(pose,h,strength))):[];
 const detailed=pose.live&&pose.smile>=.25&&pose.gaze<7&&pose.closure<.3?detailedCandidates.map(v=>measure(sets[1],candidateHal(pose,h,v.strength,v.upperShare))):[];
 const {h:_h,...meta}=pose; report.push({pose:meta,original:measured[0],fitted:measured[1],candidates,detailed});
}
// Regression threshold is explicitly relative to the original engine.
const synthetic=report.filter(r=>!r.pose.live), live=report.filter(r=>r.pose.live);
const maxAdded=Math.max(...synthetic.map(r=>r.fitted.penetrations-r.original.penetrations));
const maxClosureRegression=Math.max(...synthetic.filter(r=>r.pose.open===0).map(r=>r.fitted.closureP95-r.original.closureP95));
assert(maxAdded<=0,'Additional central wet-edge penetrations below -0.25 rig mm');
assert(maxClosureRegression<.1,'Full-closure separation worsened by more than 0.1 rig mm');
// Screen-right corresponds to anatomical left for a frontal portrait.
console.log('Central lid aperture advisory (screen left/right target approx 7.82 / 8.13 rig mm; uncertainty at least 1.25 mm)',JSON.stringify(report.filter(r=>r.pose.x===0&&r.pose.y===0&&r.pose.open===1).map(r=>({squint:r.pose.squint,original:r.original.apertures,fitted:r.fitted.apertures}))));
const med=a=>a.length?quantile(a,.5):null;
const liveBins=[0,1,2,3].map(bin=>{
  const group=live.filter(r=>Math.min(3,Math.floor(r.pose.smile*4))===bin&&r.pose.gaze<7&&r.pose.closure<.3);
  return {smileBin:bin,count:group.length,
    L:med(group.map(r=>r.fitted.apertures.L).filter(Number.isFinite)),
    R:med(group.map(r=>r.fitted.apertures.R).filter(Number.isFinite))};
});
console.log('Live controller CPU contact and aperture advisory',JSON.stringify({
  poses:live.length, maxAdded:Math.max(...live.map(r=>r.fitted.penetrations-r.original.penetrations)),
  closureRegressions:live.filter(r=>r.fitted.closureP95!==null&&r.original.closureP95!==null&&r.fitted.closureP95-r.original.closureP95>.1).length,liveBins}));
assert(Math.max(...live.map(r=>r.fitted.penetrations-r.original.penetrations))<=0,'Live central wet-edge penetration regression');
assert(live.every(r=>r.fitted.closureP95===null||r.original.closureP95===null||r.fitted.closureP95-r.original.closureP95<.1),'Live closure regression');
const target={L:8.13,R:7.82};
const trials=[1.2,2.0].map((strength,i)=>{
  const relevant=live.filter(r=>r.pose.smile>=.25&&r.pose.gaze<7&&r.pose.closure<.3&&['L','R'].every(side=>Number.isFinite(r.fitted.apertures[side])&&Number.isFinite(r.candidates[i].apertures[side])));
  const error=(r,q)=>['L','R'].reduce((sum,side)=>sum+Math.abs(q.apertures[side]-target[side]),0)/2;
  return {strength,relevant:relevant.length,baseError:med(relevant.map(r=>error(r,r.fitted))),
    candidateError:med(relevant.map(r=>error(r,r.candidates[i]))),
    maxAdded:Math.max(...live.map(r=>r.candidates[i].penetrations-r.fitted.penetrations)),
    closureRegressions:live.filter(r=>r.candidates[i].closureP95!==null&&r.fitted.closureP95!==null&&r.candidates[i].closureP95-r.fitted.closureP95>.1).length};
});
console.log('Unapplied smile lid response candidates',JSON.stringify(trials));
// Native-resolution mild-smile photo: upper/lower exposure relative to pupil.
// Anatomical L is screen-right. Do not fit a neutral shape or choose an exact
// controller value from this one photo. Test whether candidate preference
// survives both optical-depth assumptions and separate margin measurements.
const marginTarget={L:[3.44,4.69],R:[3.75,4.07]};
const valid=(m,d)=>['L','R'].every(s=>m.pupilMargins[s]?.[d]?.every(Number.isFinite));
const error=(m,d)=>['L','R'].reduce((sum,s)=>sum+m.pupilMargins[s][d].reduce((a,v,i)=>a+Math.abs(v-marginTarget[s][i]),0),0)/4;
const edgeAudit=detailedCandidates.map((params,i)=>{
 const rows=[0,1].map(d=>{
  const group=live.filter(r=>r.detailed.length&&valid(r.fitted,d)&&valid(r.detailed[i],d));
  const paired=group.map(r=>error(r.detailed[i],d)-error(r.fitted,d));
  return {depth:[9.5,12.6][d],count:group.length,baseline:med(group.map(r=>error(r.fitted,d))),candidate:med(group.map(r=>error(r.detailed[i],d))),medianPairedChange:med(paired),improved:paired.filter(v=>v<0).length};
 });
 const group=live.filter(r=>r.detailed.length);
 return {...params,rows,maxAdded:Math.max(...group.map(r=>r.detailed[i].penetrations-r.fitted.penetrations))};
});
console.log('Separate pupil-relative margin sensitivity (offline only; default unchanged)',JSON.stringify(edgeAudit));
const selected=trials[1]; assert(selected.maxAdded<=0 && selected.closureRegressions===0,'Offline response contact regression');
assert(edgeAudit[5].maxAdded<=0,'Offline split contact regression');
const worst=synthetic.reduce((a,b)=>b.fitted.gapP05-b.original.gapP05<a.fitted.gapP05-a.original.gapP05?b:a);
console.log(JSON.stringify({poses:synthetic.length,wetEdgeSamples:synthetic.length*172*2,worstRelativeGap:worst,closures:report.filter(r=>r.pose.open===0),maxAddedPenetrations:Math.max(...synthetic.map(r=>r.fitted.penetrations-r.original.penetrations))}));
