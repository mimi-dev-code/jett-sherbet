import Phaser from 'phaser';
import { SS } from './art';
import { sfx } from './audio';
import type { BossLike } from './boss';
import { TILE } from './config';
import type { GameScene } from './game';
import { ARENA } from './level';

type State = 'drop' | 'idle' | 'pokeWind' | 'poke' | 'hopWind' | 'hop' | 'stun' | 'spitWind' | 'spit' | 'forksWind' | 'forks' | 'recover' | 'dead';
const FLOOR = ARENA.floor * TILE, LEFT = ARENA.x * TILE + 105, RIGHT = (ARENA.x + ARENA.w) * TILE - 105;
interface Hazard { kind: 'blob' | 'puddle' | 'mark' | 'fork' | 'wave'; img: Phaser.GameObjects.Image; vx: number; vy: number; t: number }
const ease = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));

/** King Mallowmaw: heavy, bouncy and full of hot caramel. After his big bounces he goes splat. */
export class Mallowmaw implements BossLike {
  readonly name = 'KING MALLOWMAW'; readonly maxHp = 50;
  hp = 50; chill = 0; x = RIGHT - 170; y = -260; state: State = 'drop';
  readonly rig: { c: Phaser.GameObjects.Container };
  private body: Phaser.GameObjects.Image; private fire: Phaser.GameObjects.Image; private hand: Phaser.GameObjects.Image; private arm: Phaser.GameObjects.Container; private parts: Phaser.GameObjects.Image[];
  private t = 0; private life = 0; private vx = 0; private vy = 0; private face = -1; private flash = 0; private last = ''; private done = false; private hops = 0; private squash = 1; private armAt = 0.2; private hazards: Hazard[] = [];
  constructor(private g: GameScene) {
    const c = g.add.container(this.x, this.y).setDepth(15), part = (k: string, x: number, y: number, ox: number, oy: number) => g.add.image(x, y, k).setOrigin(ox, oy).setScale(1 / SS);
    c.add(g.add.image(0, -110, 'glow').setTint(0xff8a2a).setBlendMode('ADD').setAlpha(0.5).setScale(3.2));
    this.fire = part('m-fire', 0, -150, 0.5, 1).setAlpha(0).setBlendMode('ADD');
    this.hand = part('m-hand', -98, -78, 0.5, 0.5);
    this.body = part('m-body', 0, 4, 0.5, 1);
    this.arm = g.add.container(94, -84);
    const fork = part('m-fork', 0, 0, 0.24, 0.5), fist = part('m-hand', 0, 0, 0.5, 0.5);
    this.arm.add([fork, fist]); c.add([this.fire, this.hand, this.body, this.arm]);
    this.parts = [this.hand, this.body, fork, fist]; this.rig = { c };
  }
  get angry(): boolean { return this.hp <= this.maxHp / 2; }
  get alive(): boolean { return this.state !== 'dead'; }
  rect(): Phaser.Geom.Rectangle { const h = 185 * this.squash; return new Phaser.Geom.Rectangle(this.x - 88, this.y - h, 176, h); }
  private to(s: State): void { this.state = s; this.t = 0; this.done = false; }
  hurt(n: number): void {
    if (!this.alive || this.state === 'drop') return;
    const was = this.angry;
    this.hp = Math.max(0, this.hp - (this.state === 'stun' ? n * 2 : n)); this.flash = 0.08; sfx.hit(); this.g.burst('dot', this.x, this.y - 90, 8);
    if (this.hp === 0) { this.to('dead'); this.clear(); this.g.bossDown(); }
    else if (!was && this.angry) {
      this.g.banner('MALLOWMAW IS ON FIRE!', '#ffb04a'); this.g.cameras.main.shake(400, 0.008); this.g.dropHeart(); sfx.pop();
      for (const d of [6, 20]) this.g.addFoe({ kind: 'mallow', x: ARENA.x + d, y: ARENA.floor, range: 4 }, true);
    }
  }
  private clear(): void { this.hazards.forEach((h) => h.img.destroy()); this.hazards = []; }
  destroy(): void { this.clear(); this.rig.c.destroy(); }
  private choose(dist: number): void {
    const far = ['hopWind', 'spitWind', 'forksWind'].filter((s) => s !== this.last), pick = dist < 220 && this.last !== 'pokeWind' ? 'pokeWind' : Phaser.Utils.Array.GetRandom(far);
    this.last = pick; this.hops = 0; this.to(pick as State); sfx.warn();
  }
  update(dt: number): void {
    const g = this.g, hx = g.hx, fast = this.angry ? 1.25 : 1;
    if (this.chill > 0) { this.chill -= dt; if (this.state !== 'drop') dt *= 0.72; }
    this.t += dt; this.life += dt; this.flash -= dt;
    let squash = 1 + Math.sin(this.life * 4) * 0.03, arm = 0.15 + Math.sin(this.life * 2) * 0.06, lean = 0;
    const look = () => { this.face = hx < this.x ? -1 : 1; };
    switch (this.state) {
      case 'drop':
        if (!this.done) { this.vy += 1900 * dt; this.y += this.vy * dt; squash = 1.15; if (this.y >= FLOOR) { this.y = FLOOR; this.done = true; this.t = 0; this.squash = 0.4; sfx.slam(); g.cameras.main.shake(450, 0.014); g.burst('dot', this.x, FLOOR, 40); g.banner(this.name, '#ffd27a'); } } else if (this.t > 1.7) this.to('idle');
        break;
      case 'idle': look(); if (Math.abs(hx - this.x) > 150) this.x += this.face * 75 * fast * dt; squash = 1 + Math.sin(this.life * 9) * 0.06; if (this.t > 1.1 / fast) this.choose(Math.abs(hx - this.x)); break;
      case 'pokeWind': arm = -0.5; lean = -0.14; if (this.t > 0.75 / fast) { this.to('poke'); sfx.swing(); } break;
      case 'poke': arm = 0.12; lean = 0.18; if (this.t < 0.2) this.strike(this.face > 0 ? this.x + 60 : this.x - 270, this.y - 130, 210, 100); if (this.t > 0.35) this.to('recover'); break;
      case 'hopWind':
        look(); squash = 0.62; arm = 0.5;
        if (this.t > (this.hops ? 0.32 : 0.65) / fast) { this.to('hop'); this.vy = -860; this.vx = Phaser.Math.Clamp((hx - this.x) / 0.9, -430, 430); this.squash = 1.3; sfx.boing(); }
        break;
      case 'hop':
        this.vy += 1900 * dt; this.x += this.vx * dt; this.y += this.vy * dt; squash = 1.14; arm = -0.9;
        if (this.vy > 100) this.strike(this.x - 75, this.y - 70, 150, 70);
        if (this.y >= FLOOR) {
          this.y = FLOOR; this.squash = 0.45; this.hops++; sfx.slam(); g.cameras.main.shake(230, 0.011); g.burst('dot', this.x, FLOOR, 18);
          if (this.angry || this.hops === 3) for (const d of [-1, 1]) this.add('wave', this.x + d * 95, FLOOR - 26, d * 400, 0);
          if (this.hops === 3) { this.to('stun'); g.banner('SPLAT! ATTACK NOW!', '#a8ffd8'); } else this.to('hopWind');
        }
        break;
      case 'stun': squash = 0.5 + Math.sin(this.life * 12) * 0.02; arm = 0.75; if (this.t > (this.angry ? 1.8 : 2.4)) this.to('recover'); break;
      case 'spitWind': look(); squash = 1.18; lean = -0.2; if (this.t > 0.65 / fast) this.to('spit'); break;
      case 'spit':
        squash = 0.82; lean = 0.16;
        if (!this.done) { this.done = true; sfx.pop(); const n = this.angry ? 5 : 3; for (let i = 0; i < n; i++) this.add('blob', this.x + this.face * 55, this.y - 95, (hx - this.x) / 1.15 + (i - (n - 1) / 2) * 170, -640); }
        if (this.t > 0.6) this.to('recover'); break;
      case 'forksWind': arm = -1.5; squash = 1.08; if (this.t > 0.6) this.to('forks'); break;
      case 'forks':
        arm = -1.2 + Math.sin(this.t * 30) * 0.12;
        if (!this.done) { this.done = true; const n = this.angry ? 5 : 3; for (let i = 0; i < n; i++) this.add('mark', Phaser.Math.Clamp(hx + (i === 0 ? 0 : (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 190), LEFT - 60, RIGHT + 60), FLOOR - 4, 0, 0); }
        if (this.t > 1.5) this.to('recover'); break;
      case 'recover': if (this.t > 0.75 / fast) this.to('idle'); break;
      case 'dead': return;
    }
    this.x = Phaser.Math.Clamp(this.x, LEFT, RIGHT);
    this.squash = ease(this.squash, squash, 13, dt); this.armAt = ease(this.armAt, arm, 16, dt);
    this.rig.c.setPosition(this.x, this.y).setScale(this.face / Math.sqrt(this.squash), this.squash).setRotation(this.face * lean + (this.state === 'stun' ? Math.sin(this.life * 13) * 0.03 : 0));
    this.arm.rotation = this.armAt; this.hand.y = -78 + Math.sin(this.life * 4) * 5;
    this.fire.setAlpha(ease(this.fire.alpha, this.angry ? 0.9 : 0, 5, dt)).setScale((1 + Math.sin(this.life * 17) * 0.05) / SS, (1.05 + Math.sin(this.life * 23) * 0.12) / SS);
    for (const p of this.parts) if (this.flash > 0) p.setTintFill(0xffffff); else if (this.chill > 0) p.setTint(0x9fdcff); else if (this.state === 'stun') p.setTint(0xffe0f4); else if (this.angry) p.setTint(0xffd0a8); else p.clearTint();
    this.run(dt);
  }
  private strike(x: number, y: number, w: number, h: number): void { if (this.g.touches(x, y, w, h)) this.g.hurt(this.x); }
  private add(kind: Hazard['kind'], x: number, y: number, vx: number, vy: number): void {
    const img = this.g.add.image(x, y, kind === 'fork' ? 'skyfork' : kind).setDepth(kind === 'puddle' || kind === 'mark' ? 6 : 18).setFlipX(vx < 0).setScale(kind === 'wave' ? 0.75 : 1 / SS);
    if (kind === 'wave') img.setTint(0xffc070);
    if (kind === 'fork') img.setOrigin(0.5, 1);
    this.hazards.push({ kind, img, vx, vy, t: 0 });
  }
  /** Moves everything he has thrown. */
  private run(dt: number): void {
    const g = this.g;
    const old = this.hazards;
    this.hazards = []; // anything created in the loop lands in here
    const kept = old.filter((h) => {
      h.t += dt; const i = h.img; let gone = false;
      if (h.kind === 'blob') { h.vy += 1300 * dt; i.x += h.vx * dt; i.y += h.vy * dt; if (g.touches(i.x - 13, i.y - 13, 26, 26)) g.hurt(i.x); if (i.y > FLOOR - 8) { gone = true; if (i.x > LEFT - 95 && i.x < RIGHT + 95) this.add('puddle', i.x, FLOOR - 4, 0, 0); } }
      else if (h.kind === 'puddle') { i.setAlpha(Math.min(1, (1.7 - h.t) * 3)); if (h.t < 1.5 && g.touches(i.x - 32, FLOOR - 9, 64, 9)) g.hurt(i.x); gone = h.t > 1.7; }
      else if (h.kind === 'mark') { i.setAlpha(0.6 + Math.sin(h.t * 25) * 0.4); if (h.t > 0.85) { gone = true; this.add('fork', i.x, -20, 0, 1150); } }
      else if (h.kind === 'fork') { if (h.vy) { i.y += h.vy * dt; if (g.touches(i.x - 14, i.y - 130, 28, 130)) g.hurt(i.x); if (i.y >= FLOOR + 14) { i.y = FLOOR + 14; h.vy = 0; h.t = 0; sfx.hit(); g.burst('dot', i.x, FLOOR, 8); } } else { i.setAlpha(1 - h.t * 1.6); gone = h.t > 0.6; } }
      else { i.x += h.vx * dt; if (g.touches(i.x - 15, i.y - 15, 30, 40)) g.hurt(i.x); gone = i.x < LEFT - 105 || i.x > RIGHT + 105; }
      if (gone) { if (h.kind === 'blob' || h.kind === 'wave') g.burst('dot', i.x, i.y, 8); i.destroy(); }
      return !gone;
    });
    if (this.alive) this.hazards.unshift(...kept); else kept.forEach((h) => h.img.destroy());
  }
}
