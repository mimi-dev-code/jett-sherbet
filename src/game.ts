import Phaser from 'phaser';
import { Backdrop, SS, groundTex, waferTex } from './art';
import { BOSS_HP, FONT, HERO, MOVE, TILE as T, VIEW_H, VIEW_W } from './config';
import * as L from './level';
import { Jumper, stepVx } from './movement';
import { Boss } from './boss';
import { HeroRig } from './rigs';
import { type HeroDef, heroById } from './heroes';
import { pickTarget, steer } from './aim';
import { savedHero } from './select';
import { view } from './view';
import * as audio from './audio';
import { type Save, loadSave } from './title';

const { sfx } = audio;
interface Foe { img: Phaser.GameObjects.Image; wings: Phaser.GameObjects.Image[]; kind: L.Foe['kind']; x: number; y: number; x0: number; range: number; dir: number; hp: number; t: number; stun: number }
interface Target { x: number; y: number; foe: Foe | null }
interface Ball { img: Phaser.GameObjects.Image; vx: number; vy: number; life: number; target: Foe | 'boss' | null }
interface Pickup { img: Phaser.GameObjects.Image; x: number; y: number; heart: boolean }
interface Pads { left: boolean; right: boolean; jump: boolean; hit: boolean; pow: boolean }
/** Touch buttons: distance in from the left or right edge, and up from the bottom. */
const BUTTONS = { left: [105, 110, '<'], right: [255, 110, '>'], jump: [-105, 130, 'JUMP'], hit: [-250, 85, 'HIT'], pow: [-200, 235, 'POP'] } as const;
const spot = (k: keyof typeof BUTTONS) => { const [x, y] = BUTTONS[k]; return { x: x > 0 ? view.left + x : view.w - view.right + x, y: view.h - view.bottom * 0.6 - y }; };

export class GameScene extends Phaser.Scene {
  private bg!: Backdrop; private rig!: HeroRig; private zone!: Phaser.GameObjects.Rectangle; private body!: Phaser.Physics.Arcade.Body;
  private jumper!: Jumper; private keys!: Record<string, Phaser.Input.Keyboard.Key>; private prev!: Pads;
  private foes: Foe[] = []; private pickups: Pickup[] = []; private flags: { img: Phaser.GameObjects.Image; x: number; y: number; on: boolean }[] = [];
  private jellies: Phaser.GameObjects.Image[] = []; private emitters!: Record<string, Phaser.GameObjects.Particles.ParticleEmitter>;
  private boss: Boss | null = null; private spawn = { x: 0, y: 0 };
  private face = 1; private attackT = -1; private struck = new Set<object>(); private invuln = 0; private dashT = 0; private flatT = 0; private knock = 0;
  private hero!: HeroDef; private balls: Ball[] = []; private reticle!: Phaser.GameObjects.Image; private maxHearts: number = HERO.hearts;
  private lives: number = HERO.hearts; private fizz = 0; private starCount = 0; private clock = 0; private dead = 0; private won = false; private paused = false;
  private hearts: Phaser.GameObjects.Image[] = []; private starIcon!: Phaser.GameObjects.Image; private hud!: Phaser.GameObjects.Graphics; private starText!: Phaser.GameObjects.Text; private popText!: Phaser.GameObjects.Text;
  private bossText!: Phaser.GameObjects.Text; private pauseUi!: Phaser.GameObjects.Container; private touchText: Partial<Record<keyof Pads, Phaser.GameObjects.Text>> = {}; private winUi: Phaser.GameObjects.Container | null = null; private touchUi: Partial<Record<keyof Pads, Phaser.GameObjects.Image>> = {};
  constructor() { super('game'); }
  get hx(): number { return this.zone.x; }

  create(data: { hero?: string }): void {
    this.hero = heroById(data.hero ?? savedHero());
    Object.assign(this, { balls: [], maxHearts: HERO.hearts, foes: [], pickups: [], flags: [], jellies: [], hearts: [], touchUi: {}, touchText: {}, winUi: null, boss: null, face: 1, attackT: -1, invuln: 0, dashT: 0, flatT: 0, knock: 0, lives: HERO.hearts, fizz: 40, starCount: 0, clock: 0, dead: 0, won: false, paused: false });
    this.prev = { left: false, right: false, jump: false, hit: false, pow: false };
    this.jumper = new Jumper();
    this.bg = new Backdrop(this);
    this.physics.world.resume();
    this.buildLevel();
    const q = new URLSearchParams(location.search), at = q.has('boss') ? 143 : Number(q.get('at') ?? 3);
    this.spawn = { x: at * T, y: L.ground.find((g) => at >= g.x && at < g.x + g.w)!.y * T };
    this.zone = this.add.rectangle(this.spawn.x, this.spawn.y - 40, 34, 78).setVisible(false);
    this.physics.add.existing(this.zone);
    this.body = this.zone.body as Phaser.Physics.Arcade.Body;
    this.body.setMaxVelocityY(MOVE.maxFall).setGravityY(MOVE.gravity);
    this.physics.add.collider(this.zone, this.solids);
    this.rig = new HeroRig(this, this.hero); this.rig.place(this.spawn.x, this.spawn.y);
    this.reticle = this.add.image(0, 0, 'aim').setScale(1 / SS).setTint(this.hero.color).setDepth(28).setVisible(false);
    const cam = this.cameras.main;
    this.setBounds();
    cam.startFollow(this.zone, true, 0.1, 0.1).fadeIn(500, 27, 11, 58);
    this.emitters = {
      dot: this.add.particles(0, 0, 'dot', { speed: { min: 60, max: 340 }, lifespan: 550, scale: { start: 0.9, end: 0 }, tint: [0x7df3ff, 0xff6fc0, 0xffe66b, 0xffffff], blendMode: 'ADD', emitting: false }).setDepth(30),
      crumb: this.add.particles(0, 0, 'crumb', { speed: { min: 80, max: 420 }, angle: { min: 200, max: 340 }, gravityY: 1100, rotate: { min: 0, max: 360 }, lifespan: 800, scale: { start: 1, end: 0.4 }, emitting: false }).setDepth(30),
    };
    this.buildHud();
    const refit = () => this.layout();
    this.game.events.on('view', refit); this.events.once('shutdown', () => this.game.events.off('view', refit));
    this.layout();
    const kb = this.input.keyboard!;
    this.keys = kb.addKeys('A,D,W,J,K,X,C,LEFT,RIGHT,UP,SPACE') as Record<string, Phaser.Input.Keyboard.Key>;
    const pause = () => this.setPaused(!this.paused), mute = () => { audio.toggleMute(); };
    kb.on('keydown-P', pause); kb.on('keydown-ESC', pause); kb.on('keydown-M', mute);
    kb.on('keydown', () => { audio.unlock(); }); this.input.on('pointerdown', () => audio.unlock());
    this.events.once('shutdown', () => { kb.removeAllListeners(); kb.removeAllKeys(true); });
    audio.unlock(); audio.music('calm');
    this.banner('CANDY WORLD: THE SUGAR PEAKS', '#ffe9a0');
  }

  private solids!: Phaser.Physics.Arcade.StaticGroup;
  private buildLevel(): void {
    this.solids = this.physics.add.staticGroup();
    const solid = (x: number, y: number, w: number, h: number, oneWay: boolean) => {
      const r = this.add.rectangle(x + w / 2, y + h / 2, w, h).setVisible(false);
      this.solids.add(r);
      if (oneWay) { const c = (r.body as Phaser.Physics.Arcade.StaticBody).checkCollision; c.down = c.left = c.right = false; }
    };
    L.ground.forEach((g, i) => { const x = g.x * T, y = g.y * T, w = g.w * T; groundTex(this, 'ground' + i, w, VIEW_H + 120 - y, i * 17 + 5); this.add.image(x - 8, y - 12, 'ground' + i).setOrigin(0); solid(x, y, w, 400, false); });
    L.platforms.forEach((p) => { const k = 'wafer' + p.w; waferTex(this, k, p.w * T); this.add.image(p.x * T - 6, p.y * T - 8, k).setOrigin(0); solid(p.x * T, p.y * T, p.w * T, 24, true); });
    L.spikes.forEach((s) => { for (let i = 0; i < s.w; i++) this.add.image((s.x + i + 0.5) * T, s.y * T - 4, 'spike').setOrigin(0.5, 1).setScale(1 / SS).setDepth(4); });
    this.jellies = L.jellies.map((j) => this.add.image(j.x * T, j.y * T, 'jelly').setOrigin(0.5, 1).setScale(1 / SS).setDepth(4));
    this.flags = L.checkpoints.map((c) => ({ img: this.add.image(c.x * T, c.y * T, 'check').setOrigin(0.5, 1).setScale(1 / SS).setDepth(3), x: c.x * T, y: c.y * T, on: false }));
    const pick = (p: { x: number; y: number }, heart: boolean) => { this.pickups.push({ img: this.add.image(p.x * T, p.y * T, heart ? 'heart' : 'star').setScale(1 / SS).setDepth(6), x: p.x * T, y: p.y * T, heart }); };
    L.stars().forEach((p) => pick(p, false)); L.hearts.forEach((p) => pick(p, true));
    L.foes.forEach((f, i) => {
      const x = f.x * T, y = f.y * T, sour = f.kind === 'sour';
      const wings = sour ? [-1, 1].map((d) => this.add.image(x, y, 'wing').setOrigin(0.95, 0.8).setScale(-d / SS, 1 / SS).setDepth(9)) : [];
      const img = this.add.image(x, y, sour ? 'sour' : 'gummy-' + ['red', 'green', 'orange'][i % 3]).setOrigin(0.5, sour ? 0.5 : 1).setScale(1 / SS).setDepth(10);
      this.foes.push({ img, wings, kind: f.kind, x, y, x0: x, range: f.range * T, dir: 1, hp: 2, t: i, stun: 0 });
    });
  }

  private buildHud(): void {
    const top = <O extends Phaser.GameObjects.Image | Phaser.GameObjects.Text | Phaser.GameObjects.Graphics>(o: O, d = 101): O => { o.setScrollFactor(0).setDepth(d); return o; };
    const text = (x: number, y: number, s: string, size: number) => top(this.add.text(x, y, s, { fontFamily: FONT, fontSize: `${size}px`, color: '#fff', stroke: '#2a0a4e', strokeThickness: 5 }));
    this.hud = top(this.add.graphics(), 100);
    for (let i = 0; i < HERO.bossHearts; i++) this.hearts.push(top(this.add.image(50 + i * 48, 44, 'heart')).setScale(1 / SS));
    this.popText = text(28, 98, 'POP', 15);
    this.starIcon = top(this.add.image(1130, 44, 'star')).setScale(0.6); this.starText = text(1156, 29, '0', 27);
    this.bossText = text(640, 640, 'LORD GINGERDREAD', 20).setOrigin(0.5).setVisible(false);
    const shade = this.add.rectangle(640, 360, 2000, 1200, 0x14052e, 0.7);
    const t = this.add.text(640, 340, 'PAUSED\n\nPress P to keep playing', { fontFamily: FONT, fontSize: '40px', color: '#ffe3f4', align: 'center' }).setOrigin(0.5);
    this.pauseUi = this.add.container(0, 0, [shade, t]).setScrollFactor(0, 0, true).setDepth(200).setVisible(false);
    if (this.sys.game.device.input.touch) for (const k of Object.keys(BUTTONS) as (keyof Pads)[]) {
      const label = BUTTONS[k][2], { x, y } = spot(k);
      this.touchUi[k] = top(this.add.image(x, y, 'pad'), 110).setScale(1 / SS).setTint(k === 'pow' ? 0x7df3ff : 0xffb0dc).setAlpha(0.9);
      this.touchText[k] = top(this.add.text(x, y, label, { fontFamily: FONT, fontSize: label.length > 1 ? '26px' : '46px', color: '#fff', stroke: '#2a0a4e', strokeThickness: 5 }), 111).setOrigin(0.5);
    }
  }
  /** The camera shows the whole height of the level, and exactly the arena during the boss fight. */
  private setBounds(): void {
    const cam = this.cameras.main;
    if (this.boss) cam.setBounds(L.ARENA.x * T - (view.w - VIEW_W) / 2, -view.top, view.w, view.h);
    else cam.setBounds(0, -view.top, L.LEVEL_W * T, view.h);
  }
  /** Puts everything on the screen's edges in the right place for its shape. */
  private layout(): void {
    const l = view.left, r = view.w - view.right;
    this.bg.fit(); this.setBounds();
    this.hearts.forEach((h, i) => h.setPosition(l + 50 + i * 48, 44));
    this.popText.setPosition(l + 28, 98); this.starIcon.setPosition(r - 150, 44); this.starText.setPosition(r - 124, 29);
    this.bossText.setPosition(view.w / 2, view.h - 80);
    for (const c of [this.pauseUi, this.winUi]) c?.setPosition((view.w - VIEW_W) / 2, (view.h - VIEW_H) / 2);
    for (const k of Object.keys(this.touchUi) as (keyof Pads)[]) { const p = spot(k); this.touchUi[k]!.setPosition(p.x, p.y); this.touchText[k]!.setPosition(p.x, p.y); }
  }
  private setPaused(p: boolean): void {
    if (this.won) return;
    this.paused = p; this.pauseUi.setVisible(p);
    if (p) this.physics.world.pause(); else this.physics.world.resume();
  }
  banner(s: string, color: string): void {
    const t = this.add.text(view.w / 2, view.top * 0.6 + 190, s, { fontFamily: FONT, fontSize: '42px', color, stroke: '#2a0a4e', strokeThickness: 9 }).setOrigin(0.5).setScrollFactor(0).setDepth(120).setScale(0.6).setAlpha(0);
    this.tweens.add({ targets: t, scale: 1, alpha: 1, duration: 260, ease: 'Back.out', hold: 1400, yoyo: true, onComplete: () => t.destroy() });
  }
  burst(kind: 'dot' | 'crumb', x: number, y: number, n: number): void { this.emitters[kind].explode(n, x, y); }
  /** A second chance, halfway through the boss fight. */
  dropHeart(): void {
    const x = (L.ARENA.x + L.ARENA.w / 2) * T, y = 8 * T;
    if (!this.pickups.some((p) => p.heart && p.x === x)) this.pickups.push({ img: this.add.image(x, y, "heart").setScale(1 / SS).setDepth(6), x, y, heart: true });
  }
  /** Does this box overlap Jett? */
  touches(x: number, y: number, w: number, h: number): boolean {
    const z = this.zone;
    return z.x + 14 > x && z.x - 14 < x + w && z.y + 36 > y && z.y - 34 < y + h;
  }

  private read(): Pads {
    const k = this.keys, d = (...n: string[]) => n.some((i) => k[i].isDown);
    const p: Pads = { left: d('A', 'LEFT'), right: d('D', 'RIGHT'), jump: d('SPACE', 'W', 'UP'), hit: d('J', 'X'), pow: d('K', 'C') };
    for (const t of this.input.manager.pointers) if (t.isDown && t.wasTouch) {
      if (t.x < view.w / 2) p[t.x < view.left + 180 ? 'left' : 'right'] = true;
      else p[(['jump', 'hit', 'pow'] as const).reduce((a, b) => { const m = spot(a), n = spot(b); return Math.hypot(t.x - m.x, t.y - m.y) < Math.hypot(t.x - n.x, t.y - n.y) ? a : b; })] = true;
    }
    return p;
  }

  update(time: number, ms: number): void {
    const dt = Math.min(ms / 1000, 0.033), now = this.read(), old = this.prev;
    this.prev = now;
    this.bg.update(this.cameras.main.scrollX, time / 1000);
    if (this.paused) return;
    if (!this.won) this.clock += dt;
    if (this.dead > 0) { this.dead -= dt; if (this.dead <= 0) this.respawn(true); this.draw(dt); return; }
    this.moveHero(dt, now, old);
    this.updateFoes(dt);
    this.updateThings(dt, time);
    if (!this.boss && !this.won && this.hx > (L.ARENA.x + 4) * T) this.startBoss();
    this.boss?.update(dt);
    this.fight();
    this.updateBalls(dt);
    this.draw(dt);
  }

  private moveHero(dt: number, now: Pads, old: Pads): void {
    const b = this.body, grounded = b.blocked.down || b.touching.down;
    this.invuln -= dt; this.knock -= dt;
    if (this.flatT > 0) { this.flatT -= dt; if (this.flatT <= 0) this.burst('dot', this.hx, this.zone.y, 14); }
    const dir = this.won ? 0 : Number(now.right) - Number(now.left), flat = this.flatT > 0;
    if (this.dashT > 0) {
      this.dashT -= dt; b.setVelocity(this.face * HERO.dashSpeed, 0); this.burst('dot', this.hx - this.face * 20, this.zone.y, 5);
      if (this.dashT <= 0) { this.flatT = HERO.flatTime; b.setVelocityX(this.face * MOVE.flatSpeed); }
    } else {
      if (this.knock <= 0) { if (dir) this.face = dir; b.setVelocityX(stepVx(b.velocity.x, dir, flat ? MOVE.flatSpeed : this.hero.speed, grounded, dt)); }
      const j = this.jumper.update(dt, grounded, !this.won && now.jump && !old.jump, !flat);
      if (j === 'jump') { b.setVelocityY(-this.hero.jump); sfx.jump(); this.burst('dot', this.hx, this.zone.y + 38, 5); }
      if (j === 'double') { b.setVelocityY(-this.hero.doubleJump); sfx.double(); this.burst('dot', this.hx, this.zone.y + 38, 16); }
      if (!now.jump && old.jump && b.velocity.y < -200) b.setVelocityY(b.velocity.y * MOVE.jumpCut);
      if (now.pow && !old.pow && this.fizz >= HERO.fizzMax && !flat && !this.won) { this.special(); }
    }
    if (this.attackT >= 0) { this.attackT += dt / this.hero.cooldown; if (this.attackT >= 1) this.attackT = -1; }
    else if (now.hit && !old.hit && this.dashT <= 0 && !this.won) {
      this.attackT = 0; this.struck.clear();
      if (this.hero.wand) { this.hero.wand.freeze ? sfx.ice() : sfx.zap(); this.shoot(0); } else this.swoosh();
    }
    const z = this.zone, lo = this.boss ? L.ARENA.x * T + 24 : 24, hi = this.boss ? (L.ARENA.x + L.ARENA.w) * T - 24 : L.LEVEL_W * T - 24;
    if (z.x < lo || z.x > hi) { const c = Phaser.Math.Clamp(z.x, lo, hi), vy = b.velocity.y; b.x = c - b.halfWidth; z.x = c; b.velocity.set(0, vy); }
    if (z.y > VIEW_H + 140) { this.lives--; sfx.hurt(); if (this.lives <= 0) this.die(); else this.respawn(false); }
  }

  private swoosh(): void {
    sfx.swing();
    const s = this.add.image(this.hx + this.face * 34, this.zone.y - 6, 'slash').setBlendMode('ADD').setDepth(26).setTint(this.hero.color).setScale(this.face * 0.8, 0.8);
    this.tweens.add({ targets: s, alpha: 0, x: s.x + this.face * 26, duration: 210, onComplete: () => s.destroy() });
  }
  /** Everything aim assist could lock on to. */
  private targets(): Target[] {
    const cam = this.cameras.main.scrollX;
    const t: Target[] = this.foes.filter((f) => f.img.x > cam - 20 && f.img.x < cam + view.w + 20).map((f) => ({ x: f.img.x, y: f.img.y - (f.kind === 'gummy' ? 30 : 0), foe: f }));
    if (this.boss?.alive && this.boss.state !== 'drop') t.push({ x: this.boss.x, y: this.boss.y - 105, foe: null });
    return t;
  }
  /** Fires one ball. Aim assist points it at the best target; a spread fans several out. */
  private shoot(spread: number): void {
    const w = this.hero.wand!, from = { x: this.hx + this.face * 40, y: this.zone.y - 10 }, t = pickTarget({ x: this.hx, y: this.zone.y - 10 }, this.face, this.targets());
    let a = t ? Math.atan2(t.y - from.y, t.x - from.x) : this.face > 0 ? 0 : Math.PI;
    a = t && (t.x - from.x) * this.face < 20 ? (this.face > 0 ? 0 : Math.PI) : a;
    const img = this.add.image(from.x, from.y, w.ball).setScale(1 / SS).setDepth(27).setBlendMode('NORMAL');
    this.balls.push({ img, vx: Math.cos(a + spread) * w.speed, vy: Math.sin(a + spread) * w.speed, life: 1.15, target: t ? t.foe ?? 'boss' : null });
    this.burst('dot', from.x, from.y, 4);
  }
  private updateBalls(dt: number): void {
    const w = this.hero.wand;
    if (!w) return;
    const all = this.targets(), aim = this.won ? null : pickTarget({ x: this.hx, y: this.zone.y - 10 }, this.face, all);
    this.reticle.setVisible(!!aim);
    if (aim) { this.reticle.setPosition(aim.x, aim.y).setScale((aim.foe ? 1 : 1.7) / SS); this.reticle.rotation += dt * 2; }
    this.balls = this.balls.filter((b) => {
      let t = b.target ? all.find((o) => (o.foe ?? 'boss') === b.target) : undefined;
      // lost its target, or never had one: look for another on the way
      if (!t) { t = pickTarget(b.img, Math.sign(b.vx) || 1, all) ?? undefined; b.target = t ? t.foe ?? 'boss' : null; }
      if (t) { const v = steer(b.vx, b.vy, { x: t.x - b.img.x, y: t.y - b.img.y }, w.turn, dt); b.vx = v.vx; b.vy = v.vy; }
      b.img.x += b.vx * dt; b.img.y += b.vy * dt; b.img.rotation += 9 * dt; b.life -= dt;
      if (Math.random() < 0.5) this.burst('dot', b.img.x, b.img.y, 1);
      const r = new Phaser.Geom.Rectangle(b.img.x - 13, b.img.y - 13, 26, 26), hit = Phaser.Geom.Intersects.RectangleToRectangle;
      let gone = b.life <= 0 || L.ground.some((g) => b.img.x > g.x * T && b.img.x < (g.x + g.w) * T && b.img.y > g.y * T + 4);
      let landed = false;
      const foe = gone ? undefined : this.foes.find((f) => hit(r, this.foeRect(f)));
      if (foe) { gone = landed = true; foe.stun = Math.max(foe.stun, w.freeze); this.hitFoe(foe, this.hero.damage); }
      else if (!gone && this.boss?.alive && hit(r, this.boss.rect())) { gone = landed = true; this.boss.hurt(this.hero.damage); if (w.freeze) this.boss.chill = 1.2; }
      if (gone) { if (landed) this.fizz = Math.min(HERO.fizzMax, this.fizz + 9); this.burst('dot', b.img.x, b.img.y, 10); b.img.destroy(); }
      return !gone;
    });
  }
  /** Each hero's big move. Everyone goes flat afterwards. */
  private special(): void {
    const cam = this.cameras.main, y = this.zone.y;
    this.fizz = 0; this.attackT = -1; this.struck.clear(); sfx.pop(); this.burst('dot', this.hx, y, 40);
    if (this.hero.id === 'jett') { this.dashT = HERO.dashTime; cam.shake(160, 0.006); return; }
    this.flatT = HERO.flatTime; this.attackT = 0; this.invuln = Math.max(this.invuln, 0.5);
    if (this.hero.id === 'luna') { for (let i = 0; i < 7; i++) this.shoot((i - 3) * 0.42); return; }
    const ice = this.hero.id === 'pip', range = ice ? VIEW_W : 290;
    const ring = this.add.image(this.hx, y, 'ring').setTint(this.hero.color).setBlendMode('ADD').setDepth(29).setScale(0.1);
    this.tweens.add({ targets: ring, scale: ice ? 6 : 2, alpha: 0, duration: ice ? 650 : 380, onComplete: () => ring.destroy() });
    cam.shake(260, ice ? 0.005 : 0.014); if (!ice) sfx.slam();
    for (const t of this.targets()) if (Math.hypot(t.x - this.hx, t.y - y) < range) {
      if (t.foe) { if (ice) t.foe.stun = 3; this.hitFoe(t.foe, ice ? 1 : HERO.dashDamage); }
      else { this.boss!.hurt(ice ? 3 : 5); if (ice) this.boss!.chill = 4; }
    }
  }

  /** Works out what a blade or dash is hitting. */
  private fight(): void {
    const dash = this.dashT > 0, swing = !this.hero.wand && this.attackT >= 0 && this.attackT < 0.65;
    if (!dash && !swing) return;
    const r = dash ? new Phaser.Geom.Rectangle(this.hx - 55, this.zone.y - 50, 110, 95) : new Phaser.Geom.Rectangle(this.face > 0 ? this.hx - 12 : this.hx + 12 - this.hero.reach, this.zone.y - 58, this.hero.reach, 100);
    const dmg = dash ? HERO.dashDamage : this.hero.damage, hit = Phaser.Geom.Intersects.RectangleToRectangle;
    const gain = () => { if (!dash) this.fizz = Math.min(HERO.fizzMax, this.fizz + HERO.fizzPerHit); };
    for (const f of [...this.foes]) if (!this.struck.has(f) && hit(r, this.foeRect(f))) { this.struck.add(f); this.hitFoe(f, dmg); gain(); }
    if (this.boss?.alive && !this.struck.has(this.boss) && hit(r, this.boss.rect())) { this.struck.add(this.boss); this.boss.hurt(dmg); gain(); }
  }
  private foeRect(f: Foe): Phaser.Geom.Rectangle { return f.kind === 'gummy' ? new Phaser.Geom.Rectangle(f.x - 25, f.y - 58, 50, 58) : new Phaser.Geom.Rectangle(f.img.x - 24, f.img.y - 22, 48, 44); }
  private hitFoe(f: Foe, n: number): void {
    f.hp -= n; f.stun = Math.max(f.stun, 0.35); sfx.hit(); this.burst('dot', f.img.x, f.img.y - 20, 12);
    f.img.setTintFill(0xffffff); this.time.delayedCall(70, () => f.img.active && (f.stun > 0.4 ? f.img.setTint(0x8fdcff) : f.img.clearTint()));
    if (f.hp <= 0) { this.burst('dot', f.img.x, f.img.y - 20, 26); f.img.destroy(); f.wings.forEach((w) => w.destroy()); this.foes = this.foes.filter((o) => o !== f); this.cameras.main.shake(80, 0.003); }
  }
  private updateFoes(dt: number): void {
    for (const f of [...this.foes]) {
      const was = f.stun; f.stun -= dt;
      if (was > 0 && f.stun <= 0) f.img.clearTint();
      if (f.stun <= 0.3) f.t += dt; // frozen foes hang still
      if (f.stun <= 0) { f.x += f.dir * (f.kind === 'gummy' ? 75 : 110) * dt; if (Math.abs(f.x - f.x0) > f.range) { f.x = f.x0 + Math.sign(f.x - f.x0) * f.range; f.dir *= -1; } }
      if (f.kind === 'gummy') { const h = Math.abs(Math.sin(f.t * 6)); f.img.setPosition(f.x, f.y - h * 7).setScale((f.dir * (1.06 - h * 0.1)) / SS, (0.94 + h * 0.12) / SS); }
      else { f.img.setPosition(f.x, f.y + Math.sin(f.t * 2.4) * 55); f.wings.forEach((w, i) => w.setPosition(f.img.x + (i ? 13 : -13), f.img.y - 6).setRotation(Math.sin(f.t * 24) * 0.55 * (i ? -1 : 1))); }
      const r = this.foeRect(f), z = this.zone;
      if (this.dashT > 0 || !this.touches(r.x, r.y, r.width, r.height)) continue;
      if (this.body.velocity.y > 60 && z.y + 38 < r.centerY + 10) { this.body.setVelocityY(-620); this.jumper.refresh(); this.hitFoe(f, 1); }
      else if (f.stun <= 0) this.hurt(r.centerX);
    }
  }

  private updateThings(dt: number, time: number): void {
    const z = this.zone;
    this.pickups = this.pickups.filter((p) => {
      p.img.y = p.y + Math.sin(time / 300 + p.x) * 4;
      if (!p.heart) p.img.scaleX = Math.cos(time / 380 + p.x * 0.01) / SS;
      if (Math.abs(z.x - p.x) > 36 || Math.abs(z.y - p.y) > 56 || (p.heart && this.lives >= this.maxHearts)) return true;
      if (p.heart) { this.lives++; sfx.check(); } else { this.starCount++; this.fizz = Math.min(HERO.fizzMax, this.fizz + HERO.fizzPerStar); sfx.star(); }
      this.burst('dot', p.x, p.y, 8); p.img.destroy();
      return false;
    });
    for (const f of this.flags) if (!f.on && Math.abs(z.x - f.x) < 40 && Math.abs(z.y - f.y) < 160) { f.on = true; f.img.setTexture('check-on'); this.spawn = { x: f.x, y: f.y }; sfx.check(); this.burst('dot', f.x, f.y - 100, 30); this.banner('CHECKPOINT!', '#a8ffd8'); }
    for (const j of this.jellies) if (Math.abs(z.x - j.x) < 50 && z.y + 39 > j.y - 38 && z.y < j.y && this.body.velocity.y >= 0) {
      this.body.setVelocityY(-1180); this.jumper.refresh(); sfx.boing(); j.setScale(1.25 / SS, 0.5 / SS); this.tweens.add({ targets: j, scaleX: 1 / SS, scaleY: 1 / SS, duration: 600, ease: 'Elastic.out' });
    }
    for (const s of L.spikes) if (this.touches(s.x * T + 8, s.y * T - 26, s.w * T - 16, 26)) this.hurt(z.x + this.face * 10);
    void dt;
  }

  hurt(fromX: number): void {
    if (this.invuln > 0 || this.dashT > 0 || this.dead > 0 || this.won) return;
    this.lives--; this.invuln = HERO.invuln; this.knock = 0.22; this.attackT = -1; sfx.hurt();
    this.body.setVelocity(this.hx < fromX ? -330 : 330, -420);
    this.cameras.main.shake(180, 0.009); this.cameras.main.flash(120, 255, 90, 140);
    if (this.lives <= 0) this.die();
  }
  private die(): void { this.lives = 0; this.dead = 1.1; this.rig.c.setVisible(false); this.body.setVelocity(0, 0); this.body.enable = false; this.burst('dot', this.hx, Math.min(this.zone.y, 690), 60); sfx.pop(); }
  private respawn(full: boolean): void {
    if (full) {
      this.maxHearts = this.lives = HERO.hearts;
      if (this.boss) { this.boss.destroy(); this.boss = null; this.setBounds(); audio.music('calm'); }
    }
    this.body.enable = true; this.body.reset(this.spawn.x, this.spawn.y - 40); this.rig.place(this.spawn.x, this.spawn.y); this.rig.c.setVisible(true);
    this.invuln = 1.5; this.flatT = this.dashT = 0; this.attackT = -1;
    this.cameras.main.fadeIn(300, 27, 11, 58);
  }

  private startBoss(): void { this.boss = new Boss(this); this.maxHearts = this.lives = HERO.bossHearts; this.burst('dot', this.hx, this.zone.y - 30, 24); this.setBounds(); audio.music('boss'); }
  bossDown(): void {
    const b = this.boss!; this.won = true; this.invuln = 99;
    for (let i = 0; i < 6; i++) this.time.delayedCall(i * 230, () => { this.burst('crumb', b.x + Phaser.Math.Between(-60, 60), b.y - Phaser.Math.Between(20, 200), 24); sfx.slam(); this.cameras.main.shake(200, 0.01); });
    this.tweens.add({ targets: b.rig.c, angle: 80, alpha: 0, y: b.y + 30, duration: 1500, ease: 'Quad.in' });
    this.time.delayedCall(1900, () => this.showWin());
  }
  private showWin(): void {
    audio.music('calm'); sfx.win();
    const old = loadSave(), time = this.clock;
    const best: Save = { stars: Math.max(old?.stars ?? 0, this.starCount), time: Math.min(old?.time ?? Infinity, time) };
    try { localStorage.setItem('jett-world1', JSON.stringify(best)); } catch { /* private browsing: play on without saving */ }
    const shade = this.add.rectangle(640, 360, 2000, 1200, 0x14052e, 0.65);
    const t = (y: number, s: string, size: number, color: string) => this.add.text(640, y, s, { fontFamily: FONT, fontSize: `${size}px`, color, align: 'center', stroke: '#2a0a4e', strokeThickness: 8 }).setOrigin(0.5);
    const total = L.stars().length;
    const ui = this.winUi = this.add.container(0, 0, [shade, t(210, 'CANDY WORLD SAVED!', 66, '#ffe04d'), t(310, 'You won the first piece of the Shattered Star', 28, '#ffc2ea'), t(395, `Stars ${this.starCount} / ${total}      Time ${time.toFixed(1)}s`, 34, '#ffffff'), t(520, 'Press SPACE or tap', 28, '#a8ffd8')]).setScrollFactor(0, 0, true).setDepth(150).setAlpha(0);
    this.layout();
    this.tweens.add({ targets: ui, alpha: 1, duration: 500 });
    this.time.delayedCall(700, () => { const go = () => this.scene.start('title'); this.input.keyboard!.once('keydown-SPACE', go); this.input.once('pointerup', go); });
  }

  private draw(dt: number): void {
    const b = this.body, flat = this.flatT > 0;
    if (this.dead <= 0) {
      this.rig.c.setAlpha(this.invuln > 0 && !this.won && Math.floor(this.invuln * 14) % 2 ? 0.35 : 1);
      this.rig.update(dt, this.hx, this.zone.y + 39, { vx: b.velocity.x, vy: b.velocity.y, grounded: b.blocked.down || b.touching.down, face: this.face, attack: this.attackT, flat, dash: this.dashT > 0 });
    }
    this.hearts.forEach((h, i) => h.setTexture(i < this.lives ? 'heart' : 'heart-off').setVisible(i < this.maxHearts));
    this.starText.setText(String(this.starCount));
    const full = this.fizz >= HERO.fizzMax, g = this.hud.clear(), l = view.left, bx = view.w / 2 - 640, by = view.h - 720;
    g.fillStyle(0x1f0b45, 0.72).fillRoundedRect(l + 16, 14, 32 + this.maxHearts * 48, 112, 20).fillRoundedRect(view.w - view.right - 176, 14, 160, 60, 20);
    g.fillStyle(0x12042c).fillRoundedRect(l + 28, 76, 152, 16, 8).fillStyle(flat ? 0x8a7a9a : full ? 0x7df3ff : 0xff5fb4).fillRoundedRect(l + 28, 76, Math.max(16, 152 * (flat ? this.flatT / HERO.flatTime : this.fizz / HERO.fizzMax)), 16, 8).fillStyle(0xffffff, 0.45).fillRoundedRect(l + 34, 79, 140, 4, 2);
    this.popText.setText(flat ? 'FLAT...' : full ? this.hero.special + ' READY!' : 'FIZZ').setColor(full ? '#7df3ff' : '#ffc2ea');
    this.touchUi.pow?.setAlpha(full ? 1 : 0.5);
    const boss = this.boss?.alive ? this.boss : null; this.bossText.setVisible(!!boss);
    if (boss) g.fillStyle(0x12042c, 0.85).fillRoundedRect(bx + 336, by + 658, 608, 26, 13).fillStyle(boss.angry ? 0xff3a2e : 0xff9a3d).fillRoundedRect(bx + 340, by + 662, Math.max(18, (600 * boss.hp) / BOSS_HP), 18, 9).fillStyle(0xffffff, 0.35).fillRoundedRect(bx + 350, by + 665, 580, 4, 2);
  }
}
