import Phaser from 'phaser';
import { ARENA } from './level';
import { BOSS_HP, TILE } from './config';
import { BossRig } from './rigs';
import { sfx } from './audio';
import type { GameScene } from './game';

type State = 'drop' | 'idle' | 'slashWind' | 'slash' | 'lungeWind' | 'lunge' | 'stun' | 'throwWind' | 'throw' | 'slamWind' | 'slam' | 'recover' | 'dead';
const FLOOR = ARENA.floor * TILE, LEFT = ARENA.x * TILE + 90, RIGHT = (ARENA.x + ARENA.w) * TILE - 90;
interface Shot { img: Phaser.GameObjects.Image; vx: number; vy: number; wave: boolean }

/** What the game needs to know about any boss. */
export interface BossLike { /** cannot be hit, because this part is not a fight */ readonly lonely?: boolean; /** words to show instead of a name */ readonly label?: string;
  readonly name: string; readonly maxHp: number; readonly rig: { c: Phaser.GameObjects.Container };
  hp: number; chill: number; x: number; y: number; readonly state: string; readonly alive: boolean; readonly angry: boolean;
  rect(): Phaser.Geom.Rectangle; hurt(n: number): void; update(dt: number): void; destroy(): void; stage(y: number): void; ready(): void;
}

/** Lord Gingerdread. Every attack has a warning first, so careful players can always dodge. */
export class Boss implements BossLike {
  readonly name = 'LORD GINGERDREAD'; readonly maxHp = BOSS_HP;
  /** Seconds left of moving slowly after an ice attack. */
  chill = 0;
  hp = BOSS_HP; state: State = 'drop';
  x = RIGHT - 170; y = -200;
  private t = 0; private vx = 0; private vy = 0; private face = -1; private flash = 0; private last = ''; private shots: Shot[] = []; private hitDone = false;
  readonly rig: BossRig;
  constructor(private g: GameScene) { this.rig = new BossRig(g); }
  get angry(): boolean { return this.hp <= BOSS_HP / 2; }
  get stunned(): boolean { return this.state === 'stun'; }
  get alive(): boolean { return this.state !== 'dead'; }
  /** The part of the boss that Jett can hit. */
  rect(): Phaser.Geom.Rectangle { return new Phaser.Geom.Rectangle(this.x - 58, this.y - 215, 116, 215); }
  private to(s: State): void { this.state = s; this.t = 0; this.hitDone = false; }

  hurt(n: number): void {
    if (!this.alive || this.state === 'drop') return;
    const wasAngry = this.angry;
    this.hp = Math.max(0, this.hp - (this.stunned ? n * 2 : n));
    this.flash = 0.08; sfx.hit();
    this.g.burst('crumb', this.x, this.y - 110, 9);
    if (this.hp === 0) { this.to('dead'); this.clear(); this.g.bossDown(); }
    else if (!wasAngry && this.angry) { this.g.banner('GINGERDREAD IS FURIOUS!', '#ff7a5a'); this.g.cameras.main.shake(400, 0.008); this.g.dropHeart(); }
  }
  /** Puts him somewhere, waiting. He does nothing until ready(). */
  stage(y: number): void { this.y = y; this.t = 0; this.state = 'drop'; this.update(0); }
  ready(): void { this.stage(FLOOR); this.to('idle'); }
  clear(): void { this.shots.forEach((s) => s.img.destroy()); this.shots = []; }
  destroy(): void { this.clear(); this.rig.c.destroy(); }

  private choose(dist: number): void {
    const far = ['lungeWind', 'throwWind', ...(this.angry ? ['slamWind'] : [])].filter((s) => s !== this.last);
    const pick = dist < 230 && this.last !== 'slashWind' ? 'slashWind' : Phaser.Utils.Array.GetRandom(far);
    this.last = pick; this.to(pick as State); sfx.warn();
  }
  update(dt: number): void {
    const g = this.g, hx = g.hx, speedUp = this.angry ? 1.3 : 1;
    if (this.chill > 0) { this.chill -= dt; if (this.state !== 'drop') dt *= 0.72; }
    this.t += dt; this.flash -= dt;
    let arm = 0.25 + Math.sin(this.t * 2) * 0.05, lean = 0, crouch = 0, walk = 0;
    const look = () => { this.face = hx < this.x ? -1 : 1; };
    switch (this.state) {
      case 'drop':
        break; // waiting for his entrance to finish
      case 'idle':
        look(); walk = 1;
        if (Math.abs(hx - this.x) > 130) this.x += this.face * 105 * speedUp * dt;
        if (this.t > 1.1 / speedUp) this.choose(Math.abs(hx - this.x));
        break;
      case 'slashWind': arm = -1.9; lean = -0.12; if (this.t > 0.75 / speedUp) { this.to('slash'); sfx.swing(); } break;
      case 'slash':
        arm = 0.55; lean = 0.2;
        if (this.t < 0.18) this.strike(this.face > 0 ? this.x + 10 : this.x - 240, this.y - 150, 230, 150);
        if (this.t > 0.3) this.to('recover');
        break;
      case 'lungeWind':
        if (this.t < 0.45) look();
        arm = -0.05; crouch = 1; this.x -= this.face * 45 * dt;
        if (this.t > 0.8 / speedUp) { this.to('lunge'); sfx.swing(); }
        break;
      case 'lunge':
        arm = 0.02; crouch = 1; lean = 0.12; this.x += this.face * 900 * dt;
        g.burst('crumb', this.x - this.face * 50, FLOOR, 1);
        this.strike(this.x - 60 + (this.face > 0 ? 0 : -130), this.y - 105, 250, 105);
        if (this.x < LEFT + 50 || this.x > RIGHT - 50) { sfx.slam(); g.cameras.main.shake(260, 0.012); g.banner('HIS CANE IS STUCK! ATTACK!', '#a8ffd8'); this.to('stun'); }
        break;
      case 'stun': arm = 0; crouch = 0.6; lean = 0.1; if (this.t > (this.angry ? 1.7 : 2.2)) this.to('recover'); break;
      case 'throwWind': look(); arm = -2.4; if (this.t > 0.6) this.to('throw'); break;
      case 'throw': {
        arm = 0.4;
        if (!this.hitDone) {
          this.hitDone = true; const n = this.angry ? 5 : 3;
          for (let i = 0; i < n; i++) this.shoot('gumdrop', this.x + this.face * 60, this.y - 170, (hx - this.x) / 1.1 + (i - (n - 1) / 2) * 150, -620, false);
          sfx.swing();
        }
        if (this.t > 0.6) this.to('recover');
        break;
      }
      case 'slamWind': look(); crouch = 1.4; arm = -1.2; if (this.t > 0.6) { this.to('slam'); this.vy = -1000; this.vx = Phaser.Math.Clamp((hx - this.x) / 1.05, -650, 650); sfx.boing(); } break;
      case 'slam':
        arm = -2; this.vy += 1900 * dt; this.y += this.vy * dt; this.x += this.vx * dt;
        if (this.vy > 0) this.strike(this.x - 60, this.y - 60, 120, 60);
        if (this.y >= FLOOR) {
          this.y = FLOOR; sfx.slam(); g.cameras.main.shake(300, 0.014); g.burst('crumb', this.x, FLOOR, 22);
          for (const d of [-1, 1]) this.shoot('wave', this.x + d * 80, FLOOR - 26, d * 430, 0, true);
          this.to('recover');
        }
        break;
      case 'recover': if (this.t > 0.7 / speedUp) this.to('idle'); break;
      case 'dead': return;
    }
    this.x = Phaser.Math.Clamp(this.x, LEFT, RIGHT);
    this.rig.update(dt, this.x, this.y, { walk, arm, lean, crouch, stunned: this.stunned, face: this.face, flash: this.flash > 0, chilled: this.chill > 0 });
    this.moveShots(dt);
  }
  private strike(x: number, y: number, w: number, h: number): void { if (this.g.touches(x, y, w, h)) this.g.hurt(this.x); }
  private shoot(key: string, x: number, y: number, vx: number, vy: number, wave: boolean): void {
    this.shots.push({ img: this.g.add.image(x, y, key).setScale(wave ? 0.75 : 0.55).setFlipX(vx < 0).setDepth(18), vx, vy, wave });
  }
  private moveShots(dt: number): void {
    this.shots = this.shots.filter((s) => {
      if (!s.wave) { s.vy += 1300 * dt; s.img.rotation += 6 * dt; }
      s.img.x += s.vx * dt; s.img.y += s.vy * dt;
      if (this.g.touches(s.img.x - 15, s.img.y - 15, 30, 34)) this.g.hurt(s.img.x);
      const gone = s.wave ? s.img.x < LEFT - 90 || s.img.x > RIGHT + 90 : s.img.y > FLOOR - 10;
      if (gone) { this.g.burst('dot', s.img.x, s.img.y, 10); s.img.destroy(); }
      return !gone;
    });
  }
}
