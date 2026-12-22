import Phaser from 'phaser';
import { SS, tex } from './art';
import { FONT } from './config';
import { type BossPose, frostbite, ginger, mallow, ramen } from './film/cast';
import { mumble } from './film/score';
import { ENTRANCES } from './film/library';
import { type Old, PALS } from './friendly';
import { loadSave } from './save';

const TALL: Record<Old, [number, (c: CanvasRenderingContext2D, p: BossPose) => void]> = {
  gingerdread: [150, (c, p) => ginger(c, 0, 0, 0.34, { ...p, piece: 0, hat: true })], mallowmaw: [120, (c, p) => mallow(c, 0, 0, 0.42, { ...p, heat: 0 })],
  ramen: [118, (c, p) => ramen(c, 0, 0, 0.42, { ...p, helmet: 0 })], frostbite: [150, (c, p) => frostbite(c, 0, 0, 0.42, { ...p, heat: 1, helmet: 0, cane: false })],
};
/** One friendly boss as two little pictures, arm down and arm up. */
export function palArt(s: Phaser.Scene, who: Old): void { for (const k of [0, 1]) tex(s, `pal-${who}-${k}`, 240, 210, SS, (c) => { c.translate(120, 200); TALL[who][1](c, { t: 0.9 + k * 0.4, tilt: -0.4, smile: 1, brow: 0.5, open: k * 0.4, look: [-0.5, 0], hands: [[-124, -110], [142, k ? -330 : -270]] }); }); }
export class Pals {
  private all: { img: Phaser.GameObjects.Image; who: Old; x: number; y: number; bubble: Phaser.GameObjects.Text; said: boolean; t: number }[];
  constructor(s: Phaser.Scene, level: string, T: number) {
    this.all = (PALS[level] ?? []).filter((q) => loadSave(ENTRANCES[q.who].level)).map((q) => { palArt(s, q.who); const x = q.x * T, y = q.y * T + 4;
      return { who: q.who, x, y, said: false, t: 0, img: s.add.image(x, y, `pal-${q.who}-0`).setOrigin(0.5, 200 / 210).setScale(1 / SS).setDepth(-1), bubble: s.add.text(x, y - TALL[q.who][0] - 26, q.says, { fontFamily: FONT, fontSize: '22px', color: '#3a1450', backgroundColor: '#fffbe8', padding: { x: 14, y: 8 } }).setOrigin(0.5).setDepth(7).setAlpha(0) }; });
  }
  update(dt: number, time: number, hx: number, hy: number): void { for (const p of this.all) { const near = Math.abs(hx - p.x) < 330 && Math.abs(hy - p.y) < 260; p.t = near ? p.t + dt : 0; p.img.setTexture(`pal-${p.who}-${near && time % 0.6 < 0.3 ? 1 : 0}`).setScale(1 / SS, (1 + Math.sin(time * 3) * 0.015) / SS).setFlipX(hx < p.x); p.bubble.alpha += ((near && p.t < 5 ? 1 : 0) - p.bubble.alpha) * Math.min(1, dt * 8); if (near && !p.said) { p.said = true; mumble(p.who, p.bubble.text, 0.4); } } }
}
