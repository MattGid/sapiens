/** Preserve the engine's age-specific corneal clearance on the neutral eyelid.
 * All coordinates are rig millimetres. Do not enlarge the eye or move the
 * caruncle; only a new inward violation caused by the portrait fit is removed.
 */
export function preserveEyeContact32(
  x: number, y: number, z: number, delta: number[], center: readonly number[],
  radius: (angle: number) => number,
): number[] {
  const a = [x-center[0], y-center[1], z-center[2]];
  const b = a.map((v,i)=>v+delta[i]);
  const la = Math.hypot(...a), lb = Math.hypot(...b);
  if (la < 1e-6) return delta;
  if (lb < 1e-6) { delta.fill(0); return delta; }
  const surface = (v:number[], length:number) => radius(Math.acos(Math.max(-1,Math.min(1,v[2]/length))));
  const floor = Math.min(0.3,la-surface(a,la));
  const minimum = surface(b,lb)+floor;
  if (lb < minimum) {
    const k = minimum/lb;
    for (let i=0;i<3;i++) delta[i] = b[i]*k-a[i];
  }
  return delta;
}

// Smoothly preserve the native orbital contact zone. The free-form portrait
// displacement previously moved the central eyelid tangentially, then the
// corneal projection compressed three small triangles (minimum area 1.4%).
// Keep the measured outer brow/cheek adjustments but fade the displacement
// to zero over the existing eyelid's contact zone before radial projection.
export function protectOrbit32(
  x:number,y:number,z:number,delta:number[],center:readonly number[],
): number[] {
  const smooth=(t:number)=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
  const distance=Math.hypot((x-center[0])/15,(y-center[1])/10);
  const front=smooth((z-center[2]+8)/12);
  const amount=1-front*(1-smooth((distance-.9)/.75));
  for(let i=0;i<3;i++)delta[i]*=amount;
  return delta;
}
