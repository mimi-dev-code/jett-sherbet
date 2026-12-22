import Phaser from 'phaser';
import { Backdrop } from './art';
import { FONT } from './config';
import { drawEntranceStill } from './film/entrance';
import { filmById } from './film/films';
import { ENTRANCES, MOVIES, seen } from './film/library';
import { BAR, PICTURE, barSize, drawShot } from './film/player';
import { useArt } from './film/sets';
import type { Boss } from './level';
import { savedHero } from './select';
import { view } from './view';
import * as audio from './audio';

const W = 232, H = 172, GAP = 16, TOP = 112, COLS = 5, PIC = { w: 218, h: 94 };
const isBoss = (id: string): id is Boss => id in ENTRANCES;
export const movieName = (id: string): string => (isBoss(id) ? ENTRANCES[id].name : filmById(id)!.name);
/** Plays any movie, then comes back to the Movies page. */
export function playMovie(s: Phaser.Scene, id: string): void {
  const hero = savedHero();
  if (isBoss(id)) s.scene.start('game', { hero, level: ENTRANCES[id].level, movie: true });
  else s.scene.start('film', { ids: [id], hero, next: { scene: 'movies' } });
}
/** All the movies you have unlocked, to watch again. */
export class MoviesScene extends Phaser.Scene {
  private bg!: Backdrop; private g!: Phaser.GameObjects.Graphics; private pick = 0; private t = 0;
  constructor() { super('movies'); }
  create(): void {
    this.t = 0; this.cameras.main.setScroll(-(view.w - 1280) / 2, -view.top);
    const refit = () => this.scene.restart(); this.game.events.once('view', refit);
    this.bg = new Backdrop(this); this.g = this.add.graphics().setDepth(61);
    const text = (x: number, y: number, s: string, size: number, color: string) => this.add.text(x, y, s, { fontFamily: FONT, fontSize: `${size}px`, color, align: 'center', stroke: '#1a0636', strokeThickness: 5 }).setOrigin(0.5).setDepth(75);
    text(640, 56, 'MOVIES', 48, '#ffe9a0');
    const left = MOVIES.filter((m) => !seen(m)).length;
    text(640, 694, left ? 'Keep playing to unlock more movies!' : 'You have found every movie!', 20, '#a8ffd8');
    const back = text(108, 56, '< BACK', 24, '#ffffff').setPadding(24, 12, 24, 12).setBackgroundColor('#d92d86').setInteractive({ useHandCursor: true }), home = () => { audio.sfx.star(); this.scene.start('title'); };
    back.on('pointerup', home);
    MOVIES.forEach((id, i) => {
      const { x, y } = this.at(i), open = seen(id);
      if (open) this.add.image(x, y - 24, this.still(id)).setDisplaySize(PIC.w, PIC.h).setDepth(72); else text(x, y - 22, '?', 70, '#8a62b8');
      const t = text(x, y + 56, open ? movieName(id) : 'Locked', 19, open ? '#ffffff' : '#b49ad0'); t.setScale(Math.min(1, (W - 20) / t.width));
      this.add.zone(x, y, W, H).setInteractive({ useHandCursor: open }).on('pointerup', () => { this.pick = i; this.play(); });
    });
    const kb = this.input.keyboard!, move = (d: number) => () => { this.pick = (this.pick + d + MOVIES.length) % MOVIES.length; audio.sfx.star(); };
    for (const [k, d] of [['LEFT', -1], ['A', -1], ['RIGHT', 1], ['D', 1], ['UP', -COLS], ['DOWN', COLS]] as const) kb.on('keydown-' + k, move(d));
    for (const k of ['SPACE', 'ENTER']) kb.on('keydown-' + k, () => this.play()); kb.on('keydown-ESC', home);
    this.events.once('shutdown', () => { kb.removeAllListeners(); this.game.events.off('view', refit); });
    audio.music('menu');
  }
  private at(i: number): { x: number; y: number } { const r = Math.floor(i / COLS), n = Math.min(COLS, MOVIES.length - r * COLS); return { x: 640 + ((i % COLS) - (n - 1) / 2) * (W + GAP), y: TOP + H / 2 + r * (H + GAP) }; }
  /** Draws one moment of the movie as a little picture. */
  private still(id: string): string {
    const hero = savedHero(), key = `still-${id}-${hero}`; if (this.textures.exists(key)) return key;
    useArt((k) => this.textures.get(k).getSourceImage() as HTMLCanvasElement);
    const tx = this.textures.createCanvas(key, PIC.w * 2, PIC.h * 2)!, c = tx.getContext(), k = (PIC.h * 2) / PICTURE; c.save(); c.lineCap = c.lineJoin = 'round';
    if (isBoss(id)) { c.translate(PIC.w, PIC.h); c.scale(k, k); drawEntranceStill(c, id); }
    else { const f = filmById(id)!, [shot, t] = f.still; c.translate(PIC.w - (view.w / 2) * k, -barSize()[0] * k); c.scale(k, k); drawShot(c, { ...f.shots[shot], fadeIn: 0, fadeOut: 0 }, t, { hero, talk: () => 0 }); }
    c.restore(); tx.refresh(); void BAR; return key;
  }
  private play(): void { const id = MOVIES[this.pick]; audio.unlock(); if (!seen(id)) { audio.sfx.warn(); return; } audio.sfx.check(); playMovie(this, id); }
  update(time: number, ms: number): void {
    this.t += Math.min(ms / 1000, 0.033); this.bg.update(this.t * 40, time / 1000); const g = this.g.clear();
    MOVIES.forEach((id, i) => { const p = this.at(i), x = p.x - W / 2, y = p.y - H / 2, on = i === this.pick; if (on) g.fillStyle(0xff8fe0, 0.3 + Math.sin(this.t * 5) * 0.07).fillRoundedRect(x - 8, y - 8, W + 16, H + 16, 26); g.fillStyle(seen(id) ? 0x35136e : 0x1a083a, 0.94).fillRoundedRect(x, y, W, H, 20).lineStyle(on ? 5 : 2, on ? 0xffe04d : 0x8a62b8).strokeRoundedRect(x, y, W, H, 20); });
  }
}
/** Opens when somebody follows a link straight to a movie. Browsers need one tap before they allow sound. */
export class PosterScene extends Phaser.Scene {
  constructor() { super('poster'); }
  create(data: { id: string; /** opening the game for the first time */ first?: boolean }): void {
    new Backdrop(this).update(0, 0); this.cameras.main.setScroll(-(view.w - 1280) / 2, -view.top);
    const refit = () => this.scene.restart(data); this.game.events.once('view', refit); this.events.once('shutdown', () => this.game.events.off('view', refit));
    const text = (y: number, s: string, size: number, color: string) => this.add.text(640, y, s, { fontFamily: FONT, fontSize: `${size}px`, color, align: 'center', stroke: '#1a0636', strokeThickness: 9 }).setOrigin(0.5).setDepth(80);
    this.add.rectangle(640, 360, 2000, 1200, 0x14052e, 0.5).setDepth(70); if (data.first) this.add.image(640, 250, 'logo').setDepth(80).setScale(1.1); else text(290, movieName(data.id), 60, '#ffe9a0');
    this.tweens.add({ targets: text(data.first ? 480 : 420, data.first ? 'TAP TO START' : 'TAP OR PRESS SPACE TO WATCH', data.first ? 48 : 32, '#ffffff'), alpha: 0.4, duration: 700, yoyo: true, repeat: -1 });
    const go = () => { audio.unlock(); if (data.first) this.scene.start('film', { ids: ['opening'], hero: savedHero(), next: { scene: 'title' } }); else playMovie(this, data.id); }; this.input.once('pointerup', go); for (const k of ['SPACE', 'ENTER']) this.input.keyboard!.once('keydown-' + k, go);
  }
}
