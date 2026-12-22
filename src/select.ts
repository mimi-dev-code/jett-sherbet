import Phaser from 'phaser';
import { Backdrop } from './art';
import { FONT, VERSION } from './config';
import { HEROES, type HeroId, heroById } from './heroes';
import { LEVELS, type Level, levelById } from './level';
import { HeroRig } from './rigs';
import { toLevel } from './film/library';
import { view } from './view';
import { loadRun, storeRun } from './save';
import { clockText } from './levels';
import { records } from './records';
import { wallet } from './wallet';
import { weakness } from './weak';
import * as audio from './audio';

export function savedHero(): HeroId {
  let id: string | null = new URLSearchParams(location.search).get('hero');
  try { id ??= localStorage.getItem('jett-hero'); } catch { /* private browsing */ }
  return heroById(id).id;
}
const N = HEROES.length, GAP = 12, W = (1240 - GAP * (N - 1)) / N, X0 = 20, TOP = 100, H = 262, FEET = 268;

export class SelectScene extends Phaser.Scene {
  private bg!: Backdrop; private rigs: HeroRig[] = []; private g!: Phaser.GameObjects.Graphics; private pick = 0; private info!: Record<'name' | 'pros' | 'cons' | 'move' | 'boss', Phaser.GameObjects.Text>; private lv!: Level; private t = 0; private swing = -1;
  constructor() { super('select'); }
  private level!: string; private swap = false; private practice = false;
  /** swap means changing hero half way through a level, and carrying on from your checkpoint. */
  create(data: { level?: string; swap?: boolean; practice?: boolean }): void {
    this.swap = !!data.swap; this.practice = !!data.practice;
    const lv = levelById(data.level ?? new URLSearchParams(location.search).get('level')); this.level = lv.id; this.lv = lv;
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
    text(640, 58, this.practice ? 'BOSS PRACTICE' : this.swap ? 'CHANGE YOUR HERO' : 'CHOOSE YOUR HERO', 44, '#ffe9a0');
    const l0 = 640 - view.w / 2 + view.left, r0 = 640 + view.w / 2 - view.right, button = (x: number, s: string, color: string, f: () => void) => text(x, 52, s, 22, '#ffffff').setPadding(18, 14, 18, 14).setBackgroundColor(color).setInteractive({ useHandCursor: true }).on('pointerup', f);
    const back = () => { audio.sfx.star(); this.scene.start('levels', { pick: LEVELS.indexOf(lv) }); }, shop = () => { audio.unlock(); audio.sfx.check(); this.scene.start('shop', { back: 'select', data: { level: lv.id, swap: this.swap, practice: this.practice } }); };
    button(l0 + 20, '< BACK', '#d92d86', back).setOrigin(0, 0.5); button(r0 - 20, `★ SHOP ${wallet().stars}`, '#b8720f', shop).setOrigin(1, 0.5);
    this.rigs = HEROES.map((h, i) => {
      const x = this.cx(i), rig = new HeroRig(this, h, 1.3, 74), [first, last] = h.name.split(' ');
      rig.place(x, FEET); text(x, 304, first, 29, h.css); text(x, 334, last, 20, '#ffffff');
      if (weakness(lv.boss, h.id)) text(x, TOP + H, '★ SUPER HERE ★', 18, '#2a0a4e').setStroke('#ffe04d', 0).setBackgroundColor('#ffe04d').setPadding(10, 5, 10, 5);
      this.add.zone(x, TOP + H / 2, W, H).setInteractive({ useHandCursor: true }).on('pointerup', () => (this.pick === i ? this.play() : this.choose(i)));
      return rig;
    });
    const left = (x: number, y: number, size: number, color: string) => text(x, y, '', size, color).setOrigin(0, 0).setAlign('left');
    this.info = { name: text(640, 408, '', 26, '#ffffff'), pros: left(90, 438, 22, '#a8ffd8'), cons: left(480, 438, 22, '#ffb0c8'), move: left(870, 438, 22, '#ffe04d'), boss: text(640, 566, '', 23, '#ffe04d') };
    this.tell();
    const go = text(640, 658, 'PLAY', 34, '#ffffff').setPadding(60, 12, 60, 12).setBackgroundColor('#d92d86').setInteractive({ useHandCursor: true });
    go.on('pointerup', () => this.play());
    const kb = this.input.keyboard!, move = (d: number) => () => this.choose((this.pick + d + HEROES.length) % HEROES.length);
    for (const k of ['LEFT', 'A']) kb.on('keydown-' + k, move(-1));
    for (const k of ['RIGHT', 'D']) kb.on('keydown-' + k, move(1));
    kb.on('keydown-ESC', back); kb.on('keydown-S', shop);
    for (const k of ['SPACE', 'ENTER']) kb.on('keydown-' + k, () => this.play());
    this.events.once('shutdown', () => kb.removeAllListeners());
  }
  private cx(i: number): number { return X0 + W / 2 + i * (W + GAP); }
  /** Everything about the hero you are looking at, big enough to read on a phone. */
  private tell(): void {
    const h = HEROES[this.pick], q = this.info, why = weakness(this.lv.boss, h.id);
    const best = records()[this.lv.id]?.[h.id]; q.name.setText(h.title.toUpperCase() + (best === undefined ? '' : best ? `   ★ Best here ${clockText(best, true)}` : '   ★ Beaten!')).setColor(h.css); q.pros.setText(h.pros.map((p) => '+ ' + p).join('\n')); q.cons.setText(h.cons.map((p) => '- ' + p).join('\n')); q.move.setText('Special move:\n' + h.special);
    q.boss.setText(why ? `★ ${this.lv.bossName} is weak to ${h.name.split(' ')[0]}! ${why} ★` : `${this.lv.bossName} is not weak to ${h.name.split(' ')[0]}, but you can still win!`).setColor(why ? '#ffe04d' : '#cbb8e8');
  }
  private choose(i: number): void {
    this.pick = i; this.tell();
    try { localStorage.setItem('jett-hero', HEROES[i].id); } catch { /* private browsing */ }
    this.swing = 0; audio.unlock(); audio.sfx.star(); }
  private play(): void {
    try { localStorage.setItem('jett-hero', HEROES[this.pick].id); } catch { /* private browsing */ }
    audio.unlock(); audio.sfx.check();
    if (this.practice) { this.scene.start('game', { hero: HEROES[this.pick].id, level: this.level, practice: true }); return; }
    const run = this.swap ? loadRun(this.lv) : null, hero = HEROES[this.pick].id;
    if (run) { storeRun(this.lv, { ...run, hero }); this.scene.start('game', { hero, level: this.level, resume: true }); } else toLevel(this, hero, this.level);
  }
  update(time: number, ms: number): void {
    const dt = Math.min(ms / 1000, 0.033); this.t += dt;
    if (this.swing >= 0) { this.swing += dt / 0.4; if (this.swing >= 1) this.swing = -1; }
    this.bg.update(this.t * 40, time / 1000);
    const g = this.g.clear();
    g.fillStyle(0x1a083a, 0.88).fillRoundedRect(40, 382, 1200, 222, 24).lineStyle(4, HEROES[this.pick].color).strokeRoundedRect(40, 382, 1200, 222, 24);
    HEROES.forEach((h, i) => {
      const on = i === this.pick, x = this.cx(i) - W / 2;
      if (on) g.fillStyle(h.color, 0.2 + Math.sin(this.t * 5) * 0.05).fillRoundedRect(x - 9, TOP - 9, W + 18, H + 18, 32);
      g.fillStyle(on ? 0x35136e : 0x1a083a, on ? 0.94 : 0.86).fillRoundedRect(x, TOP, W, H, 24).lineStyle(on ? 5 : 2, on ? h.color : 0x8a62b8).strokeRoundedRect(x, TOP, W, H, 24);
      g.fillStyle(h.color, 0.3).fillEllipse(this.cx(i), FEET, 110, 20);
      this.rigs[i].update(dt, this.cx(i), FEET, { vx: 0, vy: 0, grounded: true, face: 1, attack: on ? this.swing : -1, flat: false, dash: false });
    });
  }
}
