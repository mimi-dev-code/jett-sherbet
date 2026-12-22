import Phaser from 'phaser';
import { volcanoArt } from './volcano';
import { sakuraArt } from './sakura';
import { darkArt, darkBackdrop, greyTex, GREY } from './darkart';
import { frostArt, glass } from './frost';
import { glintArt } from './glint';
import type { Theme } from './level';
import { moreHeroes } from './heroart';
import { view } from './view';
import { FONT, TILE, VIEW_H, VIEW_W } from './config';

/** Every picture in the game is painted here with code: no image files. */
export type C = CanvasRenderingContext2D;
/** Characters are painted at double size, then shown at half, to stay crisp. */
export const SS = 2;
const TAU = Math.PI * 2;

export function rng(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function tex(s: Phaser.Scene, key: string, w: number, h: number, ss: number, draw: (c: C) => void): void {
  if (s.textures.exists(key)) return;
  const t = s.textures.createCanvas(key, Math.ceil(w * ss), Math.ceil(h * ss))!;
  const c = t.getContext();
  c.scale(ss, ss);
  c.lineCap = c.lineJoin = 'round';
  draw(c);
  t.refresh();
}
export function lin(c: C, x0: number, y0: number, x1: number, y1: number, ...stops: string[]): CanvasGradient {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  stops.forEach((q, i) => g.addColorStop(i / (stops.length - 1), q));
  return g;
}
export function rad(c: C, x: number, y: number, r: number, ...stops: string[]): CanvasGradient {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  stops.forEach((q, i) => g.addColorStop(i / (stops.length - 1), q));
  return g;
}
export function circle(c: C, x: number, y: number, r: number, fill: string | CanvasGradient): void {
  c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
}
export function oval(c: C, x: number, y: number, rx: number, ry: number, rot: number, fill: string | CanvasGradient): void {
  c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fill();
}
export function rr(c: C, x: number, y: number, w: number, h: number, r: number, fill: string | CanvasGradient): void {
  c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill();
}
export function poly(c: C, pts: number[], fill: string | CanvasGradient): void {
  c.fillStyle = fill; c.beginPath(); c.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.closePath(); c.fill();
}
/** A hard-candy ball: shaded, with a rim light and a shiny spot. */
export function gloss(c: C, x: number, y: number, r: number, light: string, mid: string, dark: string): void {
  const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  g.addColorStop(0, light); g.addColorStop(0.5, mid); g.addColorStop(1, dark);
  circle(c, x, y, r, g);
  oval(c, x - r * 0.35, y - r * 0.48, r * 0.3, r * 0.16, -0.6, 'rgba(255,255,255,.75)');
}
export function swirl(c: C, x: number, y: number, r: number, a: string, b: string, arms = 6): void {
  c.save();
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip();
  circle(c, x, y, r, a);
  c.fillStyle = b;
  for (let i = 0; i < arms; i++) {
    const t = (i / arms) * TAU;
    c.beginPath(); c.moveTo(x, y);
    for (let k = 0; k <= 12; k++) { const q = k / 12, an = t + q * 1.7; c.lineTo(x + Math.cos(an) * r * 1.05 * q, y + Math.sin(an) * r * 1.05 * q); }
    for (let k = 12; k >= 0; k--) { const q = k / 12, an = t + TAU / arms / 2 + q * 1.7; c.lineTo(x + Math.cos(an) * r * 1.05 * q, y + Math.sin(an) * r * 1.05 * q); }
    c.fill();
  }
  circle(c, x, y, r, rad(c, x, y, r, 'rgba(255,255,255,.18)', 'rgba(255,255,255,0)', 'rgba(40,0,60,.4)'));
  c.restore();
  oval(c, x - r * 0.35, y - r * 0.5, r * 0.32, r * 0.13, -0.6, 'rgba(255,255,255,.6)');
}
/** Diagonal candy-cane stripes, clipped to whatever path is current. */
function stripes(c: C, x: number, y: number, w: number, h: number, a: string, b: string, size: number): void {
  c.save(); c.clip();
  c.fillStyle = a; c.fillRect(x, y, w, h);
  c.fillStyle = b;
  for (let i = y - w; i < y + h + w; i += size * 2) { c.beginPath(); c.moveTo(x, i + w * 0.6); c.lineTo(x + w, i); c.lineTo(x + w, i + size); c.lineTo(x, i + w * 0.6 + size); c.fill(); }
  c.fillStyle = lin(c, x, 0, x + w, 0, 'rgba(255,255,255,.35)', 'rgba(255,255,255,0)', 'rgba(60,0,60,.4)'); c.fillRect(x, y, w, h);
  c.restore();
}

export const LW = 2048;
/** Repeats a drawing across the edge so the layer loops with no seam. */
export function wrap(c: C, x: number, half: number, f: () => void): void {
  for (const o of [0, -LW, LW]) if (x + o > -half && x + o < LW + half) { c.save(); c.translate(x + o, 0); f(); c.restore(); }
}
function backgrounds(s: Phaser.Scene): void {
  tex(s, 'sky', VIEW_W, VIEW_H, 1, (c) => {
    c.fillStyle = lin(c, 0, 0, 0, VIEW_H, '#140a3c', '#3b1470', '#8c2a96', '#e8559a', '#ff9d8a', '#ffd9a0');
    c.fillRect(0, 0, VIEW_W, VIEW_H);
    const r = rng(7);
    for (let i = 0; i < 170; i++) circle(c, r() * VIEW_W, r() * r() * 420, 0.5 + r() * 1.5, `rgba(255,240,255,${0.25 + r() * 0.7})`);
    c.globalCompositeOperation = 'lighter';
    circle(c, 930, 210, 420, rad(c, 930, 210, 420, 'rgba(255,170,220,.55)', 'rgba(255,120,200,.16)', 'rgba(255,120,200,0)'));
    for (let i = 0; i < 4; i++) { c.strokeStyle = `rgba(120,220,255,${0.05 + i * 0.012})`; c.lineWidth = 46 - i * 9; c.beginPath(); c.moveTo(-50, 200 + i * 14); c.bezierCurveTo(300, 40, 620, 330, 1330, 70 + i * 16); c.stroke(); }
    c.globalCompositeOperation = 'source-over';
    // the doughnut moon
    c.save(); c.translate(930, 210); c.rotate(-0.25); c.scale(1, 0.94);
    const ring = (o: number, i: number, f: string | CanvasGradient) => { c.fillStyle = f; c.beginPath(); c.arc(0, 0, o, 0, TAU); c.arc(0, 0, i, 0, TAU, true); c.fill(); };
    ring(128, 40, rad(c, -30, -30, 170, '#ffe2b0', '#eaa35f', '#9b4f52'));
    c.fillStyle = lin(c, -100, -100, 100, 110, '#ffd3ee', '#ff86c8', '#b944a8');
    c.beginPath();
    for (let i = 0; i <= 90; i++) { const a = (i / 90) * TAU, q = 113 + Math.sin(a * 9) * 6 + Math.sin(a * 5 + 1) * 4; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
    c.closePath(); c.arc(0, 0, 50, 0, TAU, true); c.fill();
    const cols = ['#fff', '#7df3ff', '#ffe66b', '#b18cff', '#8dffb0'];
    for (let i = 0; i < 46; i++) { const a = r() * TAU, q = 62 + r() * 42; c.save(); c.translate(Math.cos(a) * q, Math.sin(a) * q); c.rotate(r() * 3); rr(c, -6, -2, 12, 4, 2, cols[i % 5]); c.restore(); }
    c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 7; c.beginPath(); c.arc(0, 0, 100, 3.5, 4.5); c.stroke();
    c.restore();
  });
  tex(s, 'far', LW, VIEW_H, 1, (c) => {
    const r = rng(21);
    for (let i = 0; i < 13; i++) {
      const x = (i / 13) * LW + r() * 60, h = 200 + r() * 190, w = 170 + r() * 90, base = 640, top = base - h;
      wrap(c, x, w + 20, () => {
        poly(c, [-w, base, -w * 0.12, top + 8, w * 0.12, top + 8, w, base], lin(c, -w, 0, w, 0, '#d277c9', '#a14db4', '#5d2c93'));
        // ice-cream snow cap
        c.fillStyle = lin(c, -60, 0, 80, 0, '#fff3fb', '#ffc4e6', '#b67ae0');
        c.beginPath(); c.moveTo(0, top - 14); c.quadraticCurveTo(w * 0.2, top, w * 0.42, top + h * 0.38);
        for (let k = 0; k < 5; k++) { const x1 = w * 0.42 - (k + 1) * w * 0.168; c.quadraticCurveTo(x1 + w * 0.084, top + h * (k % 2 ? 0.34 : 0.56), x1, top + h * 0.38); }
        c.quadraticCurveTo(-w * 0.2, top, 0, top - 14); c.fill();
        gloss(c, 0, top - 18, 12, '#ffb3c6', '#ff3d6e', '#97113f');
      });
    }
    c.fillStyle = lin(c, 0, 330, 0, 720, 'rgba(255,150,200,0)', 'rgba(255,150,190,.75)', 'rgba(255,190,170,.95)');
    c.fillRect(0, 330, LW, 390);
  });
  tex(s, 'mid', LW, VIEW_H, 1, (c) => {
    const r = rng(5), dark = '#6a2a94', lit = '#a043b0';
    const tower = (x: number, w: number, h: number, base: number) => {
      rr(c, x - w / 2, base - h, w, h + 60, 6, lin(c, x - w / 2, 0, x + w / 2, 0, lit, dark, '#43186f'));
      poly(c, [x - w * 0.75, base - h + 4, x, base - h - w * 1.7, x + w * 0.75, base - h + 4], lin(c, x - w, 0, x + w, 0, '#ff8ccb', '#c9449f', '#6b1f83'));
      circle(c, x, base - h - w * 1.7, 6, '#ffe58a');
      for (let k = 0; k < Math.floor(h / 46); k++) { const wy = base - h + 22 + k * 46; circle(c, x, wy + 8, 22, rad(c, x, wy + 8, 22, 'rgba(255,220,120,.5)', 'rgba(255,220,120,0)')); rr(c, x - 5, wy, 10, 17, 5, '#ffe9a0'); }
    };
    for (const [cx, k] of [[420, 1], [1480, 0.8]] as const) wrap(c, cx, 300, () => {
      tower(-120 * k, 46 * k, 150 * k, 540); tower(125 * k, 50 * k, 175 * k, 540); tower(-58 * k, 54 * k, 225 * k, 540); tower(64 * k, 52 * k, 215 * k, 540); tower(0, 74 * k, 290 * k, 540);
      rr(c, -150 * k, 465, 300 * k, 140, 8, lin(c, -150, 0, 150, 0, lit, dark, '#43186f'));
      for (let i = 0; i < 9; i++) rr(c, -150 * k + i * 34 * k, 452, 20 * k, 20, 4, lit);
      circle(c, 0, 545, 60, rad(c, 0, 545, 60, 'rgba(255,220,120,.7)', 'rgba(255,220,120,0)')); rr(c, -20, 505, 40, 80, 20, '#ffdf8f');
    });
    for (let i = 0; i < 16; i++) {
      const x = (i / 16) * LW + r() * 80, h = 110 + r() * 150, q = 26 + r() * 26, pair = [['#ff9fd6', '#c14bb5'], ['#8fe6f5', '#5a6fd0'], ['#ffd59a', '#e0708f']][i % 3];
      wrap(c, x, 80, () => { rr(c, -4, 600 - h, 8, h + 40, 4, '#d9a6e8'); swirl(c, 0, 600 - h, q, pair[0], pair[1]); });
    }
    c.fillStyle = lin(c, 0, 540, 0, 720, '#b9479f', '#7a2a93', '#4a1a78');
    c.beginPath(); c.moveTo(0, 720);
    for (let x = 0; x <= LW; x += 8) c.lineTo(x, 585 + Math.sin((x / LW) * TAU * 3) * 24 + Math.sin((x / LW) * TAU * 7 + 1) * 11);
    c.lineTo(LW, 720); c.fill();
  });
  tex(s, 'near', LW, VIEW_H, 1, (c) => {
    const r = rng(99);
    for (let i = 0; i < 9; i++) {
      const x = (i / 9) * LW + r() * 120, h = 200 + r() * 170, w = 20 + r() * 9, flip = r() > 0.5 ? 1 : -1;
      wrap(c, x, 110, () => {
        c.scale(flip, 1);
        const R = 36, top = 680 - h;
        c.beginPath(); c.moveTo(-w / 2, 720); c.lineTo(-w / 2, top); c.arc(R, top, R + w / 2, Math.PI, 0.25); c.arc(R, top, R - w / 2, 0.25, Math.PI, true); c.lineTo(w / 2, 720); c.closePath();
        stripes(c, -w, top - 60, 110, 720, '#f3c3ee', '#b02a86', 17);
      });
    }
    const cols = [['#ff9ad0', '#d43f98', '#6a1866'], ['#8df0e0', '#2aa6b4', '#1a4a80'], ['#ffd587', '#ee7f5c', '#8a2560'], ['#c5a2ff', '#7a4bd6', '#3a1a80']];
    for (let i = 0; i < 26; i++) {
      const x = (i / 26) * LW + r() * 50, q = 44 + r() * 62, k = cols[Math.floor(r() * 4)];
      wrap(c, x, q + 6, () => {
        c.save(); c.beginPath(); c.arc(0, 705, q, Math.PI, 0); c.rect(-q, 704, q * 2, 20); c.clip();
        circle(c, 0, 705, q * 1.1, rad(c, -q * 0.3, 705 - q * 0.6, q * 1.4, k[0], k[1], k[2])); c.restore();
        for (let j = 0; j < 16; j++) { const a = Math.PI + r() * Math.PI, d = q * (0.3 + r() * 0.62); circle(c, Math.cos(a) * d, 705 + Math.sin(a) * d, 1.5, 'rgba(255,255,255,.65)'); }
      });
    }
  });
  tex(s, 'front', LW, 260, 1, (c) => {
    const r = rng(4);
    c.filter = 'blur(5px)';
    for (let i = 0; i < 6; i++) wrap(c, (i / 6) * LW + r() * 160, 150, () => {
      if (i % 2) { rr(c, -6, 90, 12, 200, 6, '#2a0d4c'); circle(c, 0, 90, 56, '#35105c'); c.strokeStyle = '#7a2a93'; c.lineWidth = 7; c.beginPath(); for (let k = 0; k < 40; k++) c.lineTo(Math.cos(k * 0.33) * k * 1.2, 90 + Math.sin(k * 0.33) * k * 1.2); c.stroke(); }
      else { circle(c, -40, 270, 92, '#2a0d4c'); circle(c, 48, 280, 70, '#3a1364'); }
    });
  });
  tex(s, 'syrup', LW, 270, 1, (c) => {
    c.fillStyle = lin(c, 0, 8, 0, 270, '#ff9be0', '#ff3fa4', '#c21c88', '#a3127e');
    c.beginPath(); c.moveTo(0, 270); for (let x = 0; x <= LW; x += 8) c.lineTo(x, 16 + Math.sin((x / LW) * TAU * 14) * 7); c.lineTo(LW, 270); c.fill();
    c.strokeStyle = 'rgba(255,240,255,.85)'; c.lineWidth = 3; c.beginPath(); for (let x = 0; x <= LW; x += 8) c.lineTo(x, 18 + Math.sin((x / LW) * TAU * 14) * 7); c.stroke();
    const r = rng(3); for (let i = 0; i < 70; i++) { c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.5; c.beginPath(); c.arc(10 + r() * (LW - 20), 36 + r() * 80, 2 + r() * 6, 0, TAU); c.stroke(); }
  });
  tex(s, 'vignette', VIEW_W, VIEW_H, 1, (c) => {
    const g = c.createRadialGradient(640, 350, 380, 640, 360, 800);
    g.addColorStop(0, 'rgba(20,0,50,0)'); g.addColorStop(1, 'rgba(20,0,50,.62)'); c.fillStyle = g; c.fillRect(0, 0, VIEW_W, VIEW_H);
  });
}

const SPRINKLES = ['#7df3ff', '#ffe66b', '#ffffff', '#a98bff', '#8dffb0', '#ff5f8f'];
/** A slab of layered cake with dripping icing. Drawn 12px taller than its solid part for the icing. */
/** Picks a value for each kind of level. */
const by = <V>(t: Theme, peaks: V, volcano: V, sakura: V, frost: V): V => ({ peaks, volcano, sakura, frost, dark: peaks })[t];
/** What each level's scenery names start with. */
export const PREFIX: Record<Theme, string> = { peaks: '', volcano: 'v-', sakura: 's-', frost: 'f-', dark: 'k-' };
export function groundTex(s: Phaser.Scene, key: string, w: number, h: number, seed: number, theme: Theme = 'peaks', island = false, ice = false): void {
  tex(s, key, w + 16, h + 12, 1, (c) => {
    const r = rng(seed);
    c.translate(8, 12);
    c.save(); c.beginPath(); c.roundRect(0, 0, w, island ? h : h + 40, island ? 34 : 16); c.clip();
    c.fillStyle = lin(c, 0, 0, 0, h, ...by(theme, ['#8a4a3c', '#5f2b38', '#351534'], ['#5a2a3a', '#3a1830', '#1e0c22'], ['#6a5488', '#43356a', '#221a44'], ['#a9b8ea', '#6a78c4', '#343a86'])); c.fillRect(0, 0, w, h);
    for (let i = 0; i < w * h / 500; i++) circle(c, r() * w, r() * h, 1 + r() * 3, r() > 0.5 ? 'rgba(30,8,24,.28)' : 'rgba(255,190,150,.13)');
    for (let y = 74; y < h; y += 78) {
      c.fillStyle = lin(c, 0, y, 0, y + 17, ...by(theme, ['#fff0e0', '#f3b9cf', '#b46a9d'], ['#ffe58a', '#ff9a2e', '#b8401c'], ['#b9a6e0', '#8874ba', '#55478c'], ['#ffe6f2', '#f4a8cc', '#a86ab4'])); c.beginPath(); c.moveTo(0, y);
      for (let x = 0; x <= w; x += 10) c.lineTo(x, y + Math.sin(x * 0.05 + y) * 3);
      for (let x = w; x >= 0; x -= 10) c.lineTo(x, y + 14 + Math.sin(x * 0.07 + y) * 4); c.fill();
    }
    for (let i = 0; i < w / 110; i++) gloss(c, 20 + r() * (w - 40), 54 + r() * Math.max(10, h - 60), 7 + r() * 9, ...([['#ffc0de', '#e84a94', '#7c1758'], ...by(theme, [['#b4fbff', '#36b3cf', '#1a4f86'], ['#fff0a8', '#f0a63a', '#9a4a24']], [['#b4fbff', '#36b3cf', '#1a4f86'], ['#fff0a8', '#f0a63a', '#9a4a24']], [['#ffffff', '#f4e6ee', '#a890b8'], ['#e6ffc8', '#8cc870', '#3c7a50']], [['#ffffff', '#b8e8ff', '#5a8ad8'], ['#fff0c8', '#f0b46a', '#9a5a3a']])][i % 3] as [string, string, string]));
    c.fillStyle = lin(c, 0, 0, w, 0, 'rgba(255,190,220,.28)', 'rgba(0,0,0,0)', 'rgba(20,0,40,.0)', 'rgba(20,0,40,.5)'); c.fillRect(0, 0, w, h);
    c.restore();
    const drip = () => {
      c.beginPath(); c.moveTo(-7, 6); c.quadraticCurveTo(-7, -11, 12, -11); c.lineTo(w - 12, -11); c.quadraticCurveTo(w + 7, -11, w + 7, 6);
      let x = w + 7; const q = rng(seed + 1);
      while (x > -7) { const d = Math.min(18 + q() * 22, x + 7), l = 16 + q() * 34; c.lineTo(x, 12); c.bezierCurveTo(x, l + 8, x - d, l + 8, x - d, 12); x -= d; }
      c.closePath();
    };
    c.save(); c.translate(0, 6); drip(); c.fillStyle = 'rgba(40,5,40,.4)'; c.fill(); c.restore();
    drip(); c.fillStyle = lin(c, 0, -11, 0, 42, ...by(theme, ['#ffe3f4', '#ff93cf', '#e0489f'], ['#fff6c8', '#ffb83a', '#e06a1e'], ['#e2ffc4', '#7fcf86', '#2f7f6a'], ['#ffffff', '#f0f9ff', '#a4cdf0'])); c.fill();
    if (ice) glass(c, -7, -11, w + 14, 30, 10, seed);
    rr(c, 6, -8, w - 12, 4, 2, 'rgba(255,255,255,.85)');
    if (!ice) for (let i = 0; i < w / 15; i++) { c.save(); c.translate(6 + r() * (w - 12), r() * 13); c.rotate(r() * 3); rr(c, -5, -1.7, 10, 3.4, 1.7, by(theme, SPRINKLES, ['#7a3a2a', '#ffffff', '#ffe9b0', '#a8503a', '#5a2222', '#fff6d8'], ['#ff9cc8', '#ffffff', '#ffc4dc', '#ff7ab4', '#ffe3ee', '#4fa56c'], ['#ffffff', '#d4ecff', '#ffd0e4', '#ffffff', '#c4e4ff', '#ffe9b0'])[Math.floor(r() * 6)]); c.restore(); }
  });
}
export function waferTex(s: Phaser.Scene, key: string, w: number, theme: Theme = 'peaks', snowy = false): void {
  tex(s, key, w + 12, 62, 1, (c) => {
    c.translate(6, 8);
    if (theme === 'frost') { const q = rng(w); for (let x = 8; x < w - 8; x += 13 + q() * 12) poly(c, [x - 6, 22, x + 6, 22, x, 32 + q() * 18], lin(c, x - 6, 0, x + 6, 0, '#ffffff', '#8fdcff', '#4a90e0')); glass(c, -4, -6, w + 8, 34, 10, w); if (snowy) { rr(c, -5, -8, w + 10, 20, 10, lin(c, 0, -8, 0, 12, '#ffffff', '#dcefff')); for (let x = 6; x < w; x += 21) circle(c, x, 10, 9 + q() * 4, '#f0f8ff'); } return; }
    rr(c, 0, 4, w, 30, 9, lin(c, 0, 4, 0, 34, ...by(theme, ['#ffd694', '#d98a4c', '#8d4640'], ['#a8604a', '#6a3034', '#351428'], ['#ff7f62', '#d2342f', '#741629'], ['#fff', '#fff', '#fff'])));
    c.save(); c.beginPath(); c.roundRect(0, 4, w, 30, 9); c.clip(); c.strokeStyle = 'rgba(110,45,40,.5)'; c.lineWidth = 2;
    for (let x = -30; x < w + 30; x += 15) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 34, 36); c.moveTo(x + 34, 0); c.lineTo(x, 36); c.stroke(); } c.restore();
    c.fillStyle = lin(c, 0, -6, 0, 30, ...by(theme, ['#f2ffff', '#8df0f2', '#38a9d2'], ['#ffffff', '#ffc4de', '#e0689a'], ['#fff6fa', '#ffb4d4', '#ee6aa8'], ['#fff', '#fff', '#fff'])); c.beginPath(); c.moveTo(-4, 4); c.quadraticCurveTo(-4, -6, 8, -6); c.lineTo(w - 8, -6); c.quadraticCurveTo(w + 4, -6, w + 4, 4);
    const r = rng(w + key.length * 7); let x = w + 4; while (x > -4) { const d = Math.min(15 + r() * 16, x + 4), l = 10 + r() * 24; c.lineTo(x, 8); c.bezierCurveTo(x, l, x - d, l, x - d, 8); x -= d; } c.closePath(); c.fill();
    rr(c, 5, -4, w - 10, 3, 1.5, '#fff');
  });
}

function heroArt(s: Phaser.Scene): void {
  tex(s, 'jett-head', 84, 84, SS, (c) => {
    // fizz hair: layered spikes sweeping back
    const spikes = (k: number, f: CanvasGradient) => { for (const [a, l, w] of [[-2.95, 38, 9], [-2.6, 41, 10], [-2.25, 40, 10], [-1.9, 37, 10], [-1.5, 31, 9], [-1.1, 25, 8]]) { const n = a + Math.PI / 2; poly(c, [42 + Math.cos(n) * w * k + Math.cos(a) * 8, 48 + Math.sin(n) * w * k + Math.sin(a) * 8, 42 + Math.cos(a) * l * k, 48 + Math.sin(a) * l * k, 42 - Math.cos(n) * w * k + Math.cos(a) * 8, 48 - Math.sin(n) * w * k + Math.sin(a) * 8], f); } };
    c.shadowColor = '#4df3ff'; c.shadowBlur = 14; spikes(1, lin(c, 6, 60, 60, 12, '#ff4fc3', '#a55cff', '#35e6ff')); c.shadowBlur = 0;
    spikes(0.72, lin(c, 10, 60, 60, 16, '#ffb0ea', '#d9b8ff', '#d5ffff'));
    circle(c, 44, 50, 21, rad(c, 50, 42, 30, '#fff0e6', '#ffd0c4', '#d587b4'));
    // liquorice mask
    c.fillStyle = lin(c, 24, 50, 64, 74, '#3a2a66', '#1a1138'); c.beginPath(); c.moveTo(23, 53); c.quadraticCurveTo(46, 50, 65, 54); c.quadraticCurveTo(62, 72, 44, 72); c.quadraticCurveTo(26, 71, 23, 53); c.fill();
    c.strokeStyle = '#4df3ff'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(24, 54); c.quadraticCurveTo(46, 51, 64, 55); c.stroke();
    // headband and eyes
    c.strokeStyle = '#ff3f86'; c.lineWidth = 5; c.beginPath(); c.moveTo(24, 41); c.quadraticCurveTo(44, 31, 63, 41); c.stroke();
    gloss(c, 50, 36, 4.5, '#fff6b0', '#ffc93d', '#c06a1a');
    for (const [x, w] of [[44, 4.4], [57, 3.8]]) { oval(c, x, 47, w, 5.4, 0, '#fff'); oval(c, x + 1.2, 47, w * 0.62, 4.2, 0, '#1b86d8'); circle(c, x + 1.6, 47.3, 1.7, '#0b1440'); circle(c, x + 0.4, 45, 1.3, '#fff'); }
    c.strokeStyle = '#6a2a86'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(39, 41); c.lineTo(48, 43); c.moveTo(61, 42); c.lineTo(54, 43.5); c.stroke();
  });
  tex(s, 'jett-torso', 40, 42, SS, (c) => {
    c.beginPath(); c.moveTo(9, 6); c.quadraticCurveTo(20, 1, 31, 6); c.lineTo(28, 36); c.quadraticCurveTo(20, 40, 12, 36); c.closePath(); c.fillStyle = lin(c, 6, 0, 34, 0, '#51408c', '#2a1c58', '#130b30'); c.fill();
    c.strokeStyle = '#4df3ff'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(12, 8); c.lineTo(20, 18); c.lineTo(29, 8); c.stroke();
    swirl(c, 20, 21, 5.5, '#fff', '#ff3f86', 4); rr(c, 10, 29, 20, 5, 2, lin(c, 10, 0, 30, 0, '#ff8ac0', '#e02a78')); rr(c, 17, 28, 7, 7, 2, '#ffd34d');
  });
  tex(s, 'jett-leg', 22, 36, SS, (c) => { rr(c, 5, 1, 11, 26, 5, lin(c, 5, 0, 16, 0, '#48377f', '#1a1138')); rr(c, 4, 22, 17, 11, 5, lin(c, 0, 22, 0, 33, '#ff83bd', '#d42476')); rr(c, 4, 30, 17, 3.5, 1.7, '#4df3ff'); });
  tex(s, 'jett-arm', 16, 30, SS, (c) => { rr(c, 3, 1, 9, 21, 4.5, lin(c, 3, 0, 12, 0, '#51408c', '#1a1138')); rr(c, 2.5, 15, 10, 4, 2, '#4df3ff'); circle(c, 7.5, 23, 5, '#ff62a8'); });
  tex(s, 'jett-weapon', 96, 44, SS, (c) => {
    rr(c, 2, 19, 48, 6, 3, lin(c, 0, 19, 0, 25, '#fff', '#c9b8ee')); rr(c, 6, 18, 15, 8, 3, '#ff3f86');
    c.shadowColor = '#4df3ff'; c.shadowBlur = 9;
    poly(c, [44, 4, 70, 0, 94, 22, 70, 44, 44, 40, 58, 22], lin(c, 44, 0, 94, 44, '#fff', '#6ff0ff', '#8a5cff')); c.shadowBlur = 0;
    swirl(c, 62, 22, 16, '#fff', '#ff3f9a', 5); c.strokeStyle = '#fff'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(72, 3); c.lineTo(93, 22); c.lineTo(72, 41); c.stroke();
  });
  tex(s, 'slash', 170, 150, 1, (c) => {
    c.beginPath(); c.arc(60, 75, 72, -1.35, 1.35); c.quadraticCurveTo(112, 75, 60 + Math.cos(-1.35) * 72, 75 - Math.sin(1.35) * 72); c.closePath();
    c.shadowColor = '#4df3ff'; c.shadowBlur = 16; c.fillStyle = lin(c, 70, 0, 135, 0, 'rgba(255,80,190,.1)', '#a77dff', '#c8ffff'); c.fill();
  });
}

function bossArt(s: Phaser.Scene): void {
  const cookie = (c: C, x0: number, y0: number, x1: number, y1: number) => lin(c, x0, y0, x1, y1, '#f0a35c', '#b85f34', '#6b2c2c');
  const icing = (c: C, w = 5) => { c.strokeStyle = '#ffe9f2'; c.lineWidth = w; c.shadowColor = '#5a1a3a'; c.shadowBlur = 3; };
  tex(s, 'b-body', 200, 240, SS, (c) => {
    // crown of burnt sugar shards
    for (const [x, h, t] of [[62, 34, -10], [82, 46, -5], [102, 54, 0], [122, 46, 5], [142, 34, 10]]) poly(c, [x - 11, 40, x + t, 42 - h + 6, x + 11, 40], lin(c, 0, 0, 0, 44, '#fff3b0', '#ff9b2e', '#c03a1c'));
    const body = () => { c.beginPath(); c.roundRect(48, 122, 106, 108, 38); };
    body(); c.fillStyle = cookie(c, 50, 120, 160, 230); c.fill(); circle(c, 101, 80, 60, rad(c, 80, 55, 105, '#f7b26a', '#c06836', '#6b2c2c'));
    const r = rng(12); for (let i = 0; i < 90; i++) circle(c, 52 + r() * 96, 40 + r() * 180, 0.8 + r() * 1.8, 'rgba(80,25,20,.35)');
    icing(c, 4); c.beginPath(); c.arc(101, 80, 53, 0.55, 2.6); c.stroke(); c.beginPath(); c.arc(101, 80, 53, 3.6, 5.8); c.stroke();
    c.beginPath(); for (let i = 0; i <= 12; i++) c.lineTo(58 + i * 7.3, 214 + (i % 2 ? -7 : 5)); c.stroke(); c.shadowBlur = 0;
    // furious glowing eyes, icing brows, jagged grin
    for (const [x, d] of [[79, 1], [125, -1]]) {
      circle(c, x, 74, 20, rad(c, x, 74, 20, 'rgba(255,60,40,.75)', 'rgba(255,60,40,0)'));
      poly(c, [x - 14, 74 - d * 7, x + 14, 74 + d * 7, x + 9, 85, x - 9, 85], '#2a0716'); circle(c, x + 2, 78, 5, '#ffe14d'); circle(c, x + 3, 78, 2.2, '#ff2a1a');
      icing(c, 7); c.beginPath(); c.moveTo(x - 17, 66 - d * 9); c.lineTo(x + 17, 66 + d * 9); c.stroke(); c.shadowBlur = 0;
    }
    c.fillStyle = '#2a0716'; c.beginPath(); c.moveTo(68, 102); c.quadraticCurveTo(102, 98, 137, 102); c.quadraticCurveTo(102, 142, 68, 102); c.fill();
    for (let i = 0; i < 7; i++) poly(c, [72 + i * 9, 101, 81 + i * 9, 101, 76.5 + i * 9, 112], '#fff4e0');
    // battle crack
    c.strokeStyle = '#4a1520'; c.lineWidth = 3; c.beginPath(); c.moveTo(142, 38); c.lineTo(133, 50); c.lineTo(141, 57); c.lineTo(134, 64); c.stroke();
    gloss(c, 101, 150, 11, '#ffb0c0', '#ff2f5e', '#7c0d38'); gloss(c, 101, 178, 11, '#c6ffd0', '#2fc46a', '#0f5a3c'); gloss(c, 101, 204, 10, '#b8f4ff', '#2f9fe0', '#1a3f86');
    c.strokeStyle = 'rgba(255,225,170,.55)'; c.lineWidth = 4; c.beginPath(); c.arc(101, 80, 58, 3.2, 4.6); c.stroke();
  });
  tex(s, 'b-cape', 190, 170, SS, (c) => { c.fillStyle = lin(c, 0, 0, 0, 170, '#b3164f', '#6b0d48', '#2a0730'); c.beginPath(); c.moveTo(60, 4); c.lineTo(132, 4); c.quadraticCurveTo(176, 80, 186, 150); for (let i = 0; i < 6; i++) c.lineTo(186 - (i + 0.5) * 30, i % 2 ? 142 : 168); c.quadraticCurveTo(20, 80, 60, 4); c.fill(); c.strokeStyle = '#ff6fa8'; c.lineWidth = 3; c.beginPath(); c.moveTo(60, 4); c.quadraticCurveTo(18, 80, 8, 150); c.stroke(); });
  tex(s, 'b-limb', 50, 96, SS, (c) => { rr(c, 5, 3, 40, 88, 20, cookie(c, 5, 0, 48, 90)); icing(c, 4); c.beginPath(); for (let i = 0; i <= 5; i++) c.lineTo(11 + i * 5.6, 70 + (i % 2 ? -6 : 4)); c.stroke(); c.shadowBlur = 0; c.strokeStyle = 'rgba(255,225,170,.4)'; c.lineWidth = 3; c.beginPath(); c.moveTo(10, 24); c.lineTo(10, 62); c.stroke(); });
  tex(s, 'b-cane', 290, 90, SS, (c) => {
    // hook at the left, razor-sharp point at the right
    c.beginPath(); c.moveTo(250, 26); c.lineTo(48, 26); c.arc(48, 52, 26, -Math.PI / 2, 2.3, true); c.lineTo(41, 62); c.arc(48, 52, 9, 2.3, -Math.PI / 2, false); c.lineTo(250, 43); c.closePath();
    c.shadowColor = '#ff2a5a'; c.shadowBlur = 8; c.fillStyle = '#fff'; c.fill(); c.shadowBlur = 0;
    c.save(); c.clip(); c.fillStyle = '#fff'; c.fillRect(0, 0, 290, 90); c.fillStyle = '#e3123f'; for (let x = 0; x < 290; x += 34) poly(c, [x, 90, x + 40, 0, x + 57, 0, x + 17, 90], '#e3123f'); c.fillStyle = lin(c, 0, 24, 0, 46, 'rgba(255,255,255,.6)', 'rgba(255,255,255,0)', 'rgba(70,0,40,.5)'); c.fillRect(48, 20, 250, 26); c.restore();
    poly(c, [214, 26, 288, 35, 214, 44, 226, 35], lin(c, 214, 24, 214, 46, '#fff', '#ffd3e0', '#b0305e')); c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(216, 26); c.lineTo(288, 35); c.stroke();
  });
}

function props(s: Phaser.Scene): void {
  ([['red', '#ffc2c8', '#ff3d5c', '#86103c'], ['green', '#d6ffc2', '#4ccf5a', '#12603f'], ['orange', '#ffeab8', '#ff9a2e', '#94361c']] as const).forEach(([n, l, m, d]) => tex(s, 'gummy-' + n, 62, 66, SS, (c) => {
    c.globalAlpha = 0.95; const g = () => rad(c, 24, 20, 54, l, m, d);
    circle(c, 17, 12, 8, g()); circle(c, 45, 12, 8, g()); rr(c, 12, 30, 38, 32, 16, g()); circle(c, 31, 23, 18, g()); circle(c, 11, 42, 8, g()); circle(c, 51, 42, 8, g()); circle(c, 19, 59, 7, g()); circle(c, 43, 59, 7, g()); c.globalAlpha = 1;
    oval(c, 24, 12, 7, 3, -0.4, 'rgba(255,255,255,.8)'); oval(c, 21, 40, 3, 8, 0.2, 'rgba(255,255,255,.4)');
    for (const [x, k] of [[25, 1], [38, -1]]) { circle(c, x, 23, 4.4, '#fff'); circle(c, x + 1, 24, 2.2, '#24071c'); c.strokeStyle = '#3a0a24'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(x - 5, 18 - k * 2); c.lineTo(x + 5, 18 + k * 2); c.stroke(); }
    c.beginPath(); c.arc(31.5, 35, 5, Math.PI + 0.3, -0.3); c.stroke();
  }));
  tex(s, 'sour', 60, 50, SS, (c) => {
    c.beginPath(); for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU, q = i % 2 ? 18 : 24; c.lineTo(30 + Math.cos(a) * q, 26 + Math.sin(a) * q); } c.closePath(); c.fillStyle = rad(c, 22, 16, 34, '#fbffb0', '#b8ea2e', '#3a7a1c'); c.fill();
    const r = rng(2); for (let i = 0; i < 34; i++) circle(c, 14 + r() * 32, 10 + r() * 32, 1, 'rgba(255,255,255,.8)');
    for (const [x, k] of [[23, 1], [37, -1]]) { circle(c, x, 24, 5, '#fff'); circle(c, x, 25, 2.4, '#1a2a08'); c.strokeStyle = '#1f3a0a'; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 6, 18 - k * 2); c.lineTo(x + 6, 18 + k * 2); c.stroke(); }
    poly(c, [22, 34, 38, 34, 34, 39, 30, 35, 26, 39], '#fff');
  });
  tex(s, 'wing', 44, 28, SS, (c) => { c.fillStyle = lin(c, 0, 0, 44, 28, '#ffffff', '#c8b0ff', '#7a4bd6'); c.globalAlpha = 0.9; c.beginPath(); c.moveTo(42, 22); c.quadraticCurveTo(26, -4, 2, 4); c.lineTo(10, 12); c.lineTo(8, 20); c.lineTo(20, 20); c.lineTo(22, 27); c.closePath(); c.fill(); });
  tex(s, 'star', 34, 34, SS, (c) => { c.shadowColor = '#ffd84d'; c.shadowBlur = 8; c.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU - Math.PI / 2, q = i % 2 ? 6.5 : 13; c.lineTo(17 + Math.cos(a) * q, 17 + Math.sin(a) * q); } c.closePath(); c.lineWidth = 3; c.strokeStyle = '#ffb52e'; c.fillStyle = lin(c, 6, 4, 28, 30, '#fffbd0', '#ffe04d', '#ff9a2e'); c.stroke(); c.shadowBlur = 0; c.fill(); circle(c, 13.5, 13, 2, '#fff'); });
  const heart = (key: string, a: string, b: string, d: string, shine: boolean) => tex(s, key, 42, 38, SS, (c) => { c.beginPath(); c.moveTo(21, 35); c.bezierCurveTo(-8, 15, 6, -5, 21, 9); c.bezierCurveTo(36, -5, 50, 15, 21, 35); c.fillStyle = rad(c, 14, 10, 34, a, b, d); c.fill(); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 2; c.stroke(); if (shine) oval(c, 13, 11, 5, 3, -0.6, 'rgba(255,255,255,.85)'); });
  heart('heart', '#ffb4cf', '#ff2f70', '#8a0d48', true); heart('heart-off', '#4a2a70', '#2c1550', '#1a0b38', false);
  tex(s, 'jelly', 88, 50, SS, (c) => { c.beginPath(); c.moveTo(4, 49); c.bezierCurveTo(4, 0, 22, 4, 44, 4); c.bezierCurveTo(66, 4, 84, 0, 84, 49); c.closePath(); c.fillStyle = lin(c, 0, 0, 0, 50, 'rgba(200,255,250,.95)', 'rgba(60,220,220,.9)', 'rgba(30,110,190,.95)'); c.fill(); oval(c, 28, 14, 12, 4, -0.25, 'rgba(255,255,255,.85)'); circle(c, 58, 32, 4, 'rgba(255,255,255,.35)'); circle(c, 40, 38, 3, 'rgba(255,255,255,.35)'); });
  tex(s, 'spike', 48, 40, SS, (c) => { for (const [x, h, w] of [[9, 26, 8], [39, 28, 8], [24, 38, 10]]) { poly(c, [x - w, 40, x, 40 - h, x + w, 40], lin(c, x - w, 0, x + w, 0, '#ffffff', '#c08cff', '#5a22b0')); poly(c, [x - w * 0.4, 40, x, 40 - h, x, 40], 'rgba(255,255,255,.55)'); } });
  tex(s, 'check', 60, 130, SS, (c) => { c.beginPath(); c.rect(26, 40, 8, 90); stripes(c, 26, 40, 8, 90, '#fff', '#ff5fa8', 8); swirl(c, 30, 30, 27, '#8a78a8', '#5a4880', 6); });
  tex(s, 'check-on', 60, 130, SS, (c) => { c.beginPath(); c.rect(26, 40, 8, 90); stripes(c, 26, 40, 8, 90, '#fff', '#ff5fa8', 8); c.shadowColor = '#ffe04d'; c.shadowBlur = 14; circle(c, 30, 30, 26, '#fff'); c.shadowBlur = 0; swirl(c, 30, 30, 27, '#fff6b0', '#ff4fa8', 6); });
  tex(s, 'gumdrop', 40, 40, SS, (c) => { gloss(c, 20, 20, 17, '#e0b8ff', '#9a3fe8', '#3d0f78'); const r = rng(8); for (let i = 0; i < 30; i++) circle(c, 8 + r() * 24, 8 + r() * 24, 1, 'rgba(255,255,255,.7)'); });
  tex(s, 'wave', 70, 70, SS, (c) => { c.fillStyle = lin(c, 0, 0, 0, 70, '#fff', '#ffa8d8', '#e0489f'); c.beginPath(); c.moveTo(0, 70); c.quadraticCurveTo(20, 60, 30, 18); c.quadraticCurveTo(44, -4, 66, 12); c.quadraticCurveTo(46, 14, 50, 34); c.quadraticCurveTo(54, 60, 70, 70); c.fill(); });
  tex(s, 'glow', 128, 128, 1, (c) => circle(c, 64, 64, 64, rad(c, 64, 64, 64, 'rgba(255,255,255,.9)', 'rgba(255,255,255,.22)', 'rgba(255,255,255,0)')));
  tex(s, 'pad', 124, 124, SS, (c) => { circle(c, 62, 62, 57, 'rgba(42,10,78,.72)'); c.strokeStyle = '#fff'; c.lineWidth = 5; c.beginPath(); c.arc(62, 62, 57, 0, TAU); c.stroke(); });
  tex(s, 'bubble', 130, 130, SS, (c) => { circle(c, 65, 65, 61, rad(c, 65, 65, 61, 'rgba(140,240,255,0)', 'rgba(140,240,255,.1)', 'rgba(190,250,255,.55)')); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 3; c.beginPath(); c.arc(65, 65, 61, 0, TAU); c.stroke(); oval(c, 42, 32, 14, 6, -0.7, 'rgba(255,255,255,.85)'); });
  tex(s, 'shield', 52, 52, SS, (c) => { circle(c, 26, 26, 25, rad(c, 26, 26, 25, 'rgba(140,240,255,.9)', 'rgba(140,240,255,0)')); gloss(c, 26, 26, 17, '#ffffff', '#7fe8ff', '#2a7fd0'); c.strokeStyle = '#fff'; c.lineWidth = 3.5; c.beginPath(); c.moveTo(26, 17); c.lineTo(26, 35); c.moveTo(17, 26); c.lineTo(35, 26); c.stroke(); });
  tex(s, 'magnet', 52, 52, SS, (c) => { circle(c, 26, 26, 25, rad(c, 26, 26, 25, 'rgba(255,225,90,.9)', 'rgba(255,225,90,0)')); c.lineCap = 'butt'; for (const [col, w] of [['#fff', 14], ['#ff3f6e', 10]] as const) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(16, 41); c.lineTo(16, 25); c.arc(26, 25, 10, Math.PI, 0); c.lineTo(36, 41); c.stroke(); } c.fillStyle = '#eef4ff'; c.fillRect(10, 35, 12, 7); c.fillRect(30, 35, 12, 7); });
  tex(s, 'dot', 12, 12, 1, (c) => circle(c, 6, 6, 5, '#fff'));
  tex(s, 'crumb', 18, 16, 1, (c) => poly(c, [2, 5, 9, 1, 16, 6, 14, 14, 5, 15], lin(c, 0, 0, 18, 16, '#f0a35c', '#7a3a2c')));
  tex(s, 'logo', 900, 250, 1, (c) => {
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `900 112px ${FONT}`; const t = 'JETT SHERBET';
    c.lineWidth = 34; c.strokeStyle = '#2a0a4e'; c.strokeText(t, 450, 98); c.shadowColor = '#ff4fc3'; c.shadowBlur = 26; c.lineWidth = 18; c.strokeStyle = '#ff3f9a'; c.strokeText(t, 450, 92); c.shadowBlur = 0; c.lineWidth = 8; c.strokeStyle = '#fff'; c.strokeText(t, 450, 90);
    c.fillStyle = lin(c, 0, 30, 0, 150, '#fff7c0', '#ffc2ea', '#ff5fb4', '#8a4bff'); c.fillText(t, 450, 90);
    c.font = `900 38px ${FONT}`; c.lineWidth = 12; c.strokeStyle = '#2a0a4e'; c.strokeText('AND THE SHATTERED WORLDS', 450, 198); c.fillStyle = lin(c, 0, 180, 0, 216, '#ffe9a0', '#ff9a3d'); c.fillText('AND THE SHATTERED WORLDS', 450, 198);
  });
}
export function paintAll(s: Phaser.Scene): void { backgrounds(s); heroArt(s); moreHeroes(s); bossArt(s); props(s); volcanoArt(s); sakuraArt(s); frostArt(s); darkArt(s); glintArt(s); void TILE; }

/** The parallax sky: each layer slides at its own speed to give depth. */
export class Backdrop {
  private layers: { a: Phaser.GameObjects.Image; b: Phaser.GameObjects.Image; k: number; y: () => number; lift: number; drift: boolean }[] = []; private lit: Phaser.GameObjects.Image[] = []; private grey: Phaser.GameObjects.Image | null = null; private glow = 0;
  private sky: Phaser.GameObjects.Image; private shade: Phaser.GameObjects.Image;
  constructor(s: Phaser.Scene, theme: Theme = 'peaks') {
    const hot = theme === 'volcano', sakura = theme === 'sakura', frost = theme === 'frost', p = PREFIX[theme];
    const dark = theme === 'dark'; if (dark) { darkBackdrop(s); this.grey = s.add.image(0, 0, greyTex(s, 'k-sky')).setScrollFactor(0).setDepth(-101); }
    this.sky = s.add.image(0, 0, p + 'sky').setScrollFactor(0).setDepth(-100); if (dark) this.lit.push(this.sky);
    const add = (key: string, k: number, y: () => number, d: number, lift: number) => { const m = () => s.add.image(0, 0, key).setOrigin(0).setScrollFactor(0).setDepth(d).setTint(hot && key === 'front' ? 0xb05a3c : 0xffffff), drift = key.endsWith('syrup');
      // in the Faded World every layer has a grey twin underneath, and the colour fades in on top
      if (dark) { const q = () => s.add.image(0, 0, greyTex(s, key)).setOrigin(0).setScrollFactor(0).setDepth(d).setScale(1 / GREY).setAlpha(key === 'front' ? 0.45 : 1); this.layers.push({ a: q(), b: q(), k, y, lift, drift }); }
      const l = { a: m(), b: m(), k, y, lift, drift }; this.layers.push(l); if (dark) this.lit.push(l.a, l.b); };
    const top = () => view.top;
    add(p + 'far', 0.12, top, -90, 0.06); add(p + 'mid', 0.28, top, -80, 0.12); add(p + 'near', 0.5, top, -70, 0.22); add(p + 'syrup', 1.05, () => view.top + 632, -5, 1); add(sakura || frost ? p + 'front' : 'front', 1.35, () => view.h - 130, 60, 1.35);
    if (hot || sakura || frost) add(p + 'cloud', 0.36, () => view.top - 420, -65, 0.36);
    // petals tumble as they fall, turning their thin edge towards you
    if (sakura) for (let i = 0; i < 3; i++) {
      const spin = 2.2 + i * 0.7;
      s.add.particles(0, 0, 'petalbit' + i, { x: { min: 0, max: 2100 }, y: -20, lifespan: 12000, speedY: { min: 50, max: 110 }, speedX: { min: -120, max: -25 }, rotate: { start: i * 50, end: 420 + i * 130 }, alpha: { start: 1, end: 0.6 }, frequency: 340, advance: 9000,
        scaleY: { min: 0.42, max: 0.85 }, scaleX: { onEmit: () => 0.6, onUpdate: (p) => p.scaleY * Math.cos((p.life - p.lifeCurrent) * 0.001 * spin + p.velocityY) } }).setScrollFactor(0).setDepth(-3);
    }
    // snow falls close by and far away
    if (frost) for (const [k, z] of [[0.5, -62], [1, -3]] as const) s.add.particles(0, 0, 'snowball', { x: { min: 0, max: 2200 }, y: -20, lifespan: 11000, speedY: { min: 70 * k + 25, max: 150 * k + 30 }, speedX: { min: -130, max: -30 }, scale: { min: 0.05 * k, max: 0.16 * k + 0.02 }, alpha: { start: 0.95, end: 0.5 }, frequency: 60, advance: 9000 }).setScrollFactor(0).setDepth(z);
    if (dark) this.colour(0);
    if (!sakura && !frost) s.add.particles(0, 0, 'dot', { x: { min: 0, max: 1690 }, y: { min: 0, max: 960 }, lifespan: 6000, speedY: hot ? { min: -95, max: -25 } : { min: -22, max: 14 }, speedX: { min: -30, max: -6 }, scale: { start: 0.45, end: 0 }, alpha: { start: 0.75, end: 0 }, tint: hot ? [0xffb52e, 0xff7a3a, 0xfff0a8] : [0xffc2ea, 0x9ff6ff, 0xfff0a8], frequency: hot ? 60 : 110, blendMode: 'ADD' }).setScrollFactor(0).setDepth(-60);
    this.shade = s.add.image(0, 0, 'vignette').setOrigin(0).setScrollFactor(0).setDepth(70);
    this.fit();
  }
  /** How much colour has come back, from 0 to 1. */
  colour(k: number): void { this.glow = k; for (const i of this.lit) i.setAlpha(k).setVisible(k > 0.01); }
  get colourful(): number { return this.glow; }
  /** Stretches the scenery to cover whatever shape the screen is. */
  fit(): void {
    this.sky.setPosition(view.w / 2, view.h / 2).setScale(Math.max(view.w / VIEW_W, view.h / VIEW_H));
    this.grey?.setPosition(view.w / 2, view.h / 2).setScale(Math.max(view.w / VIEW_W, view.h / VIEW_H) / GREY);
    this.shade.setDisplaySize(view.w, view.h);
    for (const l of this.layers) l.a.y = l.b.y = l.y();
  }
  /** scrollY is how high the camera has climbed: far things drop away slowly, near things quickly. */
  update(scroll: number, time: number, scrollY = -view.top): void {
    const rise = -(scrollY + view.top);
    for (const l of this.layers) l.a.y = l.b.y = l.y() + rise * l.lift;
    this.layers.forEach((l) => { const x = -((((scroll * l.k + (l.drift ? time * 40 : 0)) % LW) + LW) % LW); l.a.x = x; l.b.x = x + LW; });
  }
}
