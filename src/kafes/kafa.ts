import { photo32 } from '../sapiens/photo32.ts';
/** Şablon kafa: `kafaKur(kisi)`. Kafes tablosu → üç kez (Catmull-Clark, `yontu` yüzeyine izdüşüm) → hedef adamın yer değiştirmesi (`hedef.ts`: portrelere oturtulmuş biçim), yaş → nitelikler. */
import { type Kafa, type Maske, type V3 } from '../sozlesme/kafa.ts';
import type { Kisi } from '../sozlesme/kisi.ts';
import { alanKur, tabanVer } from '../yontu/alan.ts';
import { CEVRE, kafesKur, normaller, type Kafes } from './ag.ts';
import { bolum, type Ag4, type Bolum } from './bolme.ts';
import { esBol, esKafes, izdus, susBul, parcaAdlari, parcalar, paylar, yarikBol, yarikKur, type Es } from './izdus.ts';
import { duzelt } from './duzelt.ts';
import { GOZLER, hedefKay } from './hedef.ts';
import { kesikAg } from './kesik.ts';
import { kosegen } from './kosegen.ts';
import { BNO, bolgeBul, ceneBul, kalinlikBul, maskeBul, yum } from './nitelik.ts';
import { ORTA, YAN, YON } from './olcu.ts';
import { baytlar, isaretli, okur } from './dizi.ts';
import { BURUN } from './burun_tablo.ts';
import { tabanOku } from './taban.ts';
import { TABAN } from './taban_tablo.ts';
import { tabloKonum, tabloUv } from './tablo.ts';
import { gozKay, yalinFark, yasAg, yasFark, yasKat, type YasAg } from '../yas/bicim.ts';
import { yasDuzle } from '../yas/duzle.ts';
import { ADAM_YAS, agirlik, ANAHTAR, SIRA } from '../yas/yas.ts';
import { GOZ_R, egri as ara_, gozYuzey } from './yuzey.ts';

tabanVer(() => tabanOku(baytlar(TABAN))); // 0,45 sn'lik taban hesabı yerine
export const DUZEY = 3, ESIK = 0.03;
const MASKE: Maske[] = ['sac', 'kas_L', 'kas_R', 'biyik', 'cenesakal', 'yanaksakal', 'boyunsakal', 'favori', 'kulakkil'];
export type KafaEk = Kafa & { olay: Record<string, number>; S: Float64Array };
type Secenek = { duzey?: number; x0?: Float64Array; uv0?: Float64Array; k?: Kafes };
/** Yaşa bağlı olmayan her şey + `kur(yas)`: o yaşın köşeleri (mm, asıl sıra). `ham`: kapak küreden açılmadan önce. `q`, `es`: en ince düzeyin dörtgenleri ve ayna eşi (sınama, düzeltme tablosu). */
export interface Temel { sabit: Omit<KafaEk, 'konum'>; kur: (yas: number, ham?: boolean) => Float64Array; /** 8, 24, 90'nın 58'den farkı, mm */ fark: () => Float32Array[]; /** aynısı, tablo kayması olmadan (oturtma için) */ yalin: () => Float32Array; /** yaş tablolarının dayanağı */ yasAg: () => YasAg; /** göz merkezleri, mm */ goz: (yas: number) => V3[]; kapak: (Y: Float64Array) => Float64Array; asil: Uint32Array; q: Uint32Array; es: Uint32Array; S: Float64Array; adlar: string[]; parca: Uint16Array }
/**
 * Üçgen, UV, bölge, maske, nokta ve eğri darbesiz, bakışımlı `S`den gelir; yaş yalnız `konum`u değiştirir. `duzey` 2–3 (deneme için kaba); `x0`, `uv0` verilirse tablo yerine geçer.
 * `S`: darbesiz, bakışımlı konum (mm, asıl köşeler). Seçeneksiz çağrıda temel bir kez kurulur; sonraki yaşlar yalnız konumu hesaplar (diziler ortak, değiştirme).
 */
export function kafaKur(kisi?: Kisi, sec: Secenek = {}): KafaEk {
  const b = Object.keys(sec).length ? temelKur(sec) : (temel ??= temelKur()), t = performance.now(), yas = kisi?.yas ?? ADAM_YAS, konum = konumKur(b, yas); b.sabit.olay.yas = Math.round(performance.now() - t); if (yas === ADAM_YAS) return { ...b.sabit, konum }; const [L, R] = b.goz(yas).map((m) => ({ merkez: m.map((v) => v / 1000) as V3, yaricap: GOZ_R / 1000 })); return { ...b.sabit, konum, goz: { L, R } };
}
let temel: Temel | undefined;
/** Yaş kaydırıcısı: yalnız köşe yerleri (m, çizim sırası). */
export const yasKonum = (yas: number): Float32Array => konumKur((temel ??= temelKur()), yas);
/** Kartın yaş alanı: 8, 24 ve 90'nın 58'den farkı (m, çizim sırası, art arda xyz). `yasKonum(y)` = 58 + Σ ağırlık · fark. Kare dışında, ~0,15 sn. */
export function yasAlan(): Float32Array<ArrayBuffer> { const b = (temel ??= temelKur()), a = b.asil, n = 3 * a.length, o = new Float32Array(3 * n); b.fark().forEach((f, s) => { for (let i = 0, j = s * n; i < a.length; i++, j += 3) { const v = 3 * a[i]; o[j] = f[v] / 1000; o[j + 1] = f[v + 1] / 1000; o[j + 2] = f[v + 2] / 1000; } });
  // Offset the 24-year morph after the root tables are generated, leaving the calibrated base mesh untouched.
  const [noseWidth, smileWidth, chinLength, hairHeight, cornerY] = photo32.deltaMM;
  const mm = 0.001 / agirlik(32)[1];
  // Sapiens Portrait 01 GLB: symmetric anterior depths in mm at 5 mm spacing.
  // Registered by 160px eye baseline at 0.4 mm/px and corneal apex. Keep the dense source private.
  const depth32: number[][] = [
    [97.3,96.8,95.8,94.4,91.1,79,54.7,40.4,39,38.9,38.7,38.6,38.7],
    [100.3,100,99.2,97.5,94.9,90.9,76.8,52.5,40.2,39.1,38.8,38.8,38.8],
    [101.3,101,100.3,98.6,96,92.3,85.5,69.2,48.6,39.7,39.1,38.9,38.9],
    [100.9,100.6,99.8,98.1,95.5,92,86.6,78.1,63.5,46.2,39.5,39.2,39.3],
    [99.7,99.3,98.2,96.5,94.1,90.8,86.4,80.4,72.6,60.5,45.5,39.8,40.3],
    [101,99.9,97.9,95.6,93.1,90.1,86.3,81.6,75.9,68.9,58.3,45,40.3],
    [103.3,102.2,100.1,97.5,94.2,90.5,86.6,82.6,78.2,72.8,66.2,54.5,43.4],
    [105.6,105.3,104.1,101.5,96.8,91.1,86.8,83.6,80.4,76.1,70.6,62.3,48.9],
    [104.4,104.2,103.4,101.6,98.4,92.2,86.8,84.6,82.5,79.1,73.9,66.8,54.2],
    [102.3,101.9,99.7,96.7,94.3,90.9,86.7,85.4,84.4,81.4,76.7,70,59.4],
    [103.4,102.7,100.2,96.1,90.8,86.3,85.6,86.9,86.5,83.5,78.8,72.4,62.8],
    [109.1,108.2,105.8,102.7,99,94.7,91.3,90.2,88.7,85.4,80.9,74.6,64.9],
    [110.1,109.8,107.8,104.4,100.2,96.5,93.6,92.1,90.2,87,82.6,76.4,66.6],
    [108.6,108.6,106.3,102.4,98.5,95.6,94,93.3,91.3,88.1,84.1,78.4,69],
    [109.2,107.7,104.3,100.5,97.1,94.8,94.7,94,91.9,89,85.1,79.9,71.6],
    [119.5,114.4,107.3,105,96.5,95.2,95.2,94.1,91.9,89.1,85.6,80.8,73.6],
    [123.6,121.2,117.2,109.5,97.8,96,95.1,93.4,91.2,88.5,85.2,80.9,74.5],
    [123.4,122.2,116.4,105.2,97.9,96,94.2,92,89.7,87.1,84,80,74.2],
    [120.7,118.8,110.6,101.7,97.6,94.8,92.2,89.6,87.2,84.8,82.1,78.5,73],
    [117.1,114.6,106.4,100.2,96,92,88.7,86.7,84.8,82.6,80,76.5,71.2],
    [113.4,110.9,104.3,98.2,91.8,88.4,87.6,86.9,85.3,82.9,79.4,74.6,69.1],
    [110.2,108.4,102.8,92.9,87.7,87.8,88.5,88.3,86.3,82.8,78.4,72.7,67.6],
    [107.5,106.1,98.8,88.1,86.7,88,87.8,87.7,86.6,82.7,77,72.5,68],
    [105.1,103.9,97.7,89.1,88,88.9,88.2,88.2,87.7,84.4,79.8,76.5,70.5],
    [104.1,103.3,100.3,95.9,90.9,90.1,91.3,90.9,89.6,87.6,85.2,81,74],
    [104.5,104,102.6,101.1,99.8,98.1,96.9,96.1,94.8,92.8,89.7,84.8,74.4],
    [105.1,105,104.7,104.5,104.1,103.1,101.5,99.5,97.2,94.3,89.7,82,71.2],
    [105.3,105.3,105.3,105.1,104.3,102.9,100.9,98.5,95.4,91.3,85.6,78.2,69.1],
    [105,105,104.8,104.3,103.2,101.6,99.4,96.7,93.3,89.2,83.7,76.4,67.7],
    [103.9,103.8,103.4,102.5,101.1,99.3,97.1,94.4,91.2,87.4,82.4,75.5,66.9],
    [102.5,102.3,101.7,100.6,99.1,97.3,95.1,92.5,89.7,86.2,81.4,74.7,66],
    [100.9,100.7,100.2,99.2,97.9,96.3,94.1,91.5,88.6,85,80.3,73.8,64.6],
    [99.1,99,98.6,97.9,96.8,95.2,93,90.4,87.2,83.5,78.7,72.2,62.7],
    [97.2,97.1,96.8,96.2,95.1,93.6,91.4,88.7,85.4,81.5,76.5,69.9,60.6],
    [95.1,95,94.6,93.9,92.8,91.2,89,86.2,82.8,78.7,73.5,66.7,59.9]
  ];
  const neutral32 = b.kur(32), prior32 = o.slice(n,2*n);
  const residual = new Float32Array(a.length), confidence = new Float32Array(a.length);
  const sum = new Float64Array(455), weights = new Float64Array(455);
  const young = b.kur(24), ease = (lo: number, hi: number, x: number): number => { const t = Math.max(0, Math.min(1, (x - lo) / (hi - lo))); return t * t * (3 - 2 * t); };
  for (let i = 0; i < a.length; i++) {
    const v = 3 * a[i], j = n + 3 * i, x = young[v], y = young[v + 1], z = young[v + 2];
    const ax = Math.abs(x), s = Math.sign(x);
    // Multi-view likeness sculpt: compact oval jaw, slightly projected chin, and a slim straight nose.
    // Displacements remain continuous and leave the calibrated root topology untouched.
    const jaw = ease(-138, -105, y) * ease(-62, -84, y) * ease(14, 48, z);
    o[j] -= 0.000067 * x * jaw;
    o[j + 1] -= 0.0045 * jaw * ease(65, 22, ax);
    o[j + 2] += 0.0018 * jaw * ease(38, 10, ax) * ease(72, 92, z);
    const ala = ease(-37, -27, y) * ease(-8, -18, y) * ease(34, 12, ax) * ease(86, 101, z);
    const tip = ease(-32, -19, y) * ease(2, -13, y) * ease(17, 3, ax) * ease(108, 120, z);
    o[j] -= 0.000127 * x * ala; o[j + 2] -= 0.0027 * tip; o[j + 1] += 0.00225 * tip;
    const bridge = ease(-14, 2, y) * ease(28, 14, y) * ease(14, 5, ax) * ease(92, 109, z);
    o[j] -= 0.000075 * x * bridge; o[j + 2] -= 0.00115 * bridge;
    const cheek = ease(-58, -35, y) * ease(3, -15, y) * ease(17, 32, ax) * ease(66, 46, ax) * ease(47, 79, z);
    o[j + 2] += 0.0027 * cheek; o[j] += 0.0012 * s * cheek;
    // A broader smiling mouth; fade smoothly to the cheek and nose.
    const mouth = ease(-73, -56, y) * ease(-35, -47, y) * ease(9, 23, ax) * ease(50, 33, ax) * ease(71, 92, z);
    o[j] += 0.0012 * s * mouth;
    // Reduce the prominent supraorbital ridge without changing the eye spheres or lids.
    const brow = ease(25, 34, y) * ease(58, 43, y) * ease(4, 15, ax) * ease(65, 42, ax) * ease(65, 88, z);
    o[j + 2] -= 0.0018 * brow;
    const forehead = ease(57, 77, y) * ease(129, 100, y) * ease(20, 62, z) * ease(72, 38, ax);
    o[j + 1] -= 0.0054 * forehead;
    const ear = ease(69, 83, ax) * ease(-47, -31, y) * ease(56, 37, y) * ease(45, 12, z) * ease(-46, -27, z);
    // Damped residuals in millimetres, measured against the previous smiling render.
    o[j] += mm * s * (0.45 * noseWidth * ala * ease(3,13,ax) + 0.4 * smileWidth * mouth);
    o[j+1] -= mm * (0.65 * chinLength * jaw * ease(62,22,ax) + 0.95 * cornerY * mouth - hairHeight * forehead);
    const lower = ease(-87,-68,y) * ease(-22,-48,y) * ease(35,55,ax) * ease(6,45,z);
    const row = Math.min(35,Math.max(28,(551+(17-y)*206/63.8-450)/10));
    const lo = Math.min(34, Math.floor(row)), f = row-lo;
    const widthError = (1-f)*photo32.width[lo]! + f*photo32.width[lo+1]! - (2.01 - 0.014 * (row-28));
    o[j] += mm * s * lower * Math.max(-3,Math.min(3,25 * widthError));
    // Roll the vermilion forward without splitting the lip seam.
    o[j+2] += mm * 1.45 * ease(-74,-60,y) * ease(-37,-48,y) * ease(34,18,ax) * ease(90,102,z);
    o[j] -= 0.0060 * s * ear; o[j + 1] -= 0.060 * 0.001 * y * ear;
    // Age 32, front portrait. Shape the zygomatic arch separately from
    // the mandibular angle. Keep the lip seal and the eyeball contacts free.
    const sideFace = ease(18,56,z) * ease(79,62,ax);
    const arch = ease(22,43,ax)*ease(-49,-17,y)*ease(15,-3,y);
    const angle = ease(13,48,ax)*ease(-108,-78,y)*ease(-39,-66,y);
    const chinPad = ease(42,17,ax)*ease(-119,-97,y)*ease(-67,-86,y)*ease(50,80,z);
    o[j] += mm*s*sideFace*(2.35*arch - 1.55*angle);
    o[j+2] += mm*(1.65*arch*sideFace - 3.7*chinPad);
    o[j+1] -= mm*0.25*chinPad;
    // Reduce nostril show and soften the ends of the smile.
    o[j+1] -= mm*(3.1*tip + 1.35*ala);
    o[j] -= mm*0.056*x*ala;
    o[j+2] += mm*(1.15*bridge + 0.9*tip);
    o[j+1] += mm*(0.85 + 0.4*s)*mouth;
    o[j+2] += mm*1.3*mouth;
    // Fit the already deformed neutral surface. Protect lids, nasal cavities and lip contacts.
    const u32 = Math.abs(neutral32[v] + (o[j]-prior32[j-n])/mm);
    const h32 = neutral32[v+1] + (o[j+1]-prior32[j-n+1])/mm;
    const d32 = neutral32[v+2] + (o[j+2]-prior32[j-n+2])/mm;
    if (u32 < 60 && h32 > -95 && h32 < 75 && d32 > 45) {
      const col = Math.min(11,Math.floor(u32/5)), row = Math.min(33,Math.floor((h32+95)/5));
      const tx = u32/5-col, ty = (h32+95)/5-row;
      const interp = (r:number) => (1-tx)*depth32[r][col] + tx*depth32[r][col+1];
      const target = (1-ty)*interp(row) + ty*interp(row+1);
      const edge = ease(60,44,u32)*ease(-95,-83,h32)*ease(75,59,h32)*ease(45,76,d32);
      const lids = ease(1,1.62, Math.hypot((u32-32)/18,(h32-17)/10));
      const seal = ease(1,1.55,Math.hypot(u32/30,(h32+51)/15));
      const noseSafe = ease(0.7,1.45, Math.hypot(u32/18,(h32+26)/7));
      const falloff = edge*lids*seal*noseSafe*ease(20,9,Math.abs(target-d32));
      residual[i] = 5.2*Math.tanh((target-d32)/7.5);
      confidence[i] = falloff;
      const k = Math.round((h32+95)/5)*13 + Math.round(u32/5);
      sum[k] += falloff*residual[i]; weights[k] += falloff;
    }
  }
  // Smooth displacements (not positions) so the fitted envelope preserves local sculpt detail.
  for (let i=0;i<a.length;i++) {
    if (!confidence[i]) continue;
    const v=3*a[i], j=n+3*i;
    const cx=Math.abs(neutral32[v]+(o[j]-prior32[j-n])/mm)/5;
    const cy=(neutral32[v+1]+(o[j+1]-prior32[j-n+1])/mm+95)/5;
    let total=0, mass=0;
    for(let r=Math.max(0,Math.floor(cy)-5);r<=Math.min(34,Math.ceil(cy)+5);r++){
      for(let c=Math.max(0,Math.floor(cx)-5);c<=Math.min(12,Math.ceil(cx)+5);c++){
        const k=r*13+c;
        if(weights[k]<0.01) continue;
        const w=Math.exp(-((r-cy)**2+(c-cx)**2)/5.8);
        total+=w*sum[k]/weights[k];mass+=w;
      }
    }
    const noseGuard=0.20+0.80*ease(18,35,Math.hypot(cx*5,(cy*5-78)));
    o[j+2]+=mm*confidence[i]*noseGuard*total/Math.max(1,mass);
  }
  return o; }
/** O yaşın göz küresi merkezleri, m. */
export const yasGozler = (yas: number): [V3, V3] => (temel ??= temelKur()).goz(yas).map((m) => m.map((v) => v / 1000)) as [V3, V3];
function konumKur(b: Temel, yas: number) { const Y = b.kur(yas), a = b.asil, o = new Float32Array(3 * a.length); for (let i = 0, j = 0; i < a.length; i++, j += 3) { const v = 3 * a[i]; o[j] = Y[v] / 1000; o[j + 1] = Y[v + 1] / 1000; o[j + 2] = Y[v + 2] / 1000; } return o; }

export function temelKur({ duzey = DUZEY, x0, uv0, k = kafesKur() }: Secenek = {}): Temel {
  const olay: Record<string, number> = {}; let t = performance.now(); const an = (a: string) => { const s = performance.now(); olay[a] = Math.round(s - t); t = s; };
  const f = alanKur(); f(30, 0, 90); an('alan');
  // Alt bölme ve izdüşüm
  const d: Bolum[] = [], es: Es[] = [esKafes(k)], P: Uint16Array[] = [], w: Float32Array[] = [], xd: Float64Array[] = []; let c: Ag4 = k, x = x0 ?? tabloKonum(k), kay: Float32Array | undefined, yarik = yarikKur(k);
  for (let i = 0; i < duzey; i++) { const b = bolum(c); x = b.tasi(x); es.push(esBol(es[i], b)); P.push(parcalar(k, b.q, i + 1, b.n)); yarik = yarikBol(yarik, b); w.push(paylar(k, P[i], x, yarik)); an(`bölme ${i + 1}`); const sus = i ? susBul(kay!, c.q, b.q, b.n, ESIK) : undefined; kay = izdus(x, b, w[i], es[i + 1], f, sus); xd.push(x); d.push(b); c = b; an(`izdüşüm ${i + 1}`); }
  const S = x, ac = duzey === DUZEY && !x0; // `ac`: kesişme düzeltmesi darbeden sonra eklenir
  const adlar = parcaAdlari(k).adlar, son = P[duzey - 1], esS = es[duzey].v;
  // Hedef adam (58 yaş): S + yer değiştirme.
  const j = Math.min(duzey, 2) - 1, x2 = xd[j], b2 = d[j], merkez = GOZLER, sabitP = Uint8Array.from(adlar, (a) => +/^(goz|agiz|kulak|delik)/.test(a)), { kaba, ince: kivrim } = hedefKay(k, d, xd, (v) => !sabitP[P[0][v]]), Y58 = new Float64Array(S); kat(Y58, [1, kaba], [1, kivrim]); if (ac) duzelt(Y58, es[duzey].v);
  // Yaş: 58'e göre farklar (`src/yas/bicim.ts`), ağırlıklarla doğrusal; göz küresi de yaşla kayar. Kapak her anahtar yaşta küreden açılır, arası onların karışımıdır (kart da aynısını toplar).
  const B0 = kapakAc(new Float64Array(Y58), S, son, adlar, merkez), dk = delikKay(Y58, son, adlar), Be = Float64Array.from(B0, (v, j) => v + dk[j]), bk = ac ? burunKay(d[2]) : new Float64Array(Be.length), B = Be.map((v, j) => v + bk[j]); let farkY: Float32Array[] | undefined; const yasGoz = (yas: number): V3[] => { const g = gozKay(agirlik(yas)); return merkez.map((m, i) => m.map((v, a) => v + g[i][a]) as V3); }, farkE = (): Float32Array[] => (farkY ??= yasFark(k, d, S, Y58).map((f, i) => { const Y = Float64Array.from(Y58, (v, j) => v + f[j]); kapakAc(Y, S, son, adlar, yasGoz(ANAHTAR[SIRA[i]])); yasDuzle(ANAHTAR[SIRA[i]], Y, c.q, (v) => (adlar[son[v]] === 'g' ? 1 : /^agiz\/[DVM]\d?$/.test(adlar[son[v]]) ? 2 : 0), (v) => !/^agiz|^delik|goz\/I/.test(adlar[son[v]])); return Float32Array.from(Y, (v, j) => v - B0[j] + (DELIK_YAS[i] - 1) * dk[j]); }));
  // 58'in burnu (`burunKay`) yalnız 58'in payıyla katılır: 8, 24 ve 90 eski köşesinde, arası doğrusal. Karta giden `fark` da 58'in yeni köşesinden ölçülür.
  const fark = () => farkE().map((f) => f.map((v, j) => v - bk[j])), kur = (yas: number, ham = false): Float64Array => { if (yas === ADAM_YAS) return new Float64Array(ham ? Y58 : B); const Y = yasKat(Be, farkE(), yas), w = agirlik(yas), c = 1 - SIRA.reduce<number>((t, s) => t + w[s], 0); if (c) for (let j = 0; j < Y.length; j++) Y[j] += c * bk[j]; return Y; }; an('hedef');
  // Dikişli ağ ve UV
  const kes = kesikAg(k, k); let ua: Ag4 = { n: kes.asil.length, q: kes.q, sert: new Map() }, uv = uv0 ?? tabloUv(); if (uv.length !== 2 * ua.n) throw new Error('tablo eski: node src/kafes/oturt.mjs'); for (let i = 0; i < duzey; i++) { const b = bolum(ua); uv = b.tasi(uv, 2); ua = b; }
  const F = c.q.length / 4, m = ua.n, [asil, kopya] = kopyaBul(ua.q, c.q, m, c.n); // `kopya`: ilk (asıl) kopya
  const kos = duzey === DUZEY ? kosegen(F) : undefined, NB = kos ? B : normaller(c.n, c.q, B), cap = (a: number, b: number) => { a *= 3; b *= 3; const n = NB[a] * NB[b] + NB[a + 1] * NB[b + 1] + NB[a + 2] * NB[b + 2]; return ((B[a] - B[b]) ** 2 + (B[a + 1] - B[b + 1]) ** 2 + (B[a + 2] - B[b + 2]) ** 2) * (1 + 60 * (1 - n)); }; /* köşegen: tam ağda donuk tablodan; kaba denemede kısa ve kıvrıma paralel olan */
  const ucgen = ucgenKur(ua.q, kos ?? Uint8Array.from({ length: F }, (_, f) => (0.92 * cap(c.q[4 * f], c.q[4 * f + 2]) <= cap(c.q[4 * f + 1], c.q[4 * f + 3]) ? 1 : 0))); an('uv');
  // Nitelikler: yumuşak olanlar 2. düzeyde (sol yan, aynalanır), bölge en ince düzeyde.
  const K = 2 + MASKE.length, es2 = es[j + 1].v, alt = altlar(k, d, j + 1); let nit = new Float32Array(K * b2.n); for (let v = 0; v < b2.n; v++) { const e = es2[v]; if (e < v) continue; const p = x2.subarray(3 * v, 3 * v + 3), q = adlar[P[j][v]], M = maskeBul(q, p), o = [kalinlikBul(q, p) / 1000, ceneBul(q, p, alt[v]), ...MASKE.map((a) => M[a])]; nit.set(o, K * v); if (e !== v) { [o[3], o[4]] = [o[4], o[3]]; nit.set(o, K * e); } } for (let i = j + 1; i < duzey; i++) nit = d[i].tasi(nit, K);
  const sut = (a: number) => sutun(nit, K, a, asil), maske = Object.fromEntries(MASKE.map((a, i) => [a, sut(i + 2)])) as Record<Maske, Float32Array>;
  const bol_ = new Uint8Array(c.n); for (let v = 0, p = [0, 0, 0]; v < c.n; v++) if (esS[v] >= v) { p[0] = S[3 * v]; p[1] = S[3 * v + 1]; p[2] = S[3 * v + 2]; bol_[v] = bol_[esS[v]] = BNO[bolgeBul(adlar[son[v]], p)]; } const bolge = new Uint8Array(m); for (let i = 0; i < m; i++) bolge[i] = bol_[asil[i]]; an('nitelik');
  // Eğriler: kafes köşe zinciri, her düzeyde kenar ortalarıyla incelir.
  const zincir = (a: string[]): Uint32Array => { let z = a.map((s) => k.ad.get(s) ?? hata(s)); for (const b of d) { const y: number[] = []; z.forEach((v, i) => { y.push(v); if (i + 1 < z.length) y.push(b.kenar(v, z[i + 1])); }); z = y; } return Uint32Array.from(z, (v) => kopya[v]); }, ara = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  const egri: Record<string, Uint32Array> = {}; for (const e of ['L', 'R']) { for (const [h, s] of [['F', 'on'], ['B', 'arka']]) { egri[`kapak_ust_${s}_${e}`] = zincir(ara(0, 9).map((i) => `goz/${h}/${i}/${e}`)); egri[`kapak_alt_${s}_${e}`] = zincir([...ara(9, 17), 0].reverse().map((i) => `goz/${h}/${i}/${e}`)); } egri[`kas_${e}`] = zincir(ara(1, 7).map((i) => `g/${CEVRE.goz[i][0]}/${CEVRE.goz[i][1]}/${e}`)); }
  const agizZ = (h: string, a: number[], o: number) => [...a.map((i) => `agiz/${h}/${i}/R`).reverse(), `agiz/${h}/${o}`, ...a.map((i) => `agiz/${h}/${i}/L`)]; for (const [h, s] of [['V', 'sinir'], ['C', 'ic']]) { egri[`dudak_ust_${s}`] = zincir(agizZ(h, ara(1, 8), 0)); egri[`dudak_alt_${s}`] = zincir(agizZ(h, ara(8, 15).reverse(), 16)); }
  // Noktalar: halkada adı olanlar kafesten, ötekiler bakışımlı biçimde en yakın köşe (sol; sağ aynası).
  const kume = new Map<string, Yakin>(), en = (p: ArrayLike<number>, ad: string, uy: (s: string) => boolean) => { let u = kume.get(ad); if (!u) { const al = adlar.map(uy), l: number[] = []; for (let v = 0; v < c.n; v++) if (al[son[v]] && S[3 * v] > -1e-6) l.push(v); kume.set(ad, u = yakinKur(l, S, 0)); } return u(p[0], p[1], p[2]); };
  { const T = Object.fromEntries(([[0, 97, 78], [22, 100, 75], [46, 86, 66], [57, 62, 60], [66, 45, 40], [70, 30, 22], [73, 21.5, 6]] as V3[]).map((p, i) => [i, p])), z: number[] = []; for (let i = 0; i <= 60; i++) { const v = en(ara_(T, i / 10), 'sac', (s) => s === 'g' || s === 't'); if (v !== z[z.length - 1]) z.push(v); } egri.sac_siniri = Uint32Array.from([...z.slice(1).reverse().map((v) => esS[v]), ...z], (v) => kopya[v]); }
  const nokta: Record<string, number> = {}, dis = (s: string) => !/^agiz\/[big]|^delik\/(d[23]|ic)|goz\/I/.test(s), ortaL = yakinKur(Array.from({ length: c.n }, (_, u) => u).filter((u) => esS[u] === u && dis(adlar[son[u]])), S, 1), orta = (v: number) => ortaL(0, S[3 * v + 1], S[3 * v + 2]), kulak = (s: string) => s.startsWith('kulak') || s === 'g';
  for (const [a, p] of Object.entries(ORTA)) if (a !== 'hyoid_kemik') nokta[a] = kopya[orta(en([0, p[1], p[2]], 'dis', dis))]; for (const a of Object.keys(YAN)) if (!/kure_merkez|kornea_tepe/.test(a)) { const v = a.startsWith('k_') ? en(YON(a), 'kulak', kulak) : en(YON(a), 'dis', dis); nokta[`${a}_L`] = kopya[v]; nokta[`${a}_R`] = kopya[esS[v]]; }
  for (const [a, s] of [['ls', 'agiz/V/0'], ['li', 'agiz/V/16'], ['sto', 'agiz/C/0'], ['prn', 'burun/ic/0/1'], ['sn', 'burun/N1/10'], ...['L', 'R'].flatMap((e) => [['ch', 'agiz/V/8'], ['en', 'goz/F/0'], ['ex', 'goz/F/9']].map(([a, s]) => [`${a}_${e}`, `${s}/${e}`]))]) nokta[a] = kopya[k.ad.get(s) ?? hata(s)];
  { const u = adlar.map((p) => /^kulak\/K[234]$/.test(p)); let sa = -1, sba = -1; for (let v = 0; v < c.n; v++) if (u[son[v]] && S[3 * v] > 0) { if (sa < 0 || S[3 * v + 1] > S[3 * sa + 1]) sa = v; if (sba < 0 || S[3 * v + 1] < S[3 * sba + 1]) sba = v; } nokta.k_sa_L = kopya[sa]; nokta.k_sa_R = kopya[esS[sa]]; nokta.k_sba_L = kopya[sba]; nokta.k_sba_R = kopya[esS[sba]]; } an('eğri'); // kepçe kenarının en üstü, en altı
  // Kaba düzeyler: fizik = 1. düzey; ışın vekili = yüz, kulak ve ağızda 2. düzey, kalanda 1. düzey (sınırda çatlaksız).
  const f1 = d[0], x1 = xd[0], f2 = d[1], fizik = duzgun(f1.q, kopya), ince = (f: number) => { const p = k.parca[f >> 2], v = 3 * f1.q[4 * f]; return p !== 't' && !/^agiz\/(b|ic)/.test(p) && (p !== 'g' || (x1[v + 2] > 10 && x1[v + 1] > -100 && x1[v + 1] < 60)); }, vq: number[] = [];
  { const F1 = f1.q.length / 4, inceK = new Set<number>(); for (let f = 0; f < F1; f++) if (ince(f)) for (let j = 0; j < 4; j++) inceK.add(f2.kenar(f1.q[4 * f + j], f1.q[4 * f + (j + 1) % 4])); for (let f = 0; f < F1; f++) { if (ince(f)) { for (let s = 0; s < 4; s++) { const [a, b, c_, e] = [0, 1, 2, 3].map((j) => f2.q[16 * f + 4 * s + j]); vq.push(a, b, c_, a, c_, e); } continue; } const o: number[] = []; for (let j = 0; j < 4; j++) { const a = f1.q[4 * f + j], e = f2.kenar(a, f1.q[4 * f + (j + 1) % 4]); o.push(a); if (inceK.has(e)) o.push(e); } if (o.length === 4) vq.push(o[0], o[1], o[2], o[0], o[2], o[3]); else { const z = f2.q[16 * f + 2]; for (let j = 0; j < o.length; j++) vq.push(z, o[j], o[(j + 1) % o.length]); } } }
  const vekil = ucgenler(vq, kopya), goz = (i: number) => ({ merkez: merkez[i].map((q) => q / 1000) as V3, yaricap: GOZ_R / 1000 }); an('kaba');
  const acik = S.slice(); if (ac) duzelt(acik, esS);
  const sabit = { uv: Float32Array.from(uv), ucgen, asil: sec_(kopya, asil), bolge, maske, kalinlik: sut(0), cene: sut(1), vekil, fizik, nokta, egri, goz: { L: goz(0), R: goz(1) }, olay, S: acik };
  return { sabit, kur, fark, yalin: () => yalinFark(k, d, kivrim, Y58), yasAg: () => yasAg(k, d, S, Y58), goz: yasGoz, kapak: (Y) => kapakAc(Y, S, son, adlar, merkez), asil, q: c.q as Uint32Array, es: esS, S: acik, adlar, parca: son };
}
type Yakin = (x: number, y: number, z: number) => number;
/** En yakın köşe (|x|, y, z); köşeler 4 mm'lik y dilimlerinde. `duz`: x sayılmaz. Eşitlikte küçük sıra. */
function yakinKur(l: number[], S: Float64Array, duz: number): Yakin {
  const D: number[][] = [], dil = (y: number) => Math.max(0, Math.min(127, Math.floor((y + 260) / 4))); for (const v of l) (D[dil(S[3 * v + 1])] ??= []).push(v);
  return (x, y, z) => { x = duz ? 0 : Math.abs(x); const m = dil(y); let e = 1e9, o = l[0]; for (let r = 0; r < 128; r++) { if (r > 1 && (4 * (r - 1)) ** 2 > e) break; for (const i of r ? [m - r, m + r] : [m]) for (const v of D[i] ?? []) { const a = duz ? 0 : S[3 * v] - x, b = S[3 * v + 1] - y, c = S[3 * v + 2] - z, q = a * a + b * b + c * c; if (q < e || (q === e && v < o)) { e = q; o = v; } } } return o; };
}
// Sıcak döngüler ayrı işlevlerde: tek kez koşan uzun gövdede motor bunları geç hızlandırıyor.
type Dizi = Float64Array | Float32Array;
function kat(Y: Dizi, ...l: [number, Dizi][]) { for (const [k, x] of l) for (let i = 0; i < Y.length; i++) Y[i] += k * x[i]; }
function kopyaBul(uq: ArrayLike<number>, q: ArrayLike<number>, m: number, n: number): [Uint32Array, Int32Array] { const a = new Uint32Array(m), k = new Int32Array(n).fill(-1); for (let i = 0; i < q.length; i++) a[uq[i]] = q[i]; for (let i = m - 1; i >= 0; i--) k[a[i]] = i; return [a, k]; }
function ucgenKur(q: ArrayLike<number>, kos: Uint8Array) { const u = new Uint32Array(6 * kos.length); for (let f = 0; f < kos.length; f++) { const i = 4 * f, o = 6 * f, a = q[i], b = q[i + 1], c = q[i + 2], d = q[i + 3], k = kos[f]; u[o] = a; u[o + 1] = b; u[o + 2] = k ? c : d; u[o + 3] = k ? a : b; u[o + 4] = c; u[o + 5] = d; } return u; }
function sutun(x: Float32Array, K: number, a: number, l: Uint32Array) { const y = new Float32Array(l.length); for (let i = 0; i < l.length; i++) y[i] = x[K * l[i] + a]; return y; }
function sec_(x: ArrayLike<number>, l: Uint32Array) { const y = new Uint32Array(l.length); for (let i = 0; i < l.length; i++) y[i] = x[l[i]]; return y; }
/** Kapak küreye değmesin: en az 0,3 mm boşluk (darbe ve bakışımsızlıktan sonra). Pınarın tabanı kürenin altına girer, ona dokunulmaz. */
function kapakAc(Y: Float64Array, S: Float64Array, P: Uint16Array, adlar: string[], merkez: V3[]) { const ic = adlar.map((a) => (/^goz\/I/.test(a) ? 2 : /^goz\/[BF]/.test(a) ? 1 : 0)); for (let v = 0; v < P.length; v++) { if (!ic[P[v]]) continue; const m = merkez[Y[3 * v] > 0 ? 0 : 1], a = Y[3 * v] - m[0], b = Y[3 * v + 1] - m[1], c = Y[3 * v + 2] - m[2], l = Math.sqrt(a * a + b * b + c * c), r = gozYuzey(Math.acos(c / l)) + 0.3; if (l < r) { const k = ic[P[v]] === 2 ? yum(22.8, 25, Math.abs(S[3 * v])) : 1; if (!k) continue; const e = 1 + k * (r / l - 1); Y[3 * v] = m[0] + a * e; Y[3 * v + 1] = m[1] + b * e; Y[3 * v + 2] = m[2] + c * e; } } return Y; }
/** 58'in burun düzeltmesi, mm: sırt uca çökmeden iner, uç ayrı top değil. Tablo 2. düzeyin köşelerinde, son bölmeyle ince ağa taşınır; burun dışında tam 0. */
function burunKay(b: Bolum): Float64Array { const x = new Float64Array(3 * b.n0), al = okur(baytlar(BURUN)); for (let i = al(), v = -1; i > 0; i--) { v += al() + 1; for (let a = 0; a < 3; a++) x[3 * v + a] = 0.03 * isaretli(al()); } return b.tasi(x); }
/** BURUN DELİĞİNİN ÖN KENARI: ağız halkası yetişkinde yatay duruyordu, 15° alttan bakınca açıklığın üçte ikisi burun ucunun altında kalıyordu ("delikleri kapalı"). Ön kenar ve onun üstündeki kanal duvarı birlikte yukarı kalkar; direk, kanadın dışı ve burun ucu yerinde kalır. Şablona (`S`) dokunmaz: UV, bölge, üçgen aynı. 58'in yerinde hesaplanır, öbür yaşlar payıyla alır (8'inki tablosunda). */
const DELIK_AC = { mm: 1.5, x: 8.6, z: 113, ex: 3.9, ez: 5.2 }, /** 8, 24, 90 */ DELIK_YAS = [0, 0.85, 0.7];
function delikKay(Y: Float64Array, P: Uint16Array, adlar: string[]): Float64Array { const o = new Float64Array(Y.length), yer = adlar.map((a) => /^(delik|burun|g$)/.test(a)); for (let v = 0; v < P.length; v++) { if (!yer[P[v]]) continue; const x = Math.abs(Y[3 * v]), y = Y[3 * v + 1], z = Y[3 * v + 2]; if (x > 20 || y > -8 || y < -36 || z < 92) continue; const a = (x - DELIK_AC.x) / DELIK_AC.ex, b = (z - DELIK_AC.z) / DELIK_AC.ez; o[3 * v + 1] = DELIK_AC.mm * Math.exp(-(a * a + b * b) / 2) * (1 - yum(-21, -9, y)); } return o; }
const hata = (s: string): never => { throw new Error(`kafes: ${s} yok`); };
/** Ağız halkalarında üst 0, alt 1, köşe 0,5; `duzey`e taşınmış. */
function altlar(k: Kafes, d: Bolum[], duzey: number): Float32Array { let a = Float32Array.from(k.adlar, (s) => { const m = /^agiz\/(\w+)\/(\d+)(?:\/(\d+))?/.exec(s); return !m ? 0 : m[1] === 'ic' ? (Number(m[3]) - 12) / 6 : Number(m[2]) > 8 ? 1 : m[2] === '8' ? 0.5 : 0; }); for (let i = 0; i < duzey; i++) { const b = d[i], y = new Float32Array(b.n), F = b.q.length / 16; y.set(a); for (let e = 0; e < b.a.length; e++) y[b.n0 + e] = (a[b.a[e]] + a[b.b[e]]) / 2; for (let f = 0; f < F; f++) y[b.n - F + f] = (a[b.q[16 * f]] + a[b.q[16 * f + 5]] + a[b.q[16 * f + 10]] + a[b.q[16 * f + 15]]) / 4; a = y; } return a; }
function ucgenler(u: number[], kopya: Int32Array) { const no = new Int32Array(kopya.length).fill(-1), kose: number[] = [], ucgen = new Uint32Array(u.length); for (let j = 0; j < u.length; j++) { const v = u[j]; let i = no[v]; if (i < 0) { no[v] = i = kose.length; kose.push(kopya[v]); } ucgen[j] = i; } return { kose: Uint32Array.from(kose), ucgen }; }
function duzgun(q: ArrayLike<number>, kopya: Int32Array) { const u: number[] = []; for (let f = 0; f < q.length; f += 4) u.push(q[f], q[f + 1], q[f + 2], q[f], q[f + 2], q[f + 3]); return ucgenler(u, kopya); }
