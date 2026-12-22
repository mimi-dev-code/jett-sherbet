/** Bonus hearts burst out of a boss as it loses health. They only last for one try. */
export interface Bonus { bonus?: boolean }
/** Takes away bonus hearts left over from the last try, so every try starts the same. */
export function clearBonus<P extends Bonus>(all: P[], remove: (p: P) => void): P[] {
  return all.filter((p) => { if (p.bonus) remove(p); return !p.bonus; });
}
/** How many hearts burst out when health falls from one amount to another: one at each quarter. */
export const heartsDue = (was: number, now: number, max: number): number => [0.75, 0.5, 0.25].filter((q) => was > max * q && now <= max * q).length;

/** Goes through everything in the air and keeps what is still going, including anything new that appears on the way (a mark that turns into a crystal). */
export function sweep<T>(all: T[], use: (fresh: T[]) => void, keep: (h: T) => boolean): T[] { const fresh: T[] = []; use(fresh); return [...all.filter(keep), ...fresh]; }
