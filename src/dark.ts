import type { Level, Surface, Theme } from './level';

const ice = (all: Surface[]): Surface[] => all.map((p) => ({ ...p, ice: true }));
/** Bitter's world. Every part is a broken bit of a world you have already visited, and then they all get mixed together. */
export const DARK: Level = {
  id: 'dark', name: 'THE FADED WORLD', about: 'Bring back 5 lost colours', theme: 'dark', boss: 'bitter', bossName: 'BITTER', won: 'THE STAR SHINES AGAIN!', piece: 'last',
  training: false, lives: 5, bossLives: 6, len: 407, arena: 380, top: -33, goal: 'colour',
  petals: [{ x: 36, y: 3.6 }, { x: 108, y: -19.4 }, { x: 166, y: -0.4 }, { x: 249, y: 0.6 }, { x: 310, y: -14.4 }],
  ground: [
    // a bit of the Sugar Peaks: jellies
    { x: 0, w: 20, y: 12 }, { x: 24, w: 12, y: 11 }, { x: 40, w: 8, y: 8 }, { x: 52, w: 12, y: 12 }, { x: 67, w: 9, y: 9 },
    // a bit of the Cocoa Volcano: beams and geysers, then back down
    { x: 83, w: 12, y: -5, h: 3 }, { x: 101.5, w: 12, y: -14, h: 3 }, { x: 116, w: 6, y: -9, h: 2 }, { x: 124, w: 6, y: -4, h: 2 }, { x: 118, w: 5, y: 1, h: 2 }, { x: 125, w: 6, y: 6, h: 2 },
    // a bit of Sakura Valley: ninjas, ghosts and sliding platforms
    { x: 134, w: 14, y: 12 }, { x: 162, w: 10, y: 10 }, { x: 176, w: 10, y: 8 }, { x: 198, w: 12, y: 11 },
    // a bit of the Frozen Sundae: ice and icicles
    { x: 213, w: 14, y: 12, ice: true }, { x: 230, w: 10, y: 9, ice: true }, { x: 243, w: 10, y: 6, h: 3, ice: true },
    // and now everything at once
    { x: 256, w: 14, y: 10 }, { x: 277, w: 10, y: -6, h: 3, ice: true }, { x: 303, w: 14, y: -9, h: 3 }, { x: 319, w: 6, y: -4, h: 2, ice: true }, { x: 327, w: 6, y: 1, h: 2 }, { x: 320, w: 6, y: 6, h: 2, ice: true }, { x: 328, w: 20, y: 11 }, { x: 351, w: 10, y: 9, ice: true },
    { x: 364, w: 43, y: 12 },
  ],
  platforms: [
    { x: 29, w: 3, y: 8 }, { x: 34, w: 4, y: 5 }, { x: 106, w: 4, y: -18 }, { x: 131.5, w: 3, y: 9 }, { x: 164, w: 4, y: 7 }, { x: 170, w: 4, y: 4 }, { x: 164, w: 4, y: 1 },
    ...ice([{ x: 217, w: 4, y: 8 }, { x: 234, w: 4, y: 5 }, { x: 247, w: 4, y: 2 }]), { x: 308, w: 4, y: -13 }, ...ice([{ x: 337, w: 4, y: 7 }]), { x: 384, w: 4, y: 9 }, { x: 399, w: 4, y: 9 },
  ],
  movers: [{ x: 150, w: 3, y: 11, dx: 7 }, { x: 188, w: 3, y: 8, dx: 5 }, { x: 290, w: 3, y: -7, dx: 7, ice: true }],
  beams: [{ x: 78.5, w: 2.6, y0: 14, y1: -6 }, { x: 97, w: 2.6, y0: 0, y1: -16, pulse: true }, { x: 272.5, w: 2.6, y0: 14, y1: -8 }],
  jellies: [{ x: 33, y: 11 }, { x: 60, y: 12 }, { x: 263.5, y: 10 }], geysers: [{ x: 88.5, y: -5 }, { x: 109, y: -14 }, { x: 335, y: 11 }],
  spikes: [{ x: 44, w: 2, y: 8 }, { x: 71.5, w: 2, y: 9 }, { x: 224, w: 2, y: 12 }],
  icicles: [{ x: 218, y: 9.3 }, { x: 220, y: 9.3 }, { x: 235, y: 6.3 }, { x: 237, y: 6.3 }, { x: 338, y: 8.3 }, { x: 340, y: 8.3 }],
  checkpoints: [{ x: 68.3, y: 9 }, { x: 84.5, y: -5 }, { x: 136, y: 12 }, { x: 178, y: 8 }, { x: 200, y: 11 }, { x: 257.5, y: 10 }, { x: 304.5, y: -9 }, { x: 330, y: 11 }, { x: 372, y: 12 }],
  foes: [
    { kind: 'gummy', x: 11, y: 12, range: 3 }, { kind: 'sour', x: 22, y: 8, range: 2 }, { kind: 'gummy', x: 27.5, y: 11, range: 2 }, { kind: 'sour', x: 50, y: 6, range: 2 }, { kind: 'gummy', x: 56, y: 12, range: 2.5 }, { kind: 'sour', x: 65.5, y: 8, range: 2 },
    { kind: 'mallow', x: 92, y: -5, range: 2 }, { kind: 'mallow', x: 105, y: -14, range: 2 }, { kind: 'cinder', x: 114.5, y: -14, range: 1.5 }, { kind: 'cinder', x: 123, y: -7, range: 1.5 }, { kind: 'cinder', x: 124, y: 3, range: 1.5 },
    { kind: 'ninja', x: 143, y: 12, range: 3 }, { kind: 'samurai', x: 155, y: 8.6, range: 3 }, { kind: 'ninja', x: 168, y: 10, range: 2 }, { kind: 'samurai', x: 173.5, y: 6, range: 2 }, { kind: 'ninja', x: 183, y: 8, range: 2 }, { kind: 'samurai', x: 193, y: 6, range: 2 }, { kind: 'ninja', x: 206, y: 11, range: 2 },
    { kind: 'scoop', x: 219.5, y: 12, range: 3 }, { kind: 'flake', x: 228.5, y: 8, range: 1.5 }, { kind: 'scoop', x: 236, y: 9, range: 3 }, { kind: 'flake', x: 241.5, y: 5, range: 1.5 }, { kind: 'scoop', x: 248, y: 6, range: 2.5 },
    { kind: 'ninja', x: 266.8, y: 10, range: 2 }, { kind: 'scoop', x: 282.5, y: -6, range: 2.5 }, { kind: 'flake', x: 295, y: -10.5, range: 1.5 }, { kind: 'cinder', x: 301.5, y: -12, range: 1.2 }, { kind: 'mallow', x: 311, y: -9, range: 2 }, { kind: 'samurai', x: 314, y: -11, range: 2 },
    { kind: 'flake', x: 326, y: -2.5, range: 1.5 }, { kind: 'cinder', x: 326.8, y: 3.4, range: 1.5 }, { kind: 'scoop', x: 339, y: 11, range: 2 }, { kind: 'ninja', x: 344.5, y: 11, range: 2.5 }, { kind: 'samurai', x: 349.5, y: 7.5, range: 1.5 }, { kind: 'scoop', x: 356, y: 9, range: 3 }, { kind: 'sour', x: 362.5, y: 7, range: 1.5 },
  ],
  hearts: [{ x: 47, y: 6.4 }, { x: 120.5, y: -0.6 }, { x: 236, y: 3.5 }, { x: 322.5, y: 4.5 }],
  powerups: [{ kind: 'shield', x: 30.5, y: 6.5 }, { kind: 'magnet', x: 111.5, y: -15.5 }, { kind: 'cocoa', x: 215, y: 10.4 }, { kind: 'shield', x: 307, y: -10.6 }, { kind: 'cocoa', x: 346.8, y: 9.4 }],
  decor: [
    { kind: 'cup', x: 5, y: 12 }, { kind: 'cone', x: 17.5, y: 12 }, { kind: 'cup', x: 62.5, y: 12 }, { kind: 'lantern', x: 86, y: -5 }, { kind: 'cone', x: 103, y: -14 }, { kind: 'torii', x: 139, y: 12 }, { kind: 'tree', x: 145.5, y: 12 }, { kind: 'lantern', x: 171, y: 10 }, { kind: 'tree2', x: 180.5, y: 8 }, { kind: 'tree', x: 203, y: 11 },
    { kind: 'pine', x: 214.5, y: 12 }, { kind: 'cone', x: 222.5, y: 12 }, { kind: 'pine', x: 231.8, y: 9 }, { kind: 'pine', x: 251.5, y: 6 }, { kind: 'tree', x: 260.5, y: 10 }, { kind: 'pine', x: 279, y: -6 }, { kind: 'torii', x: 306, y: -9 }, { kind: 'cup', x: 332.6, y: 11 }, { kind: 'tree2', x: 342.5, y: 11 }, { kind: 'cone', x: 359.5, y: 9 }, { kind: 'lantern', x: 367, y: 12 }, { kind: 'tree', x: 376.5, y: 12 }, { kind: 'pine', x: 389, y: 12 }, { kind: 'cone', x: 396, y: 12 },
  ],
};
/** Which old world this bit of ground was broken off. */
export function lookOf(l: Level, s: Surface): Theme {
  if (l.theme !== 'dark') return l.theme; if (s.ice) return 'frost'; if (s.x < 78) return 'peaks'; if (s.x < 134) return 'volcano'; if (s.x < 213) return 'sakura';
  return (['peaks', 'volcano', 'sakura'] as const)[Math.floor(s.x / 24) % 3];
}
export const HUES = [{ name: 'RED', css: '#ff6a7a', hex: 0xff4a62 }, { name: 'ORANGE', css: '#ffb05a', hex: 0xff9a2e }, { name: 'YELLOW', css: '#ffe04d', hex: 0xffdc3a }, { name: 'GREEN', css: '#8ff0a0', hex: 0x4fe080 }, { name: 'BLUE', css: '#8fd4ff', hex: 0x4ab4ff }] as const;
