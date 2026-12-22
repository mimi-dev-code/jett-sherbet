import type { Boss } from './level';
export type Old = Exclude<Boss, 'bitter'>;
/** Bosses who became friends come back to wave. x and y are in tiles. */
export const PALS: Record<string, { who: Old; x: number; y: number; says: string }[]> = {
  volcano: [{ who: 'gingerdread', x: 6, y: 12, says: 'Good luck, friend! I packed you a biscuit!' }],
  sakura: [{ who: 'gingerdread', x: 9, y: 12, says: 'The petals are high up! Look for them!' }, { who: 'mallowmaw', x: 336.5, y: 12, says: 'This way! I saved you a seat!' }],
  frost: [{ who: 'ramen', x: 12, y: 12, says: 'Hot noodles, before the cold!' }, { who: 'mallowmaw', x: 363.4, y: 12, says: 'You can do it! Stay toasty!' }],
  dark: [],
};
