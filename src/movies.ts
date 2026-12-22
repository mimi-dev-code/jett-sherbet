import Phaser from 'phaser';
import { Backdrop } from './art';
import { FONT } from './config';
import { drawEntranceStill } from './film/entrance';
import { filmById } from './film/films';
import { starOf } from './film/crew';
import { ENTRANCES, EXTRA_IDS, MOVIES, seen } from './film/library';
import { heroById } from './heroes';
import { found, hasWon, records } from './records';
import { BAR, PICTURE, barSize, drawShot } from './film/player';
import { useArt } from './film/sets';
import { type Boss, levelById } from './level';
import { savedHero } from './select';
import { view } from './view';
import * as audio from './audio';

const W = 196, H = 172, GAP = 12, TOP = 122, COLS = 6, PIC = { w: 182, h: 94 };
const isBoss = (id: string): id is Boss => id in ENTRANCES;
export const movieName = (id: string): string => (isBoss(id) ? ENTRANCES[id].name : filmById(id)!.name);
/** Plays any movie, then comes back to the Movies page. */
export function playMovie(s: Phaser.Scene, id: string): void {
  const hero = starOf(id) ?? savedHero();
  if (isBoss(id)) s.scene.start('game', { hero, level: ENTRANCES[id].level, movie: true });
  else s.scene.start('film', { ids: [id], hero, next: { scene: 'movies', data: { extra: EXTRA_IDS.includes(id) } } });
}
/** Is it unlocked, and if not, how do you get it? */
function ready(id: string): { open: boolean; how: string } {
  const star = starOf(id); if (star) return { open: hasWon(records(), star), how: `Win a level as ${heroById(star).name.split(' ')[0]}` };
  if (id.startsWith('pic-')) { const l = id.slice(4), n = found(l); return { open: n >= 3, how: `Clues found: ${n} of 3\n${levelById(l).name}` }; }
  return { open: seen(id), how: 'Locked' };
}
/** All the movies you have unlocked, to watch again. */
export class MoviesScene extends Phaser.Scene {
  private bg!: Backdrop; private g!: Phaser.GameObjects.Graphics; private pick = 0; private t = 0; private extra = false; private ids: readonly string[] = MOVIES;
  constructor() { super('movies'); }
  create(data: { extra?: boolean }): void {
    this.extra = !!data.extra; this.ids = this.extra ? EXTRA_IDS : MOVIES; this.pick = Math.min(this.pick, this.ids.length - 1);
    this.t = 0; this.cameras.main.setScroll(-(view.w - 1280) / 2, -view.top);
    const refit = () => this.scene.restart({ extra: this.extra }); this.game.events.once('view', refit);
    this.bg = new Backdrop(this); this.g = this.add.graphics().setDepth(61);
    const text = (x: number, y: number, s: string, size: number, color: string) => this.add.text(x, y, s, { fontFamily: FONT, fontSize: `${size}px`, color, align: 'center', stroke: '#1a0636', strokeThickness: 5 }).setOrigin(0.5).setDepth(75);
    const tab = (x: number, s: string, extra: boolean) => text(x, 58, s, 30, extra === this.extra ? '#2a0a4e' : '#ffffff').setStroke('#1a0636', extra === this.extra ? 0 : 5).setPadding(26, 14, 26, 14).setBackgroundColor(extra === this.extra ? '#ffe04d' : '#4a2a86').setInteractive({ useHandCursor: true }).on('pointerup', () => { if (extra !== this.extra) turn(); }), turn = () => { audio.sfx.check(); this.pick = 0; this.scene.restart({ extra: !this.extra }); };
    tab(500, 'THE STORY', false); tab(800, 'SECRET SCENES', true);
    const left = this.ids.filter((m) => !ready(m).open).length;
    text(640, 694, !left ? 'You have found every one!' : this.extra ? 'Win with every hero, and look for somebody watching you...' : 'Keep playing to unlock more movies!', 20, '#a8ffd8');
    const back = text(108, 56, '< BACK', 24, '#ffffff').setPadding(24, 12, 24, 12).setBackgroundColor('#d92d86').setInteractive({ useHandCursor: true }), home = () => { audio.sfx.star(); this.scene.start('title'); };
    back.on('pointerup', home);
    this.opened = this.ids.map((id) => ready(id).open);
    this.ids.forEach((id, i) => {
      const { x, y } = this.at(i), { open, how } = ready(id);
      if (open) this.add.image(x, y - 24, this.still(id)).setDisplaySize(PIC.w, PIC.h).setDepth(72); else text(x, y - 22, '?', 70, '#8a62b8');
      const t = text(x, y + 56, open ? movieName(id) : how, 19, open ? '#ffffff' : '#b49ad0'); t.setScale(Math.min(1, (W - 20) / t.width));
      this.add.zone(x, y, W, H).setInteractive({ useHandCursor: open }).on('pointerup', () => { this.pick = i; this.play(); });
    });
    const kb = this.input.keyboard!, move = (d: number) => () => { this.pick = (this.pick + d + this.ids.length) % this.ids.length; audio.sfx.star(); };
    for (const [k, d] of [['LEFT', -1], ['A', -1], ['RIGHT', 1], ['D', 1], ['UP', -COLS], ['DOWN', COLS]] as const) kb.on('keydown-' + k, move(d));
    for (const k of ['SPACE', 'ENTER']) kb.on('keydown-' + k, () => this.play()); kb.on('keydown-ESC', home); kb.on('keydown-V', turn);
    this.events.once('shutdown', () => { kb.removeAllListeners(); this.game.events.off('view', refit); });
    audio.music('menu');
  }
  private opened: boolean[] = [];
  private at(i: number): { x: number; y: number } { const r = Math.floor(i / COLS), n = Math.min(COLS, this.ids.length - r * COLS); return { x: 640 + ((i % COLS) - (n - 1) / 2) * (W + GAP), y: TOP + H / 2 + r * (H + GAP) }; }
  /** Draws one moment of the movie as a little picture. */
  private still(id: string): string {
    const hero = starOf(id) ?? savedHero(), key = `still-${id}-${hero}`; if (this.textures.exists(key)) return key;
    useArt((k) => this.textures.get(k).getSourceImage() as HTMLCanvasElement);
    const tx = this.textures.createCanvas(key, PIC.w * 2, PIC.h * 2)!, c = tx.getContext(), k = (PIC.h * 2) / PICTURE; c.save(); c.lineCap = c.lineJoin = 'round';
    if (isBoss(id)) { c.translate(PIC.w, PIC.h); c.scale(k, k); drawEntranceStill(c, id); }
    else { const f = filmById(id)!, [shot, t] = f.still; c.translate(PIC.w - (view.w / 2) * k, -barSize()[0] * k); c.scale(k, k); drawShot(c, { ...f.shots[shot], fadeIn: 0, fadeOut: 0 }, t, { hero, talk: () => 0 }); }
    c.restore(); tx.refresh(); void BAR; return key;
  }
  private play(): void { const id = this.ids[this.pick]; audio.unlock(); if (!ready(id).open) { audio.sfx.warn(); return; } audio.sfx.check(); playMovie(this, id); }
  update(time: number, ms: number): void {
    this.t += Math.min(ms / 1000, 0.033); this.bg.update(this.t * 40, time / 1000); const g = this.g.clear();
    this.ids.forEach((id, i) => { const p = this.at(i), x = p.x - W / 2, y = p.y - H / 2, on = i === this.pick; if (on) g.fillStyle(0xff8fe0, 0.3 + Math.sin(this.t * 5) * 0.07).fillRoundedRect(x - 8, y - 8, W + 16, H + 16, 26); g.fillStyle(this.opened[i] ? 0x35136e : 0x1a083a, 0.94).fillRoundedRect(x, y, W, H, 20).lineStyle(on ? 5 : 2, on ? 0xffe04d : 0x8a62b8).strokeRoundedRect(x, y, W, H, 20); });
  }
}
/** Opens when somebody follows a link straight to a movie. Browsers need one tap before they allow sound. */
export class PosterScene extends Phaser.Scene {
  constructor() { super('poster'); }
  create(data: { id: string; /** opening the game */ first?: boolean }): void {
    new Backdrop(this).update(0, 0); this.cameras.main.setScroll(-(view.w - 1280) / 2, -view.top);
    const refit = () => this.scene.restart(data); this.game.events.once('view', refit); this.events.once('shutdown', () => this.game.events.off('view', refit));
    const text = (y: number, s: string, size: number, color: string) => this.add.text(640, y, s, { fontFamily: FONT, fontSize: `${size}px`, color, align: 'center', stroke: '#1a0636', strokeThickness: 9 }).setOrigin(0.5).setDepth(80);
    this.add.rectangle(640, 360, 2000, 1200, 0x14052e, 0.5).setDepth(70); if (data.first) this.add.image(640, 250, 'logo').setDepth(80).setScale(1.1); else text(290, movieName(data.id), 60, '#ffe9a0');
    this.tweens.add({ targets: text(data.first ? 480 : 420, data.first ? 'TAP TO START' : 'TAP OR PRESS SPACE TO WATCH', data.first ? 48 : 32, '#ffffff'), alpha: 0.4, duration: 700, yoyo: true, repeat: -1 });
    const go = () => { audio.unlock(); if (data.first) this.scene.start('film', { ids: ['opening'], hero: savedHero(), next: { scene: 'title' } }); else playMovie(this, data.id); }; this.input.once('pointerup', go); for (const k of ['SPACE', 'ENTER']) this.input.keyboard!.once('keydown-' + k, go);
  }
}
