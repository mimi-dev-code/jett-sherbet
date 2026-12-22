export interface Point { x: number; y: number }
/** How far aim assist can see, in pixels. */
export const AIM_RANGE = 640;

/** Aim assist: picks the closest target that is roughly in front of the hero. */
export function pickTarget<P extends Point>(from: Point, face: number, targets: P[]): P | null {
  let best: P | null = null, score = Infinity;
  for (const t of targets) {
    const dx = (t.x - from.x) * face, dy = Math.abs(t.y - from.y), d = Math.hypot(dx, dy);
    if (dx < -20 || d > AIM_RANGE || dy > Math.max(110, dx * 2)) continue;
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
