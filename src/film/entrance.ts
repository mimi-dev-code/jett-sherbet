import type Phaser from 'phaser';
import type { BossLike } from '../boss';
import type { HeroId } from '../heroes';
import { FONT } from '../config';
import type { Boss } from '../level';
import * as audio from '../audio';
import { view } from '../view';
import { bitter, chop, frostbite, ginger, mallow, ramen } from './cast';
import { type C, E, alpha, at, clamp, debris, dot, fog, glow, keys, lerp, lin, motes, oval, poly, ring, rnd, seg, sin, vignette, wash, wob } from './draw';
import { PICTURE, bars, barSize, screen } from './player';
import { cold, fx, mumble } from './score';
import { shaking } from '../settings';
const { sfx } = audio;
import { flame } from './sets';

export const SHOUT: Record<Boss, string[]> = { gingerdread: ['NOBODY', 'leaves', 'my', 'party!'], mallowmaw: ['Too', 'big?', 'I\'ll', 'show', 'you', 'BIG!'], ramen: ['You\'re', 'next', 'on', 'the', 'MENU!'], frostbite: ['Chill', 'out...', 'FOREVER!'], bitter: ['You', 'should', 'have', 'FORGOTTEN', 'me!'] };
/** Moments in the entrance, in seconds. boom is when the boss arrives. */
export const BEAT = { boom: 2.9, eyes: 3.9, face: 4.7, name: 7.4, fight: 8.75, end: 9.5 };
const LOOK: Record<Boss, { css: [string, string]; bits: string[]; ring: string }> = { gingerdread: { css: ['#ffe9c0', '#ff9a3d'], bits: ['#d3813f', '#8a4424', '#fff4f8', '#ff9fcf'], ring: '#ffd0ea' }, mallowmaw: { css: ['#fff3a8', '#ff6a1e'], bits: ['#ffb12e', '#ff6a1e', '#fff3c0', '#7a3018'], ring: '#ffb04a' }, ramen: { css: ['#fff0c0', '#ff4a4a'], bits: ['#ffe9a8', '#d92638', '#ffcf5e', '#fff'], ring: '#fff0e0' }, frostbite: { css: ['#ffffff', '#6fb8ff'], bits: ['#ffffff', '#a8e4ff', '#5a9cf0', '#c8c0ff'], ring: '#c8f0ff' }, bitter: { css: ['#ffffff', '#a06aff'], bits: ['#1c0a4a', '#5a34c0', '#c8a8ff', '#0c0428'], ring: '#c8a8ff' } };
export interface Stage { cam: Phaser.Cameras.Scene2D.Camera; boss: BossLike; heroX: number; floor: number; middle: number; /** crumbs on the real floor */ crumbs(x: number, y: number, n: number): void }

/** A boss arriving in the real arena. It never lasts more than ten seconds. */
export class Entrance {
  t = 0; done = false; private rush = -1; private fired = 0; private cues: [number, () => void][]; private readonly bx: number; private readonly from: number; private mid: [number, number] = [0, 0];
  constructor(private kind: Boss, private s: Stage, private hero: HeroId) {
    this.bx = s.boss.x; s.boss.stage(-900); s.boss.rig.c.setVisible(false); s.cam.stopFollow(); s.cam.removeBounds(); this.from = s.cam.midPoint.x;
    audio.openFilm(); screen().open(() => { this.done = true; }, () => { if (this.rush < 0) this.rush = Object.values(BEAT).find((b) => b > this.t + 0.05) ?? BEAT.end; });
    const say = SHOUT[kind], B = BEAT, pre: [number, () => void][] = kind === 'gingerdread' ? [[1.3, () => fx.fall(1.6)]] : kind === 'mallowmaw' ? [[0.7, fx.bubble], [1.2, fx.bubble], [1.7, fx.bubble], [2.1, fx.bubble], [2.5, fx.bubble]] : kind === 'bitter' ? [[0.5, () => fx.wind(2.4, 0.4)], [1, fx.heart], [1.6, fx.heart], [2.1, fx.heart], [2.45, fx.heart]] : kind === 'frostbite' ? [[0.6, () => fx.wind(2.4, 0.4)], [1.1, sfx.ice], [1.5, sfx.ice], [1.9, sfx.ice], [2.25, sfx.ice], [2.6, fx.crack]] : [[1.3, fx.thud], [1.32, fx.gong], [1.9, fx.thud], [1.92, fx.gong], [2.1, () => fx.hiss()]];
    this.cues = [[0.05, () => cold(3, 0.08)], [0.4, () => fx.rumble(2.4, 0.8)], ...pre, [B.boom, () => { fx.boom(); s.boss.stage(s.floor); s.boss.rig.c.setVisible(true); s.crumbs(this.bx, s.floor, 40); if (kind === 'mallowmaw') fx.fire(2, 0.4); if (kind === 'ramen') fx.whoosh(0.9, 0.6); if (kind === 'frostbite') { fx.crack(); fx.chime(5); } }], [B.eyes, () => fx.gong()], ...say.map((_, i) => [B.face + 0.35 + this.gap() * i, () => fx.word(i)] as [number, () => void]), [B.face + 0.3, () => mumble(kind, say.join(' '))], [B.name, () => { fx.whoosh(0.25, 0.4); }], [B.name + 0.2, fx.boom], [B.fight, () => { fx.gong(); fx.slam(); }]];
    this.cues.sort((a, b) => a[0] - b[0]);
  }
  private gap(): number { return this.kind === 'mallowmaw' ? 0.27 : this.kind === 'ramen' ? 0.32 : this.kind === 'frostbite' ? 0.46 : 0.38; }
  /** Everything stops for a split second when he lands. */
  private get after(): number { const u = this.t - BEAT.boom; return u < 0 ? -1 : u < 0.13 ? 0 : u - 0.13; }
  update(ms: number): void {
    const dt = Math.min(ms / 1000, 0.05); this.t += dt * (this.rush >= 0 ? 6 : 1); if (this.rush >= 0 && this.t >= this.rush) { this.t = this.rush; this.rush = -1; }
    while (this.fired < this.cues.length && this.cues[this.fired][0] <= this.t) this.cues[this.fired++][1]();
    if (this.t >= BEAT.end) this.done = true;
    this.shoot(); this.draw(screen().begin(ms));
  }
  finish(): void { screen().close(); audio.closeFilm(); const { boss, cam } = this.s; boss.rig.c.setVisible(true); boss.ready(); cam.setZoom(1); }
  /** Where the boss is standing. */
  get x(): number { return this.bx; }
  /** The real camera: from the hero, to the arrival, to the boss. */
  private shoot(): void {
    const { cam, heroX, floor, middle } = this.s, t = this.t, u = this.after;
    const x = keys(t, [0, this.from], [0.7, heroX + 40], [1.7, this.bx - 60], [BEAT.boom, this.bx - 90], [BEAT.eyes, this.bx - 60], [BEAT.face, this.bx], [BEAT.name, middle], [BEAT.end, middle]), z = t > BEAT.face ? 1 : keys(t, [0, 1], [0.7, 1.22], [1.7, 1.12], [BEAT.boom, 1.2], [BEAT.eyes, 1.16], [BEAT.face, 1.5]), sh = ((u >= 0 ? 30 * Math.exp(-u * 3.2) : t > 0.4 ? 2 + t : 0) + (t > BEAT.name + 0.2 ? 14 * Math.exp(-(t - BEAT.name - 0.2) * 6) : 0)) * shaking();
    const hw = view.w / 2 / z, hh = view.h / 2 / z, ease = seg(t, 0, 0.7), right = Math.min(x, middle + view.w / 2 - hw), y = clamp(floor - 190, -view.top + hh, view.h - view.top - hh);
    this.mid = [lerp(this.from, right, ease) + wob(t * 33) * sh * (z > 1.01 ? 1 : 0.6), y + wob(t * 37, 3) * sh * 0.5]; cam.setZoom(z); cam.setScroll(this.mid[0] - view.w / 2, this.mid[1] - view.h / 2);
  }
  private spot(wx: number, wy: number): [number, number, number] { const z = this.s.cam.zoom; return [(wx - this.mid[0]) * z + view.w / 2, (wy - this.mid[1]) * z + view.h / 2, z]; }
  private draw(c: C): void {
    const t = this.t, B = BEAT, u = this.after, k = this.kind, L = LOOK[k], [bx, by, z] = this.spot(this.bx, this.s.floor), inn = seg(t, 0, 0.5, E.out), out = seg(t, B.end - 0.4, B.end);
    if (t < B.face || t >= B.name) {
      const dark = t < B.boom ? 0.62 * seg(t, 0.2, 1) : t < B.face ? 0.38 : 0.3 * (1 - out); alpha(c, dark, () => { c.fillStyle = '#0a0220'; c.fillRect(0, 0, view.w, view.h); });
      if (t < B.boom) this.before(c, bx, by, z);
      if (u >= 0 && t < B.face) this.boom(c, bx, by, z, u, L);
      // the eyes light up in the dark
      if (t > B.eyes - 0.25 && t < B.face) { const on = seg(t, B.eyes - 0.1, B.eyes + 0.15, E.out), [ey, ex] = k === 'gingerdread' ? [172, 23] : k === 'mallowmaw' ? [118, 38] : k === 'frostbite' ? [160, 13] : k === 'bitter' ? [146, 32] : [92, 44], [hot, mid] = k === 'frostbite' || k === 'bitter' ? ['110,190,255', '70,120,255'] : ['255,120,30', '255,90,20']; alpha(c, seg(t, B.eyes - 0.25, B.eyes) * 0.4, () => { c.fillStyle = '#0a0220'; c.fillRect(0, 0, view.w, view.h); }); for (const d of [-1, 1]) { glow(c, bx + d * ex * z, by - ey * z, (k === 'frostbite' ? 40 : 74) * z * on, hot, on); glow(c, bx + d * ex * z, by - ey * z, (k === 'frostbite' ? 15 : 24) * z * on, '255,250,230', on); glow(c, bx + d * ex * z, by - ey * z, 190 * z * on, mid, 0.35 * on); } }
      if (t >= B.name) this.titles(c, L.css);
    } else this.face(c, L.css);
    bars(c, inn * (1 - out));
  }
  /** What you see before he lands. */
  private before(c: C, x: number, y: number, z: number): void {
    const t = this.t, k = this.kind; for (let i = 0; i < 16; i++) { const q = (t * 2.4 + rnd(i)) % 1; if (t > 0.5) at(c, x + (rnd(i * 3) - 0.6) * 1000 * z, y - Math.sin(q * Math.PI) * (10 + t * 9) * z, z, i, () => poly(c, [-5, -4, 5, -3, 3, 5, -4, 4], '#f0c0a0')); }
    if (k === 'gingerdread') { const g = seg(t, 1.1, BEAT.boom, E.in); oval(c, x, y, (30 + g * 105) * z, (6 + g * 13) * z, 0, `rgba(10,0,24,${0.35 + g * 0.5})`); const f = seg(t, 2.45, BEAT.boom, E.in); if (f > 0) { const gy = lerp(-420, y, f); for (let i = 0; i < 9; i++) alpha(c, 0.5, () => { c.fillStyle = '#ffe0c0'; c.fillRect(x - 90 * z + i * 22 * z, gy - (430 + rnd(i) * 260) * z, 4, 200 * z); }); ginger(c, x, gy, 0.62 * z, { t, tilt: 1, open: 0.7, face: -1, sq: 1.16, hands: [[-150, -260], [150, -270]] }); } }
    if (k === 'mallowmaw') { const g = seg(t, 0.6, 2.7); glow(c, x, y, 330 * z * g, '255,120,30', 0.8 * g); oval(c, x, y + 4 * z, 170 * g * z, 25 * g * z, 0, lin(c, 0, y - 20, 0, y + 26, '#ffd25a', '#ff8a1e', '#c8480a')); for (let i = 0; i < 9; i++) { const q = (t * 1.5 + rnd(i)) % 1, r = (8 + rnd(i * 3) * 19) * g * Math.sin(q * Math.PI) * z * (0.6 + g); dot(c, x + (rnd(i * 5) - 0.5) * 270 * g * z, y - r * 0.6 - q * 14, r, '#ffa52e'); dot(c, x + (rnd(i * 5) - 0.5) * 270 * g * z - r * 0.3, y - r - q * 14, r * 0.25, '#fff6c0'); } if (t > 2.45) { const b = seg(t, 2.45, BEAT.boom, E.in); oval(c, x, y, 125 * b * z, 92 * b * z, 0, lin(c, 0, y - 90 * z, 0, y, '#ffe08a', '#ff9a1e', '#d8540a')); } }
    if (k === 'frostbite') { const g = seg(t, 0.9, 2.5); glow(c, x, y - 120 * z, 330 * z * g, '120,200,255', 0.7 * g); for (let i = 0; i < 70; i++) { const a = t * (5 + rnd(i) * 4) + i, h = rnd(i * 3) * 320 * g, r = (170 - h * 0.35) * (0.5 + rnd(i * 5) * 0.7); dot(c, x + Math.cos(a) * r * z, y - (h + Math.sin(a) * 14) * z, (2 + rnd(i * 7) * 5) * z, `rgba(255,255,255,${0.85 * seg(t, 0.5, 1.2)})`); } for (const [i, [dx, w, h]] of ([[-112, 24, 130], [112, 24, 140], [-72, 30, 230], [74, 30, 215], [-30, 34, 300], [34, 34, 285], [0, 42, 350]] as [number, number, number][]).entries()) { const q = seg(t, 1.05 + i * 0.19, 1.3 + i * 0.19, E.back), hh = h * q * z, sh = t > 2.6 ? wob(t * 40, i) * 5 : 0; if (q <= 0) continue; const px = x + dx * z + sh, ww = w * z; poly(c, [px - ww, y, px - ww * 0.7, y - hh * 0.8, px, y - hh, px + ww * 0.7, y - hh * 0.78, px + ww, y], lin(c, px - ww, 0, px + ww, 0, '#f4feff', '#9fdcff', '#3f74dc')); poly(c, [px - ww * 0.6, y, px - ww * 0.42, y - hh * 0.75, px - ww * 0.1, y - hh * 0.86, px - ww * 0.2, y], 'rgba(255,255,255,.5)'); } if (t > 2.55) for (let i = 0; i < 7; i++) { const a = i * 0.9; glow(c, x + Math.cos(a) * 60 * z, y - (150 + Math.sin(a) * 90) * z, 60 * z, '230,250,255', seg(t, 2.55, 2.9)); } }
    // all the light gets pulled into one spot, and then it opens its eyes
    if (k === 'bitter') { const g = seg(t, 0.5, 2.6); for (let i = 0; i < 60; i++) { const q = (t * 0.7 + rnd(i)) % 1, a = rnd(i * 3) * 6.283, r = (1 - q) * 620 * z; dot(c, x + Math.cos(a) * r, y - 120 * z + Math.sin(a) * r * 0.6, (2 + rnd(i * 7) * 5) * z * (1 - q * 0.5), ['#ff8fa0', '#ffe28a', '#9ff0b0', '#9fd4ff', '#d0a8ff'][i % 5]); } for (let i = 0; i < 5; i++) fog(c, x + wob(t * 2, i) * 60 * z, y - (60 + i * 38) * z * g, 190 * g * z, 130 * g * z, '10,2,30', 0.75 * g); oval(c, x, y + 4 * z, 190 * g * z, 24 * g * z, 0, '#07021a'); }
    if (k === 'ramen') { for (const [d, at0] of [[-1, 1.3], [1, 1.9]]) { const f = seg(t, at0 - 0.16, at0, E.in), v = t - at0; if (f <= 0) continue; at(c, x + d * 165 * z + (v > 0 ? Math.sin(v * 50) * 9 * Math.exp(-v * 7) : 0), lerp(-900, y + 40 * z, f), 2.1 * z, Math.PI + d * 0.07, () => { c.translate(0, 262); c.scale(1, 1.15); chop(c); }); if (v > 0) { debris(c, x + d * 165 * z, y, v, 14, 380, ['#ffc4dc', '#8a86d0', '#fff'], 8, 1000, d); ring(c, x + d * 165 * z, y, v * 620, 9, '#fff', 0.6 - v * 1.5, 0.2); } }
      const s = seg(t, 1.9, 2.75); alpha(c, s * 0.72, () => { c.fillStyle = lin(c, 0, 0, 0, view.h, '#d9c8dc', '#fff0e6'); c.fillRect(0, 0, view.w, view.h); }); for (let i = 0; i < 26; i++) { const a = rnd(i) * view.w * 1.1 - 40, h = view.h - 60 - rnd(i * 3) * view.h * s; fog(c, lerp(x, a, 0.25 + s * 0.75) + wob(t, i) * 30, h, 250 * s + 30, 190 * s + 20, '255,240,232', 0.62 * s); } if (t > 2.35) for (const d of [-1, 1]) glow(c, x + d * 48 * z, y - 100 * z, 80 * z, '255,90,40', seg(t, 2.35, 2.7)); }
  }
  private boom(c: C, x: number, y: number, z: number, u: number, L: { bits: string[]; ring: string }): void {
    const k = this.kind; if (k === 'mallowmaw') for (let i = 0; i < 12; i++) flame(c, x + (i - 5.5) * 24 * z, y - (150 + wob(this.t * 4, i) * 16) * z + Math.abs(i - 5.5) * 7, 1.5 * z * (1 - Math.abs(i - 5.5) / 9), this.t, i);
    if (k === 'gingerdread') for (let i = 0; i < 9; i++) { const d = i % 2 ? 1 : -1, g = E.out(clamp(u * 5)); let px = x + d * 40 * z, py = y; c.strokeStyle = '#4a1f38'; c.lineWidth = 7 * (1 - i / 14) * z; c.beginPath(); c.moveTo(px, py); for (let q = 0; q < 5; q++) { px += d * (34 + rnd(i * 9 + q) * 44) * g * z; py += (rnd(i * 5 + q) * 24 - (i % 3) * 3) * g * z; c.lineTo(px, py); } c.stroke(); }
    if (k === 'ramen') for (let i = 0; i < 30; i++) { const a = rnd(i) * 6.28, r = (60 + E.out(clamp(u / 1)) * 1500 * (0.5 + rnd(i * 3))) * z; fog(c, x + Math.cos(a) * r, y - 120 * z + Math.sin(a) * r * 0.7, 240, 190, '255,240,232', 0.75 * (1 - seg(u, 0.1, 0.9))); }
    for (const q of [0, 0.12]) if (u > q) ring(c, x, y, (u - q) * 1500 * z, 40 * (1 - u * 0.6), L.ring, 1 - (u - q) * 1.5, 0.24); debris(c, x, y - 20, u, 46, 980, L.bits, 15, 1500); for (let i = 0; i < 14; i++) { const d = i % 2 ? 1 : -1, g = E.out(clamp(u / 1.1)); fog(c, x + d * (60 + g * (160 + rnd(i) * 330)) * z, y - rnd(i * 3) * 80 * g * z, (60 + g * 90) * z, (40 + g * 50) * z, '255,226,236', 0.62 * (1 - g)); }
    alpha(c, 1 - seg(u, 0.02, 0.4, E.out), () => { c.fillStyle = '#fffaf0'; c.fillRect(0, 0, view.w, view.h); });
    if (u < 1) { const s = u < 0.01 ? 1.25 : 1 + 0.25 * Math.exp(-u * 9); slam(c, 'BOOM!', view.w / 2 - 190, barSize()[0] + 190, 190 * s, -0.09, ['#fffbd0', '#ffb01e'], 1 - seg(u, 0.68, 0.95)); }
  }
  /** A dramatic close up while he shouts, one slammed word at a time. */
  private face(c: C, css: [string, string]): void {
    const t = this.t - BEAT.face, k = this.kind, words = SHOUT[k], [top] = barSize(), n = Math.floor((t - 0.35) / this.gap()), since = t < 0.35 ? 9 : (t - 0.35) - Math.min(n, words.length - 1) * this.gap(), talk = since < this.gap() ? 0.35 + Math.abs(Math.sin(since * 15)) * 0.65 : 0.4, kick = Math.exp(-since * 12) * (t > 0.35 ? 1 : 0) * shaking();
    c.save(); c.beginPath(); c.rect(0, top, view.w, PICTURE); c.clip(); c.translate(view.w / 2, top + PICTURE / 2);
    wash(c, lin(c, 0, -280, 0, 280, ...({ gingerdread: ['#2a0a3a', '#8a1a5a', '#ff7a5a'], mallowmaw: ['#2a0614', '#a82a14', '#ffb03a'], ramen: ['#0e0a3a', '#7a1440', '#ff6a4a'], frostbite: ['#0a0c3a', '#2f4ab8', '#8fe0ff'], bitter: ['#1a1040', '#5a3ab0', '#e0a0ff'] }[k]))); for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283 + t * 0.12; alpha(c, 0.12, () => poly(c, [250, 0, 250 + Math.cos(a) * 1500, Math.sin(a) * 1500, 250 + Math.cos(a + 0.17) * 1500, Math.sin(a + 0.17) * 1500], '#ffe0a0')); }
    if (k !== 'bitter') alpha(c, 0.3, () => bitter(c, 560, -90, 1.5, { t, eyes: t > 1.4 ? 0.5 : 0, body: 0.7 })); // a clue: who is that behind him?
    const s = 1 + t * 0.03 + kick * 0.035, look: [number, number] = [-0.45 + sin(t, 3, 0.06), 0.1], p = { t: t + 0.9, tilt: 1, open: talk, look, lid: seg(t, 0, 0.12) < 1 ? 0.7 : 0, brow: kick * 0.5, arms: false }; c.save(); c.translate(250 + wob(t * 30) * kick * 9, wob(t * 34, 2) * kick * 9); c.scale(s, s);
    if (k === 'gingerdread') ginger(c, 0, 590, 1.82, { ...p, piece: 1 }); else if (k === 'mallowmaw') mallow(c, 0, 300, 1.66, { ...p, heat: 1 }); else if (k === 'frostbite') frostbite(c, 0, 760, 2.9, { ...p, tilt: 0.75, open: talk * 0.8, piece: 1 }); else if (k === 'bitter') bitter(c, 20, 60, 2.35, { t: t + 0.9, angry: 0.8 + kick * 0.6, look, eyes: 1 + kick * 0.5, sad: seg(t, 1.6, 2.4) * 0.45, spread: 1 + kick * 0.12, rim: '210,170,255' }); else ramen(c, 0, 292, 1.58, p); c.restore(); motes(c, t, 26, k === 'frostbite' ? '200,235,255' : '255,190,110', -60, -80, 8, 0.9);
    // the words stack up on the left
    let x = -606, y = -150, shown = 0; c.font = `900 100px ${FONT}`; for (const [i, w] of words.entries()) { const wide = c.measureText(w).width + 26; if (x + wide > 20 && x > -600) { x = -606; y += 118; } const q = t - 0.35 - i * this.gap(); if (q >= 0) { shown++; slam(c, w, x + (wide - 26) / 2, y, 100 * (1 + 1.1 * (1 - seg(q, 0, 0.1, E.in))), (rnd(i) - 0.5) * 0.08, css, seg(q, 0, 0.05)); } x += wide; } void shown; vignette(c, 0.6); c.restore();
  }
  private titles(c: C, css: [string, string]): void {
    const t = this.t, n = t - BEAT.name, name = this.s.boss.name, cy = barSize()[0] + PICTURE * 0.42; if (t < BEAT.fight) { const k = seg(n, 0, 0.2, E.in), v = Math.max(0, n - 0.2), a = 1 - seg(t, BEAT.fight - 0.12, BEAT.fight); alpha(c, 0.8 * k * a, () => { c.save(); c.translate(view.w / 2, cy); c.rotate(-0.04); c.fillStyle = lin(c, -view.w / 2, 0, view.w / 2, 0, 'rgba(20,2,40,0)', 'rgba(20,2,40,.95)', 'rgba(20,2,40,.95)', 'rgba(20,2,40,0)'); c.fillRect(-view.w, -84, view.w * 2, 168); c.fillStyle = css[1]; c.fillRect(-view.w * k, -90, view.w * 2 * k, 7); c.fillRect(-view.w * k, 83, view.w * 2 * k, 7); c.restore(); }); slam(c, name, lerp(-700, view.w / 2, k) + v * 12, cy, 108 * (1 + Math.exp(-v * 9) * 0.12), -0.04, css, a); }
    else { const f = t - BEAT.fight; slam(c, 'FIGHT!', view.w / 2, cy, 220 * lerp(2.6, 1, seg(f, 0, 0.13, E.in)) * (1 + f * 0.06), -0.05, ['#ffffff', '#ffe04d'], 1 - seg(f, 0.5, 0.72)); ring(c, view.w / 2, cy, Math.max(0, f - 0.13) * 1700, 26, '#ffe98a', 0.8 - f * 1.5, 0.6); }
  }
}
/** The picture for the Movies page. */
export function drawEntranceStill(c: C, k: Boss): void { wash(c, lin(c, 0, -280, 0, 280, '#2a0a3a', '#9a2a4a', '#ff9a4a')); for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283; alpha(c, 0.14, () => poly(c, [0, 0, Math.cos(a) * 1500, Math.sin(a) * 1500, Math.cos(a + 0.17) * 1500, Math.sin(a + 0.17) * 1500], '#ffe0a0')); } const p = { t: 0.9, tilt: 1, open: 0.7, arms: false }; if (k === 'gingerdread') ginger(c, 0, 500, 1.55, { ...p, piece: 1 }); else if (k === 'mallowmaw') mallow(c, 0, 270, 1.5, { ...p, heat: 1 }); else if (k === 'frostbite') frostbite(c, 0, 640, 2.5, { ...p, tilt: 0.75, piece: 1 }); else if (k === 'bitter') bitter(c, 0, 30, 2, { t: 0.9, angry: 0.8, eyes: 1, look: [-0.4, 0.1], rim: '210,170,255' }); else ramen(c, 0, 270, 1.35, p); }
/** Huge, chunky lettering. */
export function slam(c: C, s: string, x: number, y: number, size: number, r: number, css: [string, string], a = 1): void { alpha(c, a, () => at(c, x, y, 1, r, () => { c.font = `900 ${size}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; const w = c.measureText(s).width, k = Math.min(1, (view.w - 100) / w); c.scale(k, k); c.lineWidth = size * 0.24; c.strokeStyle = '#1a0230'; c.strokeText(s, 0, size * 0.05); c.lineWidth = size * 0.1; c.strokeStyle = '#fff'; c.strokeText(s, 0, 0); c.fillStyle = lin(c, 0, -size * 0.45, 0, size * 0.42, css[0], css[1]); c.fillText(s, 0, 0); })); }
