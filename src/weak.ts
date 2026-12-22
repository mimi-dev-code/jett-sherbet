import { HEROES, type HeroDef, type HeroId } from './heroes';
import type { Level } from './level';

export type BossId = Level['boss'];
/** How much harder a hero hits a boss who is weak to them. */
export const SUPER = 1.5;
/** Every boss is weak to two heroes, always for a reason you could guess. */
export const WEAK: Record<BossId, { hero: HeroId; why: string }[]> = {
  gingerdread: [{ hero: 'bruno', why: 'Hammers crumble biscuits' }, { hero: 'coco', why: 'Cocoa makes biscuits soggy' }],
  mallowmaw: [{ hero: 'pip', why: 'Ice puts out his fire' }, { hero: 'jett', why: 'Popping candy bursts marshmallows' }],
  ramen: [{ hero: 'luna', why: 'Candyfloss ruins his soup' }, { hero: 'ziggy', why: 'Lemon turns his soup sour' }],
  frostbite: [{ hero: 'coco', why: 'Hot cocoa melts ice' }, { hero: 'jett', why: 'Popping candy cracks ice' }],
  bitter: [{ hero: 'pip', why: 'Pip knows how lonely feels' }, { hero: 'bruno', why: 'He gives the biggest hugs' }],
};
export const weakness = (boss: BossId, hero: HeroId): string | null => WEAK[boss].find((w) => w.hero === hero)?.why ?? null;
export const power = (boss: BossId, hero: HeroId, n: number): number => (weakness(boss, hero) ? n * SUPER : n);
export const experts = (boss: BossId): HeroDef[] => HEROES.filter((h) => weakness(boss, h.id));
