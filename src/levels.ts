import Phaser from 'phaser';
import { Backdrop, PREFIX } from './art';
import { FONT, VERSION } from './config';
import { CARD, cardX, clampSlide, fits, slideTo } from './cards';
import { LEVELS, type Level } from './level';
import { Menu } from './menu';
import { anyLevel, isOpen, loadRun, loadSave, medal, setAnyLevel, storeRun } from './save';
import { darkBackdrop } from './darkart';
import { HEROES } from './heroes';
import { practiceBest, records, winners } from './records';
import { showButton } from './install';
import { view } from './view';
import { wallet } from './wallet';
import * as audio from './audio';

const W = CARD.w, H = 520, TOP = 116, FIGHT = 52;
const LOOK = { gingerdread: ['b-body', '#ff9fe4', 0xff8fe0], mallowmaw: ['m-body', '#ffc56a', 0xffab3d], ramen: ['r-body', '#ffb4d4', 0xff6aa8], frostbite: ['q-idle', '#a8dcff', 0x6ab8ff], bitter: ['x-idle', '#c8b0ff', 0x9a7aff] } as const;
/** While building, ?cards=7 shows what the page will look like with more levels. */
const shown = (): Level[] => { const n = import.meta.env.DEV ? Number(new URLSearchParams(location.search).get('cards')) : 0; return n ? Array.from({ length: n }, (_, i) => LEVELS[i % LEVELS.length]) : LEVELS; };
export const clockText = (s: number, exact = false): string => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}${exact ? '.' + Math.floor((s * 10) % 10) : ''}`;

/** The map: choose which level to play. */
export class LevelScene extends Phaser.Scene {
  private bg!: Backdrop; private g!: Phaser.GameObjects.Graphics; private pick = 0; private t = 0; private all: Level[] = []; private open: boolean[] = [];
  private row!: Phaser.GameObjects.Container; private slide = 0; private goal = 0; private drag: { x: number; from: number; moved: boolean } | null = null; private menu: Menu | null = null; private side: Phaser.GameObjects.Text[] = []; private hint!: Phaser.GameObjects.Text;
  constructor() { super('levels'); }
  private get room(): number { return view.w - view.left - view.right - 32; }
  create(data: { pick?: number; ask?: string }): void {
    this.t = 0; this.drag = null; this.menu = null; showButton(false); this.all = shown(); darkBackdrop(this);
    const beaten = this.all.map((l) => !!loadSave(l.id)), any = anyLevel(); this.open = this.all.map((_, i) => isOpen(i, beaten, any));
    // start on a level you are in the middle of, or else the newest one you can play
    const asked = this.all.findIndex((l) => l.id === data.ask), half = this.all.findIndex((l) => loadRun(l)), fresh = beaten.lastIndexOf(true) + 1;
    this.pick = asked >= 0 ? asked : data.pick ?? (half >= 0 ? half : Math.min(this.all.length - 1, fresh));
    this.cameras.main.setScroll(-(view.w - 1280) / 2, -view.top);
    const refit = () => this.scene.restart({ pick: this.pick }); this.game.events.once('view', refit);
    this.bg = new Backdrop(this); this.g = this.add.graphics().setDepth(61);
    const text = (x: number, y: number, s: string, size: number, color: string) => this.add.text(x, y, s, { fontFamily: FONT, fontSize: `${size}px`, color, align: 'center', stroke: '#1a0636', strokeThickness: 5 }).setOrigin(0.5).setDepth(75);
    const l0 = 640 - view.w / 2 + view.left, r0 = 640 + view.w / 2 - view.right;
    text(640, 70, 'CHOOSE YOUR LEVEL', 44, '#ffe9a0'); text(r0 - 16, view.h - view.top - 20, VERSION, 18, '#ffe3f4').setOrigin(1, 0.5);
    const button = (x: number, s: string, color: string, f: () => void) => { const b = text(x, 70, s, 22, '#ffffff').setPadding(18, 16, 18, 16).setBackgroundColor(color).setInteractive({ useHandCursor: true }); b.on('pointerup', () => { if (!this.menu && !this.drag?.moved) f(); }); return b; };
    const home = () => { audio.sfx.star(); this.scene.start('title'); }, touch = this.sys.game.device.input.touch;
    const back = button(l0 + 20, '< BACK', '#d92d86', home).setOrigin(0, 0.5), shop = () => { audio.unlock(); audio.sfx.check(); this.scene.start('shop', { back: 'levels', data: { pick: this.pick } }); };
    button(l0 + 32 + back.width, `★ SHOP ${wallet().stars}`, '#b8720f', shop).setOrigin(0, 0.5);
    const flip = () => { setAnyLevel(!any); audio.sfx.power(); this.scene.restart({ pick: this.pick }); };
    button(r0 - 20, `Play any level: ${any ? 'ON' : 'OFF'}${touch ? '' : '  (L)'}`, any ? '#1f8a5a' : '#4a2a86', flip).setOrigin(1, 0.5);
    this.row = this.add.container(640, 0).setDepth(70); this.all.forEach((l, i) => this.card(l, i));
    this.slide = this.goal = slideTo(this.pick, this.all.length, this.room);
    this.side = fits(this.all.length, this.room) ? [] : [-1, 1].map((d) => { const b = text(d < 0 ? l0 + 48 : r0 - 48, TOP + H / 2, d < 0 ? '<' : '>', 54, '#ffffff').setPadding(24, 26, 24, 26).setBackgroundColor('#d92d86').setDepth(80).setInteractive({ useHandCursor: true }); b.on('pointerup', () => { if (!this.menu && !this.drag?.moved) this.step(d, false); }); return b; });
    this.hint = text(640, 668, this.side.length ? 'Swipe or use the arrows to see more levels' : touch ? 'Tap a level to play' : 'Pick a level and press Space, or B to practise the boss', 22, '#ffffff');
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => { this.drag = { x: p.x, from: this.goal, moved: false }; });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => { const d = this.drag; if (!d || !p.isDown || this.menu) return; if (Math.abs(p.x - d.x) > 14) d.moved = true; if (d.moved) this.goal = this.slide = clampSlide(d.from + p.x - d.x, this.all.length, this.room); });
    this.input.on('pointerup', (p: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
      if (this.menu || !this.drag || this.drag.moved || over.length) return;
      const x = p.x - view.w / 2 - this.slide, y = p.y - view.top, i = this.all.findIndex((_, k) => Math.abs(x - cardX(k, this.all.length)) < W / 2);
      if (i >= 0 && y > TOP && y < TOP + H) { this.pick = i; if (y > TOP + H - FIGHT - 6 && loadSave(this.all[i].id)) this.practice(); else this.go(); }
    });
    const kb = this.input.keyboard!, on = (keys: string[], f: () => void) => { for (const k of keys) kb.on('keydown-' + k, () => { if (!this.menu) f(); }); };
    on(['LEFT', 'A'], () => this.step(-1, true)); on(['RIGHT', 'D'], () => this.step(1, true)); on(['SPACE', 'ENTER'], () => this.go()); on(['L'], flip); on(['B'], () => this.practice()); on(['S'], shop); on(['ESC'], home);
    this.events.once('shutdown', () => { this.menu?.close(); kb.removeAllListeners(); this.input.removeAllListeners(); this.game.events.off('view', refit); });
    audio.music('menu'); if (asked >= 0) this.go();
  }
  private step(d: number, wrap: boolean): void { const n = this.all.length; this.pick = wrap ? (this.pick + d + n) % n : Phaser.Math.Clamp(this.pick + d, 0, n - 1); this.goal = slideTo(this.pick, n, this.room); audio.sfx.star(); }
  private card(l: Level, i: number): void {
    const x = cardX(i, this.all.length), k = 0.29, p = PREFIX[l.theme], [boss, css] = LOOK[l.boss], open = this.open[i], parts: Phaser.GameObjects.GameObject[] = [];
    const text = (y: number, s: string, size: number, color: string) => { const q = this.add.text(x, TOP + y, s, { fontFamily: FONT, fontSize: `${size}px`, color, align: 'center', stroke: '#1a0636', strokeThickness: 5 }).setOrigin(0.5); q.setScale(Math.min(1, (W - 22) / q.width)); parts.push(q); return q; };
    for (const key of ['sky', 'far', 'mid']) parts.push(this.add.image(x - W / 2 + 12, TOP + 12, p + key).setOrigin(0).setScale(k).setCrop(0, 0, (W - 24) / k, 640));
    const who = this.add.image(x + 74, TOP + 206, boss).setOrigin(0.5, 1).setScale(0.27); parts.push(who); if (!open) who.setTintFill(0x1a083a);
    if (!open) {
      parts.push(this.add.rectangle(x, TOP + 12 + 93, W - 24, 186, 0x14052e, 0.55)); const g = this.add.graphics(); parts.push(g);
      g.lineStyle(9, 0xffe9a0).beginPath().arc(x, TOP + 88, 20, Math.PI, 0).strokePath().lineBetween(x - 20, TOP + 88, x - 20, TOP + 102).lineBetween(x + 20, TOP + 88, x + 20, TOP + 102).fillStyle(0xffc24a).fillRoundedRect(x - 32, TOP + 98, 64, 50, 10).fillStyle(0x3a1450).fillCircle(x, TOP + 118, 7).fillRect(x - 3, TOP + 118, 6, 16);
    }
    text(240, l.training ? `LEVEL ${i + 1}: TRAINING` : `LEVEL ${i + 1}`, 22, l.training ? '#a8ffd8' : '#ffe04d'); text(278, l.name, 29, css); const run = open && loadRun(l); text(316, run ? 'SAVED! Tap to continue' : open ? l.about : `Beat Level ${i} to open this`, 21, run ? '#7df3ff' : '#ffffff'); text(348, 'Boss: ' + (open ? l.bossName : '???'), 21, '#a8ffd8');
    const s = loadSave(l.id), md = s && medal(l, s.stars), won = winners(records(), l.id);
    // one little face for every hero who has beaten it
    if (open) HEROES.forEach((h, k) => { const im = this.add.image(x + (k - 2.5) * 44, TOP + 386, h.id + '-head').setDisplaySize(44, 44); if (!won.includes(h.id)) im.setTintFill(0x4a2a86); parts.push(im); });
    text(430, !open ? 'LOCKED' : s ? `Best ${clockText(s.time, true)}   Stars ${s.stars}\n${md ? md.name + ' medal' : 'No medal yet'}` : 'Not beaten yet!', 21, !open ? '#b49ad0' : md ? md.css : '#ffb0c8');
    if (s) { const g = this.add.graphics().fillStyle(0xb02a5e).fillRoundedRect(x - W / 2 + 14, TOP + H - FIGHT - 6, W - 28, FIGHT - 6, 18).lineStyle(2, 0xffc4dc).strokeRoundedRect(x - W / 2 + 14, TOP + H - FIGHT - 6, W - 28, FIGHT - 6, 18), best = practiceBest(l.id); parts.push(g); text(H - FIGHT / 2 - 9, best ? `BOSS PRACTICE  ${clockText(best, true)}` : 'BOSS PRACTICE', 21, '#ffffff'); }
    this.row.add(parts);
  }
  /** Straight to a boss you have already beaten. */
  private practice(): void {
    const l = this.all[this.pick]; audio.unlock(); if (!loadSave(l.id)) { audio.sfx.warn(); this.hint.setText('Beat this boss once to practise the fight').setColor('#ffe04d'); return; }
    audio.sfx.check(); this.scene.start('select', { level: l.id, practice: true });
  }
  private go(): void {
    const l = this.all[this.pick]; audio.unlock(); this.goal = slideTo(this.pick, this.all.length, this.room);
    if (!this.open[this.pick]) { audio.sfx.warn(); this.hint.setText(`Beat Level ${this.pick} first, or turn on "Play any level"`).setColor('#ffe04d'); return; }
    audio.sfx.check(); const run = loadRun(l), fresh = () => this.scene.start('select', { level: l.id }); if (!run) { fresh(); return; }
    const got = l.petals.length ? `   ${l.goal === 'colour' ? 'Colours' : l.goal === 'folk' ? 'Villagers' : 'Petals'} ${run.petals}/${l.petals.length}` : '', shut = () => { this.menu?.close(); this.menu = null; };
    this.menu = new Menu(this, 'WELCOME BACK!', `${l.name}\nStars ${run.stars}${got}   Time ${clockText(run.time)}`, [
      { text: 'Continue', go: () => this.scene.start('game', { hero: run.hero, level: l.id, resume: true }) },
      { text: 'Change Hero', go: () => this.scene.start('select', { level: l.id, swap: true }) },
      { text: 'Start again', go: () => { storeRun(l, null); fresh(); } },
    ], shut);
  }
  update(time: number, ms: number): void {
    const dt = Math.min(ms / 1000, 0.033), n = this.all.length; this.t += dt; this.bg.update(this.t * 40, time / 1000);
    this.slide += (this.goal - this.slide) * Math.min(1, dt * 11); this.row.x = 640 + this.slide;
    if (this.side.length) { const most = Math.abs(clampSlide(1e6, n, this.room)); this.side[0].setVisible(this.goal < most - 4); this.side[1].setVisible(this.goal > 4 - most); }
    const g = this.g.clear();
    this.all.forEach((l, i) => {
      const x = this.row.x + cardX(i, n) - W / 2, on = i === this.pick, c = this.open[i] ? LOOK[l.boss][2] : 0x8a62b8;
      if (on) g.fillStyle(c, 0.25 + Math.sin(this.t * 5) * 0.06).fillRoundedRect(x - 10, TOP - 10, W + 20, H + 20, 32);
      g.fillStyle(this.open[i] ? 0x1f0b45 : 0x14062e, 0.94).fillRoundedRect(x, TOP, W, H, 24).lineStyle(on ? 6 : 2, on ? c : 0x8a62b8).strokeRoundedRect(x, TOP, W, H, 24);
    });
  }
}
