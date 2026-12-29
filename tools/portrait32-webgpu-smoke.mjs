// Branch-only software WebGPU diagnostic. Never deploy or read reference photos.
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { icYas } from '../src/yas/yas.ts';
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true,
 args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu-watchdog','--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:384,height:512},deviceScaleFactor:1});
 const errors=[];
 page.on('pageerror',e=>errors.push(String(e)));
 page.on('console',m=>{if(m.type()==='error'){const t=m.text();errors.push(t);console.error(t)}});
 await page.goto('http://127.0.0.1:4173/?lang=en&hafif=1&alet=0&elle=cabuk&isci=2',{waitUntil:'domcontentloaded',timeout:30000});
 console.log('Browser version',browser.version());
 assert.ok(await page.evaluate(()=>!!navigator.gpu),'No WebGPU API in software browser');
 // The scene worker owns the adapter/device. Avoid opening a competing main-thread adapter.
 await page.waitForFunction(()=>{const d=window.nobody?.durum;return d&&((d.yas&&d.dokunulur&&['hazir','isik'].includes(d.evre))||!['aciliyor','siluet','hazir','isik'].includes(d.evre))},null,{timeout:150000});
 const state=await page.evaluate(()=>window.nobody.durum);
 assert.ok(state.yas&&state.dokunulur&&['hazir','isik'].includes(state.evre),'Renderer initialization failed: '+JSON.stringify({state,errors}));
 const call=(name,...args)=>page.evaluate(([name,args])=>window.nobody.cagri(name,...args),[name,args]);
 const age=await call('yas');console.log('Engine age',age,'expected',icYas(32));assert.ok(Number.isFinite(age)&&Math.abs(age-icYas(32))<.02,'Wrong display-age mapping');
 const sample=async(tag)=>{
  const skin=await call('deri'),tet=await call('takili');
  assert.ok(skin&&Number.isFinite(skin.en)&&skin.nan===0,'Nonfinite or missing GPU physics at '+tag);
  assert.ok(tet&&Number.isFinite(tet.ters)&&Number.isFinite(tet.kopuk),'Missing GPU tetrahedra at '+tag);
  const frame=await page.evaluate(async()=>{const {en,boy,v}=await window.nobody.cagri('ham');const b=new Uint8Array(v),hash=await crypto.subtle.digest('SHA-256',b);let lo=255,hi=0;for(let i=0;i<b.length;i+=4){lo=Math.min(lo,b[i],b[i+1],b[i+2]);hi=Math.max(hi,b[i],b[i+1],b[i+2])}return {width:en,height:boy,range:hi-lo,hash:Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('')}}); 
  assert.ok(frame.width>0&&frame.height>0&&frame.range>5,'Empty render at '+tag);
  const out={tag,skin:{maxDisplacement:skin.en,nonfinite:skin.nan,over45:skin.asan},tet,frame};console.log('GPU pose',JSON.stringify(out));return out;
 };
 await call('kare',1/60,3,1);const rest=await sample('initial');
 await call('tarif','qa-mild',[['yuz','gulumse',.45,0,.6,2,1,2]],10,true);
 await call('sar',.6);await call('kare',1/60,4,1);const mild=await sample('mild');
 await call('tarif','qa-grin',[['yuz','gul',.85,0,.6,2,1,2]],10,true);
 await call('sar',.6);await call('kare',1/60,4,1);const grin=await sample('grin');
 assert.notEqual(rest.frame.hash,grin.frame.hash,'No observed frame change');
 assert.equal(errors.length,0,'Browser errors: '+errors.join(' | '));
 console.log('Software GPU smoke passed; not a visual identity, hardware performance, or Cloudflare deployment validation',JSON.stringify({poses:3,distinctFrames:new Set([rest,mild,grin].map(r=>r.frame.hash)).size}));
}finally{await browser.close()}
