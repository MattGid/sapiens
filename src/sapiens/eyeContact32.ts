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
