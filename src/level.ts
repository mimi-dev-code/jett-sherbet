/** Every level. All positions are in tiles; y counts down from the top (15 rows). */
/** Somewhere solid to stand. With h it is a floating island that many tiles thick; without, it goes all the way down. */
export interface Surface { x: number; w: number; y: number; h?: number }
/** A platform that slides: dx tiles sideways, or dy tiles up (negative) and down. */
export interface Mover extends Surface { dx?: number; dy?: number }
/** A Fizz Beam floats you from y0 up to y1. Pulsing beams switch off now and then; boss beams wait for the boss. */
export interface Beam { x: number; w: number; y0: number; y1: number; pulse?: boolean; boss?: boolean }
export interface Spot { x: number; y: number }
export interface Foe { kind: 'gummy' | 'mallow' | 'sour' | 'cinder'; x: number; y: number; range: number }
export type Theme = 'peaks' | 'volcano';
export interface Level {
  id: string; name: string; about: string; theme: Theme; boss: 'gingerdread' | 'mallowmaw'; bossName: string; won: string; piece: string;
  ground: Surface[]; platforms: Surface[]; movers: Mover[]; beams: Beam[]; /** the highest row the camera may show */ top: number; jellies: Spot[]; spikes: Surface[]; geysers: Spot[]; checkpoints: Spot[]; foes: Foe[]; hearts: Spot[]; powerups: ({ kind: 'shield' | 'magnet' } & Spot)[];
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
    movers: [], beams: [], top: 0, geysers: [], powerups: [{ kind: 'magnet', x: 59, y: 8.5 }, { kind: 'shield', x: 103, y: 9.5 }],
  },
  {
    id: 'volcano', name: 'THE COCOA VOLCANO', about: 'Climb to the summit, then drop!', theme: 'volcano', boss: 'mallowmaw', bossName: 'KING MALLOWMAW', won: 'MALLOWMAW MELTED!', piece: 'second',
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
];
export const levelById = (id: string | null | undefined): Level => LEVELS.find((l) => l.id === id) ?? LEVELS[Number(id) - 1] ?? LEVELS[0];

/** Stars float over platforms, and arc over the gaps to show where to jump. */
export function stars(l: Level): Spot[] {
  const out: Spot[] = [];
  for (const p of l.platforms) if (p.x < ARENA.x) for (let i = 0; i < p.w; i++) out.push({ x: p.x + i + 0.5, y: p.y - 1 });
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
export function reachable(l: Level): Set<Node> {
  const all = nodes(l), seen = new Set<Node>([all[0]]), queue = [all[0]];
  while (queue.length) {
    const a = queue.pop()!;
    for (const b of all) if (!seen.has(b) && canReach(a, b)) { seen.add(b); queue.push(b); }
  }
  return seen;
}
