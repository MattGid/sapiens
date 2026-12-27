/**
 * YÜKLEME ÇİZGİSİ (saf): açılışta biten işlerden ilerlemeyi ve o an ne hazırlandığını çıkarır. Saniyeleri sayfa verir (`adim`), biten işleri sahne işçisi söyler (`bitti`).
 * Kural: her işin beklenen bitiş anı var (bu makinede önceki ziyaretin ölçüsü; yoksa aşağıdaki çizelge). Makinenin hızı biten işlerden okunur. Çizgi, kalan sürenin tamamında sona varacak hızla yürür: hiç geri gitmez.
 * İş beklenenden uzun sürerse kalan süre geçenin en az üçte biri sayılır: çizgi yavaşlar ama durmaz, dakikalarca %99'da beklemez. Sayı ancak her şey bitince 100 olur.
 */
export type YukSoz = 'yuz' | 'sac' | 'goz' | 'agiz' | 'dokunma' | 'yas' | 'alet' | 'deri' | 'isik';
/** İş → [ilk ziyarette bittiği an, sonraki ziyarette, sn (ölçüm makinesinde), sözü]. */
export const ISLER = {
  bas: [1.6, 0.8, 'yuz'], goz: [24, 13, 'goz'], dokunma: [26, 13.5, 'dokunma'], sac: [27, 15, 'sac'], yas: [28, 15.5, 'yas'], agiz: [31, 14, 'agiz'], /* en uzunu: ışınım ile her yaşı ve açık aleti çizen dört parça; aletler onların ardından biter */ deri: [40, 18.5, 'deri'], alet: [40.5, 19, 'alet'],
} as const satisfies Record<string, readonly [number, number, YukSoz]>;
export type Is = keyof typeof ISLER; export type Sureler = Partial<Record<Is, number>>;
/** Beklemenin görünmeye başladığı an, sn: daha kısası hiç görünmez. */ export const GORUN = 1.5;
/** Aşan işin en az kalanı: geçen sürenin payı. */ const ASAN = 0.3; /** Beklenen hıza güven, sn: ilk biten küçük iş hızı tek başına belirlemesin. */ const GUVEN = 4; /** Bitmeden görülecek en büyük pay. */ const EN_COK = 0.99; /** Söz en az bu kadar durur, sn. */ const SOZ_DUR = 1.4;
/** Sözlerin sırası: çizgi her sekizde bir ilerleyince sıradaki söylenir. İşler hep birlikte sürüyor; söylenen, o an gerçekten bitmemiş olanlardan biri. */ const SIRA: readonly Is[] = ['bas', 'goz', 'sac', 'agiz', 'dokunma', 'yas', 'deri', 'alet'];
export class Yukleme {
  /** Geçen süre, sn. */ t = 0; /** 0–1 */ pay = 0; readonly biten: Sureler = {}; private bek: Record<Is, number>; private sozu: YukSoz = 'yuz'; private sozT = -9;
  private readonly sicak: boolean; constructor(onceki: Sureler = {}, sicak = false) { this.sicak = sicak; this.bek = this.kur(onceki); }
  private kur(o: Sureler): Record<Is, number> { return Object.fromEntries((Object.keys(ISLER) as Is[]).map((k) => { const v = o[k]; return [k, typeof v === 'number' && v > 0.05 && v < 600 ? v : ISLER[k][this.sicak ? 1 : 0]]; })) as Record<Is, number>; }
  bitti(k: Is): void { if (k in ISLER) this.biten[k] ??= Math.max(this.t, 0.05); }
  /** Bu makine beklenenin kaç katı sürüyor. */ get kat(): number { let a = GUVEN, b = GUVEN; for (const [k, v] of Object.entries(this.biten) as [Is, number][]) { a += v; b += this.bek[k]; } return a / b; }
  /** Kalan süre, sn. */ get kalan(): number { const k = this.kat; let r = 0; for (const i of Object.keys(ISLER) as Is[]) if (!(i in this.biten)) r = Math.max(r, k * this.bek[i] - this.t, ASAN * this.t); return Math.max(r, 0.8); }
  /** `dt` sn ilerler; dönen pay hiç azalmaz. Uzun uyuyan sekme parça parça sayılır. */
  adim(dt: number): number { for (let k = Math.min(dt, 600); k > 0; k -= 0.25) { const d = Math.min(k, 0.25); this.t += d; this.pay = Math.min(EN_COK, this.pay + (1 - this.pay) * Math.min(1, d / this.kalan)); } return this.pay; }
  /** Sıradaki, henüz bitmemiş işin sözü (sırada kalmadıysa ondan öncekilerin sonuncusu). */
  get soz(): YukSoz { if (this.t - this.sozT < SOZ_DUR) return this.sozu; const n = Math.min(SIRA.length - 1, Math.floor(this.pay * SIRA.length)), k = [...SIRA.slice(n), ...SIRA.slice(0, n).reverse()].find((i) => !(i in this.biten)), y: YukSoz = k ? ISLER[k][2] : 'isik'; if (y !== this.sozu) { this.sozu = y; this.sozT = this.t; } return this.sozu; }
}
