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
 // Marked in the centred preview after the first fit. Reproject in the
 // same units and damp remaining errors to allow for movement and perspective.
 const check=norm({eyes:[178,326,322,322],nose:[207,412,293,413],
   mouth:[182,460,326,454],chin:599,jaw:[130,128,123,115]});
 const [wingX,noseY,lipX,lipY]=check.map((v,i)=>
    Math.max(-1.5,Math.min(1.5,.55*target[0][i]+.45*target[1][i]-v)));
 // Compact radial controls. Interpolate silhouette residuals in eye-relative
 // rows, excluding the ears, then constrain the front and profile separately.
 return (x:number,y:number,z:number)=>{
  const u=Math.abs(x),s=Math.sign(x),front=fade(30,76,z);
  // C1 reflection across the sagittal plane; exact |x| outside 4 mm.
  const t=cl(u/4), smoothU=u*t*(2-t);
  const bell=(a:number,b:number,w:number,h:number)=>Math.exp(-(((smoothU-a)/w)**2+((y-b)/h)**2));
  const side=fade(18,52,u)*fade(82,63,u)*fade(-8,22,z)*fade(-92,-63,y)*fade(2,-36,y);
  // Gaussian interpolation across all four samples keeps the surface C1.
  const row=(17-y)/63.8;
  let total=0,weight=0;
  for(let j=0;j<4;j++){
    const b=Math.exp(-(((row-[.9,1,1.12,1.25][j])/.18)**2));
    total+=jaw[j]*b;weight+=b;
  }
  const jawWidth=side*(total/Math.max(1e-6,weight)-1.65*fade(-47,-76,y));
  const pad=fade(-133,-106,y)*fade(-55,-89,y)*fade(57,21,u)*fade(29,70,z);
  const nose=bell(0,-21,21,18)*fade(85,104,z);
  const wing=bell(15,-23,12,12)*fade(86,100,z);
  const tip=bell(0,-16,12,14)*fade(99,119,z);
  // Broad posed smiles informed the original fit, but permanent commissure
  // lift/width duplicates part of the existing smile controller. The exact
  // neutral mesh had a 56.8 rig-mm corner span. The re-marked mild smile is
  // 61.3 projected rig mm, but is not neutral. Retain half the photo-driven static residual as a conservative
  // identity prior; the animation rig supplies the remaining expression.
  const smile=.5*bell(26,-53,15,14)*front;
  const cheek=bell(38,-19,22,25)*front;
  const bridge=bell(0,5,10,22)*fade(85,100,z);
  const brow=bell(30,36,25,11)*front;
  const ear=fade(66,82,u)*fade(-52,-28,y)*fade(49,29,y)*fade(-44,-21,z)*fade(45,20,z);
  const dx=s*(.95*jawWidth+1.20*nw*wing*fade(0,13,u)+(.78*mw-.8)*smile*fade(0,20,u)+1.15*cheek*fade(0,14,u)-3.1*ear);
  const dy=-.99*chin*pad-ny*(.71*nose+.43*wing)-my*.73*smile+0.45*cheek-2.35*brow-2.2*ear;
  // Oblique reference: straighter dorsum, less bulbous tip, defined chin pad.
  const dz=2.55*bridge-0.4*tip+.45*cheek+0.25*pad-1.75*brow+2.35*bell(0,-56,26,13)*front + 1.2*bell(30,-35,10,18)*front;
  const philtrum=bell(0,-43,22,9)*front;
  const lip=bell(0,-58,22,7)*front;
  const chinCorner=bell(29,-87,16,16)*front;
  const lateral=.64*wingX*wing + .68*lipX*smile - 1.9*chinCorner;
  const lift=-.62*noseY*wing - .35*lipY*smile + .8*chinCorner;
  return [dx+s*lateral*fade(0,14,u),dy+lift+1.25*smile-2.05*tip-.4*lip,
    dz+1.85*philtrum+1.7*lip];

 };
}
