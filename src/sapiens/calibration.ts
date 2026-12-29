// Local photo registration. The file stays in this page, with no storage.
export function calibration() {
 const panel=document.createElement('aside');
 panel.style.cssText='position:fixed;z-index:10003;left:16px;top:16px;width:min(245px,calc(100vw - 64px));background:#14181bef;border:1px solid #ffffff30;padding:14px;color:white;font:13px/1.5 system-ui;border-radius:12px;pointer-events:auto';
 panel.innerHTML=`<strong>Sapiens V2 &nbsp; / &nbsp; 32</strong><button id="dismiss" style="float:right" aria-label="Close comparison">×</button>
 <p id="step">Choose a front photo to compare. It stays on this device.</p>
 <input aria-label="Reference photo" type="file" accept="image/*" style="width:100%">
 <p><label>Photo opacity <input type="range" min="0" max="100" value="48" style="width:100%"></label></p>
 <button id="again">Realign</button> <button id="mode">Difference</button>`;
 const layer=document.createElement('canvas');
 layer.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:10002;touch-action:none';
 const g=layer.getContext('2d')!, src=new Image();
 const label=panel.querySelector('p')!, opacity=panel.querySelector<HTMLInputElement>('[type=range]')!;
 document.body.append(layer,panel);
 type Point=[number,number];
 const marks:Point[]=[];
 let ratio=1, ox=0,oy=0, loaded=false,diff=false;
 function draw(){
  layer.width=innerWidth;layer.height=innerHeight;
  if(!loaded)return;
  const k=marks.length;
  layer.style.pointerEvents=k<4?'auto':'none';
  layer.style.cursor='crosshair';
  layer.style.mixBlendMode=diff&&k===4?'difference':'normal';
  label.textContent=['Photo · mark the screen-left pupil','Photo · mark the screen-right pupil','Model · mark the screen-left pupil','Model · mark the screen-right pupil','Aligned by pupil spacing and tilt. Compare the jaw, nose and smile.'][k];
  if(k<2){
   ratio=Math.min(innerWidth/src.width,innerHeight/src.height);
   ox=(innerWidth-src.width*ratio)/2;oy=(innerHeight-src.height*ratio)/2;
   g.fillStyle='#131517';g.fillRect(0,0,innerWidth,innerHeight);
   g.drawImage(src,ox,oy,src.width*ratio,src.height*ratio);
  }
  if(k===1||k===3){const [x,y]=marks[k-1];g.beginPath();g.arc(x,y,5,0,Math.PI*2);g.strokeStyle='#5dfce5';g.stroke()}
  if(k===4){
   const [a,b,c,d]=marks;
   const angle=(p:Point,q:Point)=>Math.atan2(q[1]-p[1],q[0]-p[0]);
   const dist=(p:Point,q:Point)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
   const s=dist(c,d)/dist(a,b);
   g.globalAlpha=Number(opacity.value)/100;
   g.translate(...c);g.rotate(angle(c,d)-angle(a,b));g.scale(s,s);
   g.drawImage(src,ox-a[0],oy-a[1],src.width*ratio,src.height*ratio);
  }
 }
 function reset(){marks.length=0;draw()}
 layer.onpointerdown=e=>{
   const last=marks[marks.length-1];
   if(marks.length%2 && e.clientX<=last[0]+8)return;
   e.stopPropagation();marks.push([e.clientX,e.clientY]);draw();
 };
 const file=panel.querySelector<HTMLInputElement>('[type=file]')!;
 file.onchange=()=>{
   const f=file.files?.[0];if(!f)return;
   const url=URL.createObjectURL(f);
   src.onload=()=>{URL.revokeObjectURL(url);loaded=true;reset()};
   src.onerror=()=>{URL.revokeObjectURL(url);label.textContent='Unable to read this photo.'};
   src.src=url;
 };
 opacity.oninput=draw;
 panel.querySelector<HTMLButtonElement>('#again')!.onclick=reset;
 panel.querySelector<HTMLButtonElement>('#mode')!.onclick=e=>{
   diff=!diff;(e.currentTarget as HTMLElement).textContent=diff?'Overlay':'Difference';draw()
 };
 panel.querySelector<HTMLButtonElement>('#dismiss')!.onclick=()=>{removeEventListener('resize',reset);layer.remove();panel.remove()};
 addEventListener('resize',reset);
}