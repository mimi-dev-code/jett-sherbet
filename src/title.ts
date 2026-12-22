import Phaser from 'phaser';
import { Backdrop, groundTex } from './art';
import { FONT, VERSION } from './config';
import { HEROES } from './heroes';
import { BossRig, HeroRig } from './rigs';
import { view } from './view';
import * as audio from './audio';
import { showButton } from './install';

export interface Save { stars: number; time: number }
export function loadSave(): Save | null { try { return JSON.parse(localStorage.getItem('jett-world1') ?? 'null'); } catch { return null; } }

export class TitleScene extends Phaser.Scene {
  private bg!: Backdrop; private hero!: HeroRig; private boss!: BossRig; private t = 0;
  constructor() { super('title'); }
  create(): void {
    this.t = 0;
    // the menu is 1280x720, centred, with scenery filling the rest
    this.cameras.main.setScroll(-(view.w - 1280) / 2, -view.top);
    const refit = () => this.scene.restart();
    this.game.events.once('view', refit);
    this.events.once('shutdown', () => this.game.events.off('view', refit));
    showButton(true);
    this.events.once('shutdown', () => showButton(false));
    this.bg = new Backdrop(this);
    groundTex(this, 'title-l', 640, 300, 3); groundTex(this, 'title-r', 660, 300, 9);
    this.add.image(-260, 568, 'title-l').setOrigin(0).setDepth(5); this.add.image(880, 568, 'title-r').setOrigin(0).setDepth(5);
    this.hero = new HeroRig(this, HEROES[0], 2.3); this.hero.place(215, 584);
    this.boss = new BossRig(this, 1.25);
    const logo = this.add.image(640, 128, 'logo').setDepth(80).setScale(0.9);
    this.tweens.add({ targets: logo, y: 138, duration: 2200, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    const text = (x: number, y: number, s: string, size: number, color: string) => this.add.text(x, y, s, { fontFamily: FONT, fontSize: `${size}px`, color, align: 'center', stroke: '#2a0a4e', strokeThickness: 5 }).setOrigin(0.5).setDepth(81);
    const g = this.add.graphics().setDepth(80);
    g.fillStyle(0x1f0b45, 0.78).fillRoundedRect(435, 268, 410, 218, 24).lineStyle(3, 0xff8fd0, 0.9).strokeRoundedRect(435, 268, 410, 218, 24);
    text(640, 298, 'WORLD 1: CANDY WORLD', 25, '#ffe9a0');
    text(640, 366, '4 heroes: a ninja, two wizards\nand a toffee heavyweight', 19, '#a8ffd8');
    text(640, 436, 'Win back the first piece of\nthe Shattered Star!', 19, '#ffb0c8');
    const go = text(640, 530, 'PRESS SPACE OR TAP TO PLAY', 30, '#ffffff');
    this.tweens.add({ targets: go, alpha: 0.35, duration: 700, yoyo: true, repeat: -1 });
    text(640, 606, 'Move: A D or arrows     Jump: Space     Attack: J     Special: K', 18, '#ffe3f4');
    text(640, 634, 'Pause: P     Mute: M     Full screen: F', 18, '#ffe3f4');
    text(640 + view.w / 2 - view.right - 16, view.h - view.top - 20, VERSION, 18, '#ffe3f4').setOrigin(1, 0.5);
    const s = loadSave();
    if (s) text(640, 684, `Best time ${s.time.toFixed(1)}s     Most stars ${s.stars}`, 20, '#ffe04d');
    const start = () => { audio.unlock(); audio.sfx.check(); this.scene.start('select'); };
    this.input.keyboard?.once('keydown-SPACE', start); this.input.keyboard?.once('keydown-ENTER', start); this.input.once('pointerup', start);
  }
  update(time: number, ms: number): void {
    const dt = Math.min(ms / 1000, 0.033); this.t += dt;
    this.bg.update(this.t * 60, time / 1000);
    this.hero.update(dt, 215, 584, { vx: 0, vy: 0, grounded: true, face: 1, attack: -1, flat: false, dash: false });
    this.boss.update(dt, 1085, 584, { walk: 0, arm: -0.35 + Math.sin(this.t * 1.5) * 0.12, lean: 0, crouch: 0, stunned: false, face: -1, flash: false });
  }
}
