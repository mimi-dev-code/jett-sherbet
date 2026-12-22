import Phaser from 'phaser';
import { SS, tex } from './art';
import { FONT } from './config';
import { bitter, glint as paintGlint, type GlintPose } from './film/cast';
import { CHAT, CLUES, type Clue, type Moment } from './chat';
import { mumble } from './film/score';
import type { Theme } from './level';
import { view } from './view';

const MOODS: Record<string, Partial<GlintPose>> = {
  happy: { smile: 0.7 }, blink: { smile: 0.7, lid: 1 }, talk: { open: 0.7, smile: 0.6 }, cheer: { open: 0.8, smile: 1, arms: 1, brow: 1 }, look: { look: [1, -0.6], brow: 0.9, open: 0.25 }, scared: { tilt: -1, smile: -0.6, pupil: 0.6, brow: 0.8, arms: -0.4 }, asleep: { asleep: 1, dim: 1 }, dream: { asleep: 1, dim: 0.5, glow: 0.7 },
};
export function glintArt(s: Phaser.Scene): void {
  for (const [k, p] of Object.entries(MOODS)) tex(s, 'glint-' + k, 150, 150, 1, (c) => paintGlint(c, 75, 75, 0.78, { t: 0.5, glow: 0.55, stretch: 1, rot: -0.02, ...p }));
  // Bitter, hiding in the scenery
  tex(s, 'clue-eyes', 90, 40, SS, (c) => { for (const d of [-1, 1]) { const x = 45 + d * 17; const g = c.createRadialGradient(x, 20, 0, x, 20, 19); g.addColorStop(0, 'rgba(160,190,255,.8)'); g.addColorStop(1, 'rgba(160,190,255,0)'); c.fillStyle = g; c.fillRect(x - 20, 0, 40, 40); c.fillStyle = '#f4f8ff'; c.beginPath(); c.moveTo(x - 10, 20 - d * 3); c.quadraticCurveTo(x, 9, x + 10, 20 + d * 3); c.quadraticCurveTo(x, 28, x - 10, 20 - d * 3); c.fill(); } });
  tex(s, 'clue-shade', 200, 200, 1, (c) => { c.translate(100, 96); bitter(c, 0, 0, 0.66, { t: 2, eyes: 0, body: 1 }); });
  for (const [k, wall, roof, trim] of [['peaks', '#a4602e', '#ff8fc8', '#fff4f8'], ['volcano', '#5a2a30', '#2a1024', '#ff9a3d'], ['sakura', '#7a4a3a', '#33408a', '#ffcf5e'], ['frost', '#c98a58', '#f4fbff', '#8fd4ff'], ['dark', '#4a3a78', '#1c0f44', '#b49aff']]) tex(s, 'clue-hut-' + k, 150, 150, SS, (c) => {
    c.fillStyle = wall; c.beginPath(); c.roundRect(24, 58, 102, 92, 6); c.fill(); c.fillStyle = 'rgba(30,0,40,.25)'; c.fillRect(100, 60, 26, 90); c.fillStyle = roof; c.beginPath(); c.moveTo(6, 66); c.quadraticCurveTo(40, 40, 75, 10); c.quadraticCurveTo(110, 40, 144, 66); c.quadraticCurveTo(75, 52, 6, 66); c.fill(); c.strokeStyle = trim; c.lineWidth = 4; c.stroke(); c.fillStyle = '#0a0320'; c.beginPath(); c.roundRect(42, 78, 66, 46, 8); c.fill(); c.lineWidth = 5; c.stroke();
  });
}
type Img = Phaser.GameObjects.Image;
export interface Around { x: number; y: number; face: number; moving: boolean; hidden: boolean; danger: boolean; secret: { x: number; y: number } | null; boss: boolean }
/** Glint flies beside you: she points at secrets, hides from danger and chats. She never gets in the way. */
export class Companion {
  asleep = false; private img: Img; private x: number; private y: number; private t = 0; private mood = 'happy'; private moodFor = 0; private bubble: Phaser.GameObjects.Container; private words: Phaser.GameObjects.Text; private back: Phaser.GameObjects.Graphics; private showing = 0; private wait = 3; private still = 0; private last = ''; private nap = 0; private told = new Set<string>(); private trail = 0;
  constructor(private s: Phaser.Scene, x: number, y: number, private spark: (x: number, y: number) => void) {
    this.x = x - 60; this.y = y - 90; this.img = s.add.image(this.x, this.y, 'glint-happy').setDepth(23).setScale(0.62);
    this.back = s.add.graphics(); this.words = s.add.text(0, 0, '', { fontFamily: FONT, fontSize: '29px', color: '#3a1450' }).setOrigin(0.5); this.bubble = s.add.container(0, 0, [this.back, this.words]).setDepth(96).setVisible(false);
  }
  /** once means she only ever says it one time in each go. */
  say(m: Moment, o: { now?: boolean; once?: string; mood?: string; text?: string } = {}): void {
    if (o.once && this.told.has(o.once)) return; if (this.asleep && m !== 'petal') return; if (!o.now && (this.wait > 0 || this.showing > 0)) return; if (o.once) this.told.add(o.once);
    const all = CHAT[m].filter((q) => q !== this.last), text = this.last = o.text ?? (m === 'clue' && o.once ? CHAT.clue[Number(o.once.slice(-1))] : Phaser.Utils.Array.GetRandom(all));
    this.words.setText(text); const w = this.words.width + 34, h = this.words.height + 20; this.back.clear().fillStyle(0x3a1450, 0.35).fillRoundedRect(-w / 2 + 2, -h / 2 + 4, w, h, 18).fillStyle(0xfffbe8, 0.95).fillRoundedRect(-w / 2, -h / 2, w, h, 18).fillTriangle(-9, h / 2 - 2, 9, h / 2 - 2, 0, h / 2 + 13);
    this.showing = 1.5 + text.length * 0.05; this.wait = 6; this.bubble.setVisible(true).setScale(0.5); this.s.tweens.add({ targets: this.bubble, scale: 1, duration: 180, ease: 'Back.out' }); this.feel(o.mood ?? 'talk', this.showing * 0.7); mumble('glint', text, 0.5);
  }
  feel(mood: string, seconds: number): void { this.mood = mood; this.moodFor = seconds; }
  update(dt: number, a: Around): void {
    this.t += dt; this.wait -= dt; this.moodFor -= dt; this.still = a.moving ? 0 : this.still + dt; if (this.still > 9 && !a.boss) { this.still = 0; this.say('bored'); }
    this.img.setVisible(!a.hidden); let tx = a.x - a.face * 50, ty = a.y - 88 + Math.sin(this.t * 3) * 7, mood = this.moodFor > 0 ? this.mood : this.t % 3.4 < 0.14 ? 'blink' : 'happy';
    if (this.asleep) { tx = a.x - a.face * 30; ty = a.y - 34; mood = this.nap > 0 ? 'dream' : 'asleep'; this.nap -= dt; }
    else if (a.danger) { tx = a.x - a.face * 34; ty = a.y - 44; mood = 'scared'; this.say('danger', { mood: 'scared' }); }
    else if (a.secret) { const d = Math.hypot(a.secret.x - a.x, a.secret.y - a.y) || 1, r = Math.min(120, d * 0.5); tx = a.x + ((a.secret.x - a.x) / d) * r; ty = a.y - 40 + ((a.secret.y - a.y) / d) * r; mood = 'look'; if (Math.random() < 0.2) this.spark(tx, ty); this.say('secret', { mood: 'look' }); }
    const far = Math.hypot(tx - this.x, ty - this.y) > 700, k = this.asleep || far ? 1 : 1 - Math.exp(-dt * 6.5); this.x += (tx - this.x) * k; this.y += (ty - this.y) * k;
    this.img.setTexture('glint-' + mood).setPosition(this.x, this.y).setDepth(a.danger && !this.asleep ? 18 : 23).setRotation(this.asleep ? -a.face * 0.3 : Phaser.Math.Clamp((tx - this.x) * 0.004, -0.4, 0.4)).setFlipX(mood === 'look' && !!a.secret && a.secret.x < a.x);
    this.trail -= dt; if (this.trail < 0 && !this.asleep && !a.hidden) { this.trail = 0.12; this.spark(this.x, this.y + 12); }
    this.showing -= dt; if (this.showing <= 0 || a.hidden) this.bubble.setVisible(false); else { const v = this.s.cameras.main.worldView, w = this.words.width / 2 + 26; this.bubble.setPosition(Phaser.Math.Clamp(this.x - a.face * 20, v.x + w + view.left, v.right - w - view.right), Math.max(this.y - 62, v.y + 150)).setAlpha(Math.min(1, this.showing * 5)); }
  }
  dream(): void { this.nap = 2.5; this.say('petal', { now: true, mood: 'dream' }); }
  hush(): void { this.showing = 0; this.bubble.setVisible(false); }
}

export class Clues {
  private all: { q: Clue; x: number; y: number; eyes: Img; body: Img; on: number; gone: boolean }[];
  constructor(s: Phaser.Scene, level: string, theme: Theme, T: number) {
    this.all = (CLUES[level] ?? []).map((q) => { const x = q.x * T, y = q.y * T, hut = q.kind === 'window', body = s.add.image(x, y + (hut ? 2 : -52), hut ? 'clue-hut-' + theme : 'clue-shade').setOrigin(0.5, hut ? 1 : 0.5).setScale(hut ? 1 / SS : q.kind === 'smoke' ? 1 : 0.72, hut ? 1 / SS : q.kind === 'smoke' ? 1 : 0.72).setDepth(-1).setAlpha(hut ? 1 : 0); return { q, x, y, body, eyes: s.add.image(x, y - (hut ? 48 : 66), 'clue-eyes').setScale(hut ? 1 / SS : 0.9 / SS).setDepth(-1).setAlpha(0), on: 0, gone: false }; });
  }
  /** Tells you which clue, if any, has just been spotted. */
  update(dt: number, time: number, hx: number, hy: number): number {
    let found = -1; this.all.forEach((c, i) => {
      const dx = hx - c.x, d = Math.abs(dx), near = Math.abs(hy - c.y) < 330 && d < 430; if (near && d < 235 && !c.gone && c.on > 0.6) { c.gone = true; found = i; }
      c.on = Phaser.Math.Clamp(c.on + (near && !c.gone ? dt * 1.8 : -dt * 1.3), 0, 1); const blinkNow = time % 2.6 < 0.13 ? 0.1 : 1;
      if (c.q.kind === 'window') c.eyes.setAlpha(c.on).setX(c.x + Phaser.Math.Clamp(dx * 0.02, -7, 7)); else {
        // the shadow walks the opposite way to you; the smoke drifts up and away
        const x = c.x - (c.q.kind === 'shadow' ? Phaser.Math.Clamp(dx * 0.42, -110, 110) : 0), up = c.q.kind === 'smoke' && c.gone ? (1 - c.on) * 110 : 0; c.body.setPosition(x, c.y - 52 - up).setAlpha(c.on * 0.62).setRotation(Math.sin(time * 2) * 0.05); c.eyes.setPosition(x - Math.sign(-dx) * 4, c.y - 66 - up).setAlpha(c.on);
      } c.eyes.scaleY = (c.q.kind === 'window' ? 1 : 0.9) / SS * blinkNow;
    }); return found;
  }
}
