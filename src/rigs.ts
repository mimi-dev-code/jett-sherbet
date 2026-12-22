import Phaser from 'phaser';
import { SS } from './art';
import type { HeroDef } from './heroes';
import { scarfColors, wornScarf } from './wallet';

type Img = Phaser.GameObjects.Image;
/** Characters are jointed puppets, moved by maths, so they animate smoothly at any frame rate. */
function part(s: Phaser.Scene, c: Phaser.GameObjects.Container, key: string, x: number, y: number, ox = 0.5, oy = 0.5): Img {
  const i = s.add.image(x, y, key).setOrigin(ox, oy).setScale(1 / SS);
  c.add(i);
  return i;
}
const ease = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));

export interface HeroPose { vx: number; vy: number; grounded: boolean; face: number; attack: number; flat: boolean; dash: boolean }

export class HeroRig {
  readonly c: Phaser.GameObjects.Container;
  private scarf: Phaser.GameObjects.Graphics;
  private pts: { x: number; y: number; px: number; py: number }[] = [];
  private legA: Img; private legB: Img; private torso: Img; private head: Img; private armB: Img;
  private arm: Phaser.GameObjects.Container; private aura: Img; private blade: Img;
  private t = 0; private run = 0; private squash = 1; private wasGrounded = true;
  constructor(s: Phaser.Scene, private def: HeroDef, private scale = 1, depth = 20) {
    this.scarf = s.add.graphics().setDepth(depth - 1);
    const c = (this.c = s.add.container(0, 0).setDepth(depth));
    this.aura = s.add.image(0, -50, 'glow').setTint(def.color).setAlpha(0.3).setBlendMode('ADD').setScale(1.1);
    c.add(this.aura);
    this.armB = part(s, c, def.id + '-arm', -7, -57, 0.5, 0.1);
    this.legB = part(s, c, def.id + '-leg', -5, -33, 0.45, 0.06);
    this.legA = part(s, c, def.id + '-leg', 6, -33, 0.45, 0.06);
    this.torso = part(s, c, def.id + '-torso', 0, -46);
    this.head = part(s, c, def.id + '-head', -2, -64, 0.5, 0.82);
    this.arm = s.add.container(7, -57);
    const blade = this.blade = s.add.image(-4, 23, def.id + '-weapon').setOrigin(0.12, 0.5).setScale(1 / SS), a = s.add.image(0, 0, def.id + '-arm').setOrigin(0.5, 0.1).setScale(1 / SS);
    this.arm.add([blade, a]);
    c.add(this.arm);
  }
  /** Shows or hides what the hero is holding, for when it has been thrown. */
  holding(on: boolean): void { this.blade.setVisible(on); }
  /** Keeps the hero inside a picture frame. */
  setMask(m: Phaser.Display.Masks.GeometryMask): void { this.c.setMask(m); this.scarf.setMask(m); }
  destroy(): void { this.c.destroy(); this.scarf.destroy(); }
  place(x: number, y: number): void {
    this.c.setPosition(x, y);
    this.pts = Array.from({ length: 11 }, () => ({ x, y: y - 58 * this.scale, px: x, py: y - 58 * this.scale }));
  }
  update(dt: number, x: number, y: number, p: HeroPose): void {
    this.t += dt;
    this.c.setPosition(x, y);
    if (p.grounded && !this.wasGrounded) this.squash = 0.78;
    if (!p.grounded && this.wasGrounded && p.vy < 0) this.squash = 1.2;
    this.wasGrounded = p.grounded;
    this.squash = ease(this.squash, 1, 12, dt);
    this.c.setScale((p.face * this.scale) / Math.sqrt(this.squash), this.scale * this.squash);
    const sp = Math.min(1, Math.abs(p.vx) / 400);
    this.run += dt * (4 + sp * 15) * (sp > 0.05 ? 1 : 0);
    const sw = Math.sin(this.run), breathe = Math.sin(this.t * 3) * 1.2;
    if (!p.grounded) {
      this.legA.rotation = ease(this.legA.rotation, p.vy < 0 ? -0.9 : -0.35, 16, dt); this.legB.rotation = ease(this.legB.rotation, p.vy < 0 ? 0.55 : 0.75, 16, dt);
    } else { this.legA.rotation = sw * 0.95 * sp; this.legB.rotation = -sw * 0.95 * sp; }
    const bob = p.grounded ? Math.abs(Math.cos(this.run)) * 4 * sp : 0, lean = p.dash ? 0.6 : sp * 0.16;
    this.torso.setY(-46 - bob).setRotation(lean);
    this.head.setPosition(-2 + lean * 14, -64 - bob + breathe * (1 - sp)).setRotation(lean * 0.4 + (p.flat ? 0.22 : 0));
    this.armB.setY(-57 - bob).setRotation(p.grounded ? sw * 0.9 * sp : 1.9);
    this.arm.y = -57 - bob;
    if (p.attack >= 0) this.arm.rotation = -2.5 + 2.9 * (1 - (1 - p.attack) ** 3);
    else this.arm.rotation = ease(this.arm.rotation, p.dash ? -0.9 : p.grounded ? 0.5 - sw * 0.35 * sp : -0.5, 14, dt);
    this.aura.setAlpha(p.flat ? 0 : 0.26 + Math.sin(this.t * 5) * 0.06);
    this.head.setTint(p.flat ? 0xb8a8c8 : 0xffffff);
    this.drawScarf(dt, x, y, p);
  }
  private drawScarf(dt: number, x: number, y: number, p: HeroPose): void {
    const k = this.scale, seg = 8 * k, a = this.pts;
    if (!a.length) this.place(x, y);
    const q = this.pts;
    q[0].x = x - p.face * 6 * k; q[0].y = y - 58 * k;
    for (let i = 1; i < q.length; i++) {
      const n = q[i], vx = (n.x - n.px) * 0.9, vy = (n.y - n.py) * 0.9;
      n.px = n.x; n.py = n.y;
      n.x += vx - p.face * 70 * k * dt; n.y += vy + (16 + Math.sin(this.t * 7 - i * 0.8) * 62) * k * dt;
    }
    for (let it = 0; it < 4; it++) for (let i = 1; i < q.length; i++) {
      const m = q[i - 1], n = q[i], dx = n.x - m.x, dy = n.y - m.y, d = Math.hypot(dx, dy) || 1, f = (d - seg) / d;
      if (i > 1) { m.x += dx * f * 0.5; m.y += dy * f * 0.5; n.x -= dx * f * 0.5; n.y -= dy * f * 0.5; } else { n.x -= dx * f; n.y -= dy * f; }
    }
    const g = this.scarf.clear().setVisible(this.c.visible).setAlpha(this.c.alpha);
    const [dark, main, shine] = scarfColors(this.def), stripes = wornScarf().stripes;
    for (const [col, w0, off] of [[dark, 7, 1.5], [main, 5.6, 0], [shine, 1.4, -2.4]]) {
      g.fillStyle(col);
      for (let i = 0; i < q.length - 1; i++) {
        if (stripes && col === main) g.fillStyle(stripes[i % stripes.length]);
        const w = w0 * k * (1 - i / q.length * 0.55), m = q[i], n = q[i + 1], o = off * k;
        g.fillCircle(m.x, m.y + o, w);
        g.fillTriangle(m.x, m.y - w + o, m.x, m.y + w + o, n.x, n.y - w * 0.92 + o).fillTriangle(m.x, m.y + w + o, n.x, n.y - w * 0.92 + o, n.x, n.y + w * 0.92 + o);
      }
    }
  }
}

export interface BossPose { walk: number; arm: number; lean: number; crouch: number; stunned: boolean; face: number; flash: boolean; chilled?: boolean }

export class BossRig {
  readonly c: Phaser.GameObjects.Container;
  private body: Img; private cape: Img; private legA: Img; private legB: Img; private armB: Img;
  private arm: Phaser.GameObjects.Container; private parts: Img[]; private limb: Img; private cane: Img;
  private t = 0; private r = 0.4;
  constructor(s: Phaser.Scene, private scale = 1, depth = 15) {
    const c = (this.c = s.add.container(0, 0).setDepth(depth));
    c.add(s.add.image(0, -130, 'glow').setTint(0xff2a3a).setBlendMode('ADD').setAlpha(0.4).setScale(3.2));
    this.cape = part(s, c, 'b-cape', -12, -132, 0.5, 0.03).setScale(0.62, 0.4);
    this.armB = part(s, c, 'b-limb', -48, -118, 0.5, 0.12);
    this.legB = part(s, c, 'b-limb', -24, -58, 0.5, 0.1).setScale(0.5, 0.36);
    this.legA = part(s, c, 'b-limb', 26, -58, 0.5, 0.1).setScale(0.5, 0.36);
    this.body = part(s, c, 'b-body', 0, -32, 0.5, 1);
    this.arm = s.add.container(46, -116);
    this.cane = s.add.image(-4, 66, 'b-cane').setOrigin(0.34, 0.39).setScale(1 / SS);
    this.limb = s.add.image(0, 0, 'b-limb').setOrigin(0.5, 0.12).setScale(1 / SS);
    this.arm.add([this.cane, this.limb]);
    c.add(this.arm);
    this.parts = [this.cape, this.armB, this.legA, this.legB, this.body, this.limb, this.cane];
  }
  update(dt: number, x: number, y: number, p: BossPose): void {
    this.t += dt;
    const sw = Math.sin(this.t * 8) * p.walk, breathe = Math.sin(this.t * 3) * 2;
    this.r = ease(this.r, p.arm, 20, dt);
    this.c.setPosition(x, y).setScale(p.face * this.scale * (1 + p.crouch * 0.12), this.scale * (1 - p.crouch * 0.22)).setRotation(p.face * p.lean + (p.stunned ? Math.sin(this.t * 14) * 0.04 : 0));
    this.legA.rotation = sw * 0.6; this.legB.rotation = -sw * 0.6;
    this.body.setY(-32 - Math.abs(sw) * 5 + breathe * 0.5).setRotation(sw * 0.05);
    this.cape.rotation = 0.12 + Math.sin(this.t * 2.4) * 0.05 + p.walk * 0.12;
    this.armB.rotation = 0.35 - sw * 0.5;
    this.arm.setRotation(this.r);
    this.cane.rotation = -this.r * 0.0;
    for (const i of this.parts) if (p.flash) i.setTintFill(0xffffff); else if (p.chilled) i.setTint(0x9fdcff); else if (p.stunned) i.setTint(0xffd0f0); else i.clearTint();
  }
}
