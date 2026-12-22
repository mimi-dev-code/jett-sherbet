import type { Old } from './friendly';
/** Glint's trip across the arena to Bitter, from 0 to 1. She stops for a moment if something bumps into her. */
export const TRIP = { seconds: 34 };
export const journey = (k: number, dt: number, stopped: boolean): number => (stopped ? k : Math.min(1, k + dt / TRIP.seconds));
/** When each old boss turns up, and what they do. */
export const HELP: { at: number; who: Old; says: string; banner: string }[] = [
  { at: 0.17, who: 'gingerdread', says: 'Nobody bullies my party guests!', banner: 'GINGERDREAD SWEEPS THEM ALL AWAY!' },
  { at: 0.38, who: 'mallowmaw', says: 'Hide behind me! I am VERY big!', banner: 'MALLOWMAW KEEPS HER SAFE!' },
  { at: 0.58, who: 'ramen', says: 'Shadow soup? Slurp!', banner: 'RAMEN SLURPS THEM UP!' },
  { at: 0.78, who: 'frostbite', says: 'Chill out, little shadows.', banner: 'THE QUEEN SLOWS THEM DOWN!' },
];
