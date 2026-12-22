import Phaser from 'phaser';
import { FONT } from './config';
import { view } from './view';
import * as audio from './audio';

export interface Item { text: string | (() => string); go: () => void; /** left and right change this one instead of moving */ adjust?: (d: number) => void }
const W = 520;
const label = (q: Item): string => (typeof q.text === 'string' ? q.text : q.text());
/** A box with big buttons, for keyboards, mice and fingers. Used by the pause menu and for "Continue?". */
export class Menu {
  private box: Phaser.GameObjects.Container; private g: Phaser.GameObjects.Graphics; private words: Phaser.GameObjects.Text[]; private shade: Phaser.GameObjects.Rectangle;
  private pick = 0; private first: number; private born: number; private gone = false; private last = 0; readonly h: number; private readonly row: number; private readonly btn: number;
  private readonly key = (e: KeyboardEvent): void => {
    // the game engine can hand over the same press twice when keys are pressed very quickly
    if (this.young || e.timeStamp <= this.last) return; this.last = e.timeStamp;
    const side = ['ArrowLeft', 'KeyA'].includes(e.code) ? -1 : ['ArrowRight', 'KeyD'].includes(e.code) ? 1 : 0, turn = this.items[this.pick].adjust;
    if (side && turn) { turn(side); audio.sfx.star(); this.draw(); return; }
    const d = ['ArrowUp', 'ArrowLeft', 'KeyW', 'KeyA'].includes(e.code) ? -1 : ['ArrowDown', 'ArrowRight', 'KeyS', 'KeyD'].includes(e.code) ? 1 : 0;
    if (d) { this.pick = (this.pick + d + this.items.length) % this.items.length; audio.sfx.star(); this.draw(); }
    else if (['Space', 'Enter', 'NumpadEnter'].includes(e.code) && !e.repeat) this.choose(this.pick);
    else if (['Escape', 'KeyP'].includes(e.code) && !e.repeat) this.back();
  };
  private readonly over = (p: Phaser.Input.Pointer): void => { const i = this.under(p); if (i >= 0 && i !== this.pick) { this.pick = i; this.draw(); } };
  private readonly tap = (p: Phaser.Input.Pointer): void => { const i = this.under(p); if (i < 0 || this.young) return; const turn = this.items[i].adjust; if (turn) { this.pick = i; turn(p.x < view.w / 2 ? -1 : 1); audio.unlock(); audio.sfx.star(); this.draw(); } else this.choose(i); };
  constructor(private s: Phaser.Scene, title: string, about: string, private items: Item[], private back: () => void, /** how long to ignore presses for, so nobody skips it by accident */ private wait = 180) {
    this.born = performance.now(); this.row = items.length > 4 ? 82 : 92; this.btn = this.row - 16; const ROW = this.row, BTN = this.btn;
    const text = (y: number, q: string, size: number, color: string) => s.add.text(0, y, q, { fontFamily: FONT, fontSize: `${size}px`, color, align: 'center', stroke: '#1a0636', strokeThickness: 6, lineSpacing: 6 }).setOrigin(0.5);
    const sub = text(0, about, 25, '#a8ffd8'), extra = about ? sub.height + 18 : 0; this.h = 112 + extra + items.length * ROW + 16;
    this.first = -this.h / 2 + 112 + extra + BTN / 2 - 6; sub.setY(-this.h / 2 + 100 + extra / 2 - 4).setScale(Math.min(1, (W - 40) / Math.max(1, sub.width)));
    this.shade = s.add.rectangle(0, 0, 2400, 1600, 0x14052e, 0.72); this.g = s.add.graphics(); this.words = items.map((q, i) => text(this.first + i * ROW, label(q), 33, '#ffffff'));
    const head = text(-this.h / 2 + 58, title, 48, '#ffe9a0'); head.setScale(Math.min(1, (W - 40) / head.width));
    this.box = s.add.container(0, 0, [this.shade, this.g, head, sub, ...this.words]).setScrollFactor(0, 0, true).setDepth(200);
    this.place(); this.draw();
    s.input.keyboard!.on('keydown', this.key); s.input.on('pointermove', this.over); s.input.on('pointerup', this.tap); s.events.once('shutdown', this.close, this);
  }
  /** The press that opened the menu must not choose something too. */
  private get young(): boolean { return performance.now() - this.born < this.wait; }
  place(): void { this.box.setPosition(view.w / 2, view.h / 2); }
  private under(p: Phaser.Input.Pointer): number { const x = p.x - view.w / 2, y = p.y - view.h / 2; return Math.abs(x) > W / 2 - 40 ? -1 : this.items.findIndex((_, i) => Math.abs(y - this.first - i * this.row) < this.btn / 2 + 4); }
  private choose(i: number): void { audio.unlock(); audio.sfx.check(); this.items[i].go(); if (!this.gone) this.draw(); }
  private draw(): void {
    const g = this.g.clear(), h = this.h, ROW = this.row, BTN = this.btn; this.words.forEach((w, i) => { w.setText(label(this.items[i])).setScale(1); w.setScale(Math.min(1, (W - 110) / w.width)); }); g.fillStyle(0x1f0b45, 0.97).fillRoundedRect(-W / 2, -h / 2, W, h, 30).lineStyle(4, 0xff8fd0).strokeRoundedRect(-W / 2, -h / 2, W, h, 30);
    this.items.forEach((_, i) => { const on = i === this.pick, y = this.first + i * ROW - BTN / 2; g.fillStyle(on ? 0xd92d86 : 0x3a1a72).fillRoundedRect(-W / 2 + 40, y, W - 80, BTN, 24).lineStyle(on ? 5 : 2, on ? 0xffe04d : 0x8a62b8).strokeRoundedRect(-W / 2 + 40, y, W - 80, BTN, 24); });
  }
  close(): void {
    if (this.gone) return; this.gone = true; const s = this.s;
    s.input.keyboard?.off('keydown', this.key); s.input.off('pointermove', this.over); s.input.off('pointerup', this.tap); s.events.off('shutdown', this.close, this); this.box.destroy();
  }
}
