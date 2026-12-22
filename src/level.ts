import { HERO } from './config';
import { DARK } from './dark';
/** Every level. All positions are in tiles; y counts down from the top (15 rows). */
/** Somewhere solid to stand. With h it is a floating island that many tiles thick; without, it goes all the way down. */
export interface Surface { x: number; w: number; y: number; h?: number; /** slippery */ ice?: boolean }
/** A platform that slides: dx tiles sideways, or dy tiles up (negative) and down. */
export interface Mover extends Surface { dx?: number; dy?: number }
/** A Fizz Beam floats you from y0 up to y1. Pulsing beams switch off now and then; boss beams wait for the boss. */
export interface Beam { x: number; w: number; y0: number; y1: number; pulse?: boolean; boss?: boolean }
export interface Spot { x: number; y: number }
export interface Foe { kind: 'gummy' | 'mallow' | 'sour' | 'cinder' | 'ninja' | 'samurai' | 'scoop' | 'flake' | 'cone' | 'wisp'; x: number; y: number; range: number }
export type Theme = 'peaks' | 'volcano' | 'sakura' | 'frost' | 'dark';
export type Boss = 'gingerdread' | 'mallowmaw' | 'ramen' | 'frostbite' | 'bitter';
export interface Decor { kind: 'tree' | 'tree2' | 'torii' | 'lantern' | 'stall' | 'arch' | 'pine' | 'cone' | 'cup'; x: number; y: number }
export interface Level {
  id: string; name: string; about: string; theme: Theme; boss: Boss; bossName: string; won: string; piece: string;
  /** The first levels are for learning. */ training: boolean;
  /** How many hearts you have, and how many for the boss. */ lives: number; bossLives: number;
  /** How long the level is, and where its boss arena starts. */ len: number; arena: number;
  /** Collect them all to open the gate to the boss. */ petals: Spot[]; /** what you collect: petals, unless it says frozen villagers */ goal?: 'folk' | 'colour'; decor: Decor[];
  ground: Surface[]; platforms: Surface[]; movers: Mover[]; beams: Beam[]; /** the highest row the camera may show */ top: number; jellies: Spot[]; spikes: Surface[]; geysers: Spot[]; checkpoints: Spot[]; foes: Foe[]; hearts: Spot[]; powerups: ({ kind: 'shield' | 'magnet' | 'cocoa' } & Spot)[];
  /** Pastel igloos: bouncy roofs, and somebody friendly inside. c picks the colour, and pink ones (0) can mend a heart. */ igloos?: (Spot & { c: number })[]; /** The tips of the icicles, waiting to fall. */ icicles?: Spot[]; /** A smaller boss halfway. l and r are the walls of its arena. */ mini?: Spot & { l: number; r: number };
}
/** Every level ends in a boss arena exactly one screen wide. x is where the training levels' arenas start. */
export const ARENA = { x: 150, w: 1280 / 48, floor: 12 };
export const walks = (k: Foe['kind']): boolean => k === 'gummy' || k === 'mallow' || k === 'ninja' || k === 'scoop' || k === 'cone';

const icy = (all: Surface[]): Surface[] => all.map((s) => ({ ...s, ice: true }));
/** Level 4. Everything shiny and blue is slippery; everything snowy is safe to stand on. */
const FROZEN: Level = {
  id: 'frost', name: 'THE FROZEN SUNDAE', about: 'Free 5 villagers from the ice', theme: 'frost', boss: 'frostbite', bossName: 'QUEEN FROSTBITE', won: 'FROSTBITE THAWED!', piece: 'fourth',
  training: false, lives: 5, bossLives: 5, len: 399, arena: 372, top: -32, goal: 'folk',
  // five frozen villagers: on the first high ledge, above the igloo village, at the dead end under the mountain, in the wafer woods, and up in the northern lights
  petals: [{ x: 17.5, y: 5.05 }, { x: 91, y: -5.95 }, { x: 134.4, y: 11.05 }, { x: 256.2, y: 4.05 }, { x: 311, y: -17.95 }],
  ground: [
    // snowy fields, and the first slippery bit
    { x: 0, w: 24, y: 12 }, { x: 28, w: 14, y: 11 }, { x: 46, w: 12, y: 12, ice: true }, { x: 62, w: 12, y: 10 },
    // up to the igloo village in the sky, then down to the foot of the ice cream mountain
    { x: 83, w: 14, y: 0, h: 3 }, { x: 102, w: 10, y: 12 }, { x: 114, w: 22, y: 12 },
    // the summit, where something big and grumpy lives
    { x: 133, w: 12, y: -11, h: 3 }, { x: 149, w: 10, y: -13, h: 3, ice: true }, { x: 173, w: 26, y: -14, h: 4 },
    // slide all the way down
    { x: 203, w: 12, y: -8, h: 3, ice: true }, { x: 218, w: 9, y: -2, h: 2, ice: true }, { x: 230, w: 8, y: 4, h: 2, ice: true },
    // the wafer woods
    { x: 242, w: 26, y: 11 }, { x: 271, w: 12, y: 12, ice: true }, { x: 286, w: 12, y: 12 },
    // up a beam to the northern lights, higher still, then the big drop
    { x: 304, w: 13, y: -12, h: 3 }, { x: 325, w: 10, y: -20, h: 3, ice: true }, { x: 337, w: 14, y: 12 },
    // the palace
    { x: 354, w: 45, y: 12 },
  ],
  platforms: icy([
    { x: 10, w: 4, y: 9 }, { x: 16, w: 3, y: 6 }, { x: 32, w: 4, y: 8 }, { x: 50, w: 4, y: 9 }, { x: 66, w: 4, y: 7 }, { x: 89, w: 4, y: -5 }, { x: 98.5, w: 3, y: 5 }, { x: 77.5, w: 3, y: 5 },
    { x: 126, w: 5, y: 8 }, { x: 118, w: 5, y: 4 }, { x: 126, w: 5, y: 0 }, { x: 118, w: 5, y: -4 }, { x: 125, w: 4, y: -8 }, { x: 105, w: 4, y: 8 },
    { x: 179, w: 4, y: -17 }, { x: 189, w: 4, y: -17 }, { x: 199.4, w: 3, y: -11 }, { x: 214.6, w: 3, y: -5 }, { x: 226.6, w: 3, y: 1 }, { x: 238, w: 4, y: 7 }, { x: 247, w: 4, y: 8 }, { x: 253, w: 4, y: 5 }, { x: 259, w: 4, y: 8 },
    { x: 309, w: 4, y: -17 }, { x: 318.5, w: 4, y: -16 }, { x: 304.6, w: 3, y: -16 }, { x: 338, w: 4, y: -14 }, { x: 343, w: 4, y: -8 }, { x: 338, w: 4, y: -2 }, { x: 343, w: 4, y: 4 }, { x: 347.6, w: 3, y: 8 }, { x: 347.4, w: 3, y: 0 }, { x: 347.4, w: 3, y: -4 }, { x: 346.6, w: 3, y: -11 }, { x: 335.6, w: 3, y: -17 }, { x: 368, w: 3, y: 9 },
    { x: 376, w: 4, y: 9 }, { x: 391, w: 4, y: 9 },
  ]),
  movers: [{ x: 77, w: 4, y: 10, dy: -9 }, { x: 161, w: 3, y: -13, dx: 6, ice: true }, { x: 319, w: 4, y: -12, dy: -8 }],
  beams: [{ x: 299, w: 3, y0: 14, y1: -13 }],
  igloos: [{ x: 6.5, y: 12, c: 1 }, { x: 88, y: 0, c: 3 }, { x: 94, y: 0, c: 2 }, { x: 290.5, y: 12, c: 2 }, { x: 295, y: 12, c: 0 }, { x: 309, y: -12, c: 1 }, { x: 314.4, y: -12, c: 2 }, { x: 341.6, y: 12, c: 1 }], geysers: [], jellies: [{ x: 110.5, y: 12 }],
  spikes: [{ x: 38.5, w: 2, y: 11 }, { x: 254, w: 2, y: 11 }],
  icicles: [
    { x: 33, y: 9.3 }, { x: 35, y: 9.3 }, { x: 67, y: 8.3 }, { x: 69, y: 8.3 }, { x: 106.9, y: 8.6 }, { x: 109.1, y: 8.6 },
    { x: 127.2, y: 1.3 }, { x: 129.8, y: 1.3 }, { x: 119.2, y: -2.7 }, { x: 121.8, y: -2.7 }, { x: 126.6, y: -6.7 }, { x: 128, y: -6.7 },
    { x: 208.4, y: -11.4 }, { x: 210.6, y: -11.4 }, { x: 222.4, y: -5.4 }, { x: 224.6, y: -5.4 },
    { x: 248, y: 9.3 }, { x: 250, y: 9.3 }, { x: 260, y: 9.3 }, { x: 262, y: 9.3 }, { x: 275.9, y: 8.6 }, { x: 278.1, y: 8.6 }, { x: 328.9, y: -23.4 }, { x: 331.1, y: -23.4 }, { x: 344.2, y: -6.7 }, { x: 345.8, y: -6.7 }, { x: 339.2, y: -0.7 }, { x: 340.8, y: -0.7 }, { x: 359.4, y: 8.6 }, { x: 361.6, y: 8.6 },
  ],
  mini: { x: 191, y: -14, l: 173, r: 198.6 },
  checkpoints: [{ x: 30, y: 11 }, { x: 63, y: 10 }, { x: 104, y: 12 }, { x: 135, y: -11 }, { x: 174.6, y: -14 }, { x: 244, y: 11 }, { x: 287.2, y: 12 }, { x: 338.4, y: 12 }, { x: 365.5, y: 12 }],
  foes: [
    { kind: 'scoop', x: 19, y: 12, range: 3 }, { kind: 'flake', x: 72.5, y: 5, range: 1.5 }, { kind: 'scoop', x: 68, y: 10, range: 3 },
    { kind: 'flake', x: 91, y: -8, range: 2 }, { kind: 'flake', x: 100, y: 1.5, range: 1.5 }, { kind: 'scoop', x: 122, y: 12, range: 3 }, { kind: 'flake', x: 122, y: -7, range: 2 },
    { kind: 'scoop', x: 141, y: -11, range: 2.5 }, { kind: 'scoop', x: 152, y: -13, range: 2 }, { kind: 'scoop', x: 156.3, y: -13, range: 1.8 }, { kind: 'flake', x: 163, y: -16.2, range: 1.5 }, { kind: 'flake', x: 169, y: -16.2, range: 1.5 }, { kind: 'flake', x: 201, y: -11, range: 2 }, { kind: 'scoop', x: 211, y: -8, range: 3 },
    { kind: 'scoop', x: 222.5, y: -2, range: 3 }, { kind: 'flake', x: 229, y: 0, range: 2 }, { kind: 'scoop', x: 234, y: 4, range: 2.5 }, { kind: 'scoop', x: 250, y: 11, range: 3 }, { kind: 'scoop', x: 255, y: 5, range: 1.5 }, { kind: 'flake', x: 266, y: 7, range: 3 },
    { kind: 'scoop', x: 277, y: 12, range: 4 }, { kind: 'flake', x: 300.5, y: -2, range: 1.5 }, { kind: 'flake', x: 314.5, y: -19, range: 1.5 }, { kind: 'flake', x: 323.4, y: -18, range: 1.2 }, { kind: 'scoop', x: 131.2, y: 12, range: 1.6 },
    { kind: 'scoop', x: 331, y: -20, range: 3 }, { kind: 'flake', x: 341.5, y: -10.5, range: 2 }, { kind: 'flake', x: 341.5, y: 1.5, range: 2 }, { kind: 'scoop', x: 347, y: 12, range: 3 }, { kind: 'scoop', x: 359, y: 12, range: 3 },
  ],
  // the Snow Cone drops the fourth
  hearts: [{ x: 120.5, y: -5.4 }, { x: 234, y: 2.5 }, { x: 326, y: -21.5 }],
  powerups: [{ kind: 'cocoa', x: 41, y: 9.4 }, { kind: 'magnet', x: 64, y: 8.4 }, { kind: 'cocoa', x: 143, y: -12.6 }, { kind: 'shield', x: 171, y: -16.5 }, { kind: 'cocoa', x: 266.5, y: 9.4 }, { kind: 'shield', x: 100, y: 3.4 }, { kind: 'magnet', x: 316, y: -13.6 }],
  decor: [
    { kind: 'pine', x: 2.5, y: 12 }, { kind: 'pine', x: 96, y: 0 }, { kind: 'cone', x: 91, y: 0 }, { kind: 'cup', x: 297, y: 12 }, { kind: 'pine', x: 306.8, y: -12 }, { kind: 'arch', x: 330, y: -20 }, { kind: 'pine', x: 349.8, y: 12 }, { kind: 'cone', x: 22, y: 12 }, { kind: 'pine', x: 30.5, y: 11 }, { kind: 'cup', x: 41, y: 11 }, { kind: 'pine', x: 63.5, y: 10 }, { kind: 'arch', x: 108, y: 12 }, { kind: 'pine', x: 116, y: 12 }, 
    { kind: 'pine', x: 138.5, y: -11 }, { kind: 'arch', x: 154, y: -13 }, { kind: 'pine', x: 176.5, y: -14 }, { kind: 'cone', x: 197, y: -14 }, { kind: 'arch', x: 209.5, y: -8 }, { kind: 'arch', x: 223.5, y: -2 }, { kind: 'pine', x: 236, y: 4 },
    { kind: 'cone', x: 245.5, y: 11 }, { kind: 'pine', x: 257.8, y: 11 }, { kind: 'cup', x: 264.5, y: 11 }, { kind: 'arch', x: 277, y: 12 }, { kind: 'arch', x: 360.5, y: 12 }, { kind: 'pine', x: 356, y: 12 }, { kind: 'cone', x: 369, y: 12 }, { kind: 'pine', x: 374, y: 12 }, { kind: 'pine', x: 396, y: 12 },
  ],
};
export const LEVELS: Level[] = [
  {
    id: 'world1', name: 'THE SUGAR PEAKS', about: 'Cake cliffs and bouncy jellies', theme: 'peaks', boss: 'gingerdread', bossName: 'LORD GINGERDREAD', won: 'GINGERDREAD CRUMBLED!', piece: 'first',
    training: true, lives: HERO.hearts, bossLives: HERO.bossHearts, len: 181, arena: ARENA.x, petals: [], decor: [],
    ground: [
  { x: 0, w: 22, y: 12 }, { x: 25, w: 14, y: 11 }, { x: 43, w: 10, y: 12 }, { x: 57, w: 18, y: 10 },
  { x: 79, w: 12, y: 12 }, { x: 101, w: 20, y: 11 }, { x: 125, w: 12, y: 12 }, { x: 141, w: 40, y: 12 },
],
    platforms: [
  { x: 10, w: 4, y: 9 }, { x: 15, w: 3, y: 6 }, { x: 30, w: 4, y: 8 }, { x: 46, w: 4, y: 9 }, { x: 52, w: 3, y: 7 },
  { x: 62, w: 4, y: 7 }, { x: 68, w: 4, y: 5 }, { x: 74, w: 4, y: 3 }, { x: 84, w: 3, y: 9 }, { x: 92, w: 3, y: 10 },
  { x: 97, w: 3, y: 9 }, { x: 106, w: 4, y: 8 }, { x: 112, w: 4, y: 5 }, { x: 129, w: 4, y: 9 },
  { x: 154, w: 4, y: 9 }, { x: 169, w: 4, y: 9 },
],
    jellies: [{ x: 36, y: 11 }, { x: 89, y: 12 }, { x: 118, y: 11 }],
    spikes: [{ x: 49, w: 2, y: 12 }, { x: 71, w: 2, y: 10 }, { x: 113, w: 3, y: 11 }, { x: 131, w: 2, y: 12 }],
    checkpoints: [{ x: 45, y: 12 }, { x: 80, y: 12 }, { x: 126, y: 12 }, { x: 143, y: 12 }],
    foes: [
  { kind: 'gummy', x: 17, y: 12, range: 3 }, { kind: 'gummy', x: 29, y: 11, range: 3 }, { kind: 'sour', x: 40, y: 8, range: 3 },
  { kind: 'gummy', x: 60, y: 10, range: 2 }, { kind: 'gummy', x: 66, y: 10, range: 3 }, { kind: 'sour', x: 72, y: 6, range: 3 },
  { kind: 'gummy', x: 85, y: 12, range: 3 }, { kind: 'sour', x: 96, y: 6, range: 3 }, { kind: 'gummy', x: 106, y: 11, range: 3 },
  { kind: 'sour', x: 110, y: 7, range: 3 }, { kind: 'gummy', x: 129, y: 12, range: 1 }, { kind: 'sour', x: 138, y: 8, range: 3 },
],
    hearts: [{ x: 76, y: 2 }, { x: 113.5, y: 4 }, { x: 145, y: 10.5 }],
    movers: [], beams: [], top: 0, geysers: [], powerups: [{ kind: 'magnet', x: 59, y: 8.5 }, { kind: 'shield', x: 103, y: 9.5 }],
  },
  {
    id: 'volcano', name: 'THE COCOA VOLCANO', about: 'Climb to the summit, then drop!', theme: 'volcano', boss: 'mallowmaw', bossName: 'KING MALLOWMAW', won: 'MALLOWMAW MELTED!', piece: 'second',
    training: true, lives: HERO.hearts, bossLives: HERO.bossHearts, len: 181, arena: ARENA.x, petals: [], decor: [],
    top: -34,
    ground: [
      { x: 0, w: 18, y: 12 }, { x: 21, w: 12, y: 11 },
      // up the mountain
      { x: 39, w: 15, y: -2 }, { x: 58, w: 13, y: -16 },
      // islands above the clouds
      { x: 77, w: 7, y: -20, h: 3 }, { x: 90, w: 8, y: -25, h: 3 },
      // and all the way back down
      { x: 101, w: 12, y: -14 }, { x: 115, w: 5, y: -9, h: 2 }, { x: 121, w: 4, y: -4, h: 2 }, { x: 114, w: 5, y: 1, h: 2 },
      { x: 126, w: 11, y: 4 }, { x: 141, w: 40, y: 12 },
    ],
    platforms: [
      { x: 9, w: 3, y: 9 }, { x: 25, w: 4, y: 8 }, { x: 29, w: 3, y: 5 }, { x: 46, w: 4, y: -5 }, { x: 41, w: 4, y: -8 }, { x: 47, w: 4, y: -11 },
      { x: 62, w: 4, y: -19 }, { x: 105, w: 3, y: -17 }, { x: 130, w: 3, y: 1 }, { x: 154, w: 4, y: 9 }, { x: 169, w: 4, y: 9 },
    ],
    movers: [{ x: 53, w: 3, y: -11, dy: -6 }],
    beams: [
      { x: 34.7, w: 2.6, y0: 14, y1: -4 }, { x: 72.7, w: 2.6, y0: -9, y1: -22 }, { x: 85.7, w: 2.6, y0: -15, y1: -27, pulse: true },
      { x: 160, w: 2.4, y0: 12, y1: 4, boss: true }, { x: 164.6, w: 2.4, y0: 12, y1: 4, boss: true },
    ],
    jellies: [{ x: 116, y: 1 }],
    spikes: [{ x: 14, w: 2, y: 12 }, { x: 135, w: 1, y: 4 }],
    geysers: [{ x: 31, y: 11 }, { x: 52, y: -2 }, { x: 68, y: -16 }, { x: 110, y: -14 }],
    checkpoints: [{ x: 41, y: -2 }, { x: 60, y: -16 }, { x: 103, y: -14 }, { x: 127, y: 4 }, { x: 143, y: 12 }],
    foes: [
      { kind: 'mallow', x: 10, y: 12, range: 2 }, { kind: 'cinder', x: 19.5, y: 8, range: 2 }, { kind: 'mallow', x: 25, y: 11, range: 2 }, { kind: 'mallow', x: 47, y: -2, range: 2 },
      { kind: 'cinder', x: 45, y: -13, range: 3 }, { kind: 'mallow', x: 65, y: -16, range: 2 }, { kind: 'cinder', x: 80.5, y: -23, range: 2 }, { kind: 'mallow', x: 94, y: -25, range: 2 },
      { kind: 'mallow', x: 107, y: -14, range: 2 }, { kind: 'cinder', x: 118, y: -12, range: 3 }, { kind: 'cinder', x: 124, y: 0, range: 2 }, { kind: 'mallow', x: 131, y: 4, range: 2 }, { kind: 'cinder', x: 139, y: 7, range: 2 },
    ],
    powerups: [{ kind: 'shield', x: 42.5, y: -9.5 }, { kind: 'magnet', x: 79, y: -21.5 }, { kind: 'shield', x: 118, y: -0.5 }],
    hearts: [{ x: 30.5, y: 4 }, { x: 96.5, y: -26 }, { x: 145, y: 10.5 }],
  },
  {
    id: 'sakura', name: 'SAKURA VALLEY', about: 'Find 5 petals under Mount Fuji', theme: 'sakura', boss: 'ramen', bossName: 'SHOGUN RAMEN', won: 'RAMEN SLURPED!', piece: 'third',
    training: false, lives: 5, bossLives: 5, len: 381, arena: 350, top: -30,
    petals: [{ x: 59.5, y: 4.6 }, { x: 131, y: -5.4 }, { x: 210, y: -20.4 }, { x: 252, y: 1.6 }, { x: 305.5, y: 4.6 }],
    ground: [
      // the blossom path
      { x: 0, w: 24, y: 12 }, { x: 28, w: 16, y: 11 }, { x: 48, w: 14, y: 12 }, { x: 66, w: 10, y: 10 },
      // over the river
      { x: 92, w: 10, y: 12 }, { x: 116, w: 12, y: 11 },
      // up the pagoda, and across the sky
      { x: 132, w: 22, y: 12 }, { x: 156, w: 12, y: -14, h: 3 }, { x: 172, w: 8, y: -17, h: 3 }, { x: 184, w: 10, y: -14, h: 3 }, { x: 205, w: 12, y: -16, h: 3 },
      // stepping back down
      { x: 219, w: 8, y: -11, h: 2 }, { x: 229, w: 6, y: -6, h: 2 }, { x: 221, w: 6, y: -1, h: 2 }, { x: 230, w: 6, y: 4, h: 2 },
      // the bamboo grove, then the ramen festival
      { x: 238, w: 26, y: 9 }, { x: 268, w: 12, y: 11 }, { x: 284, w: 8, y: 8 }, { x: 296, w: 14, y: 12 }, { x: 314, w: 67, y: 12 },
    ],
    platforms: [
      { x: 11, w: 4, y: 9 }, { x: 17, w: 3, y: 6 }, { x: 34, w: 4, y: 8 }, { x: 53, w: 4, y: 9 }, { x: 58, w: 3, y: 6 }, { x: 70, w: 3, y: 7 },
      { x: 79, w: 4, y: 10 }, { x: 86, w: 4, y: 10 }, { x: 95, w: 4, y: 9 }, { x: 119, w: 4, y: 8 }, { x: 124, w: 3, y: 5 },
      { x: 136, w: 5, y: 8 }, { x: 143, w: 5, y: 4 }, { x: 136, w: 5, y: 0 }, { x: 129, w: 4, y: -4 }, { x: 143, w: 5, y: -4 },
      { x: 160, w: 4, y: -17 }, { x: 188, w: 3, y: -17 }, { x: 208, w: 4, y: -19 },
      { x: 244, w: 4, y: 6 }, { x: 250, w: 4, y: 3 }, { x: 256, w: 4, y: 6 }, { x: 272, w: 4, y: 8 }, { x: 299, w: 4, y: 9 }, { x: 304, w: 3, y: 6 }, { x: 320, w: 4, y: 9 }, { x: 328, w: 4, y: 9 },
      { x: 354, w: 4, y: 9 }, { x: 369, w: 4, y: 9 },
    ],
    movers: [{ x: 104, w: 3, y: 11, dx: 8 }, { x: 196, w: 3, y: -14, dx: 5 }],
    beams: [{ x: 150.4, w: 2.6, y0: -1, y1: -17 }],
    jellies: [{ x: 288, y: 8 }],
    spikes: [{ x: 38, w: 2, y: 11 }, { x: 124, w: 2, y: 11 }, { x: 246, w: 2, y: 9 }],
    geysers: [],
    checkpoints: [{ x: 50, y: 12 }, { x: 93, y: 12 }, { x: 134, y: 12 }, { x: 158, y: -14 }, { x: 207, y: -16 }, { x: 240, y: 9 }, { x: 298, y: 12 }, { x: 343, y: 12 }],
    foes: [
      { kind: 'ninja', x: 20, y: 12, range: 2 }, { kind: 'ninja', x: 33, y: 11, range: 2 }, { kind: 'samurai', x: 57, y: 10.6, range: 3 }, { kind: 'ninja', x: 71, y: 10, range: 3 },
      { kind: 'samurai', x: 84, y: 7.5, range: 3 }, { kind: 'ninja', x: 98, y: 12, range: 2 }, { kind: 'samurai', x: 120, y: 9.6, range: 2 }, { kind: 'ninja', x: 141, y: 12, range: 3 }, { kind: 'samurai', x: 139, y: 6, range: 2 },
      { kind: 'ninja', x: 164, y: -14, range: 2 }, { kind: 'ninja', x: 176, y: -17, range: 2 }, { kind: 'samurai', x: 190, y: -15.5, range: 3 }, { kind: 'ninja', x: 213, y: -16, range: 2 },
      { kind: 'samurai', x: 223, y: -13, range: 2 }, { kind: 'samurai', x: 232, y: -1, range: 2 }, { kind: 'ninja', x: 254, y: 9, range: 3 }, { kind: 'samurai', x: 260, y: 7.6, range: 3 }, { kind: 'ninja', x: 271, y: 11, range: 2 },
      { kind: 'samurai', x: 282, y: 6, range: 2 }, { kind: 'ninja', x: 304, y: 12, range: 3 }, { kind: 'ninja', x: 322, y: 12, range: 3 }, { kind: 'samurai', x: 331, y: 10.6, range: 3 },
    ],
    powerups: [{ kind: 'magnet', x: 72, y: 5.5 }, { kind: 'shield', x: 125.5, y: 3.5 }, { kind: 'magnet', x: 189.5, y: -18.5 }, { kind: 'shield', x: 274, y: 6.5 }],
    hearts: [{ x: 18.5, y: 4.6 }, { x: 138.5, y: -1.4 }, { x: 162, y: -18.4 }, { x: 258, y: 4.6 }, { x: 345, y: 10.5 }],
    decor: [
      { kind: 'tree', x: 6, y: 12 }, { kind: 'torii', x: 21, y: 12 }, { kind: 'lantern', x: 30, y: 11 }, { kind: 'tree2', x: 41, y: 11 }, { kind: 'tree', x: 55, y: 12 }, { kind: 'lantern', x: 67.5, y: 10 }, { kind: 'tree2', x: 74, y: 10 },
      { kind: 'torii', x: 100, y: 12 }, { kind: 'tree', x: 122, y: 11 }, { kind: 'lantern', x: 133, y: 12 }, { kind: 'tree', x: 147, y: 12 }, { kind: 'tree2', x: 162, y: -14 }, { kind: 'lantern', x: 173, y: -17 }, { kind: 'torii', x: 189, y: -14 }, { kind: 'tree', x: 212, y: -16 },
      { kind: 'lantern', x: 225, y: -11 }, { kind: 'tree2', x: 224, y: -1 }, { kind: 'tree', x: 243, y: 9 }, { kind: 'tree2', x: 259, y: 9 }, { kind: 'lantern', x: 269, y: 11 }, { kind: 'tree', x: 278, y: 11 }, { kind: 'tree2', x: 303, y: 12 },
      { kind: 'stall', x: 319, y: 12 }, { kind: 'lantern', x: 324, y: 12 }, { kind: 'stall', x: 329, y: 12 }, { kind: 'lantern', x: 334, y: 12 }, { kind: 'tree', x: 339, y: 12 }, { kind: 'tree2', x: 357, y: 12 }, { kind: 'lantern', x: 363.5, y: 12 }, { kind: 'tree', x: 371, y: 12 },
    ],
  },
  FROZEN,
  DARK,
];
/** Is this spot (in tiles) resting on slippery ice? */
export const onIce = (l: Level, x: number, y: number): boolean => [...l.ground, ...l.platforms, ...l.movers.map((m) => ({ ...m, w: m.w + (m.dx ?? 0) }))].some((s) => s.ice && x > s.x - 0.4 && x < s.x + s.w + 0.4 && Math.abs(y - s.y) < 0.3);
/** Where a moving platform starts, and the two ends of its trip (in tiles, measured at its middle). Neighbours that slide sideways start at opposite ends, so the gap between them opens and closes. */
export function trip(m: Mover, i: number): { x: number; y: number; lo: number; hi: number; up: boolean } {
  const x = m.x + m.w / 2, up = !!m.dy;
  return up ? { x, y: m.y, lo: m.y + m.dy!, hi: m.y, up } : { x: i % 2 === 0 && i > 0 ? x + (m.dx ?? 0) : x, y: m.y, lo: x, hi: x + (m.dx ?? 0), up };
}
/** Where something falling from here would land. */
export const landing = (l: Level, x: number, y: number): number => Math.min(30, ...[...l.ground, ...l.platforms].filter((s) => s.y > y && x > s.x && x < s.x + s.w).map((s) => s.y));
export const levelById = (id: string | null | undefined): Level => LEVELS.find((l) => l.id === id) ?? LEVELS[Number(id) - 1] ?? LEVELS[0];

/** Is this spot (in tiles) inside solid ground? Underneath a floating island is open air. */
export const insideGround = (l: Level, x: number, y: number): boolean => l.ground.some((g) => x > g.x && x < g.x + g.w && y > g.y && (g.h === undefined || y < g.y + g.h));

/** Stars float over platforms, and arc over the gaps to show where to jump. */
export function stars(l: Level): Spot[] {
  const out: Spot[] = [];
  for (const p of l.platforms) if (p.x < l.arena) for (let i = 0; i < p.w; i++) out.push({ x: p.x + i + 0.5, y: p.y - 1 });
  for (const m of l.movers) for (let i = 0; i < 4; i++) out.push({ x: m.x + m.w / 2 + ((m.dx ?? 0) * i) / 3, y: m.y - 2 + ((m.dy ?? 0) * i) / 3 });
  for (const b of l.beams) if (!b.boss) for (let y = b.y0 - 5; y > b.y1; y -= 2.5) out.push({ x: b.x + b.w / 2, y });
  for (let i = 0; i < l.ground.length - 1; i++) {
    const a = l.ground[i], b = l.ground[i + 1], x0 = a.x + a.w - 1, span = b.x + 1 - x0;
    if (span > 8 || span < 1 || Math.abs(a.y - b.y) > 5) continue;
    for (let k = 0; k <= 4; k++) out.push({ x: x0 + (span * k) / 4, y: Math.min(a.y, b.y) - 1.6 - Math.sin((k / 4) * Math.PI) * 1.8 });
  }
  return out;
}

/** Somewhere to jump from and to. Things that move up and down have a lowest (y) and a highest (hi) point. */
export interface Node { x: number; w: number; y: number; hi: number; beam?: boolean }
export const surfaces = (l: Level): Node[] => [
  ...[...l.ground, ...l.platforms].map((s) => ({ x: s.x, w: s.w, y: s.y, hi: s.y })),
  // a mover counts as everywhere it goes, because you can wait for it
  ...l.movers.map((m) => ({ x: m.x, w: m.w + (m.dx ?? 0), y: m.y, hi: m.y + (m.dy ?? 0) })),
];
export const nodes = (l: Level): Node[] => [...surfaces(l), ...l.beams.filter((b) => !b.boss).map((b) => ({ x: b.x, w: b.w, y: b.y0, hi: b.y1 + 1, beam: true }))];

/** Cautious limits on what Jett can jump: well inside what the physics really allows. */
export function canReach(a: Node, b: Node): boolean {
  const gap = Math.max(0, b.x - (a.x + a.w), a.x - (b.x + b.w));
  // step into a beam anywhere along its height
  if (b.beam) return gap <= 4 && a.hi <= b.y + 1 && a.y >= b.hi - 1;
  const rise = a.hi - b.y;
  return rise <= 5 && gap <= 7 - Math.max(0, rise) * 0.6;
}
export function reachable(l: Level, from = 0): Set<Node> {
  const all = nodes(l), seen = new Set<Node>([all[from]]), queue = [all[from]];
  while (queue.length) {
    const a = queue.pop()!;
    for (const b of all) if (!seen.has(b) && canReach(a, b)) { seen.add(b); queue.push(b); }
  }
  return seen;
}
