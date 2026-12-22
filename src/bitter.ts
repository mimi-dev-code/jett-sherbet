import Phaser from 'phaser';
import { SS } from './art';
import { sfx } from './audio';
import { heartsDue, sweep } from './bonus';
import type { BossLike } from './boss';
import { TILE } from './config';
import type { Old } from './friendly';
import type { GameScene } from './game';
import { HELP, journey } from './journey';
import { ARENA, type Foe } from './level';
import { palArt } from './pals';

type State = 'drop' | 'idle' | 'rushWind' | 'rush' | 'spearWind' | 'spear' | 'hopWind' | 'hop' | 'growWind' | 'grow' | 'mixWind' | 'mix' | 'stun' | 'recover' | 'change' | 'lonely' | 'dead';
const FLOOR = ARENA.floor * TILE, HIGH = FLOOR - 134, LOW = FLOOR - 32;
interface Hazard { kind: 'line' | 'spear' | 'mark' | 'spike' | 'wave'; img: Phaser.GameObjects.Image | Phaser.GameObjects.Rectangle; vx: number; t: number; y: number }
interface Friend { who: Old; img: Phaser.GameObjects.Image; t: number; x: number; from: number; bubble: Phaser.GameObjects.Text }
const ease = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));

/** Bitter copies what everybody else does, because he thinks he has nothing of his own. You cannot win by hitting him. */
export class Bitter implements BossLike {
  readonly name = 'BITTER'; readonly maxHp = 145; hp = 145; chill = 0; x: number; y = -300; state: State = 'drop'; readonly rig: { c: Phaser.GameObjects.Container };
  /** The last stage: Glint is on her way to him, and he cannot be hit. */
  lonely = false;
  private readonly left: number; private readonly right: number; private readonly edge: number; private pic: Phaser.GameObjects.Image; private aura: Phaser.GameObjects.Image;
  private t = 0; private life = 0; private face = -1; private flash = 0; private last = ''; private count = 0; private squash = 1; private pose = ''; private dir = 1; private hazards: Hazard[] = []; private mixed = false;
  private k = 0; private star: Phaser.GameObjects.Image | null = null; private halo: Phaser.GameObjects.Image | null = null; private next = 0; private wavesAt = 4; private ouch = 0; private friends: Friend[] = []; private helped = 0; private slow = 0; private shield = 0;
  constructor(private g: GameScene) {
    this.edge = g.arena * TILE; this.left = this.edge + 90; this.right = this.edge + ARENA.w * TILE - 90; this.x = this.right - 170;
    this.aura = g.add.image(0, -110, 'glow').setTint(0x9a6aff).setBlendMode('ADD').setAlpha(0.5).setScale(3.6); this.pic = g.add.image(0, 6, 'x-idle').setOrigin(0.5, 1).setScale(1 / SS); this.rig = { c: g.add.container(this.x, this.y, [this.aura, this.pic]).setDepth(15) };
  }
  get angry(): boolean { return this.hp <= this.maxHp / 2 && !this.lonely; }
  get alive(): boolean { return this.state !== 'dead'; }
  get label(): string { return this.lonely ? 'KEEP GLINT SAFE!' : ''; }
  rect(): Phaser.Geom.Rectangle { if (this.lonely) return new Phaser.Geom.Rectangle(-9999, -9999, 1, 1); const h = (this.pose === 'low' ? 118 : 205) * this.squash; return new Phaser.Geom.Rectangle(this.x - 62, this.y - h, 124, h); }
  private to(s: State): void { this.state = s; this.t = 0; }
  hurt(n: number): void {
    if (!this.alive || this.lonely || this.state === 'drop' || this.state === 'change') return;
    const was = this.angry, before = this.hp; this.hp = Math.max(1, this.hp - (this.state === 'stun' ? n * 2 : n)); this.flash = 0.08; sfx.hit(); this.g.burst('dot', this.x, this.y - 110, 8);
    for (let i = heartsDue(before, this.hp, this.maxHp); i > 0; i--) this.g.dropHeart();
    if (this.hp <= 1) { this.clear(); this.to('change'); this.g.banner('HE STOPPED FIGHTING...', '#d8c8ff'); this.g.cameras.main.shake(500, 0.008); sfx.geyser(); }
    else if (!was && this.angry) { this.g.banner('"NOBODY CAME BACK FOR ME!"', '#d8c8ff'); this.g.cameras.main.shake(400, 0.008); sfx.geyser(); }
  }
  stage(y: number): void { this.y = y; this.t = 0; this.state = 'drop'; this.squash = 1; this.update(0); }
  ready(): void { this.stage(FLOOR); if (this.g.reached) this.reachOut(); else this.to('idle'); }
  private clear(): void { this.hazards.forEach((h) => h.img.destroy()); this.hazards = []; }
  destroy(): void { this.clear(); this.star?.destroy(); this.halo?.destroy(); this.friends.forEach((f) => { f.img.destroy(); f.bubble.destroy(); }); this.friends = []; this.rig.c.destroy(); }
  private choose(): void {
    const all = this.angry ? ['rushWind', 'spearWind', 'hopWind', 'growWind', 'mixWind'] : ['rushWind', 'spearWind', 'hopWind'], pick = this.angry && !this.mixed ? 'mixWind' : Phaser.Utils.Array.GetRandom(all.filter((s) => s !== this.last)); if (pick === 'mixWind') this.mixed = true; this.last = pick; this.count = 0; this.to(pick as State); sfx.warn();
    this.g.banner({ rushWind: 'HE COPIES GINGERDREAD! JUMP OVER!', spearWind: 'HE COPIES SHOGUN RAMEN! WATCH THE LINES!', hopWind: 'HE COPIES MALLOWMAW! JUMP THE WAVES!', growWind: 'HE COPIES QUEEN FROSTBITE! KEEP MOVING!', mixWind: 'HE COPIES EVERYBODY AT ONCE!' }[pick]!, '#d8c8ff');
    this.dir = this.g.hx > (this.left + this.right) / 2 ? 1 : -1;
  }
  private stun(msg: string): void { this.to('stun'); this.g.banner(msg, '#a8ffd8'); }
  private glide(dt: number): boolean { const goal = this.dir > 0 ? this.left : this.right, d = goal - this.x; this.x += Math.sign(d) * Math.min(Math.abs(d), 950 * dt); return Math.abs(d) < 4; }
  update(dt: number): void {
    const g = this.g, hx = g.hx, fast = this.angry ? 1.42 : 1.15; if (this.chill > 0) { this.chill -= dt; if (this.state !== 'drop') dt *= 0.85; }
    this.t += dt; this.life += dt; this.flash -= dt; let squash = 1 + Math.sin(this.life * 3) * 0.02, pose = 'idle'; const look = () => { this.face = hx < this.x ? -1 : 1; };
    switch (this.state) {
      case 'drop': pose = 'wide'; break;
      case 'idle': look(); if (Math.abs(hx - this.x) > 240) this.x += this.face * 120 * fast * dt; if (this.t > 0.7 / fast) { if (Math.abs(hx - this.x) > 230) this.add('wave', this.x + this.face * 60, FLOOR, this.face * 460 * fast); this.choose(); } break;
      // GINGERDREAD'S CHARGE, but low and flat like a real shadow
      case 'rushWind': this.face = this.dir; pose = this.t > 0.35 ? 'low' : 'wide'; if (this.glide(dt) && this.t > 0.85 / fast) { this.to('rush'); sfx.swing(); } break;
      case 'rush': { pose = 'low'; this.face = this.dir; this.x += this.dir * 760 * fast * dt; g.burst('dot', this.x - this.dir * 60, FLOOR - 14, 1); const r = this.rect(); if (g.touches(r.x + 8, r.y + 26, r.width - 16, r.height - 26)) g.hurt(this.x); const goal = this.dir > 0 ? this.right : this.left; if ((goal - this.x) * this.dir <= 0) { this.x = goal; this.count++; if (this.count < (this.angry ? 3 : 2)) { this.dir *= -1; this.to('rushWind'); this.t = 0.3; } else { g.cameras.main.shake(260, 0.012); sfx.slam(); this.stun('HE HIT THE WALL! ATTACK!'); } } break; }
      // SHOGUN RAMEN'S SPEARS: a line shows where each one will fly
      case 'spearWind': this.face = this.dir; pose = 'wide'; if (this.glide(dt) && this.t > 0.7) { this.to('spear'); } break;
      case 'spear': this.face = this.dir; pose = 'grab'; if (this.throwing(this.angry ? 6 : 4, 0.82 / fast)) this.stun('NO SPEARS LEFT! ATTACK!'); break;
      // KING MALLOWMAW'S BOUNCE: every landing sends out two waves
      case 'hopWind': look(); squash = 0.7; if (this.t > 0.55 / fast) { this.to('hop'); this.dir = this.face; sfx.boing(); } break;
      case 'hop': { pose = 'wide'; const T = 0.74, k = this.t / T; this.x += Phaser.Math.Clamp(hx - this.x, -300, 300) * dt * 1.7; this.y = FLOOR - Math.sin(Math.min(1, k) * Math.PI) * 215; squash = 1.08; const r = this.rect(); if (g.touches(r.x + 12, r.y + 20, r.width - 24, r.height - 24)) g.hurt(this.x);
        if (k >= 1) { this.y = FLOOR; this.squash = 0.6; g.cameras.main.shake(180, 0.01); sfx.slam(); for (const d of [-1, 1]) this.add('wave', this.x + d * 50, FLOOR, d * 430 * fast); if (++this.count < (this.angry ? 4 : 3)) this.to('hopWind'); else this.stun('HE SPLATTED! ATTACK!'); } break; }
      // QUEEN FROSTBITE'S GARDEN
      case 'growWind': look(); pose = 'wide'; if (this.t > 0.6) this.to('grow'); break;
      case 'grow': look(); pose = 'wide'; if (this.growing(9, 0.4)) this.to('recover'); break;
      // a bit of everybody
      case 'mixWind': this.face = this.dir; pose = 'wide'; for (let i = 0; i < 2; i++) g.burst('dot', this.x + Phaser.Math.Between(-80, 80), FLOOR - Phaser.Math.Between(20, 230), 1); if (this.glide(dt) && this.t > 1.2) this.to('mix'); break;
      case 'mix': { this.face = this.dir; pose = 'grab'; const n = Math.floor(this.t / 0.78); if (n > this.count && this.count < 6) { this.count++; if (this.count % 2) this.mark(); else this.aim(LOW); } if (this.t > 6.2) this.stun('HE IS WORN OUT! ATTACK!'); break; }
      case 'stun': pose = 'dizzy'; squash = 0.94 + Math.sin(this.life * 10) * 0.02; if (this.t > (this.angry ? 2.1 : 2.3)) this.to('recover'); break;
      case 'recover': if (this.t > 0.5 / fast) this.to('idle'); break;
      case 'change': pose = 'dizzy'; this.y = ease(this.y, FLOOR, 8, dt); if (this.t > 1.7) this.reachOut(); break;
      case 'lonely': pose = 'sad'; this.reaching(dt); break;
      case 'dead': return;
    }
    if (!this.lonely) this.x = Phaser.Math.Clamp(this.x, this.left, this.right); if (this.pose !== pose) { this.pose = pose; this.pic.setTexture('x-' + pose); }
    this.squash = ease(this.squash, squash, 13, dt); const big = this.lonely ? 1.45 : 1; this.rig.c.setPosition(this.x, this.y + (this.lonely ? Math.sin(this.life * 1.6) * 6 : 0)).setScale((this.lonely ? 1 : this.face) * big / Math.sqrt(this.squash), this.squash * big);
    const p = this.pic; if (this.flash > 0) p.setTintFill(0xffffff); else if (this.chill > 0) p.setTint(0x9fdcff); else p.clearTint();
    this.aura.setAlpha(0.45 + Math.sin(this.life * 4) * 0.1).setTint(this.lonely ? 0xffc88a : this.angry ? 0xff6ab8 : 0x9a6aff); this.run(dt);
  }
  /* ---------------- the shapes he copies */
  private throwing(n: number, beat: number): boolean { const i = Math.floor((this.t - 0.1) / beat); if (i >= this.count && this.count < n) { this.count++; this.aim(this.count % 3 === 0 ? HIGH : LOW); } return this.count >= n && this.t > beat * n + 1.4; }
  private growing(n: number, beat: number): boolean { const i = Math.floor(this.t / beat); if (i >= this.count && this.count < n) { this.count++; this.mark(this.count % 3 === 0); } return this.count >= n && this.t > beat * n + 0.9; }
  private aim(y: number): void { const g = this.g, w = ARENA.w * TILE + 300, img = g.add.rectangle(this.edge + (ARENA.w * TILE) / 2, y, w, 6, y === HIGH ? 0x8fd4ff : 0xff6a9a, 0.8).setDepth(17); this.hazards.push({ kind: 'line', img, vx: this.dir, t: 0, y }); }
  private mark(ahead = false): void { this.add('mark', Phaser.Math.Clamp(this.g.hx + (ahead ? this.g.running * 0.62 : 0), this.edge + 40, this.edge + 1240), FLOOR - 4, 0); }
  private add(kind: 'spear' | 'mark' | 'spike' | 'wave', x: number, y: number, vx: number): void {
    const img = this.g.add.image(x, y, { spear: 'shadowspear', mark: 'mark', spike: 'shadowspike', wave: 'shadowwave' }[kind]).setDepth(kind === 'mark' ? 6 : 18).setScale((kind === 'spear' ? 0.8 : kind === 'mark' ? 0.8 / SS : 1 / SS));
    if (kind === 'mark') img.setTint(0xc8a0ff); if (kind === 'spear') img.setFlipX(vx < 0).setOrigin(vx < 0 ? 0 : 1, 0.5); if (kind === 'spike') { img.setOrigin(0.5, 1).setScale(0.9 / SS, 0); sfx.ice(); } if (kind === 'wave') img.setOrigin(0.5, 1).setFlipX(vx < 0); this.hazards.push({ kind, img, vx, t: 0, y });
  }
  private run(dt: number): void {
    const g = this.g; this.hazards = sweep(this.hazards, (list) => { this.hazards = list; }, (h) => {
      h.t += dt; const i = h.img; let gone = false;
      if (h.kind === 'line') { i.setAlpha(0.35 + 0.35 * Math.sin(h.t * 16)); if (h.t > (this.angry ? 0.6 : 0.72)) { gone = true; this.add('spear', h.vx > 0 ? this.edge - 40 : this.edge + 1320, h.y, h.vx * 1180); sfx.swing(); } }
      else if (h.kind === 'spear') { i.x += h.vx * dt; const tip = h.vx > 0 ? i.x - 215 : i.x; if (g.touches(tip, i.y - 9, 215, 18)) g.hurt(i.x - h.vx); gone = h.t > 1.7; }
      else if (h.kind === 'mark') { i.setAlpha(0.6 + Math.sin(h.t * 24) * 0.35); if (h.t > 0.6) { gone = true; this.add('spike', i.x, FLOOR + 4, 0); } }
      else if (h.kind === 'spike') { const k = Math.min(1, h.t * 9) * (1 - Phaser.Math.Clamp((h.t - 0.6) * 5, 0, 1)); i.scaleY = (0.9 * k) / SS; if (k > 0.5 && g.touches(i.x - 24, FLOOR - 125 * k, 48, 125 * k)) g.hurt(i.x + (g.hx < i.x ? 1 : -1)); gone = h.t > 0.85; }
      else { i.x += h.vx * dt; if (g.touches(i.x - 26, FLOOR - 42, 52, 42)) g.hurt(i.x - h.vx); gone = i.x < this.edge - 80 || i.x > this.edge + 1360; }
      if (gone) i.destroy(); return !gone;
    });
  }
  /* ---------------- the last stage */
  private reachOut(): void {
    const g = this.g; this.lonely = true; g.reached = true; this.clear(); this.to('lonely'); this.k = 0; this.next = 1.2; this.wavesAt = 5; this.helped = 0; this.x = this.right - 40; this.y = FLOOR;
    this.halo = g.add.image(this.left, HIGH, 'glow').setTint(0xffe28a).setBlendMode('ADD').setScale(2.4).setDepth(20); this.star = g.add.image(this.left, HIGH, 'glint-look').setDepth(22).setScale(0.95);
    g.banner('GLINT: "I\'LL TALK TO HIM. KEEP ME SAFE!"', '#ffe04d'); sfx.petal();
  }
  private get starX(): number { return Phaser.Math.Linear(this.left + 20, this.x - 130, this.k); }
  private wisps(): ReturnType<GameScene['minis']> { return this.g.minis().filter((f) => f.kind === 'wisp'); }
  private reaching(dt: number): void {
    const g = this.g, star = this.star!, sx = this.starX, sy = HIGH - 8 + Math.sin(this.life * 2.4) * 14; this.ouch -= dt; this.slow -= dt; this.shield -= dt;
    this.k = journey(this.k, dt, this.ouch > 0); this.hp = Math.max(1, this.k * this.maxHp);
    star.setPosition(ease(star.x, sx, 9, dt), sy).setTexture(this.ouch > 0 ? 'glint-scared' : 'glint-' + (this.life % 3 < 0.14 ? 'blink' : 'look')).setAngle(this.ouch > 0 ? Math.sin(this.life * 40) * 9 : 0); this.halo!.setPosition(star.x, star.y).setScale(2 + this.k * 2.6 + (this.shield > 0 ? 1 : 0)).setAlpha(0.65);
    if (Math.random() < 0.35) g.burst('gold', star.x, star.y + 10, 1);
    // little bits of his loneliness try to push her away
    if ((this.next -= dt) <= 0 && this.k < 0.97) { this.next = Phaser.Math.Linear(1.5, 0.95, this.k); const side = Math.random(), x = side < 0.45 ? this.x - 60 : side < 0.8 ? star.x + Phaser.Math.Between(-420, 420) : this.edge - 20, y = side < 0.45 ? FLOOR - 190 : side < 0.8 ? 60 : FLOOR - Phaser.Math.Between(60, 200); const f: Foe = { kind: 'wisp', x: Phaser.Math.Clamp(x, this.edge - 20, this.edge + 1300) / TILE, y: y / TILE, range: 99 }; g.addFoe(f, true); const w = this.wisps(); w[w.length - 1].hp = 1; }
    for (const f of this.wisps()) {
      if (f.stun > 0) continue; const dx = star.x - f.x, dy = star.y - f.y, d = Math.hypot(dx, dy) || 1, v = (128 + this.k * 45) * (this.slow > 0 ? 0.3 : 1); f.x += (dx / d) * v * dt + Math.sin(this.life * 5 + f.t) * 34 * dt; f.y += (dy / d) * v * dt; f.img.setFlipX(dx < 0);
      if (d < (this.shield > 0 ? 150 : 46)) { if (this.shield > 0) { g.puff(f); continue; } g.puff(f); this.k = Math.max(0, this.k - 0.055); this.ouch = 0.8; sfx.hurt(); g.cameras.main.shake(140, 0.006); }
    }
    // and now and then a sad little wave rolls out of him
    if ((this.wavesAt -= dt) <= 0 && this.k < 0.92) { this.wavesAt = Phaser.Math.Linear(4.6, 3.2, this.k); this.add('wave', this.x - 90, FLOOR, -390); sfx.warn(); }
    while (this.helped < HELP.length && this.k >= HELP[this.helped].at) this.arrive(HELP[this.helped++]);
    this.friends.forEach((f, i) => { f.t += dt; const goal = this.left - 20 + i * 88, k = Phaser.Math.Clamp((f.t - 1.8) / 1, 0, 1); f.img.setTexture(`pal-${f.who}-${f.t % 0.6 < 0.3 ? 1 : 0}`).setScale(1.12 / SS).setPosition(f.t < 0.6 ? Phaser.Math.Linear(f.from, f.x, f.t / 0.6) : Phaser.Math.Linear(f.x, goal, k), FLOOR + 4 - Math.abs(Math.sin(f.t * 8)) * (f.t < 0.6 || (k > 0 && k < 1) ? 34 : 6)); f.bubble.setPosition(Phaser.Math.Clamp(f.img.x, this.edge + 270, this.edge + 1010), FLOOR - 215 - (i % 2) * 52).setAlpha(f.t < 3 ? 1 : 0); });
    if (this.k >= 1) { this.to('dead'); this.wisps().forEach((f) => g.puff(f)); this.friends.forEach((f) => f.bubble.setAlpha(0)); this.clear(); g.bossDown(); }
  }
  /** An old boss runs in to help. Each one uses their own trick, for good this time. */
  private arrive(h: (typeof HELP)[number]): void {
    const g = this.g, x = Phaser.Math.Clamp(this.starX - 90, this.left, this.right - 260); palArt(g, h.who);
    const bubble = g.add.text(x, FLOOR - 215, h.says, { fontFamily: '"Arial Rounded MT Bold","Nunito","Trebuchet MS",sans-serif', fontSize: '25px', color: '#3a1450', backgroundColor: '#fffbe8', padding: { x: 16, y: 9 } }).setOrigin(0.5).setDepth(40);
    this.friends.push({ who: h.who, x, from: this.edge - 160, t: 0, bubble, img: g.add.image(this.edge - 160, FLOOR, `pal-${h.who}-0`).setOrigin(0.5, 200 / 210).setDepth(12) }); g.banner(h.banner, '#ffe04d'); sfx.power(); g.cameras.main.shake(220, 0.008);
    if (h.who === 'gingerdread' || h.who === 'ramen') { sfx.pop(); this.wisps().forEach((f) => g.puff(f)); } if (h.who === 'mallowmaw') this.shield = 5; if (h.who === 'frostbite') { this.slow = 99; sfx.ice(); }
    g.dropHeart(x, FLOOR - 150);
  }
}
