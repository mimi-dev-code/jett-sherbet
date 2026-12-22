import Phaser from 'phaser';
import { SS } from './art';
import { sfx } from './audio';
import { TILE as T } from './config';
import type { Foe, GameScene } from './game';

/** Seconds he stays worn out after an attack, before he gets angrier. */
const REST = 2.1;
type State = 'sleep' | 'wake' | 'idle' | 'aim' | 'throw' | 'crouch' | 'leap' | 'tired' | 'ouch';
/** The Abominable Snow Cone: throws snowballs, stomps the ground, and takes exactly three hits. He gets angrier after each one. */
export class SnowCone {
  hits = 3; state: State = 'sleep'; private t = 0; private life = 0; private vx = 0; private vy = 0; private n = 0; private next: 'aim' | 'crouch' = 'aim'; private squash = 1; private safe = 0; private guard = 0; private blocks = 0; private stars: Phaser.GameObjects.Image[]; private shield: Phaser.GameObjects.Image; private sign: Phaser.GameObjects.Image; private glow: Phaser.GameObjects.Image; private rests = 0;
  private fists: Phaser.GameObjects.Image[]; private pips: Phaser.GameObjects.Image[]; readonly wall: Phaser.GameObjects.Image; private readonly home: number;
  constructor(private g: GameScene, private f: Foe, private room: { l: number; r: number }) {
    this.home = f.x; f.img.setDepth(12);
    this.fists = [-1, 1].map(() => g.add.image(f.x, f.y, 'conefist').setScale(1 / SS).setDepth(13));
    this.pips = [0, 1, 2].map(() => g.add.image(f.x, f.y, 'heart').setScale(0.62 / SS).setDepth(28).setVisible(false));
    this.stars = [0, 1, 2, 3, 4].map(() => g.add.image(f.x, f.y, 'star').setScale(1.05 / SS).setDepth(13).setVisible(false)); this.glow = g.add.image(f.x, f.y, 'glow').setTint(0xffd84a).setBlendMode('ADD').setScale(5).setDepth(11).setVisible(false); this.shield = g.add.image(f.x, f.y, 'bubble').setScale(1.9 / SS).setTint(0x9fe6ff).setDepth(14).setAlpha(0); this.sign = g.add.image(f.x, f.y, 'chevron').setScale(1.3 / SS, -1.7 / SS).setTint(0xffe04d).setDepth(28).setVisible(false);
    this.wall = g.add.image(room.r * T, f.y + 4, 'icewall').setOrigin(0.5, 1).setDepth(8);
  }
  get awake(): boolean { return this.state !== 'sleep'; }
  rect(): Phaser.Geom.Rectangle { return new Phaser.Geom.Rectangle(this.f.x - 56, this.f.img.y - 172 * this.squash, 112, 172 * this.squash); }
  private to(s: State): void { this.state = s; this.t = 0; }
  /** Back to his nap, for when you need another go. */
  reset(): void { this.hits = 3; this.f.x = this.home; this.f.img.y = this.f.y; this.vx = this.vy = 0; this.next = 'aim'; this.safe = 0; this.f.img.clearTint(); this.to('sleep'); }
  /** Out of puff: the only time a hit gets through. */
  get open(): boolean { return this.state === 'tired' && this.safe <= 0; }
  /** True when the hit counts. He blocks everything unless an attack has just worn him out. */
  hit(): boolean {
    if (this.safe > 0) return false;
    if (!this.awake) { this.wakeUp(); return false; }
    if (!this.open) { if (this.guard <= 0) { sfx.ice(); this.g.burst('ice', this.f.x, this.f.img.y - 100, 8); if (++this.blocks % 4 === 1) this.g.banner('BLOCKED! WAIT UNTIL HE IS TIRED', '#a8f4ff'); } this.guard = 0.45; return false; }
    this.hits--; this.safe = 1.7; this.g.cameras.main.shake(180, 0.009); sfx.slam(); this.g.burst('dot', this.f.x, this.f.img.y - 100, 40);
    if (this.hits > 0) { this.g.banner(this.hits === 2 ? '2 HITS TO GO!' : 'ONE MORE HIT!', '#a8f4ff'); const mid = ((this.room.l + this.room.r) / 2) * T; this.vx = this.f.x > mid ? -430 : 430; this.vy = -760; this.to('ouch'); }
    return true;
  }
  destroy(): void { [...this.fists, ...this.pips, ...this.stars, this.shield, this.sign, this.glow].forEach((o) => o.destroy()); this.g.tweens.add({ targets: this.wall, y: this.wall.y + 330, alpha: 0.3, duration: 900, ease: 'Quad.in', onComplete: () => this.wall.destroy() }); }
  private tire(): void { this.to('tired'); if (this.rests++ < 2) this.g.banner('HE IS TIRED! HIT HIM NOW!', '#ffe04d'); sfx.check(); }
  private wakeUp(): void { this.to('wake'); this.g.banner('THE ABOMINABLE SNOW CONE!', '#ff9cc0'); this.g.cameras.main.shake(500, 0.008); sfx.geyser(); }
  update(dt: number): void {
    const { g, f } = this, fast = 1 + (3 - this.hits) * 0.22, dx = g.hx - f.x, near = Math.abs(g.hy - f.y) < 420 && g.hx > this.room.l * T && g.hx < (this.room.r + 1) * T; let squash = 1 + Math.sin(this.life * 3) * 0.02, raise = 0, fist = 0;
    this.t += dt; this.life += dt; this.safe -= dt;
    if (this.awake && !near && this.state !== 'leap' && this.state !== 'ouch') this.reset();
    const look = () => { f.dir = Math.sign(dx) || 1; }, floor = f.y;
    switch (this.state) {
      case 'sleep': squash = 0.86 + Math.sin(this.life * 1.6) * 0.03; if (near && Math.abs(dx) < 620) this.wakeUp(); break;
      case 'wake': look(); squash = 1.08 + Math.sin(this.t * 34) * 0.04; raise = 1; if (this.t > 1.1) this.to('idle'); break;
      case 'idle': look(); if (Math.abs(dx) > 190) f.x += f.dir * 85 * fast * dt; if (this.t > 0.75 / fast) { this.n = 0; this.to(this.next); this.next = this.next === 'aim' ? 'crouch' : 'aim'; sfx.warn(); } break;
      // SNOWBALLS: he leans back, then lobs them where you are standing
      case 'aim': look(); raise = 1; squash = 1.05; if (this.t > (this.n ? 0.24 : 0.5) / fast) this.to('throw'); break;
      case 'throw': fist = 1; if (this.t - dt <= 0) { const air = 0.95; g.fling('snowball', f.x + f.dir * 60, f.img.y - 130, Phaser.Math.Clamp(dx / air, -560, 560), -470, 1100); this.n++; sfx.swing(); } if (this.t > 0.22) { if (this.n < 5 - this.hits + 1) this.to('aim'); else this.tire(); } break;
      // STOMP: a big jump, then ice rolls out both ways
      case 'crouch': look(); squash = 0.72; if (this.t > 0.55 / fast) { this.vy = -900; this.vx = Phaser.Math.Clamp(dx / 0.95, -330, 330); this.to('leap'); sfx.boing(); } break;
      case 'leap': case 'ouch': {
        this.vy += 1900 * dt; f.x += this.vx * dt; f.img.y += this.vy * dt; squash = 1.12; raise = this.state === 'leap' ? 1 : -0.4;
        if (this.vy > 0 && f.img.y >= floor) { f.img.y = floor; this.squash = 0.6; g.cameras.main.shake(260, 0.013); sfx.slam(); g.burst('dot', f.x, floor, 26); if (this.state === 'leap') { for (const d of [-1, 1]) g.fling('icewave', f.x + d * 50, floor, d * 330 * fast, 0, 0); this.n++; if (this.hits === 1 && this.n < 2) this.to('crouch'); else this.tire(); } else this.to('idle'); }
        break;
      }
      case 'tired': squash = 0.86 + Math.sin(this.life * 9) * 0.03; raise = -0.5; if (this.t > REST - (3 - this.hits) * 0.2) this.to('idle'); break;
    }
    f.x = Phaser.Math.Clamp(f.x, (this.room.l + 2) * T, (this.room.r - 1.6) * T); if (this.state !== 'leap' && this.state !== 'ouch') f.img.y = floor;
    this.squash += (squash - this.squash) * Math.min(1, dt * 13);
    f.img.setPosition(f.x, f.img.y).setScale(f.dir / Math.sqrt(this.squash) / SS, this.squash / SS).setAlpha(this.safe > 0 && Math.floor(this.life * 9) % 2 ? 0.6 : 1);
    if (this.hits === 1 && this.safe <= 0) f.img.setTint(0xffb8b8); else f.img.clearTint();
    this.fists.forEach((q, i) => { const d = i ? 1 : -1; q.setPosition(f.x + d * 84 + fist * f.dir * 34, f.img.y - 92 * this.squash - raise * 62 + Math.sin(this.life * 4 + i) * 5).setAlpha(f.img.alpha); });
    // a clear sign: spinning stars and a bouncing arrow mean GO, an ice shield means NO
    this.guard -= dt; const top = f.img.y - 190 * this.squash; this.shield.setPosition(f.x, f.img.y - 100).setAlpha(Math.max(0, this.guard) * 1.9); this.sign.setVisible(this.open).setPosition(f.x, top - 96 + Math.sin(this.life * 11) * 11); this.glow.setVisible(this.open).setPosition(f.x, f.img.y - 95).setAlpha(0.75 + Math.sin(this.life * 10) * 0.2);
    this.stars.forEach((q, i) => { const a = this.life * 5 + (i / 5) * Math.PI * 2; q.setVisible(this.open).setPosition(f.x + Math.cos(a) * 88, top - 22 + Math.sin(a) * 20).setDepth(Math.sin(a) > 0 ? 13 : 9); });
    this.pips.forEach((p, i) => p.setVisible(this.awake).setTexture(i < this.hits ? 'heart' : 'heart-off').setPosition(f.x + (i - 1) * 32, f.img.y - 232 * this.squash));
  }
}
