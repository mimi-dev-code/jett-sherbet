import Phaser from 'phaser';
import { SS } from './art';
import { TRAILS } from './wallet';

/** Sparkles that follow a running hero. */
export class Trail {
  private p: Phaser.GameObjects.Particles.ParticleEmitter | null = null; private t = 0;
  constructor(s: Phaser.Scene, id: string, depth: number) {
    const q = TRAILS.find((o) => o.id === id); if (!q?.tex) return; const k = (q.size! * 2) / SS;
    this.p = s.add.particles(0, 0, q.tex, { speed: { min: 8, max: 46 }, gravityY: q.glow ? 0 : 40, rotate: { min: -40, max: 40 }, lifespan: { min: 450, max: 750 }, scale: { start: q.glow ? q.size! : k, end: 0 }, alpha: { start: 0.95, end: 0.2 }, ...(q.tint ? { tint: q.tint } : {}), blendMode: q.glow ? 'ADD' : 'NORMAL', emitting: false }).setDepth(depth);
  }
  update(dt: number, x: number, y: number, moving: boolean): void {
    this.t -= dt; if (!this.p || !moving || this.t > 0) return; this.t = 0.045;
    this.p.emitParticleAt(x + Phaser.Math.Between(-10, 10), y - Phaser.Math.Between(6, 46), 1);
  }
  destroy(): void { this.p?.destroy(); this.p = null; }
}
