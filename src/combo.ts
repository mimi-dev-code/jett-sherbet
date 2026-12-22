/** Counts quick hits in a row. */
export const COMBO = { /** seconds before it runs out */ wait: 2.2, show: 2, best: 20 } as const;
export class Combo {
  n = 0; private left = 0;
  hit(): number { this.left = COMBO.wait; return ++this.n; }
  /** True at the moment it runs out. */
  update(dt: number): boolean { if (!this.n) return false; this.left -= dt; if (this.left > 0) return false; this.n = 0; return true; }
  end(): void { this.n = 0; this.left = 0; }
  /** How much of the time is left, from 1 to 0. */
  get fuse(): number { return Math.max(0, this.left / COMBO.wait); }
}
/** Bigger combos fill the fizz bar faster, up to one and a half times. */
export const comboFizz = (n: number): number => 1 + Math.min(Math.max(0, n - 1), COMBO.best) * 0.025;
export const cheer = (n: number): string | null => ({ 5: 'SWEET!', 10: 'TASTY!', 15: 'SUGAR RUSH!', 20: 'DELICIOUS!', 30: 'LEGENDARY!' } as Record<number, string>)[n] ?? null;
/** Slides somebody back when they are hit, but never past the ends of their patrol, so nobody is pushed off a platform. */
export const slideBack = (x: number, by: number, home: number, range: number): number => Math.max(Math.min(x, home - range), Math.min(Math.max(x, home + range), x + by));
