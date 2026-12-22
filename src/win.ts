import Phaser from 'phaser';
import { SS } from './art';
import * as audio from './audio';
import { FONT } from './config';
import type { HeroDef } from './heroes';
import type { Item } from './menu';
import { HeroRig } from './rigs';
import type { Medal } from './save';
import { view } from './view';

export interface WinInfo { title: string; about: string; hero: HeroDef; stars: number; total: number; time: string; medal: Medal | null; /** what is better than ever before */ best: { stars: boolean; time: boolean }; notes: string[]; /** boss practice has no stars to count */ practice: boolean }
const W = 1060, H = 610, MAIN = { y: 178, w: 306, h: 76 }, SMALL = { y: 256, w: 236, h: 56 };
/** Where button i of n goes: the first three are big, and the rest sit in a smaller row underneath. */
export function spot(i: number, n: number): { x: number; y: number; w: number; h: number } {
  const big = i < 3, row = big ? MAIN : SMALL, many = big ? Math.min(3, n) : n - 3, k = big ? i : i - 3;
  return { x: (k - (many - 1) / 2) * (row.w + 20), y: row.y, w: row.w, h: row.h };
}
/** The big finish: stars count up, the medal lands, and new records get shouted about. */
export class WinScreen {
  private box: Phaser.GameObjects.Container; private g: Phaser.GameObjects.Graphics; private rig: HeroRig; private t = 0; private pick = 0; private gone = false; private last = 0; private shown = 0; private step = 0;
  private count: Phaser.GameObjects.Text; private late: { at: number; o: Phaser.GameObjects.Text | Phaser.GameObjects.Container; f: () => void; on: boolean; k: number }[] = []; private words: Phaser.GameObjects.Text[];
  private readonly key = (e: KeyboardEvent): void => {
    if (this.t < 0.5 || e.timeStamp <= this.last || e.repeat) return; this.last = e.timeStamp; const go = ['Space', 'Enter', 'NumpadEnter'].includes(e.code);
    if (go && this.hurry()) return;
    if (go) { this.choose(this.pick); return; } if (e.code === 'Escape') { this.choose(Math.min(2, this.items.length - 1)); return; }
    const n = this.items.length, dy = ['ArrowUp', 'KeyW'].includes(e.code) ? -1 : ['ArrowDown', 'KeyS'].includes(e.code) ? 1 : 0, dx = ['ArrowLeft', 'KeyA'].includes(e.code) ? -1 : ['ArrowRight', 'KeyD'].includes(e.code) ? 1 : 0;
    if (dy && n > 3) this.pick = this.pick < 3 ? Math.min(n - 1, 3 + Math.min(this.pick, n - 4)) : this.pick - 3; else if (dx) this.pick = (this.pick + dx + n) % n; else return;
    audio.sfx.star();
  };
  private readonly over = (p: Phaser.Input.Pointer): void => { const i = this.under(p); if (i >= 0) this.pick = i; };
  private readonly tap = (p: Phaser.Input.Pointer): void => { if (this.t < 0.5) return; const i = this.under(p); if (i >= 0) { this.pick = i; this.choose(i); } else this.hurry(); };
  private readonly tick = (_: number, ms: number): void => this.update(Math.min(ms / 1000, 0.05));
  constructor(private s: Phaser.Scene, private info: WinInfo, private items: Item[]) {
    const text = (x: number, y: number, q: string, size: number, color: string, most = 9999) => { const o = s.add.text(x, y, q, { fontFamily: FONT, fontSize: `${size}px`, color, align: 'center', stroke: '#1a0636', strokeThickness: 6 }).setOrigin(0.5); return o.setScale(Math.min(1, most / Math.max(1, o.width))); };
    const shade = s.add.rectangle(0, 0, 2400, 1600, 0x14052e, 0.74), rays = s.add.graphics(); this.g = s.add.graphics();
    for (let i = 0; i < 14; i++) rays.fillStyle(info.hero.color, 0.09).slice(0, 0, 900, (i / 14) * Math.PI * 2, ((i + 0.5) / 14) * Math.PI * 2).fillPath(); this.rays = rays;
    const parts: Phaser.GameObjects.GameObject[] = [text(0, -248, info.title, 54, '#ffe9a0', W - 80), text(0, -198, info.about, 25, '#a8ffd8', W - 80)];
    this.count = text(info.practice ? 9999 : 40, -116, '0', 60, '#ffe04d').setOrigin(0, 0.5); this.of = text(0, -108, `/ ${info.total}`, 30, '#e6d8ff').setOrigin(0, 0.5).setVisible(!info.practice);
    if (!info.practice) parts.push(s.add.image(-2, -118, 'star').setDisplaySize(62, 62)); parts.push(this.count, this.of, text(-28, info.practice ? -90 : -38, info.time, 40, '#ffffff').setOrigin(0, 0.5));
    const add = (at: number, o: Phaser.GameObjects.Text | Phaser.GameObjects.Container, f: () => void) => { o.setAlpha(0); parts.push(o); this.late.push({ at, o, f, on: false, k: o.scale }); }, badge = (x: number, y: number, q: string) => text(x, y, q, 23, '#2a0a4e').setStroke('#fff', 0).setBackgroundColor('#ffe04d').setPadding(12, 6, 12, 6).setAngle(-4);
    const done = info.practice ? 0.7 : 0.6 + COUNT;
    if (info.best.stars) add(done + 0.1, badge(292, -124, 'NEW BEST!'), () => audio.sfx.power()); if (info.best.time) add(done + 0.35, badge(292, info.practice ? -90 : -36, 'NEW BEST!'), () => audio.sfx.power());
    if (!info.practice) { const m = info.medal, c = s.add.container(440, -84), a = s.add.graphics(), col = m ? Phaser.Display.Color.HexStringToColor(m.css).color : 0x3a2466;
      a.fillStyle(0xd92d86).fillTriangle(-34, 20, -8, 20, -30, 82).fillTriangle(34, 20, 8, 20, 30, 82).fillStyle(col).fillCircle(0, 0, 52).lineStyle(5, 0xffffff, m ? 0.75 : 0.2).strokeCircle(0, 0, 42); const st = s.add.image(0, 0, 'star').setDisplaySize(52, 52); if (!m) st.setTintFill(0x5a3a8a);
      c.add([a, st, text(0, 100, m ? m.name.toUpperCase() : 'NO MEDAL YET', m ? 27 : 18, m ? m.css : '#b49ad0')]); add(done + 0.6, c, () => (m ? audio.sfx.check() : undefined)); }
    info.notes.forEach((q, i) => add(done + 0.9 + i * 0.3, text(140, 30 + i * 36, q, 23, i ? '#ffc4dc' : '#ffe04d', 700), () => audio.sfx.star()));
    this.words = items.map((q, i) => { const p = spot(i, items.length); return text(p.x, p.y, typeof q.text === 'string' ? q.text : q.text(), i < 3 ? 31 : 24, '#ffffff', p.w - 30); });
    this.box = s.add.container(0, 0, [shade, rays, this.g, ...parts, ...this.words]).setScrollFactor(0, 0, true).setDepth(200);
    this.rig = new HeroRig(s, info.hero, 2.1, 202); this.place(); const [x, y] = this.feet(); this.rig.place(x, y);
    s.input.keyboard!.on('keydown', this.key); s.input.on('pointermove', this.over); s.input.on('pointerup', this.tap); s.events.on('update', this.tick); s.events.once('shutdown', this.close, this);
  }
  private rays: Phaser.GameObjects.Graphics; private of: Phaser.GameObjects.Text;
  private get size(): number { return Math.min(1, (view.w - 40) / W, (view.h - 16) / H); }
  /** Where the hero stands, in the world: the camera may be anywhere. */
  private feet(): [number, number] { const c = this.s.cameras.main; return [c.scrollX + view.w / 2 - 330 * this.size, c.scrollY + view.h / 2 + 104 * this.size]; }
  place(): void { this.box.setPosition(view.w / 2, view.h / 2).setScale(this.size); }
  private under(p: Phaser.Input.Pointer): number { const x = (p.x - view.w / 2) / this.size, y = (p.y - view.h / 2) / this.size; return this.items.findIndex((_, i) => { const q = spot(i, this.items.length); return Math.abs(x - q.x) < q.w / 2 && Math.abs(y - q.y) < q.h / 2 + 3; }); }
  private get end(): number { return Math.max(0.6 + (this.info.practice ? 0 : COUNT), ...this.late.map((l) => l.at)) + 0.3; }
  /** The first press finishes the counting, so nobody misses their medal. */
  private hurry(): boolean { if (this.t >= this.end) return false; this.t = this.end; return true; }
  private choose(i: number): void { audio.unlock(); audio.sfx.check(); this.items[i].go(); }
  private update(dt: number): void {
    if (this.gone) return; this.t += dt; const { info } = this; this.rays.angle += dt * 7;
    const k = Phaser.Math.Clamp((this.t - 0.6) / COUNT, 0, 1), now = Math.round(info.stars * (1 - (1 - k) ** 2)); if (now !== this.shown) { this.shown = now; if (this.t > this.step + 0.07 || now === info.stars) { this.step = this.t; audio.sfx.star(); } } this.count.setText(String(now)).setScale(k > 0 && k < 1 ? 1.12 : 1); this.of.setX(this.count.x + this.count.width + 14);
    for (const l of this.late) { if (this.t < l.at) continue; if (!l.on) { l.on = true; l.f(); } const q = Math.min(1, (this.t - l.at) / 0.28); l.o.setAlpha(Math.min(1, q * 3)).setScale(l.k * (1 + (1 - q) ** 2 * 1.6)); }
    const [x, y] = this.feet(), hop = Math.abs(Math.sin(this.t * 4.5)) * 26; this.rig.update(dt, x, y - hop, { vx: 0, vy: 0, grounded: hop < 4, face: 1, attack: this.t % 2.4 < 0.4 ? (this.t % 2.4) / 0.4 : -1, flat: false, dash: false });
    const g = this.g.clear(); g.fillStyle(0x1f0b45, 0.95).fillRoundedRect(-W / 2, -H / 2, W, H, 34).lineStyle(5, info.hero.color).strokeRoundedRect(-W / 2, -H / 2, W, H, 34).fillStyle(info.hero.color, 0.18).fillCircle(-330, 0, 140).fillStyle(0x0a0220, 0.4).fillEllipse(-330, 104, 150, 24);
    this.items.forEach((_, i) => { const p = spot(i, this.items.length), on = i === this.pick; g.fillStyle(on ? 0xd92d86 : 0x3a1a72).fillRoundedRect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, 24).lineStyle(on ? 5 : 2, on ? 0xffe04d : 0x8a62b8).strokeRoundedRect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, 24); });
  }
  close(): void { if (this.gone) return; this.gone = true; const s = this.s; s.input.keyboard?.off('keydown', this.key); s.input.off('pointermove', this.over); s.input.off('pointerup', this.tap); s.events.off('update', this.tick); s.events.off('shutdown', this.close, this); }
}
const COUNT = 1.5;
void SS;
