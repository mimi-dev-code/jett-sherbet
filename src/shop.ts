import Phaser from 'phaser';
import { Backdrop, SS } from './art';
import * as audio from './audio';
import { FONT } from './config';
import { HEROES } from './heroes';
import { HeroRig } from './rigs';
import { savedHero } from './select';
import { Trail } from './trail';
import { view } from './view';
import { SCARVES, type Style, TRAILS, UPGRADES, buyUpgrade, keep, nextCost, owns, step, wallet, wear } from './wallet';

const TABS = ['UPGRADES', 'SCARVES', 'TRAILS'], TABKEY = ['Digit1', 'Digit2', 'Digit3'], LEFT = 430, WIDE = 810, TOP = 184, FEET = 508;
interface Cell { x: number; y: number; w: number; h: number; go: () => void }
export interface ShopData { back?: string; data?: object; hero?: number; tab?: number }

/** Spend the stars you have found: make heroes better, or just more stylish. */
export class ShopScene extends Phaser.Scene {
  private bg!: Backdrop; private g!: Phaser.GameObjects.Graphics; private rig!: HeroRig; private trail!: Trail; private hero = 0; private tab = 0; private pick = 0; private t = 0; private last = 0;
  private cells: Cell[] = []; private bits: Phaser.GameObjects.GameObject[] = []; private jarText!: Phaser.GameObjects.Text; private note!: Phaser.GameObjects.Text; private sparks!: Phaser.GameObjects.Particles.ParticleEmitter; private from!: ShopData;
  constructor() { super('shop'); }
  create(data: ShopData): void {
    this.from = data; this.t = this.last = 0; this.pick = 0; this.bits = []; this.cells = []; this.hero = data.hero ?? HEROES.findIndex((h) => h.id === savedHero()); this.tab = data.tab ?? 0;
    this.cameras.main.setScroll(-(view.w - 1280) / 2, -view.top);
    const refit = () => this.scene.restart({ ...this.from, hero: this.hero, tab: this.tab }); this.game.events.once('view', refit);
    this.bg = new Backdrop(this); this.g = this.add.graphics().setDepth(61);
    const l0 = 640 - view.w / 2 + view.left, r0 = 640 + view.w / 2 - view.right;
    this.text(640, 62, 'STAR SHOP', 50, '#ffe9a0');
    this.button(l0 + 20, 62, '< BACK', () => this.leave()).setOrigin(0, 0.5);
    this.jarText = this.text(r0 - 30, 62, '', 38, '#ffe04d').setOrigin(1, 0.5);
    this.sparks = this.add.particles(0, 0, 'dot', { speed: { min: 90, max: 420 }, lifespan: 700, scale: { start: 1.1, end: 0 }, tint: [0xffe04d, 0xff8fd0, 0x7df3ff], blendMode: 'ADD', emitting: false }).setDepth(90);
    TABS.forEach((_, i) => this.zone(LEFT + 130 + i * 275, 132, 262, 60, () => this.turn(i)));
    this.button(98, 584, '<', () => this.swap(-1)); this.button(342, 584, '>', () => this.swap(1));
    this.note = this.text(640, 678, '', 24, '#ffffff');
    const kb = this.input.keyboard!; kb.on('keydown', (e: KeyboardEvent) => this.key(e));
    this.events.once('shutdown', () => { kb.removeAllListeners(); this.game.events.off('view', refit); });
    audio.music('menu'); this.dress(); this.fill();
    const w = wallet(), touch = this.sys.game.device.input.touch; if (w.gift) { this.say(`Surprise! We put ${w.gift} stars in your jar for the levels you already beat!`, '#a8ffd8'); keep({ ...w, gift: undefined }); }
    else this.say(touch ? 'Tap something to buy it. Find more stars in the levels!' : 'Arrow keys to look, Space to buy, 1 2 3 to change page', '#ffffff');
  }
  private text(x: number, y: number, s: string, size: number, color: string): Phaser.GameObjects.Text { return this.add.text(x, y, s, { fontFamily: FONT, fontSize: `${size}px`, color, align: 'center', stroke: '#1a0636', strokeThickness: 5 }).setOrigin(0.5).setDepth(75); }
  private button(x: number, y: number, s: string, f: () => void): Phaser.GameObjects.Text { return this.text(x, y, s, 26, '#ffffff').setPadding(22, 14, 22, 14).setBackgroundColor('#d92d86').setInteractive({ useHandCursor: true }).on('pointerup', f); }
  private zone(x: number, y: number, w: number, h: number, f: () => void): Phaser.GameObjects.Zone { return this.add.zone(x, y, w, h).setInteractive({ useHandCursor: true }).on('pointerup', f); }
  private say(s: string, color: string): void { this.note.setText(s).setColor(color).setScale(1); this.note.setScale(Math.min(1, 1220 / this.note.width)); }
  private leave(): void { audio.sfx.star(); this.scene.start(this.from.back ?? 'levels', this.from.data ?? {}); }
  private turn(i: number): void { this.tab = (i + 3) % 3; this.pick = 0; audio.unlock(); audio.sfx.star(); this.fill(); }
  private swap(d: number): void { this.hero = (this.hero + d + HEROES.length) % HEROES.length; audio.unlock(); audio.sfx.star(); this.dress(); this.fill(); }
  /** Puts the hero in the window, wearing what you have chosen. */
  private dress(): void { this.rig?.destroy(); this.trail?.destroy(); this.rig = new HeroRig(this, HEROES[this.hero], 2.1, 74); this.rig.place(230, FEET); this.trail = new Trail(this, wallet().trail, 73); }
  private key(e: KeyboardEvent): void {
    // the engine can hand over one press twice, and nobody should pay twice
    if (e.timeStamp <= this.last) return; this.last = e.timeStamp;
    const k = e.code, dx = ['ArrowRight', 'KeyD'].includes(k) ? 1 : ['ArrowLeft', 'KeyA'].includes(k) ? -1 : 0, dy = ['ArrowDown', 'KeyS'].includes(k) ? 1 : ['ArrowUp', 'KeyW'].includes(k) ? -1 : 0, n = this.cells.length;
    if (TABKEY.includes(k)) this.turn(TABKEY.indexOf(k)); else if (k === 'Escape') this.leave();
    else if (dx && !this.tab) this.swap(dx); else if (dx || dy) { this.pick = (this.pick + (this.tab ? dx + dy * 3 : dy) + n) % n; audio.sfx.star(); }
    else if (['Space', 'Enter', 'NumpadEnter'].includes(k) && !e.repeat) this.cells[this.pick].go();
  }
  /** Draws this page of the shop again. */
  private fill(): void {
    this.bits.forEach((b) => b.destroy()); this.bits = []; this.cells = []; const w = wallet(), h = HEROES[this.hero];
    const text = (x: number, y: number, s: string, size: number, color: string, most = 0) => { const t = this.text(x, y, s, size, color); if (most) t.setScale(Math.min(1, most / t.width)); this.bits.push(t); return t; };
    const cell = (c: Cell) => { const i = this.cells.push(c) - 1; this.bits.push(this.zone(c.x + c.w / 2, c.y + c.h / 2, c.w, c.h, () => { this.pick = i; c.go(); })); };
    this.jarText.setText(`★ ${w.stars}`); TABS.forEach((s, i) => text(LEFT + 130 + i * 275, 132, s, 26, i === this.tab ? '#2a0a4e' : '#ffffff').setStroke(i === this.tab ? '#ffe04d' : '#1a0636', i === this.tab ? 0 : 5));
    text(220, 584, h.name.split(' ')[0], 34, h.css, 170); text(220, 626, h.title, 19, '#ffffff', 330);
    if (!this.tab) UPGRADES.forEach((u, i) => {
      const y = TOP + i * 118, c = nextCost(w, h.id, u.id);
      text(LEFT + 26, y + 32, u.name, 29, '#ffe9a0').setOrigin(0, 0.5); text(LEFT + 26, y + 72, u.about, 22, '#ffffff').setOrigin(0, 0.5);
      text(LEFT + WIDE - 110, y + 52, c === null ? 'MAX!' : `★ ${c}`, 30, c === null ? '#a8ffd8' : c <= w.stars ? '#ffe04d' : '#b49ad0');
      cell({ x: LEFT, y, w: WIDE, h: 106, go: () => this.pay(buyUpgrade(wallet(), h.id, u.id), c, `${h.name.split(' ')[0]} got better: ${u.name}!`) });
    }); else (this.tab === 1 ? SCARVES : TRAILS).forEach((s, i) => {
      const x = LEFT + (i % 3) * 274, y = TOP + Math.floor(i / 3) * 236, has = owns(w, s.id), on = (this.tab === 1 ? w.scarf : w.trail) === s.id;
      text(x + 131, y + 140, s.name, 24, '#ffffff', 236); text(x + 131, y + 184, on ? 'WEARING' : has ? 'WEAR IT' : `★ ${s.cost}`, 26, on ? '#a8ffd8' : has ? '#ff9fe4' : s.cost <= w.stars ? '#ffe04d' : '#b49ad0');
      this.picture(s, x + 131, y + 68); cell({ x, y, w: 262, h: 220, go: () => this.pay(wear(wallet(), s.id), has ? 0 : s.cost, has ? `Looking good! ${s.name}` : `It's yours! ${s.name}`) });
    });
  }
  private picture(s: Style, x: number, y: number): void {
    const g = this.add.graphics().setDepth(75); this.bits.push(g);
    if (this.tab === 1) { const c = s.colors ?? HEROES[this.hero].scarf; for (const [k, col, r] of [[0, c[0], 19], [1, c[1], 15], [2, c[2], 4]]) for (let i = 0; i <= 44; i++) { const f = i / 44; g.fillStyle(k === 1 && s.stripes ? s.stripes[Math.min(5, Math.floor(f * 6))] : col).fillCircle(x - 78 + f * 156, y + Math.sin(f * 7) * 15 - (k === 2 ? 7 : 0), r * (1 - f * 0.35)); } return; }
    if (!s.tex) { g.lineStyle(7, 0x8a62b8).strokeCircle(x, y, 28).lineBetween(x - 19, y + 19, x + 19, y - 19); return; }
    for (const [i, [dx, dy, k]] of [[-52, 14, 0.6], [-16, -12, 0.85], [32, 6, 1.25]].entries()) { const m = this.add.image(x + dx, y + dy, s.tex).setDepth(75).setRotation(dx / 90); m.setScale((s.glow ? 3 : (s.size! * 4) / SS) * k); if (s.tint) m.setTint(s.tint[i * 2]).setBlendMode('ADD'); this.bits.push(m); }
  }
  private pay(w: ReturnType<typeof wear>, cost: number | null, done: string): void {
    audio.unlock(); const c = this.cells[this.pick], had = wallet().stars;
    if (!w) { audio.sfx.warn(); this.say(cost === null ? 'That one is as good as it gets!' : `You need ${cost - had} more stars. Go and find some!`, '#ffb0c8'); return; }
    keep(w); if (cost) { audio.sfx.power(); this.sparks.explode(34, c.x + c.w / 2, c.y + c.h / 2); this.tweens.add({ targets: this.jarText, scale: 1.25, duration: 110, yoyo: true }); } else audio.sfx.check();
    this.say(done, '#a8ffd8'); this.dress(); this.fill();
  }
  update(time: number, ms: number): void {
    const dt = Math.min(ms / 1000, 0.033), g = this.g.clear(), h = HEROES[this.hero], w = wallet(); this.t += dt; this.bg.update(this.t * 90, time / 1000);
    g.fillStyle(0x1a083a, 0.9).fillRoundedRect(40, TOP, 360, 464, 26).lineStyle(4, h.color).strokeRoundedRect(40, TOP, 360, 464, 26).fillStyle(h.color, 0.25).fillEllipse(230, FEET, 180, 28);
    TABS.forEach((_, i) => g.fillStyle(i === this.tab ? 0xffe04d : 0x3a1a72, 0.96).fillRoundedRect(LEFT - 1 + i * 275, 102, 262, 60, 20));
    this.cells.forEach((c, i) => {
      const on = i === this.pick; if (on) g.fillStyle(0xffe04d, 0.16 + Math.sin(this.t * 5) * 0.05).fillRoundedRect(c.x - 7, c.y - 7, c.w + 14, c.h + 14, 28);
      g.fillStyle(on ? 0x35136e : 0x1f0b45, 0.94).fillRoundedRect(c.x, c.y, c.w, c.h, 22).lineStyle(on ? 5 : 2, on ? 0xffe04d : 0x8a62b8).strokeRoundedRect(c.x, c.y, c.w, c.h, 22);
      if (!this.tab) { const u = UPGRADES[i], n = step(w, h.id, u.id); u.cost.forEach((_, k) => g.fillStyle(k < n ? 0x5fe8a0 : 0x4a2a70).fillRoundedRect(c.x + 430 + k * 50, c.y + 42, 42, 22, 11).lineStyle(2, 0xffffff, 0.5).strokeRoundedRect(c.x + 430 + k * 50, c.y + 42, 42, 22, 11)); }
    });
    this.rig.update(dt, 230, FEET, { vx: 330, vy: 0, grounded: true, face: 1, attack: -1, flat: false, dash: false }); for (let i = 0; i < 3; i++) this.trail.update(dt + (i ? 0.03 : 0), 80 + Math.random() * 120, FEET + 8, true);
  }
}
