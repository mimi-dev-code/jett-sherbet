/** The bonus heart a boss drops halfway through the fight. There is one for each try. */
export interface Bonus { bonus?: boolean }
export const hasBonus = (all: Bonus[]): boolean => all.some((p) => p.bonus);
/** Takes away a bonus heart left over from the last try, so every try starts the same. */
export function clearBonus<P extends Bonus>(all: P[], remove: (p: P) => void): P[] {
  return all.filter((p) => { if (p.bonus) remove(p); return !p.bonus; });
}
