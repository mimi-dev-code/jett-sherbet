import Phaser from 'phaser';
import { SS } from './art';
import { FONT } from './config';
import { type HeroDef, heroById } from './heroes';
import { levelById } from './level';
import { BossRig, HeroRig } from './rigs';
import { type Panel, type Picture, storyFor, twoLines } from './story';
import { view } from './view';
import * as audio from './audio';

/** Where the picture sits. The words go underneath. */
const X = 60, Y = 92, W = 1160, H = 440, FLOOR = Y + H - 26;
/** The story before each level: one big comic panel at a time. */
export class StoryScene extends Phaser.Scene {
  private hero!: HeroDef; private level!: string; private panels: Panel[] = []; private at = 0; private t = 0; private ready = 0;
  private things: Phaser.GameObjects.GameObject[] = []; private rigs: { destroy(): void }[] = []; private moves: ((dt: number) => void)[] = [];
  private inside!: Phaser.Display.Masks.GeometryMask; private words!: Phaser.GameObjects.Text; private hint!: Phaser.GameObjects.Text; private dots!: Phaser.GameObjects.Graphics;
  constructor() { super('story'); }
  create(data: { hero?: string; level?: string; at?: number }): void {
    this.hero = heroById(data.hero); this.level = levelById(data.level).id; this.panels = storyFor(this.level, this.hero); this.at = data.at ?? 0;
    this.t = 0; this.things = []; this.rigs = []; this.moves = [];
    if (!this.panels.length) { this.play(); return; }
    this.cameras.main.setScroll(-(view.w - 1280) / 2, -view.top).setBackgroundColor('#160834').fadeIn(300, 22, 8, 52);
    const refit = () => this.scene.restart({ hero: this.hero.id, level: this.level, at: this.at });
    this.game.events.once('view', refit);
    const g = this.make.graphics({}, false).fillStyle(0xffffff).fillRoundedRect(X, Y, W, H, 22);
    this.inside = g.createGeometryMask();
    // a comic page: dotted paper, a bold frame and a box for the words
    const page = this.add.graphics().setDepth(1), l = 640 - view.w / 2, top = -view.top;
    for (let y = 0; y < view.h; y += 26) for (let x = (y / 26) % 2 ? 13 : 0; x < view.w; x += 26) page.fillStyle(0x7a3fc0, 0.1 + 0.26 * (y / view.h)).fillCircle(l + x, top + y, 4.5);
    this.add.graphics().setDepth(50).lineStyle(12, 0x0d0420).strokeRoundedRect(X, Y, W, H, 22).lineStyle(5, 0xffffff).strokeRoundedRect(X, Y, W, H, 22);
    this.add.graphics().setDepth(50).fillStyle(0xfff6df).fillRoundedRect(X, 548, W, 122, 20).lineStyle(5, 0x0d0420).strokeRoundedRect(X, 548, W, 122, 20);
    this.words = this.add.text(640, 609, '', { fontFamily: FONT, fontSize: '35px', color: '#2a0a4e', align: 'center', wordWrap: { width: W - 70 }, lineSpacing: 4 }).setOrigin(0.5).setDepth(60);
    this.hint = this.add.text(640, 694, '', { fontFamily: FONT, fontSize: '25px', color: '#a8ffd8', stroke: '#160834', strokeThickness: 5 }).setOrigin(0.5).setDepth(60);
    this.dots = this.add.graphics().setDepth(60);
    this.add.text(X, 46, levelById(this.level).name, { fontFamily: FONT, fontSize: '32px', color: '#ffe9a0', stroke: '#160834', strokeThickness: 6 }).setOrigin(0, 0.5).setDepth(60);
    const skip = this.add.text(X + W, 46, 'SKIP  >>', { fontFamily: FONT, fontSize: '31px', color: '#ffffff', backgroundColor: '#d92d86' }).setPadding(36, 24, 36, 24).setOrigin(1, 0.5).setDepth(60).setInteractive({ useHandCursor: true });
    skip.on('pointerup', () => { if (this.ready <= 0) this.play(); });
    this.add.zone(640, 360, 2400, 1600).setDepth(0).setInteractive().on('pointerup', () => this.next());
    const kb = this.input.keyboard!, key = (e: KeyboardEvent) => { if (!e.repeat) this.next(); }, out = (e: KeyboardEvent) => { if (!e.repeat) this.play(); };
    kb.on('keydown-SPACE', key); kb.on('keydown-ENTER', key); kb.on('keydown-RIGHT', key); kb.on('keydown-ESC', out); kb.on('keydown-S', out); kb.on('keydown-M', () => audio.toggleMute());
    this.events.once('shutdown', () => { kb.removeAllListeners(); this.game.events.off('view', refit); this.inside.destroy(); g.destroy(); });
    audio.music('story'); this.show();
  }
  private play(): void { audio.sfx.check(); this.scene.start('game', { hero: this.hero.id, level: this.level }); }
  private next(): void {
    if (this.ready > 0) return;
    if (++this.at >= this.panels.length) this.play(); else this.show();
  }
  private show(): void {
    this.things.forEach((o) => o.destroy()); this.rigs.forEach((r) => r.destroy()); this.things = []; this.rigs = []; this.moves = [];
    // a short pause, so one tap never skips two panels
    this.ready = 0.35; this.t = 0;
    const p = this.panels[this.at], last = this.at === this.panels.length - 1;
    this.draw(p.picture); this.words.setText(twoLines(p.words)).setAlpha(0).setY(621);
    this.tweens.add({ targets: this.words, alpha: 1, y: 609, duration: 280 });
    this.hint.setText(last ? 'Tap or press Space to start!' : 'Tap or press Space for more');
    this.dots.clear(); this.panels.forEach((_, i) => this.dots.fillStyle(i === this.at ? 0xffe04d : 0x7a5ab8).fillCircle(640 + (i - (this.panels.length - 1) / 2) * 38, 46, i === this.at ? 11 : 8));
    if (/broken|mallowmaw|ramen/.test(p.picture)) audio.sfx.shadow(); else if (p.picture === 'dark') audio.sfx.sleep(); else audio.sfx.whisper();
    // the new panel slides into place
    this.cameras.main.scrollX += 46; this.tweens.add({ targets: this.cameras.main, scrollX: -(view.w - 1280) / 2, duration: 260, ease: 'Cubic.out' });
  }
  private put(key: string, x: number, y: number, scale = 1, depth = 20): Phaser.GameObjects.Image {
    const i = this.add.image(X + x, Y + y, key).setScale(scale).setDepth(depth).setMask(this.inside); this.things.push(i); return i;
  }
  /** A level's scenery, as a backdrop. */
  private place(prefix: string, shade = 0): void {
    for (const [i, k] of ['sky', 'far', 'mid'].entries()) this.put(prefix + k, 0, -165 + i * 4, W / 1280, 10 + i).setOrigin(0);
    if (shade) { const r = this.add.rectangle(X, Y, W, H, 0x0c0428, shade).setOrigin(0).setDepth(14).setMask(this.inside); this.things.push(r); }
    const g = this.add.graphics().setDepth(16).setMask(this.inside).fillStyle(0x1d0b3e).fillEllipse(640, Y + H + 34, W * 1.25, 150); this.things.push(g);
  }
  private heroAt(x: number, scale: number, face = 1): void {
    const rig = new HeroRig(this, this.hero, scale, 30); rig.place(X + x, FLOOR); rig.setMask(this.inside); this.rigs.push(rig);
    this.moves.push((dt) => rig.update(dt, X + x, FLOOR, { vx: 0, vy: 0, grounded: true, face, attack: -1, flat: false, dash: false }));
  }
  private float(i: Phaser.GameObjects.Image, by: number, speed = 2): Phaser.GameObjects.Image {
    const y = i.y, o = i.x; this.moves.push(() => { i.y = y + Math.sin(this.t * speed + o) * by; }); return i;
  }
  private villain(x: number, y: number, scale: number, depth = 18): void { this.float(this.put('st-shadow', x, y, scale, depth), 9, 1.3); }
  /** Little sparkles drifting up from a glowing thing. */
  private sparkle(x: number, y: number, tint: number[]): void {
    const e = this.add.particles(X + x, Y + y, 'dot', { speed: { min: 15, max: 70 }, lifespan: 1300, scale: { start: 0.8, end: 0 }, tint, blendMode: 'ADD', frequency: 70 }).setDepth(31).setMask(this.inside); this.things.push(e);
  }
  private draw(p: Picture): void {
    const gold = [0xffe66b, 0xffffff, 0xffb84d];
    if (p === 'broken') {
      this.put('st-space', 0, 0, 1, 10).setOrigin(0);
      for (const [i, x, y] of [[0, 130, 120], [1, 235, 335], [2, 60, 300]]) this.float(this.put('st-world' + i, x, y, 1.35 / SS, 15), 7, 1.1);
      const s = this.put('st-star', 520, 215, 0.95, 20); this.moves.push(() => { s.setRotation(Math.sin(this.t * 0.8) * 0.06).setScale(0.95 + Math.sin(this.t * 2) * 0.02); });
      for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.4, q = this.put('st-piece', 520, 215, 0.34 / SS, 21).setRotation(a * 2); this.moves.push(() => { const d = 165 + ((this.t * 26 + i * 31) % 150); q.setPosition(X + 520 + Math.cos(a) * d * 1.2, Y + 215 + Math.sin(a) * d).setAlpha(1 - (d - 165) / 170); q.rotation += 0.01; }); }
      this.villain(930, 235, 1.02);
    } else if (p === 'whisper') {
      this.place(''); this.heroAt(430, 3.1); this.float(this.put('st-shard', 700, 205, 2.4 / SS, 32), 10); this.sparkle(700, 205, gold);
    } else if (p === 'gingerdread') {
      this.place('', 0.25); this.heroAt(230, 1.7); this.float(this.put('st-shard', 335, 235, 1.1 / SS, 32), 8);
      const b = new BossRig(this, 1.36); b.c.setMask(this.inside); this.rigs.push({ destroy: () => b.c.destroy() });
      this.moves.push((dt) => b.update(dt, X + 850, FLOOR + 14, { walk: 0, arm: -0.4 + Math.sin(this.t * 1.5) * 0.12, lean: 0, crouch: 0, stunned: false, face: -1, flash: false }));
    } else if (p === 'hot') {
      this.place('', 0.2); this.heroAt(400, 3.1); this.float(this.put('st-piece', 640, 130, 1.25 / SS, 28), 7, 1.6);
      const red = this.put('glow', 800, 235, 3, 29).setTint(0xff3a1e).setBlendMode('ADD'), s = this.float(this.put('st-shard', 800, 235, 2.1 / SS, 32).setTint(0xffa07a), 6); this.moves.push(() => { red.setAlpha(0.7 + Math.sin(this.t * 3) * 0.25); s.setRotation(Math.sin(this.t * 9) * 0.05); }); this.sparkle(800, 235, [0xff5a2a, 0xffb52e, 0xffffff]);
    } else if (p === 'volcano') {
      this.place('v-'); this.heroAt(300, 2.5);
      const s = this.put('st-shard', 560, 220, 1.7 / SS, 32); this.moves.push(() => { const k = (Math.sin(this.t * 1.1 - 1.5) + 1) / 2; s.setPosition(X + 500 + k * 330, Y + 285 - k * 180).setScale((1.8 - k * 0.6) / SS); });
      for (let i = 0; i < 9; i++) this.put('dot', 520 + i * 36, 278 - i * 19, 0.9, 27).setAlpha(0.35 + i * 0.05).setTint(0xffe66b);
    } else if (p === 'mallowmaw') {
      this.place('v-', 0.42); this.villain(320, 215, 1.12);
      this.put('glow', 810, 270, 6, 19).setTint(0xff6a2a).setBlendMode('ADD').setAlpha(0.6); const f = this.put('m-fork', 960, 235, 1.35 / SS, 24).setOrigin(0.24, 0.5).setAngle(-68); void f;
      const m = this.put('m-body', 810, H - 14, 1.65 / SS, 22).setOrigin(0.5, 1).setFlipX(true); this.moves.push(() => m.setScale((1.65 - Math.sin(this.t * 3) * 0.025) / SS, (1.65 + Math.sin(this.t * 3) * 0.035) / SS)); this.put('m-hand', 960, 235, 1.35 / SS, 25);
    } else if (p === 'dark') {
      this.place('v-', 0.62); this.heroAt(400, 3.1); for (const i of [0, 1]) this.float(this.put('st-piece', 610 + i * 130, 110, 1.05 / SS, 28).setAlpha(0.85), 6, 1.4);
      const s = this.float(this.put('st-shard-sleep', 760, 300, 2.3 / SS, 32), 4, 1.1); this.moves.push(() => s.setRotation(0.12 + Math.sin(this.t) * 0.05));
      for (let i = 0; i < 3; i++) { const z = this.add.text(0, 0, 'z', { fontFamily: FONT, fontSize: '44px', color: '#cfc2ff' }).setDepth(33).setMask(this.inside); this.things.push(z); this.moves.push(() => { const k = (this.t * 0.35 + i / 3) % 1; z.setPosition(X + 830 + k * 90 + Math.sin(k * 9) * 8, Y + 250 - k * 150).setScale(0.6 + k * 0.7).setAlpha(Math.sin(k * Math.PI)); }); }
    } else if (p === 'petals') {
      this.place('s-'); this.heroAt(250, 2.6); this.put('glow', 740, 215, 5, 19).setTint(0xffb0dc).setBlendMode('ADD').setAlpha(0.55); this.float(this.put('st-shard-sleep', 740, 215, 1.7 / SS, 24), 4);
      for (let i = 0; i < 5; i++) { const q = this.put('petal', 0, 0, 1.75 / SS, 26); this.moves.push(() => { const a = this.t * 0.45 + (i / 5) * Math.PI * 2; q.setPosition(X + 740 + Math.cos(a) * 205, Y + 215 + Math.sin(a) * 138).setRotation(a + 1.2); }); }
    } else {
      this.place('s-', 0.38); this.villain(890, 175, 1.25, 17);
      this.put('d-torii', 610, H - 10, 1.75, 19).setOrigin(0.5, 1); this.put('seal', 610, H - 10, 0.9, 20).setOrigin(0.5, 1).setAlpha(0.75);
      const r = this.put('r-body', 880, H - 8, 1.18 / SS, 24).setOrigin(0.5, 1).setFlipX(true); this.moves.push(() => r.setRotation(Math.sin(this.t * 2) * 0.025)); this.put('chop', 720, 270, 1.2 / SS, 25).setAngle(-128); this.put('chop', 1040, 270, 1.2 / SS, 25).setAngle(-52);
      this.heroAt(230, 2);
    }
  }
  update(_: number, ms: number): void { const dt = Math.min(ms / 1000, 0.033); this.t += dt; this.ready -= dt; for (const m of this.moves) m(dt); this.hint?.setAlpha(0.8 + Math.sin(this.t * 3) * 0.2); }
}
