/** 
 * Fail closed: Candidate B is offline-only due actual dynamic triangle/adjacency
 * failures, even though central contact/aperture checks pass. This guard scans
 * production sources for any attempted query/helper routing. Controlled CPU
 * tests then report eligibility without promoting the helper automatically.
 */
import fs from 'node:fs';
import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {smileLids32} from '../../src/sapiens/smileLids32.ts';
import {kafaKur,temelKur} from '../../src/kafes/kafa.ts';
import {ADAM} from '../../src/sozlesme/kisi.ts';
import {icYas} from '../../src/yas/yas.ts';
import {kurguAl,kurguEs,kapakKayma,kaymaUygula,halBul,halBakis,geriMm} from '../../src/goz/kapak_oynat.ts';
import {yuzeyR} from '../../src/goz/olcu.ts';
import {Canli} from '../../src/huy/canli.ts';
import {kasKanal} from '../../src/huy/kanal.ts';
const srcDir=fileURLToPath(new URL('../../src/',import.meta.url));
const routes=[];
for(const entry of fs.readdirSync(srcDir,{recursive:true})){
 const rel=String(entry).split(path.sep).join('/');
 if(rel==='sapiens/smileLids32.ts'||!/[.](ts|tsx|js|mjs|wgsl|html)$/.test(rel))continue;
 const file=path.join(srcDir,entry);if(!fs.statSync(file).isFile())continue;
 if(/\bsmileLids(?:32)?\b/.test(fs.readFileSync(file,'utf8')))routes.push(rel);
}
if(/\bsmileLids(?:32)?\b/.test(fs.readFileSync(new URL('../../index.html',import.meta.url),'utf8')))routes.push('index.html');
assert.deepEqual(routes,[],'Unsafe smile-lid response must remain offline-only until independent held-out dynamic topology and matched-expression visual evidence support it');
const age=icYas(32),template=kafaKur({...ADAM,yas:age}),anchor=kurguAl(kafaKur(ADAM)),b=temelKur();
const raw=fs.readFileSync('runtime32.bin'),p=new Float64Array(raw.buffer,raw.byteOffset,raw.byteLength/8),fit=Float32Array.from(template.konum,(_,j)=>p[3*b.asil[Math.floor(j/3)]+j%3]/1000);
const K={...template,konum:fit},k=kurguEs(K,anchor,age),sides=['L','R'],strengths=[.05,.1,.2,.4,.6,.8,1.2,2.0];
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
function documentedCandidate(base,smile,closure,strength,upperShare=.25){return smileLids32(base,smile,closure,strength,upperShare);}
const parts=Array.from(b.asil,i=>b.adlar[b.parca[i]]),triangles=[],regions=[],edgeMap=new Map();
for(let i=0;i<b.sabit.ucgen.length;i+=3){
 const t=[b.sabit.ucgen[i],b.sabit.ucgen[i+1],b.sabit.ucgen[i+2]],labels=t.map(j=>parts[j]);
 if(!labels.some(s=>/^goz\/[BF]/.test(s)))continue;
 const ti=triangles.length;triangles.push(t);
 regions.push(labels.every(s=>s==='goz/F')?'F-only':labels.every(s=>s==='goz/B')?'B-only':'mixed');
 for(let j=0;j<3;j++){
  const u=b.asil[t[j]],v=b.asil[t[(j+1)%3]];if(u===v)continue;
  const key=Math.min(u,v)+':'+Math.max(u,v),e=edgeMap.get(key)??[];
  e.push({ti,dir:u<v?1:-1});edgeMap.set(key,e);
 }
}
const pairs=[...edgeMap.values()].filter(e=>e.length===2&&e[0].ti!==e[1].ti),windingSame=pairs.filter(e=>e[0].dir===e[1].dir).length;
function deform(h){const q=K.konum.slice();kaymaUygula(q,kapakKayma(K,h,k));if(!q.every(Number.isFinite))throw Error('Nonfinite deformation');return q;}
function contact(q,h){
 let n=0,min=Infinity;const gaps=[];
 for(const s of sides){
  const C=K.goz[s].merkez,axis=h[s].don[2],r=geriMm(h[s]);
  for(const stem of ['ust_arka','alt_arka'])for(const i of Array.from(K.egri['kapak_'+stem+'_'+s]).slice(15,58)){
   const v=[q[3*i]*1000-C[0]*1000,q[3*i+1]*1000-C[1]*1000,q[3*i+2]*1000-C[2]*1000+r],len=Math.hypot(...v),cos=v.reduce((a,x,j)=>a+x*axis[j],0)/len,gap=len-yuzeyR(cos);
   if(gap<-.25)n++;min=Math.min(min,gap);gaps.push(gap);
  }
 }
 return {n,min,gaps};
}
function normal(q,t){
 const [a,b,c]=t.map(i=>3*i),u0=q[b]-q[a],u1=q[b+1]-q[a+1],u2=q[b+2]-q[a+2],v0=q[c]-q[a],v1=q[c+1]-q[a+1],v2=q[c+2]-q[a+2];
 return [u1*v2-u2*v1,u2*v0-u0*v2,u0*v1-u1*v0];
}
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),unitdot=(a,b)=>dot(a,b)/(Math.hypot(...a)*Math.hypot(...b));
const area=n=>Math.hypot(...n)*500000;
const countRegions=arr=>arr.reduce((a,i)=>(a[regions[i]]=(a[regions[i]]??0)+1,a),{});
// Vertical aperture at the central anterior lid sample. This is not a
// pose-matched camera projection or a pupil-relative identity metric.
function aperture(q){
 return sides.map(s=>{
  const up=K.egri['kapak_ust_on_'+s], lo=K.egri['kapak_alt_on_'+s];
  if(!up?.length||!lo?.length)throw Error('Missing anterior lid curves');
  return 1000*(q[3*up[Math.floor(up.length/2)]+1]-q[3*lo[Math.floor(lo.length/2)]+1]);
 });
}
function prepare(h){
 const q0=deform(h),n0=triangles.map(t=>normal(q0,t)),a0=n0.map(area),valid=a0.map((v,i)=>v>5e-7?i:-1).filter(i=>i>=0);
 return {q0,n0,a0,valid,c0:contact(q0,h)};
}
function assess(h,prepared,smile,closure,strength,tag,upperShare=.25){
 const {q0,n0,a0,valid,c0}=prepared,hc=documentedCandidate(h,smile,closure,strength,upperShare),q=hc===h?q0:deform(hc);
 const n=hc===h?n0:triangles.map(t=>normal(q,t)),a=hc===h?a0:n.map(area);
 let flips=[],collapse=[],significantEdges=0,allNewOppositeEdges=0;
 for(const i of valid){if(dot(n0[i],n[i])<0)flips.push(i);if(a[i]/a0[i]<.25)collapse.push(i);}
 for(const [{ti:i},{ti:j}] of pairs){
  const d0=unitdot(n0[i],n0[j]),d1=unitdot(n[i],n[j]);
  if(d0>.5&&d1<0){allNewOppositeEdges++;if(Math.min(a0[i],a0[j])>=.01)significantEdges++}
 }
 const min=valid.reduce((r,i)=>a[i]/a0[i]<a[r]/a0[r]?i:r,valid[0]),c=hc===h?c0:contact(q,hc);
 const before=aperture(q0),after=aperture(q);
 assert.equal(c.gaps.length,c0.gaps.length);
 const newlyPenetrating=c.gaps.filter((gap,i)=>gap<-.25&&c0.gaps[i]>=-.25).length;
 const worstPointGapLoss=Math.max(0,...c.gaps.map((gap,i)=>c0.gaps[i]-gap));
 return {upperShare,newlyPenetrating,worstPointGapLoss,apertureReduction:before.map((v,i)=>v-after[i]),tag,strength,smile:+smile.toFixed(4),closure:+closure.toFixed(4),active:hc!==h,flips:flips.length,flipAreaRegions:countRegions(flips),flippedBaseAreaSum_mm2:+flips.reduce((s,i)=>s+a0[i],0).toFixed(5),flipsBaseAreaGe001:flips.filter(i=>a0[i]>=.01).length,flipsBaseAreaGe01:flips.filter(i=>a0[i]>=.1).length,collapse:collapse.length,collapseRegions:countRegions(collapse),collapseBaseAreaGe001:collapse.filter(i=>a0[i]>=.01).length,collapseBaseAreaGe01:collapse.filter(i=>a0[i]>=.1).length,minRatio:a[min]/a0[min],ratioMinBaseArea_mm2:a0[min],ratioMinCandidateArea_mm2:a[min],ratioMinRegion:regions[min],baseMinArea_mm2:Math.min(...valid.map(i=>a0[i])),candidateMinArea_mm2:Math.min(...valid.map(i=>a[i])),newOppositeEdges:allNewOppositeEdges,newOppositeEdgesBaseAreaGe001:significantEdges,addedPenetrations:c.n-c0.n,gapWorsening:c0.min-c.min};
}
function summarize(rows){
 const active=rows.filter(r=>r.active),max=(k)=>Math.max(0,...rows.map(r=>r[k])),min=(k)=>Math.min(...rows.map(r=>r[k]));
 return {poses:rows.length,active:active.length,identity:rows.length-active.length,maxAddedPenetration:max('addedPenetrations'),maxGapWorsening:max('gapWorsening'),orientationReversalsPoses:active.filter(r=>r.flips>0).length,maxOrientationReversals:max('flips'),minRelativeArea:min('minRatio'),significantCollapsePoses:active.filter(r=>r.collapseBaseAreaGe001>0).length,maxCollapseBaseAreaGe001:max('collapseBaseAreaGe001'),maxCollapseBaseAreaGe01:max('collapseBaseAreaGe01'),maxNewOppositeEdgesBaseAreaGe001:max('newOppositeEdgesBaseAreaGe001'),worstArea:active.reduce((a,r)=>r.minRatio<a.minRatio?r:a,active[0])};
}
const live=new Canli({...ADAM,yas:age},ADAM.tohum);live.yasla(age);const ch=kasKanal('elmacik_buyuk',0);
let c;
const step=()=>{c=live.adim(1/60,{isaret:null,kamera:[0,.02,.8],F:40000,olay:[]});};
function pose(tag){
 const {L,R}=c.goz,smile=(c.kas[ch]+c.kas[ch+1])/2,closure=Math.max(L.kapali,R.kapali);
 const h=halBakis({...c.bakis,L,R,ust:(L.ust+R.ust)/2,alt:(L.alt+R.alt)/2,altYan:(L.altYan+R.altYan)/2,kirpma:(L.kapali+R.kapali)/2}),p0=prepare(h);
 return strengths.map(s=>assess(h,p0,smile,closure,s,tag));
}
for(let i=0;i<188;i++)step();
const rest=pose('rest-if-wrongly-enabled');
const controlled=[];
live.huy.tarif('qa-mild',[['yuz','gulumse',.45,0,.6,2,1,2]],10,true);
for(let i=1;i<=45;i++){step();if(i%5===0)controlled.push(...pose('controlledMild-'+i));}
live.huy.tarif('qa-grin',[['yuz','gul',.85,0,.6,2,1,2]],10,true);
for(let i=1;i<=45;i++){step();if(i%5===0)controlled.push(...pose('controlledGrin-'+i));}
// Report the strict all-frame envelope separately from the looser contact-only
// metric. Rest is deliberately NOT included in the controlled score: it is
// a separate identity requirement. No amplitude can be promoted by this test.
const strict=r=>r.flips===0&&r.collapse===0&&r.newOppositeEdges===0&&r.addedPenetrations<=0&&r.newlyPenetrating===0;
const sweep=strengths.map(strength=>{
 const rows=controlled.filter(r=>r.strength===strength), idle=rest.find(r=>r.strength===strength);
 const reduction=rows.map(r=>(r.apertureReduction[0]+r.apertureReduction[1])/2).sort((a,b)=>a-b);
 return {strength,frames:rows.length,safeFrames:rows.filter(strict).length,
  worstRatio:Math.min(...rows.map(r=>r.minRatio)),
  medianApertureReduction:(reduction[8]+reduction[9])/2,
  restApertureReduction:idle.apertureReduction,
  restIdentity:idle.apertureReduction.every(v=>Math.abs(v)<1e-5)&&!idle.active};
});
console.log('Offline amplitude sweep: no automatic promotion',JSON.stringify(sweep));
const controlledSummary={};
for(const strength of strengths)for(const tag of ['controlledMild','controlledGrin'])controlledSummary[strength+' '+tag]=summarize(controlled.filter(x=>x.strength===strength&&x.tag.startsWith(tag)));
// Candidate diagnostics deliberately do not fail default-only CI when offline
// response is unsafe; the runtime source assertion above is mandatory.
const eligible=controlled.filter(r=>r.strength===2).every(r=>r.flips===0&&r.collapse===0&&r.newOppositeEdges===0&&r.addedPenetrations<=0);
console.log('Smile-lid runtime quarantine guard',JSON.stringify({runtimeRoutes:routes.length,triangles:triangles.length,manifoldNeighborPairs:pairs.length,thresholds:{baseMinArea_mm2:5e-7,relativeAreaCollapse:.25,adjacencyBaselineDotGt:.5,adjacencyCandidateDotLt:0,centralPenetration_mm:-.25},candidateBEligibleOnControlledFrames:eligible,restWouldMove:rest.filter(r=>r.strength===2).map(r=>({active:r.active,smile:r.smile,closure:r.closure,flips:r.flips,collapse:r.collapse,newOppositeEdges:r.newOppositeEdges})),controlledSummary}));

// Independent controller seeds and a full upper/lower allocation grid. The
// baseline at each frame is the *same* rig pose; no actual reference is used
// for tuning here. Do not route a candidate into the interactive renderer.
const alternatives=[0,.25,.5,.75,1].flatMap(upperShare=>[.1,.2,.4,.8,1.2,2].map(strength=>({upperShare,strength})));
const holdout=[];
for(const seed of [ADAM.tohum+1,ADAM.tohum+14]){
 const sim=new Canli({...ADAM,yas:age},seed);sim.yasla(age);
 let frame;
 const advance=()=>{frame=sim.adim(1/60,{isaret:null,kamera:[0,.02,.8],F:40000,olay:[]});};
 const sample=(tag)=>{
  const {L,R}=frame.goz,smile=(frame.kas[ch]+frame.kas[ch+1])/2,closure=Math.max(L.kapali,R.kapali);
  const h=halBakis({...frame.bakis,L,R,ust:(L.ust+R.ust)/2,alt:(L.alt+R.alt)/2,altYan:(L.altYan+R.altYan)/2,kirpma:(L.kapali+R.kapali)/2}),p0=prepare(h);
  for(const {strength,upperShare} of alternatives)holdout.push(assess(h,p0,smile,closure,strength,seed+' '+tag,upperShare));
 };
 for(let i=0;i<188;i++)advance();
 sample('idle');
 sim.huy.tarif('qa-holdout-mild',[['yuz','gulumse',.45,0,.6,2,1,2]],10,true);
 for(let i=1;i<=45;i++){advance();if(i%9===0)sample('mild-'+i);}
 sim.huy.tarif('qa-holdout-grin',[['yuz','gul',.85,0,.6,2,1,2]],10,true);
 for(let i=1;i<=45;i++){advance();if(i%9===0)sample('grin-'+i);}
}
const median=xs=>{const v=xs.slice().sort((a,b)=>a-b),i=Math.floor(v.length/2);return v.length%2?v[i]:(v[i-1]+v[i])/2;};
const splitSweep=alternatives.map(({strength,upperShare})=>{
 const all=holdout.filter(r=>r.strength===strength&&r.upperShare===upperShare),rows=all.filter(r=>!r.tag.endsWith(' idle')),idle=all.filter(r=>r.tag.endsWith(' idle'));
 assert.equal(rows.length,20);assert.equal(idle.length,2);
 return {strength,upperShare,frames:rows.length,safeFrames:rows.filter(strict).length,
   worstRatio:Math.min(...rows.map(r=>r.minRatio)),maxNewPointPenetrations:Math.max(...rows.map(r=>r.newlyPenetrating)),
   medianApertureReduction:median(rows.map(r=>(r.apertureReduction[0]+r.apertureReduction[1])/2)),
   idleIdentity:idle.every(r=>!r.active&&r.apertureReduction.every(x=>Math.abs(x)<1e-5))};
});
console.log('Independent split sweep (offline only)',JSON.stringify(splitSweep));
console.log('Split sweep safe and idle-preserving variants',splitSweep.filter(r=>r.safeFrames===r.frames&&r.idleIdentity).length);
