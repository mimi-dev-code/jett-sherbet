export interface Point { x: number; y: number }
/** How far aim assist can see, in pixels. */
export const AIM_RANGE = 640;

/** Aim assist: picks the closest target that is roughly in front of the hero. */
export function pickTarget<P extends Point>(from: Point, face: number, targets: P[], range = AIM_RANGE): P | null {
  let best: P | null = null, score = Infinity;
  for (const t of targets) {
    const dx = (t.x - from.x) * face, dy = Math.abs(t.y - from.y), d = Math.hypot(dx, dy);
    if (dx < -20 || d > range || dy > Math.max(110, dx * 2)) continue;
    const s = d + dy * 0.4;
    if (s < score) { score = s; best = t; }
  }
  return best;
}
/** Bends a ball's flight towards its target without changing its speed. */
export function steer(vx: number, vy: number, to: Point, turn: number, dt: number): { vx: number; vy: number } {
  const sp = Math.hypot(vx, vy), a = Math.atan2(vy, vx);
  let d = Math.atan2(to.y, to.x) - a;
  d = Math.atan2(Math.sin(d), Math.cos(d));
  const n = a + Math.max(-turn * dt, Math.min(turn * dt, d));
  return { vx: Math.cos(n) * sp, vy: Math.sin(n) * sp };
}
/** A boomerang on its way out. */
export interface Disc { x: number; y: number; vx: number; vy: number }
export interface DiscSpec { speed: number; slow: number; home: number; range: number; turn: number }
/** Throws a boomerang at the target, or straight ahead if there is nobody to aim at. */
export function throwAt(from: Point, face: number, to: Point | null, w: DiscSpec): Disc {
  const near = !to || (to.x - from.x) * face < 20, a = near ? (face > 0 ? 0 : Math.PI) : Math.atan2(to.y - from.y, to.x - from.x);
  return { x: from.x, y: from.y, vx: Math.cos(a) * w.speed, vy: Math.sin(a) * w.speed };
}
/** One moment of flying out: it slows down, and curves towards its target. Gives back false when it is time to come home. */
export function flyOut(d: Disc, to: Point | null, w: DiscSpec, dt: number): boolean {
  if (to) Object.assign(d, steer(d.vx, d.vy, { x: to.x - d.x, y: to.y - d.y }, w.turn, dt));
  const sp = Math.hypot(d.vx, d.vy), k = Math.max(0, sp - w.slow * dt) / (sp || 1); d.vx *= k; d.vy *= k; d.x += d.vx * dt; d.y += d.vy * dt; return k > 0;
}
