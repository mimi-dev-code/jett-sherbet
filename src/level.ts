/** World 1, Candy World: The Sugar Peaks. All positions are in tiles; y counts down from the top (15 rows). */
export interface Surface { x: number; w: number; y: number }
export interface Foe { kind: 'gummy' | 'sour'; x: number; y: number; range: number }

export const LEVEL_W = 181;
export const ground: Surface[] = [
  { x: 0, w: 22, y: 12 }, { x: 25, w: 14, y: 11 }, { x: 43, w: 10, y: 12 }, { x: 57, w: 18, y: 10 },
  { x: 79, w: 12, y: 12 }, { x: 101, w: 20, y: 11 }, { x: 125, w: 12, y: 12 }, { x: 141, w: 40, y: 12 },
];
export const platforms: Surface[] = [
  { x: 10, w: 4, y: 9 }, { x: 15, w: 3, y: 6 }, { x: 30, w: 4, y: 8 }, { x: 46, w: 4, y: 9 }, { x: 52, w: 3, y: 7 },
  { x: 62, w: 4, y: 7 }, { x: 68, w: 4, y: 5 }, { x: 74, w: 4, y: 3 }, { x: 84, w: 3, y: 9 }, { x: 92, w: 3, y: 10 },
  { x: 97, w: 3, y: 9 }, { x: 106, w: 4, y: 8 }, { x: 112, w: 4, y: 5 }, { x: 129, w: 4, y: 9 },
  { x: 154, w: 4, y: 9 }, { x: 169, w: 4, y: 9 },
];
export const jellies = [{ x: 36, y: 11 }, { x: 89, y: 12 }, { x: 118, y: 11 }];
export const spikes = [{ x: 49, w: 2, y: 12 }, { x: 71, w: 2, y: 10 }, { x: 113, w: 3, y: 11 }, { x: 131, w: 2, y: 12 }];
export const checkpoints = [{ x: 45, y: 12 }, { x: 80, y: 12 }, { x: 126, y: 12 }, { x: 143, y: 12 }];
export const foes: Foe[] = [
  { kind: 'gummy', x: 17, y: 12, range: 3 }, { kind: 'gummy', x: 29, y: 11, range: 3 }, { kind: 'sour', x: 40, y: 8, range: 3 },
  { kind: 'gummy', x: 60, y: 10, range: 2 }, { kind: 'gummy', x: 66, y: 10, range: 3 }, { kind: 'sour', x: 72, y: 6, range: 3 },
  { kind: 'gummy', x: 85, y: 12, range: 3 }, { kind: 'sour', x: 96, y: 6, range: 3 }, { kind: 'gummy', x: 106, y: 11, range: 3 },
  { kind: 'sour', x: 110, y: 7, range: 3 }, { kind: 'gummy', x: 129, y: 12, range: 1 }, { kind: 'sour', x: 138, y: 8, range: 3 },
];
export const hearts = [{ x: 76, y: 2 }, { x: 113.5, y: 4 }, { x: 145, y: 10.5 }];
/** Boss arena: exactly one screen wide. */
export const ARENA = { x: 150, w: 1280 / 48, floor: 12 };

/** Stars float over platforms, and arc over the gaps to show where to jump. */
export function stars(): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  for (const p of platforms) if (p.x < ARENA.x) for (let i = 0; i < p.w; i++) out.push({ x: p.x + i + 0.5, y: p.y - 1 });
  for (let i = 0; i < ground.length - 1; i++) {
    const a = ground[i], b = ground[i + 1], x0 = a.x + a.w - 1, span = b.x + 1 - x0;
    if (span > 8) continue;
    for (let k = 0; k <= 4; k++) out.push({ x: x0 + (span * k) / 4, y: Math.min(a.y, b.y) - 1.6 - Math.sin((k / 4) * Math.PI) * 1.8 });
  }
  return out;
}

/** Cautious limits on what Jett can jump: well inside what the physics really allows. */
export function canReach(a: Surface, b: Surface): boolean {
  const rise = a.y - b.y;
  const gap = Math.max(0, b.x - (a.x + a.w), a.x - (b.x + b.w));
  return rise <= 5 && gap <= 7 - Math.max(0, rise) * 0.6;
}

export function reachable(): Set<Surface> {
  const all = [...ground, ...platforms], seen = new Set<Surface>([ground[0]]), queue = [ground[0]];
  while (queue.length) {
    const a = queue.pop()!;
    for (const b of all) if (!seen.has(b) && canReach(a, b)) { seen.add(b); queue.push(b); }
  }
  return seen;
}
