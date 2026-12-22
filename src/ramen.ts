import Phaser from 'phaser';
import { SS } from './art';
import { sfx } from './audio';
import type { BossLike } from './boss';
import { TILE } from './config';
import type { GameScene } from './game';
import { heartsDue } from './bonus';
import { ARENA } from './level';

type State = 'drop' | 'idle' | 'spearWind' | 'spear' | 'pinchWind' | 'pinch' | 'soupWind' | 'soup' | 'slurpWind' | 'slurp' | 'stun' | 'recover' | 'dead';
const FLOOR = ARENA.floor * TILE;
interface Hazard { kind: 'lane' | 'chop' | 'broth' | 'naruto' | 'pair'; img: Phaser.GameObjects.Image; mate?: Phaser.GameObjects.Image; mark?: Phaser.GameObjects.Image; vx: number; vy: number; t: number; x: number }
const ease = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));

/** Shogun Ramen: an angry bowl with noodle arms and two sharpened chopsticks. */
export class Ramen implements BossLike {
  readonly name = 'SHOGUN RAMEN'; readonly maxHp = 85;
  hp = 85; chill = 0; x: number; y = -300; state: State = 'drop';
  readonly rig: { c: Phaser.GameObjects.Container };
  private readonly left: number; private readonly right: number; private readonly edge: number;
  private bowl: Phaser.GameObjects.Image; private sticks: Phaser.GameObjects.Image[]; private arms: Phaser.GameObjects.Graphics; private steam: Phaser.GameObjects.Image[];
  private t = 0; private life = 0; private vy = 0; private face = -1; private flash = 0; private last = ''; private count = 0; private landed = false; private squash = 1; private lean = 0; private reach = 0; private raise = 0; private hazards: Hazard[] = [];
  constructor(private g: GameScene) {
    this.edge = g.arena * TILE; this.left = this.edge + 130; this.right = this.edge + ARENA.w * TILE - 130; this.x = this.right - 130;
    const c = g.add.container(this.x, this.y).setDepth(15);
    this.steam = [0, 1, 2, 3].map(() => g.add.image(0, 0, 'glow').setBlendMode('ADD'));
    this.arms = g.add.graphics();
    this.bowl = g.add.image(0, 6, 'r-body').setOrigin(0.5, 1).setScale(0.86 / SS);
    this.sticks = [0, 1].map(() => g.add.image(0, 0, 'chop').setOrigin(0.3, 0.5).setScale(0.86 / SS));
    c.add([g.add.image(0, -120, 'glow').setTint(0xff5a4a).setBlendMode('ADD').setAlpha(0.45).setScale(3.4), ...this.steam, this.bowl, this.arms, ...this.sticks]);
    this.rig = { c };
  }
  get angry(): boolean { return this.hp <= this.maxHp / 2; }
  get alive(): boolean { return this.state !== 'dead'; }
  rect(): Phaser.Geom.Rectangle { const h = 215 * this.squash; return new Phaser.Geom.Rectangle(this.x - 90, this.y - h, 180, h); }
  private to(s: State): void { this.state = s; this.t = 0; }
  hurt(n: number): void {
    if (!this.alive || this.state === 'drop') return;
    const was = this.angry, before = this.hp;
    this.hp = Math.max(0, this.hp - (this.state === 'stun' ? n * 2 : n)); this.flash = 0.08; sfx.hit(); this.g.burst('dot', this.x, this.y - 110, 8);
    if (this.hp > 0) for (let i = heartsDue(before, this.hp, this.maxHp); i > 0; i--) this.g.dropHeart();
    if (this.hp === 0) { this.to('dead'); this.clear(); this.g.bossDown(); }
    else if (!was && this.angry) {
      this.g.banner('SHOGUN RAMEN IS BOILING!', '#ff9a5a'); this.g.cameras.main.shake(400, 0.008); sfx.geyser();
      for (const d of [6, 20]) this.g.addFoe({ kind: 'ninja', x: this.g.arena + d, y: ARENA.floor, range: 3 }, true);
    }
  }
  private drop(h: Hazard): void { h.img.destroy(); h.mate?.destroy(); h.mark?.destroy(); }
  private clear(): void { this.hazards.forEach((h) => this.drop(h)); this.hazards = []; this.g.wind = 0; }
  destroy(): void { this.clear(); this.rig.c.destroy(); }
  private choose(): void {
    const pick = Phaser.Utils.Array.GetRandom(['spearWind', 'pinchWind', 'soupWind', 'slurpWind'].filter((s) => s !== this.last));
    this.last = pick; this.count = 0; this.to(pick as State); sfx.warn();
    if (pick === 'slurpWind') this.g.banner('BIG SLURP! RUN AWAY!', '#ffb04a');
  }
  private stun(msg: string): void { this.g.wind = 0; this.to('stun'); this.g.banner(msg, '#a8ffd8'); }
  update(dt: number): void {
    const g = this.g, hx = g.hx, fast = this.angry ? 1.4 : 1.1;
    if (this.chill > 0) { this.chill -= dt; if (this.state !== 'drop') dt *= 0.72; }
    this.t += dt; this.life += dt; this.flash -= dt; g.wind = 0;
    let squash = 1 + Math.sin(this.life * 4) * 0.025, lean = 0, reach = 0, raise = 0;
    const look = () => { this.face = hx < this.x ? -1 : 1; };
    switch (this.state) {
      case 'drop':
        if (!this.landed) { this.vy += 1900 * dt; this.y += this.vy * dt; if (this.y >= FLOOR) { this.y = FLOOR; this.landed = true; this.t = 0; this.squash = 0.55; sfx.slam(); g.cameras.main.shake(450, 0.014); g.burst('dot', this.x, FLOOR, 40); g.banner(this.name, '#ffd27a'); } } else if (this.t > 1.7) this.to('idle');
        break;
      case 'idle': look(); if (Math.abs(hx - this.x) > 170) this.x += this.face * 90 * fast * dt; lean = Math.sin(this.life * 9) * 0.05; if (this.t > 0.9 / fast) this.choose(); break;
      // CHOPSTICK SPEARS: a red line shows where each one will fly
      case 'spearWind':
        look(); reach = -0.6; if (this.t > 0.3) { const high = g.hy < FLOOR - 95; this.add('lane', this.edge + 640, high ? FLOOR - 178 : FLOOR - 32, 0, 0); this.count++; this.to('spear'); }
        break;
      case 'spear': {
        const wait = 0.75 / fast; reach = this.t < wait ? -0.8 : 1;
        if (this.t >= wait && this.t - dt < wait) { const lane = this.hazards.find((h) => h.kind === 'lane'), y = lane ? lane.img.y : FLOOR - 32; if (lane) lane.t = 9; this.add('chop', this.x + this.face * 60, y, this.face * 1080, 0); sfx.swing(); }
        if (this.t > wait + 0.3) { if (this.count < (this.angry ? 6 : 4)) this.to('spearWind'); else this.to('recover'); }
        break;
      }
      // GIANT PINCH: huge chopsticks follow you, stop, then snap down
      case 'pinchWind': raise = 1; if (this.t > 0.4) { this.add('pair', Phaser.Math.Clamp(hx, this.edge + 70, this.edge + 1210), -40, 0, 0); this.count++; this.to('pinch'); } break;
      case 'pinch': raise = 1; if (this.t > 1.75 / fast) { if (this.count < (this.angry ? 5 : 3)) this.to('pinchWind'); else this.stun('HIS CHOPSTICKS ARE STUCK! ATTACK!'); } break;
      // SOUP WAVE: broth both ways, then rolling fish cakes
      case 'soupWind': squash = 0.84 + Math.sin(this.t * 34) * 0.03; if (this.t > 0.85 / fast) { this.to('soup'); this.count = 0; } break;
      case 'soup': {
        const beat = 1 / fast, n = Math.floor(this.t / beat); lean = Math.sin(this.t * Math.PI * 2 / beat) * 0.22;
        if (n >= this.count && this.count < (this.angry ? 4 : 3)) { const cake = this.count % 2 === 1; for (const d of [-1, 1]) this.add(cake ? 'naruto' : 'broth', this.x + d * 95, cake ? FLOOR - 120 : FLOOR, d * (cake ? 310 : 390), cake ? -300 : 0); this.count++; cake ? sfx.boing() : sfx.geyser(); }
        if (this.t > beat * (this.angry ? 4.2 : 3.2)) this.to('recover');
        break;
      }
      // BIG SLURP: he sucks you in. Run away until he burps!
      case 'slurpWind': look(); squash = 0.88; if (this.t > 0.9) { this.to('slurp'); sfx.beam(); } break;
      case 'slurp': {
        look(); squash = 1.12 + Math.sin(this.t * 30) * 0.03; lean = 0.12; const d = Math.sign(this.x - hx), far = Math.abs(this.x - hx);
        g.wind = d * (this.angry ? 225 : 185) * Math.min(1, this.t * 2);
        for (let i = 0; i < 2; i++) { const k = Math.random(); g.burst('dot', this.x - d * (100 + k * 480), this.y - 70 + Phaser.Math.Between(-70, 60), 1); }
        if (far < 104 && g.touches(this.x - 104, FLOOR - 190, 208, 190)) g.hurt(this.x);
        if (this.t > 2.3) { this.squash = 0.6; sfx.slam(); g.burst('dot', this.x + this.face * 90, this.y - 60, 30); this.stun('BURP! ATTACK NOW!'); }
        break;
      }
      case 'stun': squash = 0.74 + Math.sin(this.life * 12) * 0.02; reach = 0.4; raise = -0.5; if (this.t > (this.angry ? 1.5 : 1.9)) this.to('recover'); break;
      case 'recover': if (this.t > 0.7 / fast) this.to('idle'); break;
      case 'dead': return;
    }
    this.x = Phaser.Math.Clamp(this.x, this.left, this.right);
    this.squash = ease(this.squash, squash, 13, dt); this.lean = ease(this.lean, lean, 11, dt); this.reach = ease(this.reach, reach, 14, dt); this.raise = ease(this.raise, raise, 10, dt);
    this.rig.c.setPosition(this.x, this.y).setScale(this.face / Math.sqrt(this.squash), this.squash).setRotation(this.face * this.lean + (this.state === 'stun' ? Math.sin(this.life * 13) * 0.03 : 0));
    this.drawArms();
    this.steam.forEach((p, i) => { const k = (this.life * (this.angry ? 0.9 : 0.5) + i / 4) % 1; p.setPosition(Math.sin(this.life * 2 + i * 2) * 30 + (i - 1.5) * 26, -190 - k * 120).setScale(0.5 + k * 0.8).setAlpha((this.angry ? 0.75 : 0.45) * (1 - k)); });
    for (const p of [this.bowl, ...this.sticks]) if (this.flash > 0) p.setTintFill(0xffffff); else if (this.chill > 0) p.setTint(0x9fdcff); else if (this.state === 'stun') p.setTint(0xffe0f4); else if (this.angry) p.setTint(0xffc8a8); else p.clearTint();
    this.run(dt);
  }
  /** Noodle arms, bending from the bowl to whatever he is holding. */
  private drawArms(): void {
    const a = this.arms.clear(), wob = Math.sin(this.life * 5) * 6;
    [-1, 1].forEach((d, i) => {
      const sx = d * 84, sy = -112, x = d * 122 + this.reach * 46, y = -100 + wob * d - this.raise * 92, mx = d * 150, my = sy + 46 - this.raise * 40;
      const line = new Phaser.Curves.QuadraticBezier(new Phaser.Math.Vector2(sx, sy), new Phaser.Math.Vector2(mx, my), new Phaser.Math.Vector2(x, y)).getPoints(12);
      for (const [w, col] of [[19, 0x9a5a24], [14, 0xffdf8c], [4, 0xfff6cf]]) { a.lineStyle(w, col).strokePoints(line); if (w > 4) a.fillStyle(col).fillCircle(x, y, w * 0.72).fillCircle(sx, sy, w / 2); }
      const gone = this.state === 'pinch' || (this.state === 'spear' && this.reach > 0.5 && i === this.count % 2);
      this.sticks[i].setPosition(x, y).setRotation(-0.35 - i * 0.3 + this.reach * 0.35 - this.raise * 0.9).setVisible(!gone);
    });
  }
  private add(kind: Hazard['kind'], x: number, y: number, vx: number, vy: number): void {
    const g = this.g, img = g.add.image(x, y, kind === 'pair' ? 'chop' : kind).setDepth(18), h: Hazard = { kind, img, vx, vy, t: 0, x };
    if (kind === 'chop') img.setScale(0.8 / SS).setFlipX(vx < 0);
    if (kind === 'broth') img.setOrigin(0.5, 1).setScale(1 / SS).setFlipX(vx < 0);
    if (kind === 'naruto') img.setScale(1 / SS);
    if (kind === 'pair') { h.mate = g.add.image(x, y, 'chop').setDepth(18); for (const p of [img, h.mate]) p.setScale(1.6 / SS).setOrigin(1, 0.5).setAngle(90); h.mark = g.add.image(x, FLOOR - 4, 'mark').setScale(1.5 / SS, 1.1 / SS).setDepth(6); }
    this.hazards.push(h);
  }
  private run(dt: number): void {
    const g = this.g, l = this.edge - 60, r = this.edge + ARENA.w * TILE + 60, fast = this.angry ? 1.4 : 1.1;
    this.hazards = this.hazards.filter((h) => {
      h.t += dt; const i = h.img; let gone = false;
      if (h.kind === 'lane') { i.setAlpha(0.5 + Math.sin(h.t * 30) * 0.35); gone = h.t > 1.2; }
      else if (h.kind === 'chop') { i.x += h.vx * dt; if (g.touches(i.x - 85, i.y - 10, 170, 20)) g.hurt(i.x - h.vx); gone = i.x < l - 60 || i.x > r + 60; }
      else if (h.kind === 'broth') { i.x += h.vx * dt; i.scaleY = (1 + Math.sin(h.t * 18) * 0.07) / SS; if (h.t > 0.28 && g.touches(i.x - 26, FLOOR - 58, 52, 58)) g.hurt(i.x); gone = i.x < l || i.x > r; }
      else if (h.kind === 'naruto') { h.vy += 1300 * dt; i.x += h.vx * dt; i.y += h.vy * dt; i.rotation += (h.vx / 26) * dt; if (i.y > FLOOR - 26) { i.y = FLOOR - 26; h.vy = -520; } if (h.t > 0.28 && g.touches(i.x - 20, i.y - 20, 40, 40)) g.hurt(i.x); gone = i.x < l || i.x > r; }
      else {
        const track = 0.85 / fast, snap = track + 0.45; // always long enough to escape, even from a corner
        if (h.t < track) h.x = ease(h.x, Phaser.Math.Clamp(g.hx, this.edge + 70, this.edge + 1210), 7, dt);
        const down = h.t > snap ? Math.min(1, (h.t - snap) * 9) : 0, gap = h.t < track ? 62 : 62 - 36 * down, up = h.t > snap + 0.34 ? Math.min(1, (h.t - snap - 0.34) * 5) : 0, y = 175 + (h.t < track ? Math.sin(h.t * 12) * 8 : -26) + (FLOOR + 10 - 149) * down * (1 - up);
        i.setPosition(h.x - gap, y); h.mate!.setPosition(h.x + gap, y); h.mark!.setPosition(h.x, FLOOR - 4).setAlpha(0.6 + Math.sin(h.t * 28) * 0.4);
        if (down > 0.4 && !up) { if (h.vy === 0) { h.vy = 1; sfx.slam(); g.cameras.main.shake(180, 0.01); g.burst('dot', h.x, FLOOR, 20); } g.touches(h.x - 58, FLOOR - 420, 116, 420) && g.hurt(h.x); }
        gone = up >= 1;
      }
      if (gone) this.drop(h);
      return !gone;
    });
  }
}
