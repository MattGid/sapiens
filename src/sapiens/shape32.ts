// Multi-view fit on the neutral V2 surface in rig mm. Positive z faces the camera.
// Midpoints and widths are in the head's local coordinate system. The output
// is frozen before facial muscle deformation, so there is no per-frame solve.
const controls = [
  [50, 50, 80, 28, 30, 45, 0, -0.1725],
  [55, -17, 68, 22, 27, 34, 0, -2.5711],
  [57, -49, 55, 26, 26, 41, 0, -3.7824],
  [43, -73, 63, 25, 22, 46, 0, -4.728],
  [31, -90, 73, 21, 17, 41, 0, -4.3856],
  [36, -15, 92, 24, 20, 24, 2, -1.9563],
  [33, -41, 91, 23, 23, 29, 2, -3.7635],
  [33, -63, 83, 22, 19, 27, 2, -0.9616],
  [42, -78, 71, 21, 22, 32, 1, 3.7824],
  [0, -95, 99, 25, 19, 26, 1, -1.0256],
  [0, -94, 99, 25, 18, 22, 2, 0.3138],
  [0, -10, 124, 13, 13, 14, 1, -1.7167],
  [0, -12, 124, 13, 15, 14, 2, -1.3162],
  [15, -20, 106, 10, 10, 15, 0, -0.5761],
  [14, -22, 107, 11, 9, 15, 2, -1.1463],
  [0, -28, 108, 8, 7, 12, 1, 0.6356],
  [0, 4, 111, 10, 14, 12, 2, -0.0517],
  [47, 13, 78, 13, 13, 17, 2, 0.1074],
  [44, 15, 80, 14, 10, 14, 0, 0.0764],
  [33, 35, 95, 27, 11, 21, 2, 0.0032],
  [0, -47, 109, 19, 16, 17, 2, 0.0042],
  [83, 20, 0, 13, 22, 25, 1, -0.6711],
  [82, 8, -5, 14, 30, 24, 2, -1.0244],
  [78, -33, 5, 15, 20, 26, 1, 2.1443],
  [78, -33, 5, 15, 20, 25, 2, 1.3697],
];
const ramp=(t:number)=>t<0?0:t>1?1:t*t*(3-2*t);
export function shape32(x:number,y:number,z:number,d:number[]){
  const u=Math.abs(x);
  // Preserve eyelid contact and continuity across the midline.
  const protect=ramp((Math.hypot((u-32)/14,(y-16)/10)-.64)/.72);
  if (protect===0 || y < -175 || z < -110) return d;
  const side=Math.sign(x)*ramp(u/10);
  for(const c of controls){
    const r=((u-c[0])/c[3])**2+((y-c[1])/c[4])**2+((z-c[2])/c[5])**2;
    if(r<18)d[c[6]]+=c[7]*Math.exp(-r)*protect*(c[6]===0?side:1);
  }
  return d;
}
