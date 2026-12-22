import Phaser from 'phaser';
import { Backdrop } from './art';
import { FONT, VERSION } from './config';
import { HEROES, type HeroId, heroById } from './heroes';
import { levelById } from './level';
import { HeroRig } from './rigs';
import { toLevel } from './film/library';
import { view } from './view';
import * as audio from './audio';

export function savedHero(): HeroId {
  let id: string | null = new URLSearchParams(location.search).get('hero');
  try { id ??= localStorage.getItem('jett-hero'); } catch { /* private browsing */ }
  return heroById(id).id;
}
const W = 285, GAP = 18, X0 = (1280 - W * 4 - GAP * 3) / 2, TOP = 112, H = 494;

export class SelectScene extends Phaser.Scene {
  private bg!: Backdrop; private rigs: HeroRig[] = []; private g!: Phaser.GameObjects.Graphics; private pick = 0; private t = 0; private swing = -1;
  constructor() { super('select'); }
  private level!: string;
  create(data: { level?: string }): void {
    const lv = levelById(data.level ?? new URLSearchParams(location.search).get('level')); this.level = lv.id;
    this.t = 0; this.swing = -1;
    // the menu is 1280x720, centred, with scenery filling the rest
    this.cameras.main.setScroll(-(view.w - 1280) / 2, -view.top);
    const refit = () => this.scene.restart();
    this.game.events.once('view', refit);
    this.events.once('shutdown', () => this.game.events.off('view', refit));
    this.pick = HEROES.findIndex((h) => h.id === savedHero());
    this.bg = new Backdrop(this, lv.theme);
    this.g = this.add.graphics().setDepth(61);
    const text = (x: number, y: number, s: string, size: number, color: string) => this.add.text(x, y, s, { fontFamily: FONT, fontSize: `${size}px`, color, align: 'center', stroke: '#1a0636', strokeThickness: 5, lineSpacing: 3 }).setOrigin(0.5).setDepth(75);
    text(640 + view.w / 2 - view.right - 16, view.h - view.top - 20, VERSION, 18, '#ffe3f4').setOrigin(1, 0.5);
    text(640, 58, 'CHOOSE YOUR HERO', 48, '#ffe9a0');
    this.rigs = HEROES.map((h, i) => {
      const x = this.cx(i), rig = new HeroRig(this, h, 1.65, 74);
      rig.place(x, 332);
      text(x, 366, h.name, 25, h.css); text(x, 394, h.title, 17, '#ffffff');
      text(x, 442, h.pros.map((p) => '+ ' + p).join('\n'), 17, '#a8ffd8');
      text(x, 498, h.cons.map((p) => '- ' + p).join('\n'), 17, '#ffb0c8');
      text(x, 562, 'Special:\n' + h.special, 18, '#ffe04d');
      this.add.zone(x, TOP + H / 2, W, H).setInteractive({ useHandCursor: true }).on('pointerup', () => (this.pick === i ? this.play() : this.choose(i)));
      return rig;
    });
    const go = text(640, 658, 'PLAY', 34, '#ffffff').setPadding(60, 12, 60, 12).setBackgroundColor('#d92d86').setInteractive({ useHandCursor: true });
    go.on('pointerup', () => this.play());
    const kb = this.input.keyboard!, move = (d: number) => () => this.choose((this.pick + d + HEROES.length) % HEROES.length);
    for (const k of ['LEFT', 'A']) kb.on('keydown-' + k, move(-1));
    for (const k of ['RIGHT', 'D']) kb.on('keydown-' + k, move(1));
    for (const k of ['SPACE', 'ENTER']) kb.on('keydown-' + k, () => this.play());
    this.events.once('shutdown', () => kb.removeAllListeners());
  }
  private cx(i: number): number { return X0 + W / 2 + i * (W + GAP); }
  private choose(i: number): void {
    this.pick = i;
    try { localStorage.setItem('jett-hero', HEROES[i].id); } catch { /* private browsing */ }
    this.swing = 0; audio.unlock(); audio.sfx.star(); }
  private play(): void {
    try { localStorage.setItem('jett-hero', HEROES[this.pick].id); } catch { /* private browsing */ }
    audio.unlock(); audio.sfx.check();
    toLevel(this, HEROES[this.pick].id, this.level);
  }
  update(time: number, ms: number): void {
    const dt = Math.min(ms / 1000, 0.033); this.t += dt;
    if (this.swing >= 0) { this.swing += dt / 0.4; if (this.swing >= 1) this.swing = -1; }
    this.bg.update(this.t * 40, time / 1000);
    const g = this.g.clear();
    HEROES.forEach((h, i) => {
      const on = i === this.pick, x = this.cx(i) - W / 2;
      if (on) g.fillStyle(h.color, 0.2 + Math.sin(this.t * 5) * 0.05).fillRoundedRect(x - 9, TOP - 9, W + 18, H + 18, 32);
      g.fillStyle(on ? 0x35136e : 0x1a083a, on ? 0.94 : 0.86).fillRoundedRect(x, TOP, W, H, 24).lineStyle(on ? 5 : 2, on ? h.color : 0x8a62b8).strokeRoundedRect(x, TOP, W, H, 24);
      g.fillStyle(h.color, 0.3).fillEllipse(this.cx(i), 332, 130, 22);
      this.rigs[i].update(dt, this.cx(i), 332, { vx: 0, vy: 0, grounded: true, face: 1, attack: on ? this.swing : -1, flat: false, dash: false });
    });
  }
}
