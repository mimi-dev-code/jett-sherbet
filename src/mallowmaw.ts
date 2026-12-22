import Phaser from 'phaser';
import { SS } from './art';
import { sfx } from './audio';
import type { BossLike } from './boss';
import { TILE } from './config';
import type { GameScene } from './game';
import { ARENA } from './level';

type State = 'drop' | 'idle' | 'rollWind' | 'roll' | 'floatWind' | 'float' | 'flop' | 'floodWind' | 'flood' | 'forksWind' | 'forks' | 'stun' | 'recover' | 'dead';
const FLOOR = ARENA.floor * TILE, LEFT = ARENA.x * TILE + 105, RIGHT = (ARENA.x + ARENA.w) * TILE - 105;
interface Hazard { kind: 'bomb' | 'puddle' | 'mark' | 'fork'; img: Phaser.GameObjects.Image; vx: number; vy: number; t: number }
const ease = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));

/**
 * King Mallowmaw fights with the whole room: he rolls across it, floats over it and floods it.
 * Get off the floor with the platforms and Fizz Beams, and hit him when he's stuck.
 */
export class Mallowmaw implements BossLike {
  readonly name = 'KING MALLOWMAW'; readonly maxHp = 60;
  hp = 60; chill = 0; x = RIGHT - 170; y = -260; state: State = 'drop';
  readonly rig: { c: Phaser.GameObjects.Container };
  private body: Phaser.GameObjects.Image; private fire: Phaser.GameObjects.Image; private hand: Phaser.GameObjects.Image; private arm: Phaser.GameObjects.Container; private parts: Phaser.GameObjects.Image[];
  private t = 0; private life = 0; private vx = 0; private vy = 0; private face = -1; private flash = 0; private last = ''; private done = false; private again = false; private bounces = 0; private spin = 0; private stuck = 2; private flood: Phaser.GameObjects.Image; private shadow: Phaser.GameObjects.Image; private squash = 1; private armAt = 0.2; private hazards: Hazard[] = [];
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
    this.flood = g.add.image(ARENA.x * TILE, FLOOR + 90, 'flood').setOrigin(0, 1).setDepth(27).setAlpha(0);
    this.shadow = g.add.image(0, FLOOR - 3, 'mark').setDepth(6).setVisible(false);
  }
  get angry(): boolean { return this.hp <= this.maxHp / 2; }
  get alive(): boolean { return this.state !== 'dead'; }
  rect(): Phaser.Geom.Rectangle { if (this.state === 'roll') return new Phaser.Geom.Rectangle(this.x - 72, this.y - 140, 144, 140); const h = 185 * this.squash; return new Phaser.Geom.Rectangle(this.x - 88, this.y - h, 176, h); }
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
  private clear(): void { this.hazards.forEach((h) => h.img.destroy()); this.hazards = []; this.flood.setAlpha(0); this.shadow.setVisible(false); this.g.bossBeams = false; }
  destroy(): void { this.clear(); this.flood.destroy(); this.shadow.destroy(); this.rig.c.destroy(); }
  private choose(): void {
    const pick = Phaser.Utils.Array.GetRandom(['rollWind', 'floatWind', 'floodWind', 'forksWind'].filter((s) => s !== this.last));
    this.last = pick; this.to(pick as State); sfx.warn();
  }
  private stun(seconds: number, msg: string): void { this.stuck = seconds; this.to('stun'); this.g.banner(msg, '#a8ffd8'); }
  update(dt: number): void {
    const g = this.g, hx = g.hx, fast = this.angry ? 1.25 : 1;
    if (this.chill > 0) { this.chill -= dt; if (this.state !== 'drop') dt *= 0.72; }
    this.t += dt; this.life += dt; this.flash -= dt;
    let squash = 1 + Math.sin(this.life * 4) * 0.03, arm = 0.15 + Math.sin(this.life * 2) * 0.06, lean = 0, floodAt = 90, floodGlow = 0;
    g.bossBeams = /^(roll|flood)/.test(this.state); this.shadow.setVisible(this.state === 'float');
    const look = () => { this.face = hx < this.x ? -1 : 1; };
    switch (this.state) {
      case 'drop':
        if (!this.done) { this.vy += 1900 * dt; this.y += this.vy * dt; squash = 1.15; if (this.y >= FLOOR) { this.y = FLOOR; this.done = true; this.t = 0; this.squash = 0.4; sfx.slam(); g.cameras.main.shake(450, 0.014); g.burst('dot', this.x, FLOOR, 40); g.banner(this.name, '#ffd27a'); } } else if (this.t > 1.7) this.to('idle');
        break;
      case 'idle': look(); if (Math.abs(hx - this.x) > 150) this.x += this.face * 75 * fast * dt; squash = 1 + Math.sin(this.life * 9) * 0.06; if (this.t > 1.1 / fast) this.choose(); break;
      // ROLL: tips over and thunders from wall to wall. Get above him!
      case 'rollWind': look(); squash = 0.8 + Math.sin(this.t * 40) * 0.04; if (this.t > 1.15 / fast) { this.to('roll'); this.bounces = 0; this.vx = this.face * 620 * fast; sfx.slam(); } break;
      case 'roll':
        this.x += this.vx * dt; this.spin += (this.vx * dt) / 78; squash = 1; g.burst('crumb', this.x - Math.sign(this.vx) * 60, FLOOR, 1);
        this.strike(this.x - 62, this.y - 126, 124, 126);
        if ((this.x <= LEFT && this.vx < 0) || (this.x >= RIGHT && this.vx > 0)) {
          sfx.slam(); g.cameras.main.shake(260, 0.012); this.vx *= -1; this.bounces++;
          if (this.bounces >= (this.angry ? 3 : 2)) { this.squash = 0.6; this.stun(this.angry ? 1.6 : 2, "HE'S DIZZY! ATTACK!"); }
        }
        break;
      // FLOAT: puffs up like a balloon, drifts over your head dropping bombs, then belly-flops
      case 'floatWind': squash = 1.1 + Math.min(0.2, this.t * 0.3); if (this.t > 0.7) { this.to('float'); sfx.beam(); } break;
      case 'float': {
        const high = FLOOR - 330; this.y = ease(this.y, high + Math.sin(this.life * 3) * 14, 4, dt); this.x = ease(this.x, hx, this.angry ? 2.1 : 1.6, dt); arm = 0.9; squash = 1.05;
        this.shadow.setPosition(this.x, FLOOR - 3).setScale(1.9 / SS, 1.3 / SS).setAlpha(0.5 + Math.sin(this.t * 14) * 0.3);
        const beat = this.angry ? 0.55 : 0.75; if (this.t > 0.7 && Math.floor(this.t / beat) !== Math.floor((this.t - dt) / beat)) this.add('bomb', this.x + Phaser.Math.Between(-60, 60), this.y - 10, Phaser.Math.Between(-70, 70), 0);
        if (this.t > 2.9) { this.to('flop'); this.vy = -260; sfx.warn(); }
        break;
      }
      case 'flop':
        this.vy += 2600 * dt; this.y += this.vy * dt; squash = 0.8; if (this.vy > 0) this.strike(this.x - 80, this.y - 70, 160, 70);
        if (this.y >= FLOOR) { this.y = FLOOR; this.squash = 0.35; sfx.slam(); g.cameras.main.shake(380, 0.015); g.burst('dot', this.x, FLOOR, 36); this.stun(this.angry ? 1.8 : 2.3, 'SPLAT! ATTACK NOW!'); }
        break;
      // FLOOD: hot caramel covers the whole floor. Use the platforms or the beams!
      case 'floodWind': squash = 1.12 + Math.sin(this.t * 30) * 0.03; arm = -1.2; floodAt = 64; floodGlow = 0.75 + Math.sin(this.t * 16) * 0.2; if (this.t < dt * 1.5) g.banner('THE FLOOR IS CARAMEL! GET UP!', '#ffb04a'); if (this.t > 1.7) { this.to('flood'); sfx.geyser(); } break;
      case 'flood': {
        const up = this.t < 2.2; squash = 0.9 + Math.sin(this.life * 10) * 0.05; floodAt = up ? 14 : 90; floodGlow = 1;
        if (this.t > 0.2 && up && g.touches(ARENA.x * TILE, FLOOR - 34, 1280, 60)) g.hurt(hx - 1);
        if (this.t > 2.6) this.stun(this.angry ? 1.5 : 1.9, "HE'S STICKY! ATTACK!");
        break;
      }
      // FORKS: a whole row of forks, with one safe place to stand
      case 'forksWind': arm = -1.5; squash = 1.08; if (this.t > 0.5) this.to('forks'); break;
      case 'forks':
        arm = -1.2 + Math.sin(this.t * 30) * 0.12;
        if (!this.done || (this.angry && !this.again && this.t > 1.5)) {
          if (this.done) this.again = true; else this.again = false;
          this.done = true; const safe = Phaser.Math.Clamp(hx + Phaser.Utils.Array.GetRandom([-1, 1]) * Phaser.Math.Between(120, 210), LEFT, RIGHT);
          for (let x = ARENA.x * TILE + 40; x < ARENA.x * TILE + 1270; x += 80) if (Math.abs(x - safe) > 85) this.add('mark', x, FLOOR - 4, 0, 0);
        }
        if (this.t > (this.angry ? 3.1 : 1.7)) this.to('recover');
        break;
      case 'stun': squash = 0.5 + Math.sin(this.life * 12) * 0.02; arm = 0.75; if (this.t > this.stuck) this.to('recover'); break;
      case 'recover': if (this.t > 0.75 / fast) this.to('idle'); break;
      case 'dead': return;
    }
    this.x = Phaser.Math.Clamp(this.x, LEFT, RIGHT);
    this.squash = ease(this.squash, squash, 13, dt); this.armAt = ease(this.armAt, arm, 16, dt);
    const rolling = this.state === 'roll';
    this.flood.y = ease(this.flood.y, FLOOR + floodAt, 9, dt); this.flood.setAlpha(ease(this.flood.alpha, floodGlow, 9, dt));
    if (!rolling) this.spin = 0;
    this.arm.setVisible(!rolling); this.hand.setVisible(!rolling); this.body.setOrigin(0.5, rolling ? 0.6 : 1).setY(rolling ? -72 : 4).setScale((rolling ? 0.76 : 1) / SS).setRotation(rolling ? this.spin * (this.face || 1) : 0);
    this.rig.c.setPosition(this.x, this.y).setScale(this.face / Math.sqrt(this.squash), this.squash).setRotation(this.face * lean + (this.state === 'stun' ? Math.sin(this.life * 13) * 0.03 : 0));
    this.arm.rotation = this.armAt; this.hand.y = -78 + Math.sin(this.life * 4) * 5;
    this.fire.setAlpha(ease(this.fire.alpha, this.angry ? 0.9 : 0, 5, dt)).setScale((1 + Math.sin(this.life * 17) * 0.05) / SS, (1.05 + Math.sin(this.life * 23) * 0.12) / SS);
    for (const p of this.parts) if (this.flash > 0) p.setTintFill(0xffffff); else if (this.chill > 0) p.setTint(0x9fdcff); else if (this.state === 'stun') p.setTint(0xffe0f4); else if (this.angry) p.setTint(0xffd0a8); else p.clearTint();
    this.run(dt);
  }
  private strike(x: number, y: number, w: number, h: number): void { if (this.g.touches(x, y, w, h)) this.g.hurt(this.x); }
  private add(kind: Hazard['kind'], x: number, y: number, vx: number, vy: number): void {
    const img = this.g.add.image(x, y, kind === 'fork' ? 'skyfork' : kind === 'bomb' ? 'blob' : kind).setDepth(kind === 'puddle' || kind === 'mark' ? 6 : 18).setScale(1 / SS);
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
      if (h.kind === 'bomb') { h.vy += 900 * dt; i.x += h.vx * dt; i.y += h.vy * dt; if (g.touches(i.x - 12, i.y - 12, 24, 24)) g.hurt(i.x); if (i.y > FLOOR - 8) { gone = true; if (i.x > LEFT - 95 && i.x < RIGHT + 95) this.add('puddle', i.x, FLOOR - 4, 0, 0); } }
      else if (h.kind === 'puddle') { i.setAlpha(Math.min(1, (1.7 - h.t) * 3)); if (h.t < 1.5 && g.touches(i.x - 32, FLOOR - 9, 64, 9)) g.hurt(i.x); gone = h.t > 1.7; }
      else if (h.kind === 'mark') { i.setAlpha(0.6 + Math.sin(h.t * 25) * 0.4); if (h.t > 1.05) { gone = true; this.add('fork', i.x, -20, 0, 1150); } }
      else if (h.kind === 'fork') { if (h.vy) { i.y += h.vy * dt; if (g.touches(i.x - 14, i.y - 130, 28, 130)) g.hurt(i.x); if (i.y >= FLOOR + 14) { i.y = FLOOR + 14; h.vy = 0; h.t = 0; sfx.hit(); g.burst('dot', i.x, FLOOR, 8); } } else { i.setAlpha(1 - h.t * 1.6); gone = h.t > 0.6; } }
      if (gone) { if (h.kind === 'bomb') g.burst('dot', i.x, i.y, 8); i.destroy(); }
      return !gone;
    });
    if (this.alive) this.hazards.unshift(...kept); else kept.forEach((h) => h.img.destroy());
  }
}
