import type { DiscSpec } from './aim';

/** Everyone you can play as. Each hero is great at something and bad at something else. */
export type HeroId = 'jett' | 'luna' | 'pip' | 'bruno' | 'ziggy' | 'coco';
export interface HeroDef {
  id: HeroId; name: string; title: string; color: number; css: string; scarf: [number, number, number];
  speed: number; jump: number; doubleJump: number;
  /** Seconds between attacks, and the damage of each one. */
  cooldown: number; damage: number;
  /** Melee heroes have a reach. Wand heroes shoot balls instead. */
  reach: number; wand: null | { ball: 'orb-luna' | 'orb-pip'; speed: number; turn: number; freeze: number };
  /** A boomerang curves towards its target, then comes home. It hits both ways, but only one can be out at once. */
  disc?: DiscSpec;
  /** Extra hearts on top of what the level gives everybody. */ extra: number;
  special: string; pros: [string, string]; cons: [string, string];
}
export const HEROES: HeroDef[] = [
  { id: 'jett', name: 'JETT SHERBET', title: 'Popping-candy ninja', color: 0x4df3ff, css: '#7df3ff', scarf: [0xa80f52, 0xff3f86, 0xff9cc4], speed: 400, jump: 860, doubleJump: 760, cooldown: 0.3, damage: 1, reach: 92, wand: null, extra: 0, special: 'POP DASH', pros: ['Fastest hero', 'Dashes through enemies'], cons: ['Has to get up close', 'Short blade'] },
  { id: 'luna', name: 'LUNA FLOSS', title: 'Candyfloss wizard', color: 0xff8fe0, css: '#ff9fe4', scarf: [0x5a2aa8, 0x9a62f0, 0xd9c0ff], speed: 355, jump: 850, doubleJump: 780, cooldown: 0.5, damage: 1, reach: 0, wand: { ball: 'orb-luna', speed: 720, turn: 6, freeze: 0 }, extra: 0, special: 'FLOSS STORM', pros: ['Wand with aim assist', 'Attacks from far away'], cons: ['Slower attacks', 'Not very quick'] },
  { id: 'pip', name: 'PIP POPSICLE', title: 'Ice-lolly wizard', color: 0x8ff0ff, css: '#a8f4ff', scarf: [0x1a5a9a, 0x3fb4f0, 0xd0f6ff], speed: 370, jump: 850, doubleJump: 760, cooldown: 0.48, damage: 1, reach: 0, wand: { ball: 'orb-pip', speed: 690, turn: 6, freeze: 1.8 }, extra: 0, special: 'BLIZZARD', pros: ['Wand with aim assist', 'Freezes enemies'], cons: ['Weak up close', 'Snowballs fly a bit slower'] },
  { id: 'bruno', name: 'BRUNO BRITTLE', title: 'Toffee heavyweight', color: 0xffb84d, css: '#ffc968', scarf: [0x1a6a4a, 0x35c98a, 0xb8ffdc], speed: 335, jump: 825, doubleJump: 760, cooldown: 0.5, damage: 2, reach: 104, wand: null, extra: 0, special: 'TOFFEE QUAKE', pros: ['Double damage hammer', 'Quake hits all around'], cons: ['Slowest runner', 'Lowest jump'] },
  { id: 'ziggy', name: 'ZIGGY ZEST', title: 'Sour-lemon speedster', color: 0xd8ff3d, css: '#e4ff6a', scarf: [0x2f7a12, 0x8fdc2a, 0xf0ffb0], speed: 385, jump: 885, doubleJump: 800, cooldown: 0.35, damage: 1, reach: 0, wand: null, disc: { speed: 1250, slow: 2100, home: 1500, range: 420, turn: 5 }, extra: 0, special: 'LEMON LIGHTNING', pros: ['Aim assist, and hits twice', 'Highest jump'], cons: ['Can\'t reach as far as a wand', 'Has to wait for it to come back'] },
  { id: 'coco', name: 'COCO TRUFFLE', title: 'Chocolate knight', color: 0xffc46b, css: '#ffd79a', scarf: [0x8a1230, 0xe0364f, 0xffb3a8], speed: 345, jump: 840, doubleJump: 760, cooldown: 0.34, damage: 1, reach: 98, wand: null, extra: 1, special: 'COCOA SHIELD', pros: ['One extra heart', 'Special gives a shield'], cons: ['Gentle hits', 'Not very quick'] },
];
export const heroById = (id: string | null | undefined): HeroDef => HEROES.find((h) => h.id === id) ?? HEROES[0];
/** How many hearts a hero has when a level or a boss gives everybody n. They always start full. */
export const heartsFor = (h: HeroDef, n: number): number => n + h.extra;
