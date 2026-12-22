/** Paintbrushes and timing for the films. Everything is drawn fresh each frame, so close ups are always sharp. */
import { shaking } from '../settings';

export type C = CanvasRenderingContext2D;
export const TAU = Math.PI * 2;
export const clamp = (v: number, a = 0, b = 1): number => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;
export const sin = (t: number, speed = 1, size = 1): number => Math.sin(t * speed) * size;
type Ease = (k: number) => number;
export const E = {
  line: (k: number) => k, in: (k: number) => k * k, in3: (k: number) => k ** 3, out: (k: number) => 1 - (1 - k) ** 3, io: (k: number) => k * k * (3 - 2 * k),
  /** goes a little too far, then settles */
  back: (k: number) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2,
  spring: (k: number) => (k <= 0 ? 0 : k >= 1 ? 1 : 1 - Math.cos(k * 14) * 2 ** (-9 * k)),
};
/** 0 before time a, 1 after time b, and smooth in between. */
export const seg = (t: number, a: number, b: number, e: Ease = E.io): number => e(clamp((t - a) / (b - a)));
/** Smoothly visits each [time, value]. */
export function keys(t: number, ...k: [number, number][]): number {
  if (t <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (t < k[i][0]) return lerp(k[i - 1][1], k[i][1], E.io((t - k[i - 1][0]) / (k[i][0] - k[i - 1][0])));
  return k[k.length - 1][1];
}
/** Always the same random number for the same n. */
export const rnd = (n: number): number => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
export const wob = (t: number, n = 0): number => Math.sin(t * 1.3 + n * 2.1) * 0.5 + Math.sin(t * 2.17 + n * 5.3) * 0.3 + Math.sin(t * 3.71 + n * 1.7) * 0.2;

export function lin(c: C, x0: number, y0: number, x1: number, y1: number, ...s: string[]): CanvasGradient { const g = c.createLinearGradient(x0, y0, x1, y1); s.forEach((q, i) => g.addColorStop(i / (s.length - 1), q)); return g; }
export function rad(c: C, x: number, y: number, r: number, ...s: string[]): CanvasGradient { const g = c.createRadialGradient(x, y, 0, x, y, r); s.forEach((q, i) => g.addColorStop(i / (s.length - 1), q)); return g; }
type Fill = string | CanvasGradient;
export function dot(c: C, x: number, y: number, r: number, f: Fill): void { if (r <= 0) return; c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
export function oval(c: C, x: number, y: number, rx: number, ry: number, rot: number, f: Fill): void { if (rx <= 0 || ry <= 0) return; c.fillStyle = f; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fill(); }
export function box(c: C, x: number, y: number, w: number, h: number, r: number, f: Fill): void { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
export function poly(c: C, p: number[], f: Fill): void { c.fillStyle = f; c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fill(); }
export function line(c: C, w: number, s: Fill, ...p: number[]): void { c.strokeStyle = s; c.lineWidth = w; c.beginPath(); c.moveTo(p[0], p[1]); if (p.length === 6) c.quadraticCurveTo(p[2], p[3], p[4], p[5]); else if (p.length === 8) c.bezierCurveTo(p[2], p[3], p[4], p[5], p[6], p[7]); else for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); }
/** Draws something moved, turned and stretched. */
export function at(c: C, x: number, y: number, s: number | [number, number], r: number, f: () => void): void { c.save(); c.translate(x, y); if (r) c.rotate(r); if (typeof s === 'number') c.scale(s, s); else c.scale(s[0], s[1]); f(); c.restore(); }
export function alpha(c: C, a: number, f: () => void): void { if (a <= 0.004) return; const o = c.globalAlpha; c.globalAlpha = o * Math.min(1, a); f(); c.globalAlpha = o; }

const cache = new Map<string, HTMLCanvasElement>();
/** Paints something once, then reuses it. A detail below 1 makes it soft, like something out of focus. */
export function paint(key: string, w: number, h: number, detail: number, f: (c: C) => void): HTMLCanvasElement {
  let v = cache.get(key);
  if (!v) {
    v = document.createElement('canvas'); v.width = Math.ceil(w * detail); v.height = Math.ceil(h * detail);
    const c = v.getContext('2d')!; c.scale(detail, detail); c.lineCap = c.lineJoin = 'round'; f(c); cache.set(key, v);
  }
  return v;
}
/** Soft light. */
export function glow(c: C, x: number, y: number, r: number, rgb: string, a = 1): void {
  if (a <= 0.004 || r <= 0) return;
  const s = paint('glow' + rgb, 128, 128, 1, (q) => dot(q, 64, 64, 64, rad(q, 64, 64, 64, `rgba(${rgb},1)`, `rgba(${rgb},.42)`, `rgba(${rgb},.12)`, `rgba(${rgb},0)`)));
  const o = c.globalCompositeOperation; c.globalCompositeOperation = 'lighter'; alpha(c, a, () => c.drawImage(s, x - r, y - r, r * 2, r * 2)); c.globalCompositeOperation = o;
}
/** Soft darkness or fog. */
export function fog(c: C, x: number, y: number, rx: number, ry: number, rgb: string, a = 1): void {
  const s = paint('glow' + rgb, 128, 128, 1, (q) => dot(q, 64, 64, 64, rad(q, 64, 64, 64, `rgba(${rgb},1)`, `rgba(${rgb},.42)`, `rgba(${rgb},.12)`, `rgba(${rgb},0)`)));
  alpha(c, a, () => c.drawImage(s, x - rx, y - ry, rx * 2, ry * 2));
}
export function wash(c: C, f: Fill, a = 1): void { alpha(c, a, () => { c.fillStyle = f; c.fillRect(-1500, -900, 3000, 1800); }); }
/** Darkens the corners, like a real lens. */
export function vignette(c: C, a = 0.6): void { const v = paint('vig', 256, 128, 1, (q) => { const g = q.createRadialGradient(128, 64, 30, 128, 64, 145); g.addColorStop(0, 'rgba(12,0,34,0)'); g.addColorStop(0.55, 'rgba(12,0,34,.12)'); g.addColorStop(1, 'rgba(12,0,34,1)'); q.fillStyle = g; q.fillRect(0, 0, 256, 128); }); alpha(c, a, () => c.drawImage(v, -870, -300, 1740, 600)); }
/** The camera: look at x, y, z times closer. */
export function cam(c: C, x: number, y: number, z: number, f: () => void, r = 0, shake = 0, t = 0): void {
  shake *= shaking(); c.save(); if (shake > 0) c.translate(wob(t * 34) * shake, wob(t * 39, 4) * shake);
  c.rotate(r + (shake ? wob(t * 28, 9) * shake * 0.0009 : 0)); c.scale(z, z); c.translate(-x, -y); f(); c.restore();
}
/** Bits flying out from a point: n of them, flung at time 0. */
export function debris(c: C, x: number, y: number, t: number, n: number, power: number, colors: string[], size = 9, gravity = 900, seed = 0): void {
  if (t < 0 || t > 2.6) return;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI * (0.06 + rnd(i + seed) * 0.88), v = power * (0.35 + rnd(i * 3 + seed) * 0.8), px = x + Math.cos(a) * v * t, py = y + Math.sin(a) * v * t + gravity * t * t * 0.5, s = size * (0.5 + rnd(i * 7 + seed));
    alpha(c, 1 - seg(t, 1.5, 2.5), () => at(c, px, py, 1, t * (rnd(i * 5) - 0.5) * 16, () => poly(c, [-s, -s * 0.6, s * 0.7, -s, s, s * 0.5, -s * 0.4, s], colors[i % colors.length])));
  }
}
/** Specks of light or dust drifting about. */
export function motes(c: C, t: number, n: number, rgb: string, vx: number, vy: number, size = 5, a = 0.8, seed = 0): void {
  for (let i = 0; i < n; i++) { const x = (((rnd(i + seed) * 1800 + t * vx * (0.5 + rnd(i * 2 + seed))) % 1800) + 1800) % 1800 - 900, y = (((rnd(i * 3 + seed) * 700 + t * vy * (0.5 + rnd(i * 5 + seed))) % 700) + 700) % 700 - 350; glow(c, x + wob(t, i) * 14, y, size * (0.6 + rnd(i * 7) * 1.2), rgb, a * (0.55 + 0.45 * Math.sin(t * 1.6 + i))); }
}
export function ring(c: C, x: number, y: number, r: number, w: number, color: string, a: number, flat = 1): void { alpha(c, a, () => { c.strokeStyle = color; c.lineWidth = w; c.beginPath(); c.ellipse(x, y, r, r * flat, 0, 0, TAU); c.stroke(); }); }
