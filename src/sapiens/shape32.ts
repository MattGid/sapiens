// Multi-view fit on the neutral V2 surface in rig mm. Positive z faces the camera.
// Midpoints and widths are in the head's local coordinate system. The output
// is frozen before facial muscle deformation, so there is no per-frame solve.
const controls = [
  [50, 50, 80, 28, 30, 45, 0, -0.1708],
  [55, -17, 68, 22, 27, 34, 0, -2.4587],
  [57, -49, 55, 26, 26, 41, 0, -3.7824],
  [43, -73, 63, 27, 23, 46, 0, -3.4987],
  [31, -89, 73, 24, 21, 41, 0, -2.061],
  [36, -15, 92, 24, 20, 24, 2, -2.1339],
  [33, -41, 91, 23, 23, 29, 2, -2.8051],
  [33, -63, 83, 22, 19, 27, 2, -1.2947],
  [42, -78, 71, 25, 24, 32, 1, 2.364],
  [0, -95, 99, 25, 19, 26, 1, -0.589],
  [0, -94, 99, 25, 18, 22, 2, 0.2067],
  [0, -10, 124, 13, 13, 14, 1, -1.8062],
  [0, -12, 124, 13, 15, 14, 2, -1.3819],
  [15, -20, 106, 10, 10, 15, 0, -0.5768],
  [14, -22, 107, 11, 9, 15, 2, -1.2409],
  [0, -28, 108, 8, 7, 12, 1, 0.6363],
  [0, 4, 111, 10, 14, 12, 2, -0.0736],
  [47, 13, 78, 13, 13, 17, 2, 0.117],
  [44, 15, 80, 14, 10, 14, 0, 0.0764],
  [33, 35, 95, 27, 11, 21, 2, 0.0033],
  [0, -47, 109, 19, 16, 17, 2, 0.011],
  [83, 20, 0, 13, 22, 25, 1, -0.6711],
  [82, 8, -5, 14, 30, 24, 2, -1.0244],
  [78, -33, 5, 15, 20, 26, 1, 2.1394],
  [78, -33, 5, 15, 20, 25, 2, 1.3691],
];
const ramp=(t:number)=>t<0?0:t>1?1:t*t*(3-2*t);
export function shape32(x:number,y:number,z:number,d:number[]){
  const u=Math.abs(x), t=Math.min(1,u/4), smoothU=u*t*(2-t);
  // Preserve eyelid contact and continuity across the midline.
  const protect=ramp((Math.hypot((u-32)/14,(y-16)/10)-.64)/.72);
  if (protect===0 || y < -175 || z < -110) return d;
  const side=Math.sign(x)*ramp(u/10);
  for(const c of controls){
    const r=(((c[6]===0?u:smoothU)-c[0])/c[3])**2+((y-c[1])/c[4])**2+((z-c[2])/c[5])**2;
    if(r<18)d[c[6]]+=c[7]*Math.exp(-r)*protect*(c[6]===0?side:1);
  }
  // Glabella, brow tail and lower orbital support from the unglassed view.
  // The orbital rim follows the lateral brow arc, not the eyelid margin.
  if(y>-14 && y<80 && z>35){
    const orbit=(a:number,b:number,w:number,h:number)=>Math.exp(-(((smoothU-a)/w)**2+((y-b)/h)**2));
    const f=protect*ramp((z-35)/36)*ramp((y+14)/6)*ramp((80-y)/6), tail=orbit(48,34,14,10), medial=orbit(18,35,12,10);
    d[0]+=f*side*(2.65*tail-1.1*medial);
    d[1]+=f*(1.65*medial-2.6*tail+side*.5*orbit(37,36,18,11));
    d[2]+=f*(1.25*orbit(26,2,17,8)-1.65*orbit(32,31,19,12)+1.15*tail);
  }
  return d;
}
