import { HEROES, type HeroId } from '../heroes';
/** Everybody's best friend: the one who speaks up for them in the films. */
export const FRIEND: Record<HeroId, HeroId> = { jett: 'luna', luna: 'jett', pip: 'bruno', bruno: 'pip', ziggy: 'coco', coco: 'ziggy' };
/** The other five, best friend first. */
export const crew = (h: HeroId): HeroId[] => [FRIEND[h], ...HEROES.map((q) => q.id).filter((q) => q !== h && q !== FRIEND[h])];
export const secretOf = (h: HeroId): string => 'secret-' + h;
/** Secret scenes always star their own hero, whoever you are playing as. */
export const starOf = (film: string): HeroId | null => HEROES.find((h) => secretOf(h.id) === film)?.id ?? null;
