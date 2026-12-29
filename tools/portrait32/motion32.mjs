import {Canli} from '../../src/huy/canli.ts'
import {ADAM} from '../../src/sozlesme/kisi.ts'
import {icYas} from '../../src/yas/yas.ts'
import {kasKanal} from '../../src/huy/kanal.ts'
import assert from 'node:assert/strict'
// Test the actual animation controller, not a separate simulated smile.
// No renderer: these are CPU channel and interaction regressions only.
const age=icYas(32), dt=1/60;
let frames=0, blinks=0, maxJaw=0, minUpper=Infinity, maxUpper=-Infinity,
    maxSmile=0, gazeRange=0, touches=0;
for(const seed of [ADAM.tohum,ADAM.tohum+1,ADAM.tohum+2]){
  const a=new Canli({...ADAM,yas:age},seed);a.yasla(age);
  for(let i=0;i<3600;i++){
    const t=i*dt;
    const input={isaret:t%12<4?null:[.12*Math.sin(t),.06*Math.cos(t*.7),.16],kamera:[0,.02,.8],F:40000,olay:[]};
    // Pull/release cheek and nose, exercise gaze changes between contacts.
    if(i===600 || i===1800){input.olay.push({tur:'tut',no:1,bolge:i===600?'yanak':'burunucu',yan:'L',cek:[5,2,2],kuvvet:.7});touches++;}
    if(i===660 || i===1860)input.olay.push({tur:'birak',no:1});
    const c=a.adim(dt,input);
    const values=[...c.kas,c.huy.cene,c.huy.ceneYan,c.huy.basinc,c.rp,c.bas.sapma,c.bas.egim,
      ...[c.goz.L,c.goz.R].flatMap(e=>[e.x,e.y,e.ust,e.alt,e.kapali,...e.don.flat()])];
    assert(values.every(Number.isFinite),'Nonfinite motion state');
    assert(c.huy.cene>=-0.001&&c.huy.cene<=30.1,'Jaw outside its valid range');
    for(const e of [c.goz.L,c.goz.R]){
      assert(e.kapali>=0&&e.kapali<=1,'Invalid blink fraction');
      assert(Math.abs(e.x)<=40.01&&e.y>=-32.01&&e.y<=28.01,'Invalid gaze angle');
      assert(e.ust<=9.31&&e.alt<=3.01,'Lid exceeds controller limits');
      minUpper=Math.min(minUpper,e.ust);maxUpper=Math.max(maxUpper,e.ust);
      gazeRange=Math.max(gazeRange,Math.abs(e.x));
    }
    if(Math.min(c.goz.L.kapali,c.goz.R.kapali)>.9)blinks++;
    maxJaw=Math.max(maxJaw,c.huy.cene);
    maxSmile=Math.max(maxSmile,c.kas[kasKanal('elmacik_buyuk',0)],c.kas[kasKanal('elmacik_buyuk',1)]);
    frames++;
  }
}
assert(blinks>0,'No near-closed blink sampled');
assert(maxSmile>.2&&gazeRange>1&&maxJaw>0,'Motion scenario did not exercise the requested channels');
console.log({frames,nearClosedBlinkFrames:blinks,touches,maxJaw_deg:maxJaw,minUpper_mm:minUpper,maxUpper_mm:maxUpper,maxSmile,gazeRange_deg:gazeRange});
