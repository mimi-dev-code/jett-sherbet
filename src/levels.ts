import Phaser from 'phaser';
import { Backdrop, PREFIX } from './art';
import { FONT, VERSION } from './config';
import { LEVELS, type Level } from './level';
import { loadSave, medal } from './save';
import { showButton } from './install';
import { view } from './view';
import * as audio from './audio';

const W = 298, H = 480, TOP = 130, GAP = 14;
const LOOK = { gingerdread: ['b-body', '#ff9fe4', 0xff8fe0], mallowmaw: ['m-body', '#ffc56a', 0xffab3d], ramen: ['r-body', '#ffb4d4', 0xff6aa8], frostbite: ['q-idle', '#a8dcff', 0x6ab8ff] } as const;
/** The map: choose which level to play. */
export class LevelScene extends Phaser.Scene {
  private bg!: Backdrop; private g!: Phaser.GameObjects.Graphics; private pick = 0; private t = 0;
  constructor() { super('levels'); }
  create(): void {
    this.t = 0; this.pick = 0; showButton(false);
    this.cameras.main.setScroll(-(view.w - 1280) / 2, -view.top);
    const refit = () => this.scene.restart();
    this.game.events.once('view', refit);
    this.bg = new Backdrop(this);
    this.g = this.add.graphics().setDepth(61);
    const text = (x: number, y: number, s: string, size: number, color: string) => this.add.text(x, y, s, { fontFamily: FONT, fontSize: `${size}px`, color, align: 'center', stroke: '#1a0636', strokeThickness: 5 }).setOrigin(0.5).setDepth(75);
    text(640, 70, 'CHOOSE YOUR LEVEL', 46, '#ffe9a0');
    text(640 + view.w / 2 - view.right - 16, view.h - view.top - 20, VERSION, 18, '#ffe3f4').setOrigin(1, 0.5);
    LEVELS.forEach((l, i) => {
      const x = this.x(i), k = 0.29, p = PREFIX[l.theme], [boss, css] = LOOK[l.boss];
      for (const key of ['sky', 'far', 'mid']) this.add.image(x - W / 2 + 12, TOP + 12, p + key).setOrigin(0).setScale(k).setCrop(0, 0, (W - 24) / k, 640).setDepth(70);
      this.add.image(x + 74, TOP + 206, boss).setOrigin(0.5, 1).setScale(0.27).setDepth(72);
      const fit = (q: Phaser.GameObjects.Text) => q.setScale(Math.min(1, (W - 22) / q.width));
      text(x, TOP + 240, l.training ? `LEVEL ${i + 1}: TRAINING` : `LEVEL ${i + 1}`, 21, l.training ? '#a8ffd8' : '#ffe04d'); fit(text(x, TOP + 278, l.name, 29, css)); fit(text(x, TOP + 320, l.about, 19, '#ffffff')); fit(text(x, TOP + 354, 'Boss: ' + l.bossName, 20, '#a8ffd8'));
      const s = loadSave(l.id), md = s && medal(l, s.stars);
      text(x, TOP + 420, s ? `Best time ${s.time.toFixed(1)}s   Stars ${s.stars}${md ? '\n' + md.name + ' medal' : ''}` : 'Not beaten yet!', 20, md ? md.css : '#ffb0c8');
      this.add.zone(x, TOP + H / 2, W, H).setInteractive({ useHandCursor: true }).on('pointerup', () => { this.pick = i; this.go(l); });
    });
    text(640, 652, 'Tap a level, or use the arrow keys and Space', 22, '#ffffff');
    const kb = this.input.keyboard!, move = (d: number) => () => { this.pick = (this.pick + d + LEVELS.length) % LEVELS.length; audio.sfx.star(); };
    for (const k of ['LEFT', 'A']) kb.on('keydown-' + k, move(-1));
    for (const k of ['RIGHT', 'D']) kb.on('keydown-' + k, move(1));
    for (const k of ['SPACE', 'ENTER']) kb.on('keydown-' + k, () => this.go(LEVELS[this.pick]));
    this.events.once('shutdown', () => { kb.removeAllListeners(); this.game.events.off('view', refit); });
    audio.music('menu');
  }
  private x(i: number): number { return 640 + (i - (LEVELS.length - 1) / 2) * (W + GAP); }
  private go(l: Level): void { audio.unlock(); audio.sfx.check(); this.scene.start('select', { level: l.id }); }
  update(time: number, ms: number): void {
    this.t += Math.min(ms / 1000, 0.033); this.bg.update(this.t * 40, time / 1000);
    const g = this.g.clear();
    LEVELS.forEach((l, i) => {
      const x = this.x(i) - W / 2, on = i === this.pick, c = LOOK[l.boss][2];
      if (on) g.fillStyle(c, 0.25 + Math.sin(this.t * 5) * 0.06).fillRoundedRect(x - 10, TOP - 10, W + 20, H + 20, 32);
      g.fillStyle(0x1f0b45, 0.94).fillRoundedRect(x, TOP, W, H, 24).lineStyle(on ? 6 : 2, on ? c : 0x8a62b8).strokeRoundedRect(x, TOP, W, H, 24);
    });
  }
}
