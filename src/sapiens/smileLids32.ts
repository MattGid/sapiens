// Age-32 comparison only. All distances are rig units, not anatomical measurements.
// Quarantined offline response. Never route this helper into the live renderer.
import type { KapakHal, Yan } from '../goz/kapak_oynat.ts';
const smooth=(a:number,b:number,x:number)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
export function smileLids32(base: Record<Yan,KapakHal>, smile:number, closure:number, strength=2, upperShare=.25): Record<Yan,KapakHal> {
  if (!Number.isFinite(smile)||!Number.isFinite(closure)) return base;
  const w=smooth(.15,.65,smile)*(1-smooth(.12,.65,closure));
  if (!w) return base;
  const extra=Math.max(0,Math.min(2,strength))*w, share=Math.max(0,Math.min(1,upperShare));
  const side=(s:Yan):KapakHal=>{
    const q=base[s], e=extra*(s==='R'?1.15:.85);
    return {...q,ust:q.ust+share*e,alt:q.alt+(1-share)*e};
  };
  return {L:side('L'),R:side('R')};
}
