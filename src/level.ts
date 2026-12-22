/** Every level. All positions are in tiles; y counts down from the top (15 rows). */
export interface Surface { x: number; w: number; y: number }
/** A platform that slides sideways: dx is how far it travels. */
export interface Mover extends Surface { dx: number }
export interface Spot { x: number; y: number }
export interface Foe { kind: 'gummy' | 'mallow' | 'sour' | 'cinder'; x: number; y: number; range: number }
export type Theme = 'peaks' | 'volcano';
export interface Level {
  id: string; name: string; about: string; theme: Theme; boss: 'gingerdread' | 'mallowmaw'; bossName: string; won: string; piece: string;
  ground: Surface[]; platforms: Surface[]; movers: Mover[]; jellies: Spot[]; spikes: Surface[]; geysers: Spot[]; checkpoints: Spot[]; foes: Foe[]; hearts: Spot[]; powerups: ({ kind: 'shield' | 'magnet' } & Spot)[];
}
/** Every level is this long and ends in a boss arena exactly one screen wide. */
export const LEVEL_W = 181;
export const ARENA = { x: 150, w: 1280 / 48, floor: 12 };
export const walks = (k: Foe['kind']): boolean => k === 'gummy' || k === 'mallow';

export const LEVELS: Level[] = [
  {
    id: 'world1', name: 'THE SUGAR PEAKS', about: 'Cake cliffs and bouncy jellies', theme: 'peaks', boss: 'gingerdread', bossName: 'LORD GINGERDREAD', won: 'GINGERDREAD CRUMBLED!', piece: 'first',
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
    movers: [], geysers: [], powerups: [{ kind: 'magnet', x: 59, y: 8.5 }, { kind: 'shield', x: 103, y: 9.5 }],
  },
  {
    id: 'volcano', name: 'THE COCOA VOLCANO', about: 'Hot caramel and moving platforms', theme: 'volcano', boss: 'mallowmaw', bossName: 'KING MALLOWMAW', won: 'MALLOWMAW MELTED!', piece: 'second',
    ground: [
      { x: 0, w: 18, y: 12 }, { x: 22, w: 12, y: 11 }, { x: 44, w: 14, y: 10 }, { x: 62, w: 10, y: 12 }, { x: 76, w: 12, y: 9 },
      { x: 105, w: 16, y: 11 }, { x: 125, w: 12, y: 12 }, { x: 141, w: 40, y: 12 },
    ],
    platforms: [
      { x: 9, w: 3, y: 9 }, { x: 13, w: 3, y: 7 }, { x: 25, w: 4, y: 8 }, { x: 30, w: 3, y: 5 }, { x: 48, w: 4, y: 7 }, { x: 53, w: 3, y: 4 },
      { x: 65, w: 3, y: 9 }, { x: 69, w: 3, y: 7 }, { x: 73, w: 2, y: 10 }, { x: 80, w: 4, y: 6 }, { x: 108, w: 4, y: 8 }, { x: 114, w: 3, y: 6 }, { x: 130, w: 3, y: 9 },
      { x: 154, w: 4, y: 9 }, { x: 169, w: 4, y: 9 },
    ],
    movers: [{ x: 35, w: 3, y: 10, dx: 5 }, { x: 89, w: 3, y: 10, dx: 4 }, { x: 97, w: 3, y: 9, dx: 4 }],
    jellies: [{ x: 28, y: 11 }, { x: 118, y: 11 }],
    spikes: [{ x: 55, w: 2, y: 10 }, { x: 82, w: 2, y: 9 }, { x: 112, w: 2, y: 11 }],
    geysers: [{ x: 51, y: 10 }, { x: 64, y: 12 }, { x: 69, y: 12 }, { x: 85, y: 9 }, { x: 110, y: 11 }, { x: 133, y: 12 }],
    checkpoints: [{ x: 46, y: 10 }, { x: 78, y: 9 }, { x: 106, y: 11 }, { x: 127, y: 12 }, { x: 143, y: 12 }],
    foes: [
      { kind: 'mallow', x: 11, y: 12, range: 2 }, { kind: 'cinder', x: 20, y: 8, range: 3 }, { kind: 'mallow', x: 25, y: 11, range: 2 }, { kind: 'cinder', x: 39, y: 6, range: 3 },
      { kind: 'mallow', x: 50, y: 10, range: 2 }, { kind: 'cinder', x: 60, y: 7, range: 3 }, { kind: 'mallow', x: 67, y: 12, range: 2 }, { kind: 'cinder', x: 74, y: 5, range: 2 },
      { kind: 'mallow', x: 86, y: 9, range: 1 }, { kind: 'cinder', x: 96, y: 5, range: 3 }, { kind: 'mallow', x: 116, y: 11, range: 1 }, { kind: 'cinder', x: 123, y: 7, range: 3 },
      { kind: 'mallow', x: 130, y: 12, range: 1 }, { kind: 'cinder', x: 138, y: 8, range: 3 },
    ],
    powerups: [{ kind: 'shield', x: 31.5, y: 9.5 }, { kind: 'magnet', x: 63, y: 9 }, { kind: 'shield', x: 107.5, y: 9.5 }],
    hearts: [{ x: 54.5, y: 3 }, { x: 115.5, y: 5 }, { x: 145, y: 10.5 }],
  },
];
export const levelById = (id: string | null | undefined): Level => LEVELS.find((l) => l.id === id) ?? LEVELS[Number(id) - 1] ?? LEVELS[0];

/** Stars float over platforms, and arc over the gaps to show where to jump. */
export function stars(l: Level): Spot[] {
  const out: Spot[] = [];
  for (const p of l.platforms) if (p.x < ARENA.x) for (let i = 0; i < p.w; i++) out.push({ x: p.x + i + 0.5, y: p.y - 1 });
  for (const m of l.movers) for (let i = 0; i < 4; i++) out.push({ x: m.x + m.w / 2 + (m.dx * i) / 3, y: m.y - 2 });
  for (let i = 0; i < l.ground.length - 1; i++) {
    const a = l.ground[i], b = l.ground[i + 1], x0 = a.x + a.w - 1, span = b.x + 1 - x0;
    if (span > 8) continue;
    for (let k = 0; k <= 4; k++) out.push({ x: x0 + (span * k) / 4, y: Math.min(a.y, b.y) - 1.6 - Math.sin((k / 4) * Math.PI) * 1.8 });
  }
  return out;
}

/** Everywhere you can stand. A mover counts as everywhere it goes, because you can wait for it. */
export const surfaces = (l: Level): Surface[] => [...l.ground, ...l.platforms, ...l.movers.map((m) => ({ x: m.x, w: m.w + m.dx, y: m.y }))];

/** Cautious limits on what Jett can jump: well inside what the physics really allows. */
export function canReach(a: Surface, b: Surface): boolean {
  const rise = a.y - b.y;
  const gap = Math.max(0, b.x - (a.x + a.w), a.x - (b.x + b.w));
  return rise <= 5 && gap <= 7 - Math.max(0, rise) * 0.6;
}
export function reachable(l: Level): Set<Surface> {
  const all = surfaces(l), seen = new Set<Surface>([all[0]]), queue = [all[0]];
  while (queue.length) {
    const a = queue.pop()!;
    for (const b of all) if (!seen.has(b) && canReach(a, b)) { seen.add(b); queue.push(b); }
  }
  return seen;
}
