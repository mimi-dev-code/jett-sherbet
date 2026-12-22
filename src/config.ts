import { version } from '../package.json';

/** Shown on the title and hero screens. Change it in package.json. */
export const VERSION = `v${version}`;

/** Every number that shapes the feel of the game lives here. Pixels and seconds. */
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const TILE = 48;

export const MOVE = {
  speed: 400,
  /** After a Pop Dash, Jett goes flat: slower, and no double jump. */
  flatSpeed: 230,
  groundAccel: 3600,
  groundDecel: 4200,
  airAccel: 2400,
  airDecel: 900,
  /** How much your feet hold on to ice. 1 is normal ground. */
  iceGrip: 0.17,
  gravity: 2000,
  jump: 860,
  doubleJump: 760,
  jumpCut: 0.45,
  maxFall: 1000,
  coyote: 0.09,
  buffer: 0.12,
} as const;

export const HERO = {
  hearts: 3,
  /** Everyone gets an extra heart for the boss fight. */
  bossHearts: 4,
  invuln: 1.2,
  attackTime: 0.3,
  attackReach: 92,
  fizzMax: 100,
  fizzPerStar: 4,
  fizzPerHit: 12,
  dashSpeed: 1050,
  dashTime: 0.3,
  dashDamage: 4,
  flatTime: 2,
} as const;

export const BOSS_HP = 45;
export const FONT = '"Arial Rounded MT Bold","Nunito","Trebuchet MS",sans-serif';
