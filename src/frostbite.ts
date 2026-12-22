import Phaser from 'phaser';
import { SS } from './art';
import { sfx } from './audio';
import type { BossLike } from './boss';
import { heartsDue, sweep } from './bonus';
import { TILE } from './config';
import type { GameScene } from './game';
import { ARENA } from './level';

type State = 'drop' | 'idle' | 'skateWind' | 'crouch' | 'skate' | 'flakeWind' | 'flake' | 'gardenWind' | 'garden' | 'blizWind' | 'bliz' | 'stormWind' | 'storm' | 'stun' | 'recover' | 'dead';
const FLOOR = ARENA.floor * TILE, PIC = 1.5 * 1.55;
interface Hazard { kind: 'flake' | 'mark' | 'crystal' | 'ball'; img: Phaser.GameObjects.Image; vx: number; t: number; y: number; back: boolean; n: number }
const ease = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));

/** Queen Frostbite: an ice skating queen who freezes the floor under your feet. */
export class Frostbite implements BossLike {
  readonly name = 'QUEEN FROSTBITE'; readonly maxHp = 125; hp = 125; chill = 0; x: number; y = -300; state: State = 'drop'; readonly rig: { c: Phaser.GameObjects.Container };
  private readonly left: number; private readonly right: number; private readonly edge: number; private pic: Phaser.GameObjects.Image; private aura: Phaser.GameObjects.Image;
  private t = 0; private life = 0; private face = -1; private flash = 0; private last = ''; private count = 0; private squash = 1; private lean = 0; private pose = 'idle'; private high = false; private dir = 1; private hazards: Hazard[] = []; private storms = 0;
  constructor(private g: GameScene) {
    this.edge = g.arena * TILE; this.left = this.edge + 90; this.right = this.edge + ARENA.w * TILE - 90; this.x = this.right - 170;
    this.aura = g.add.image(0, -110, 'glow').setTint(0x6ab8ff).setBlendMode('ADD').setAlpha(0.45).setScale(3.4); this.pic = g.add.image(0, 5, 'q-idle').setOrigin(0.5, 394 / 400).setScale(1 / PIC);
    this.rig = { c: g.add.container(this.x, this.y, [this.aura, this.pic]).setDepth(15) };
  }
  get angry(): boolean { return this.hp <= this.maxHp / 2; }
  get alive(): boolean { return this.state !== 'dead'; }
  rect(): Phaser.Geom.Rectangle { const h = 205 * this.squash; return new Phaser.Geom.Rectangle(this.x - 60, this.y - h, 120, h); }
  private to(s: State): void { this.state = s; this.t = 0; }
  hurt(n: number): void {
    if (!this.alive || this.state === 'drop') return;
    const was = this.angry, before = this.hp; this.hp = Math.max(0, this.hp - (this.state === 'stun' ? n * 2 : n)); this.flash = 0.08; sfx.hit(); this.g.burst('dot', this.x, this.y - 110, 8);
    if (this.hp > 0) for (let i = heartsDue(before, this.hp, this.maxHp); i > 0; i--) this.g.dropHeart();
    if (this.hp === 0) { this.to('dead'); this.clear(); this.g.bossDown(); }
    else if (!was && this.angry) { this.g.banner('QUEEN FROSTBITE IS FURIOUS!', '#a8d8ff'); this.g.cameras.main.shake(400, 0.008); sfx.ice(); for (const d of [6, 20]) this.g.addFoe({ kind: 'scoop', x: this.g.arena + d, y: ARENA.floor, range: 3 }, true); }
  }
  /** Puts her somewhere, waiting. She does nothing until ready(). */
  stage(y: number): void { this.y = y; this.t = 0; this.state = 'drop'; this.squash = 1; this.update(0); }
  ready(): void { this.stage(FLOOR); this.to('idle'); }
  private clear(): void { this.hazards.forEach((h) => h.img.destroy()); this.hazards = []; this.g.wind = 0; this.g.freeze(false); }
  destroy(): void { this.clear(); this.rig.c.destroy(); }
  private choose(): void {
    // her new move is always the first thing she does once she is furious
    const pick = this.angry && !this.storms ? 'stormWind' : Phaser.Utils.Array.GetRandom(['skateWind', 'flakeWind', 'gardenWind', 'blizWind', ...(this.angry ? ['stormWind'] : [])].filter((s) => s !== this.last)); if (pick === 'stormWind') this.storms++; this.last = pick; this.count = 0; this.to(pick as State); sfx.warn();
    if (pick === 'skateWind') { this.g.freeze(true); sfx.ice(); this.g.banner('ICE SHOW! JUMP, OR DUCK UNDER!', '#a8f4ff'); }
    if (pick === 'blizWind') this.g.banner('BLIZZARD! PUSH AGAINST THE WIND!', '#d8f0ff');
    if (pick === 'stormWind') { this.g.banner('ROYAL ICE STORM! WIND AND CRYSTALS!', '#ffb8f0'); this.g.cameras.main.shake(500, 0.005); }
    // she glides to whichever wall is further from you, so there is always room
    this.dir = this.g.hx > (this.left + this.right) / 2 ? 1 : -1;
  }
  private stun(msg: string): void { this.g.wind = 0; this.to('stun'); this.g.banner(msg, '#a8ffd8'); }
  /** Glide to a wall. True once she is there. */
  private glide(dt: number): boolean { const goal = this.dir > 0 ? this.left : this.right, d = goal - this.x; this.x += Math.sign(d) * Math.min(Math.abs(d), 900 * dt); return Math.abs(d) < 4; }
  update(dt: number): void {
    const g = this.g, hx = g.hx, fast = this.angry ? 1.45 : 1.18; if (this.chill > 0) { this.chill -= dt; if (this.state !== 'drop') dt *= 0.9; /* the cold hardly bothers an ice queen */ }
    this.t += dt; this.life += dt; this.flash -= dt; g.wind = 0; let squash = 1 + Math.sin(this.life * 3) * 0.015, lean = 0, pose = 'idle', spin = 0;
    const look = () => { this.face = hx < this.x ? -1 : 1; };
    switch (this.state) {
      case 'drop': pose = 'cast'; break;
      case 'idle': look(); if (Math.abs(hx - this.x) > 230) this.x += this.face * 100 * fast * dt; if (this.t > 0.75 / fast) this.choose(); break;
      // ICE SHOW: low spins to jump over, and high leaps to stand under
      case 'skateWind': this.face = this.dir; pose = 'spin'; if (this.glide(dt) && this.t > 0.7) this.to('crouch'); break;
      case 'crouch': this.face = this.dir; if (this.t - dt <= 0) this.high = this.count % 2 === 1; pose = this.high ? 'cast' : 'spin'; squash = this.high ? 1.12 : 0.62; if (Math.random() < 0.5) g.burst('dot', this.x, this.high ? FLOOR - 200 : FLOOR - 20, 1); if (this.t > 0.62 / fast) { this.to('skate'); sfx.swing(); } break;
      case 'skate': {
        const from = this.dir > 0 ? this.left : this.right, goal = this.dir > 0 ? this.right : this.left; pose = 'spin'; this.face = this.dir; this.x += this.dir * 690 * fast * dt; const k = Phaser.Math.Clamp((this.x - from) / (goal - from), 0, 1);
        spin = this.life * 26; squash = this.high ? 1 : 0.62; this.y = FLOOR - (this.high ? Math.sin(Math.min(1, Math.max(0, k * 1.24 - 0.12)) * Math.PI) ** 0.55 * 235 : 0); g.burst('dot', this.x - this.dir * 40, this.y - 6, 1);
        const r = this.rect(); if (g.touches(r.x + 14, r.y + 12, r.width - 28, r.height - 14)) g.hurt(this.x);
        if (k >= 1) { this.y = FLOOR; this.x = goal; this.count++; if (this.count < (this.angry ? 5 : 3)) { this.dir *= -1; this.to('crouch'); } else { g.cameras.main.shake(260, 0.012); sfx.slam(); g.burst('dot', this.x, FLOOR - 90, 34); this.squash = 0.7; this.stun('SHE IS DIZZY! ATTACK!'); } }
        break;
      }
      // BOOMERANG SNOWFLAKE: out along the floor, home over your head
      case 'flakeWind': look(); pose = 'cast'; lean = -0.12; if (this.t > 0.6 / fast) { this.add('flake', this.x + this.face * 70, FLOOR - 44, this.face * 640 * fast); this.count++; this.to('flake'); sfx.swing(); } break;
      case 'flake': look(); lean = 0.1; if (this.t > (this.angry ? 0.95 : 9) && this.count < 2) this.to('flakeWind'); else if (!this.hazards.some((h) => h.kind === 'flake')) this.to('recover'); break;
      // CRYSTAL GARDEN: spikes of ice grow wherever you have just been
      case 'gardenWind': look(); pose = 'cast'; squash = 1.05; if (this.t > 0.6) this.to('garden'); break;
      case 'garden': { look(); pose = 'cast'; const beat = 0.56 / fast, n = Math.floor(this.t / beat); if (n >= this.count && this.count < (this.angry ? 9 : 7)) { this.count++; this.grow(this.count % 3 === 0); /* no hiding at the back: she rolls a snowball at anybody far away */ if (this.count % 3 === 2 && Math.abs(hx - this.x) > 250) { this.add('ball', this.x + this.face * 80, FLOOR - 28, this.face * 470 * fast); sfx.swing(); } } if (this.count >= (this.angry ? 9 : 7) && this.t > beat * this.count + 0.9) this.to('recover'); break; }
      // BLIZZARD: hold your ground, and dodge the snowballs
      case 'blizWind': this.face = this.dir; pose = 'cast'; if (this.glide(dt) && this.t > 1) { this.to('bliz'); sfx.beam(); } break;
      case 'bliz': {
        this.face = this.dir; pose = 'cast'; lean = 0.08; g.wind = this.dir * (this.angry ? 215 : 175) * Math.min(1, this.t * 2); const beat = 1 / fast, n = Math.floor((this.t - 0.4) / beat); for (let i = 0; i < 2; i++) this.gust();
        if (n >= this.count && this.t < 4) { this.count++; this.add('ball', this.dir > 0 ? this.edge - 40 : this.edge + 1320, this.count % 3 === 0 ? FLOOR - 134 : FLOOR - 28, this.dir * 520 * fast); }
        if (this.t > 4.6) this.stun('SHE IS OUT OF BREATH! ATTACK!'); break;
      }
      // ROYAL ICE STORM: the blizzard and the crystal garden, both at once. Keep running into the wind!
      case 'stormWind': this.face = this.dir; pose = 'cast'; squash = 1.08; for (let i = 0; i < 2; i++) g.burst('dot', this.x + Phaser.Math.Between(-70, 70), FLOOR - Phaser.Math.Between(20, 230), 1); if (this.glide(dt) && this.t > 1.5) { this.to('storm'); this.count = 0; sfx.beam(); } break;
      case 'storm': {
        this.face = this.dir; pose = 'cast'; squash = 1.06; lean = 0.1; g.wind = this.dir * 145 * Math.min(1, this.t * 1.5); this.gust(); const beat = 0.6, n = Math.floor((this.t - 0.5) / beat);
        if (n >= this.count && this.t < 4.4) { this.count++; this.grow(false); if (this.count % 3 === 2) this.add('ball', this.dir > 0 ? this.edge - 40 : this.edge + 1320, FLOOR - 28, this.dir * 560); }
        if (this.t > 5.2) this.stun('THE STORM IS OVER! ATTACK!'); break;
      }
      case 'stun': pose = 'dizzy'; squash = 0.92 + Math.sin(this.life * 10) * 0.02; lean = Math.sin(this.life * 7) * 0.09; if (this.t > (this.angry ? 2.3 : 2.4)) { g.freeze(false); this.to('recover'); } break;
      case 'recover': if (this.t > 0.7 / fast) this.to('idle'); break;
      case 'dead': return;
    }
    this.x = Phaser.Math.Clamp(this.x, this.left, this.right); if (this.pose !== pose) { this.pose = pose; this.pic.setTexture('q-' + pose); }
    this.squash = ease(this.squash, squash, 13, dt); this.lean = ease(this.lean, lean, 11, dt);
    this.rig.c.setPosition(this.x, this.y).setScale((spin ? (Math.cos(spin) < 0 ? -1 : 1) * (0.45 + 0.55 * Math.abs(Math.cos(spin))) : this.face) / Math.sqrt(this.squash), this.squash).setRotation(this.face * this.lean);
    const p = this.pic; if (this.flash > 0) p.setTintFill(0xffffff); else if (this.chill > 0) p.setTint(0x9fdcff); else if (this.state === 'stun') p.setTint(0xffe0f4); else if (this.angry) p.setTint(0xd8c4ff); else p.clearTint();
    this.aura.setAlpha(0.4 + Math.sin(this.life * 4) * 0.1).setTint(this.angry ? 0x9a6aff : 0x6ab8ff); this.run(dt);
  }
  /** A crystal grows under your feet, or ahead of you, just where you are running to. */
  private grow(ahead: boolean): void { const at = this.g.hx + (ahead ? this.g.running * 0.7 : 0); this.add('mark', Phaser.Math.Clamp(at, this.edge + 40, this.edge + 1240), FLOOR - 4, 0); }
  private gust(): void { const q = this.g.add.image(this.edge + (this.dir > 0 ? -60 : 1340), Phaser.Math.Between(60, FLOOR), 'snowball').setScale(Phaser.Math.FloatBetween(0.08, 0.22)).setAlpha(0.85).setDepth(27); this.g.tweens.add({ targets: q, x: q.x + this.dir * 1500, y: q.y + 60, duration: Phaser.Math.Between(700, 1100), onComplete: () => q.destroy() }); }
  private add(kind: Hazard['kind'], x: number, y: number, vx: number): void { const g = this.g, img = g.add.image(x, y, { flake: 'bigflake', mark: 'mark', crystal: 'crystal', ball: 'snowball' }[kind]).setDepth(kind === 'mark' ? 6 : 18).setScale(kind === 'ball' ? 1.35 / SS : kind === 'mark' ? 0.8 / SS : 1 / SS); if (kind === 'mark') img.setTint(0x9fdcff); if (kind === 'crystal') { img.setOrigin(0.5, 1).setScale(0.9 / SS, 0); sfx.ice(); } this.hazards.push({ kind, img, vx, t: 0, y, back: false, n: 0 }); }
  private run(dt: number): void {
    const g = this.g, l = this.edge + 50, r = this.edge + ARENA.w * TILE - 50;
    this.hazards = sweep(this.hazards, (list) => { this.hazards = list; }, (h) => {
      h.t += dt; const i = h.img; let gone = false;
      if (h.kind === 'flake') {
        i.rotation += 13 * dt; if (!h.back) { i.x += h.vx * dt; if (i.x < l || i.x > r) { h.back = true; h.t = 0; i.x = Phaser.Math.Clamp(i.x, l, r); sfx.ice(); } } else { i.y = ease(i.y, FLOOR - 152, 7, dt); if (h.t > 0.42) { const d = this.x - i.x; i.x += Math.sign(d) * Math.abs(h.vx) * dt; gone = Math.abs(d) < 45; } }
        if (g.touches(i.x - 36, i.y - 36, 72, 72)) g.hurt(i.x);
      } else if (h.kind === 'mark') { i.setAlpha(0.6 + Math.sin(h.t * 26) * 0.4); if (h.t > 0.62) { gone = true; this.add('crystal', i.x, FLOOR + 4, 0); } }
      else if (h.kind === 'crystal') { const k = Math.min(1, h.t * 9) * (1 - Phaser.Math.Clamp((h.t - 0.62) * 5, 0, 1)); i.scaleY = (0.9 * k) / SS; if (k > 0.5 && g.touches(i.x - 24, FLOOR - 125 * k, 48, 125 * k)) g.hurt(i.x + (g.hx < i.x ? 1 : -1)); gone = h.t > 0.85; }
      else { i.x += h.vx * dt; i.rotation += (h.vx / 30) * dt; if (g.touches(i.x - 20, i.y - 20, 40, 40)) g.hurt(i.x - h.vx); gone = i.x < this.edge - 80 || i.x > this.edge + 1360; }
      if (gone) { if (h.kind !== 'mark') g.burst('dot', i.x, i.y - 20, 6); i.destroy(); } return !gone;
    });
  }
}
