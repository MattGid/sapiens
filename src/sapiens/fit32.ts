// Reference coordinates are pixels in the original photos. Paired marks are
// screen-left first. Each camera is normalised independently by pupil distance.
// The scale is the rig's IPD, not a physical measurement of the subject.
const refs=[
 {eyes:[518,550,725,555],nose:[568,673,690,675],mouth:[510,742,734,746],chin:938,jaw:[126.3,124.2,119.9,113.4]},
 {eyes:[689,716,966,720],nose:[742,881,906,883],mouth:[691,974,967,980],chin:1262,jaw:[133.6,134,129.7,120.4]},
];
const start={eyes:[196,323,339,323],nose:[222,423,312,424],mouth:[196,465,335,464],chin:578,jaw:[123,120,115,109]};
const norm=(p:typeof start)=>{
 const [x,y,X,Y]=p.eyes, d=Math.hypot(X-x,Y-y), scale=63.8/d;
 const pair=([l,t,r,b]:number[])=>[Math.hypot(r-l,b-t)*scale/2,(t+b-y-Y)*scale/2];
 return [...pair(p.nose),...pair(p.mouth),(p.chin-(y+Y)/2)*scale,...p.jaw.map(w=>w/2)];
};
const cl=(t:number)=>Math.min(1,Math.max(0,t));
const fade=(a:number,b:number,x:number)=>{const t=cl((x-a)/(b-a));return t*t*(3-2*t)};
export function portraitFit(){
 const initial=norm(start), target=refs.map(norm);
 const [nw,ny,mw,my,chin,...jaw]=initial.map((v,i)=>0.55*target[0][i]+0.45*target[1][i]-v);
 // Compact radial controls. Interpolate silhouette residuals in eye-relative
 // rows, excluding the ears, then constrain the front and profile separately.
 return (x:number,y:number,z:number)=>{
  const u=Math.abs(x),s=Math.sign(x),front=fade(30,76,z);
  const bell=(a:number,b:number,w:number,h:number)=>Math.exp(-(((u-a)/w)**2+((y-b)/h)**2));
  const w=cl(((17-y)/63.8-.9)/.11)*3, i=Math.min(2,Math.floor(w));
  const side=fade(22,55,u)*fade(78,64,u)*fade(-10,22,z)*fade(-94,-65,y)*fade(-4,-33,y);
  const jawWidth=(jaw[i]+(jaw[i+1]-jaw[i])*(w-i))*side;
  const pad=fade(-133,-106,y)*fade(-55,-89,y)*fade(57,21,u)*fade(29,70,z);
  const nose=bell(0,-21,21,18)*fade(85,104,z);
  const wing=bell(15,-23,12,12)*fade(86,100,z);
  const tip=bell(0,-16,12,14)*fade(99,119,z);
  const smile=bell(26,-53,15,14)*front;
  const cheek=bell(38,-19,22,25)*front;
  const bridge=bell(0,5,10,22)*fade(85,100,z);
  const brow=bell(30,36,25,11)*front;
  const ear=fade(66,82,u)*fade(-52,-28,y)*fade(49,29,y)*fade(-44,-21,z)*fade(45,20,z);
  const dx=s*(.95*jawWidth+.78*nw*wing*fade(0,13,u)+.78*mw*smile*fade(0,20,u)+1.1*cheek-4.6*ear);
  const dy=-.88*chin*pad-ny*(.65*nose+.34*wing)-my*.73*smile+1.2*cheek-1.45*brow-2.2*ear;
  // Oblique reference: straighter dorsum, less bulbous tip, defined chin pad.
  const dz=1.85*bridge-2.55*tip+1.9*cheek+1.0*pad-1.75*brow+1.5*bell(0,-56,26,13)*front;
  return [dx,dy,dz];
 };
}
