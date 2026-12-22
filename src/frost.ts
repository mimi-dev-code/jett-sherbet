import type Phaser from 'phaser';
import { LW, SS, circle, gloss, lin, oval, poly, rad, rng, rr, tex, wrap, type C } from './art';
import { frostbite } from './film/cast';
import { folk } from './film/icy';

const TAU = Math.PI * 2;
type Pal = [string, string, string];
const VANILLA: Pal = ['#fffdf2', '#ffeec2', '#d8a878'], BERRY: Pal = ['#ffe4f0', '#ff9cc4', '#a8508e'], MINT: Pal = ['#eafff6', '#9fe8d0', '#3f8f9c'], BLUE: Pal = ['#f2fcff', '#a8dcff', '#4a78c8'];
/** One big scoop, with its ruffled skirt. */
function scoop(c: C, x: number, y: number, r: number, p: Pal): void {
  for (let i = 0; i < 9; i++) { const a = Math.PI * (i / 8); circle(c, x + Math.cos(a) * r * 0.92, y + Math.sin(a) * r * 0.16 + r * 0.2, r * 0.25, p[2]); circle(c, x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.14 + r * 0.15, r * 0.23, p[1]); }
  circle(c, x, y, r, rad(c, x - r * 0.35, y - r * 0.45, r * 1.5, p[0], p[1], p[2])); oval(c, x - r * 0.38, y - r * 0.5, r * 0.24, r * 0.12, -0.6, 'rgba(255,255,255,.75)');
}
/** A mountain of soft ice cream, with sauce running down it. */
function mountain(c: C, x: number, base: number, w: number, h: number, p: Pal, sauce: string): void {
  const layers = 6, at = (k: number) => w * 0.5 * (1 - k * 0.86);
  for (let i = 0; i < layers; i++) { const k = i / layers, y = base - h * k, r = at(k), t = h / layers * 0.92; c.fillStyle = lin(c, x - r, 0, x + r, 0, p[0], p[1], p[2]); c.beginPath(); c.moveTo(x - r, y); c.bezierCurveTo(x - r * 1.1, y - t * 0.9, x - r * 0.6, y - t * 1.25, x, y - t * 1.3); c.bezierCurveTo(x + r * 0.7, y - t * 1.25, x + r * 1.1, y - t * 0.7, x + r, y); c.quadraticCurveTo(x, y + t * 0.55, x - r, y); c.fill(); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 3; c.beginPath(); c.moveTo(x - r * 0.9, y - t * 0.2); c.quadraticCurveTo(x - r * 0.7, y - t * 0.9, x - r * 0.1, y - t * 1.1); c.stroke(); }
  const top = base - h * 0.98; c.fillStyle = sauce; c.beginPath(); c.moveTo(x, top - h * 0.1); c.bezierCurveTo(x + w * 0.12, top, x + w * 0.2, top + h * 0.16, x + w * 0.23, top + h * 0.3); for (const [dx, dy] of [[0.17, 0.36], [0.12, 0.26], [0.06, 0.44], [0, 0.3], [-0.06, 0.38], [-0.12, 0.25], [-0.17, 0.34], [-0.21, 0.26]]) c.quadraticCurveTo(x + (dx + 0.03) * w, top + (dy + 0.08) * h, x + dx * w, top + dy * h); c.bezierCurveTo(x - w * 0.18, top + h * 0.12, x - w * 0.1, top, x, top - h * 0.1); c.fill();
  gloss(c, x, top - h * 0.13, h * 0.075, '#ffd0dc', '#ff3f6e', '#8a0c3c');
}
function pine(c: C, x: number, y: number, h: number, far = false): void {
  rr(c, x - h * 0.04, y - h * 0.16, h * 0.08, h * 0.17, 2, '#8a5a4a');
  for (let i = 0; i < 4; i++) { const k = i / 4, w = h * 0.33 * (1 - k * 0.72), ty = y - h * (0.12 + k * 0.62); poly(c, [x - w, ty, x, ty - h * 0.36, x + w, ty], far ? '#8ab8e0' : lin(c, x - w, 0, x + w, 0, '#a8f0e0', '#4aa8b8', '#28608f')); c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(x, ty - h * 0.37); c.lineTo(x + w * 0.62, ty - h * 0.13); for (let q = 0; q < 4; q++) c.quadraticCurveTo(x + w * (0.45 - q * 0.33), ty - h * 0.03, x + w * (0.3 - q * 0.31), ty - h * 0.14); c.closePath(); c.fill(); }
}
/** Glassy ice, with bright streaks. */
export function glass(c: C, x: number, y: number, w: number, h: number, r: number, seed: number): void {
  c.save(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); c.fillStyle = lin(c, 0, y, 0, y + h, '#f4ffff', '#9fecff', '#4ab4f0', '#2f74cf'); c.fillRect(x, y, w, h);
  const q = rng(seed); for (let i = 0; i < w / 34; i++) { const a = x + q() * w, k = 5 + q() * 15; poly(c, [a, y, a + k, y, a + k - h * 0.9, y + h, a - h * 0.9, y + h], `rgba(255,255,255,${0.18 + q() * 0.4})`); }
  c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 1.5; for (let i = 0; i < w / 90; i++) { let a = x + q() * w, b = y + 6; c.beginPath(); c.moveTo(a, b); for (let k = 0; k < 3; k++) { a += (q() - 0.5) * 34; b += h * 0.25; c.lineTo(a, b); } c.stroke(); } c.restore();
  rr(c, x + 6, y + 1.5, w - 12, 4, 2, '#ffffff');
}
const cone = (c: C, x: number, y: number, w: number, h: number): void => { const p = new Path2D(`M${x - w} ${y} L${x + w} ${y} L${x + w * 0.16} ${y + h} Q${x} ${y + h + 5} ${x - w * 0.16} ${y + h} Z`); c.fillStyle = lin(c, x - w, 0, x + w, 0, '#ffdc9c', '#e09a50', '#8f4e34'); c.fill(p); c.save(); c.clip(p); c.strokeStyle = 'rgba(120,55,35,.55)'; c.lineWidth = Math.max(1.6, w * 0.06); for (let i = -6; i < 9; i++) { const o = i * w * 0.36; c.beginPath(); c.moveTo(x - w + o, y); c.lineTo(x - w + o + h * 0.6, y + h); c.moveTo(x + w - o, y); c.lineTo(x + w - o - h * 0.6, y + h); c.stroke(); } c.restore(); };
const angryEyes = (c: C, x: number, y: number, gap: number, r: number): void => { for (const d of [-1, 1]) { oval(c, x + d * gap, y, r, r * 1.2, 0, '#fff'); circle(c, x + d * gap + r * 0.35, y + r * 0.15, r * 0.56, '#2a1040'); circle(c, x + d * gap + r * 0.12, y - r * 0.3, r * 0.2, '#fff'); c.strokeStyle = '#4a1840'; c.lineWidth = r * 0.62; c.beginPath(); c.moveTo(x + d * (gap + r * 1.3), y - r * 1.75); c.lineTo(x + d * (gap - r * 0.9), y - r * 0.8); c.stroke(); } };
export function flakeShape(c: C, r: number, w: number, color: string): void { c.strokeStyle = color; c.lineWidth = w; for (let i = 0; i < 6; i++) { c.save(); c.rotate((i / 6) * TAU); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -r); for (const [k, l] of [[0.45, 0.26], [0.72, 0.2]]) { c.moveTo(-r * l, -r * (k + l)); c.lineTo(0, -r * k); c.lineTo(r * l, -r * (k + l)); } c.stroke(); c.restore(); } }

/** Everything painted for The Frozen Sundae, the Abominable Snow Cone and Queen Frostbite. */
export function frostArt(s: Phaser.Scene): void {
  tex(s, 'f-sky', 1280, 720, 1, (c) => {
    c.fillStyle = lin(c, 0, 0, 0, 720, '#141a52', '#2f4fa0', '#5f9ddb', '#a9dcf5', '#ffe6f0', '#fff6ea'); c.fillRect(0, 0, 1280, 720);
    const r = rng(41); for (let i = 0; i < 130; i++) circle(c, r() * 1280, r() * r() * 330, 0.5 + r() * 1.5, `rgba(255,255,255,${0.3 + r() * 0.6})`);
    // the northern lights
    c.globalCompositeOperation = 'lighter'; for (const [y0, col, f] of [[150, '110,255,214', 0.006], [105, '150,150,255', 0.008], [205, '255,150,225', 0.005]] as const) for (let x = -40; x < 1320; x += 7) { const y = y0 + Math.sin(x * f + y0) * 44 + Math.sin(x * f * 2.3) * 16, h = 92 + Math.sin(x * 0.021 + y0) * 34; c.fillStyle = lin(c, 0, y - h, 0, y + 24, `rgba(${col},0)`, `rgba(${col},.12)`, `rgba(${col},.2)`, `rgba(${col},0)`); c.fillRect(x, y - h, 9, h + 24); } c.globalCompositeOperation = 'source-over';
    // a cherry-topped moon
    circle(c, 960, 170, 190, rad(c, 960, 170, 190, 'rgba(255,255,255,.55)', 'rgba(220,240,255,.18)', 'rgba(220,240,255,0)')); circle(c, 960, 170, 74, rad(c, 935, 142, 120, '#ffffff', '#fff4dc', '#e8c4d8')); for (const [x, y, q] of [[985, 150, 12], [940, 195, 15], [972, 206, 7], [925, 150, 8]]) circle(c, x, y, q, 'rgba(214,170,190,.45)');
  });
  tex(s, 'f-far', LW, 720, 1, (c) => {
    for (const [x, w, h, p, q] of [[210, 560, 330, BLUE, '#7a5fc0'], [820, 640, 400, VANILLA, '#a86a5a'], [1330, 520, 300, BERRY, '#8a4a8a'], [1800, 600, 370, MINT, '#6a5aa8']] as [number, number, number, Pal, string][]) wrap(c, x, w, () => mountain(c, 0, 650, w, h, p, q));
    c.fillStyle = lin(c, 0, 250, 0, 720, 'rgba(190,222,248,.35)', 'rgba(214,236,252,.72)', 'rgba(240,248,255,.95)'); c.globalCompositeOperation = 'source-atop'; c.fillRect(0, 0, LW, 720); c.globalCompositeOperation = 'source-over'; c.fillStyle = lin(c, 0, 560, 0, 720, 'rgba(240,248,255,0)', 'rgba(244,250,255,.95)'); c.fillRect(0, 560, LW, 160);
  });
  tex(s, 'f-mid', LW, 720, 1, (c) => {
    // the ice palace
    wrap(c, 1180, 330, () => { for (const [x, w, h] of [[-150, 60, 210], [150, 60, 230], [-82, 74, 300], [84, 74, 280], [0, 96, 390]]) { rr(c, x - w / 2, 640 - h * 0.62, w, h * 0.62, 4, lin(c, x - w / 2, 0, x + w / 2, 0, '#f4feff', '#9fd4f8', '#4f7fd0')); poly(c, [x - w * 0.62, 642 - h * 0.62, x, 640 - h, x + w * 0.62, 642 - h * 0.62], lin(c, x - w / 2, 0, x + w / 2, 0, '#ffffff', '#b8b4ff', '#6a62c8')); for (let i = 0; i < 2; i++) rr(c, x - 7, 640 - h * (0.5 - i * 0.2), 14, 26, 7, '#fff0b8'); } });
    for (const [x, w, h, p, q] of [[420, 380, 190, BERRY, '#7a3a7a'], [720, 300, 150, MINT, '#5a4a94'], [1660, 420, 210, VANILLA, '#8a4f4a']] as [number, number, number, Pal, string][]) wrap(c, x, w, () => mountain(c, 0, 650, w, h, p, q));
    c.fillStyle = lin(c, 0, 580, 0, 720, '#f2fbff', '#a9d4f4', '#6f9fdc'); c.beginPath(); c.moveTo(0, 720); for (let x = 0; x <= LW; x += 8) c.lineTo(x, 612 + Math.sin((x / LW) * TAU * 3) * 20 + Math.sin((x / LW) * TAU * 8) * 7); c.lineTo(LW, 720); c.fill();
    const r = rng(14); for (let i = 0; i < 22; i++) { const x = (i / 22) * LW + r() * 50, h = 60 + r() * 50; wrap(c, x, 60, () => pine(c, 0, 628, h, true)); }
  });
  tex(s, 'f-near', LW, 720, 1, (c) => {
    const r = rng(77);
    for (let i = 0; i < 13; i++) { const x = (i / 13) * LW + r() * 90, k = i % 4; wrap(c, x, 190, () => { if (k === 1) { cone(c, 0, 560, 42, 170); scoop(c, 0, 540, 48, [BERRY, MINT, BLUE][i % 3]); scoop(c, 0, 478, 38, [VANILLA, BLUE, BERRY][i % 3]); } else if (k === 3) { rr(c, -11, 420, 22, 310, 11, lin(c, -11, 0, 11, 0, '#fff', '#cfe4ff')); c.save(); c.beginPath(); c.roundRect(-11, 420, 22, 310, 11); c.clip(); for (let y = 400; y < 740; y += 36) poly(c, [-14, y + 20, 14, y, 14, y + 16, -14, y + 36], '#5aa8f0'); c.restore(); scoop(c, 0, 410, 34, VANILLA); } else pine(c, 0, 724, 190 + r() * 110); }); }
    c.fillStyle = lin(c, 0, 660, 0, 720, '#ffffff', '#a8d2f6'); c.beginPath(); c.moveTo(0, 720); for (let x = 0; x <= LW; x += 8) c.lineTo(x, 684 + Math.sin((x / LW) * TAU * 5) * 13); c.lineTo(LW, 720); c.fill();
  });
  // blue raspberry slush, far too cold for swimming
  tex(s, 'f-syrup', LW, 270, 1, (c) => {
    const at = (x: number, o = 0) => 14 + o + Math.sin((x / LW) * TAU * 9) * 5 + Math.sin((x / LW) * TAU * 16) * 3; c.fillStyle = lin(c, 0, 0, 0, 270, '#c8ffff', '#4fd0f4', '#2a74d8', '#1f2f94'); c.beginPath(); c.moveTo(0, 270); for (let x = 0; x <= LW; x += 6) c.lineTo(x, at(x)); c.lineTo(LW, 270); c.fill();
    c.strokeStyle = '#fff'; c.lineWidth = 5; c.beginPath(); for (let x = 0; x <= LW; x += 6) c.lineTo(x, at(x, 1)); c.stroke(); const r = rng(8); for (let i = 0; i < 60; i++) { const x = r() * LW, y = 22 + r() * 90, q = 6 + r() * 12; wrap(c, x, 30, () => { c.save(); c.translate(0, y); c.rotate(r() * 3); rr(c, -q, -q, q * 2, q * 2, 4, `rgba(255,255,255,${0.25 + r() * 0.35})`); c.restore(); }); }
  });
  tex(s, 'f-front', LW, 150, 1, (c) => { c.filter = 'blur(3px)'; const r = rng(3); for (let i = 0; i < 9; i++) { const x = (i / 9) * LW + r() * 120, q = 70 + r() * 60; wrap(c, x, q + 40, () => { oval(c, 0, 156, q, 34 + r() * 24, 0, 'rgba(232,246,255,.95)'); }); } });
  tex(s, 'f-cloud', LW, 420, 1, (c) => { const r = rng(25); for (const [col, y0, q0] of [['rgba(120,150,225,.45)', 150, 62], ['rgba(180,215,250,.6)', 215, 56], ['rgba(250,253,255,.88)', 285, 50]] as const) for (let i = 0; i < 46; i++) { const x = (i / 46) * LW + r() * 40, q = q0 * (0.6 + r() * 0.7), y = y0 + r() * 46; wrap(c, x, q, () => circle(c, 0, y, q, col)); } c.globalCompositeOperation = 'destination-in'; c.fillStyle = lin(c, 0, 40, 0, 420, 'rgba(0,0,0,.2)', '#000', '#000', 'rgba(0,0,0,0)'); c.fillRect(0, 0, LW, 420); });
  // things that stand about in the snow
  tex(s, 'd-pine', 150, 210, 1, (c) => pine(c, 75, 208, 200));
  tex(s, 'd-cone', 130, 190, 1, (c) => { cone(c, 65, 92, 36, 96); scoop(c, 65, 84, 42, MINT); scoop(c, 65, 36, 32, BERRY); });
  tex(s, 'd-cup', 120, 110, 1, (c) => { scoop(c, 40, 50, 26, BERRY); scoop(c, 80, 50, 26, VANILLA); scoop(c, 60, 34, 27, BLUE); poly(c, [12, 58, 108, 58, 94, 110, 26, 110], lin(c, 12, 0, 108, 0, '#ffffff', '#b8e0ff', '#6a94d8')); for (const x of [34, 60, 86]) circle(c, x, 84, 7, '#ff7ab0'); });
  tex(s, 'd-arch', 270, 262, 1, (c) => {
    // a wafer arch, with snow on top, for icicles to hang from
    const p = new Path2D('M10 262 L10 84 Q10 10 90 10 L180 10 Q260 10 260 84 L260 262 L228 262 L228 88 Q228 46 184 46 L86 46 Q42 46 42 88 L42 262 Z'); c.fillStyle = lin(c, 0, 0, 270, 0, '#ffdc9c', '#e09a50', '#9a5638'); c.fill(p); c.save(); c.clip(p); c.strokeStyle = 'rgba(120,55,35,.45)'; c.lineWidth = 3; for (let i = -270; i < 540; i += 22) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + 262, 262); c.moveTo(i, 0); c.lineTo(i - 262, 262); c.stroke(); } c.restore();
    c.fillStyle = lin(c, 0, 0, 0, 50, '#ffffff', '#c4e4fb'); c.beginPath(); c.moveTo(4, 88); c.quadraticCurveTo(2, 0, 90, 0); c.lineTo(180, 0); c.quadraticCurveTo(268, 0, 266, 88); for (const [x, y] of [[250, 60], [236, 78], [216, 36], [190, 46], [165, 28], [138, 42], [110, 26], [84, 44], [56, 34], [34, 76], [18, 58]]) c.quadraticCurveTo(x + 14, y + 16, x, y - 6); c.closePath(); c.fill();
  });
  // pastel igloos, and the ice cream folk who live in them
  ([['#fff0f6', '#ffc2dc', '#e08cba'], ['#f0fff8', '#b4f0d8', '#6cc4b4'], ['#f8f2ff', '#d4c0fc', '#9a84dc'], ['#fffbe8', '#ffe2a8', '#e8ae84']] as Pal[]).forEach((p, i) => { tex(s, 'igloo' + i, 200, 130, SS, (c) => {
    const dome = new Path2D('M12 128 A84 104 0 0 1 180 128 Z'); c.fillStyle = rad(c, 66, 50, 140, ...p); c.fill(dome); c.save(); c.clip(dome); c.lineWidth = 3; for (const [col, o] of [['rgba(255,255,255,.75)', 2], [p[2], 0]] as const) { c.strokeStyle = col; c.globalAlpha = 0.75; for (let k = 0; k < 4; k++) { const y = 104 - k * 25 + o; c.beginPath(); c.ellipse(96, y + 8, 92, 12, 0, Math.PI, TAU); c.stroke(); for (let q = -3; q < 5; q++) { const x = 96 + (q + (k % 2) * 0.5) * 30 * (1 - k * 0.12); c.beginPath(); c.moveTo(x + o, y - 3); c.lineTo(x + o - (x - 96) * 0.1, y - 27); c.stroke(); } } } c.restore();
    // a snowy cap, a doorway and a string of sweets
    c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(42, 56); c.quadraticCurveTo(96, -8, 150, 56); for (const [x, y] of [[134, 48], [118, 60], [98, 48], [80, 62], [60, 50]]) c.quadraticCurveTo(x + 9, y + 14, x, y); c.closePath(); c.fill();
    for (const [w, h, col] of [[37, 66, p[2]], [33, 61, p[0]], [24, 52, '#3a2a6a']] as const) { c.fillStyle = col; c.beginPath(); c.moveTo(130 - w, 128); c.lineTo(130 - w, 128 - h + w); c.arc(130, 128 - h + w, w, Math.PI, TAU); c.lineTo(130 + w, 128); c.fill(); } oval(c, 130, 118, 20, 24, 0, 'rgba(255,200,120,.75)'); for (let k = 0; k < 7; k++) gloss(c, 97 + k * 11, 66 - Math.sin((k / 6) * Math.PI) * 12, 4.4, '#fff', ['#ff7ab0', '#ffd23f', '#5fc8f8'][k % 3], '#7a3a9a'); });
    tex(s, 'folk' + i, 70, 84, SS, (c) => folk(c, 35, 80, 0.5, 0.5, i, 0, 0.7)); });
  for (let i = 0; i < 4; i++) tex(s, 'frozen' + i, 76, 92, SS, (c) => folk(c, 38, 88, 0.5, 0.5, i, 1));
  // the palace gate: a wall of ice, far too tall to jump
  tex(s, 'icegate', 170, 720, 1, (c) => {
    const r = rng(14); for (const [x, w, h] of [[30, 30, 610], [140, 30, 640], [58, 34, 700], [112, 34, 680], [85, 40, 715]]) { poly(c, [x - w, 720, x - w * 0.8, 720 - h * 0.9, x, 720 - h, x + w * 0.8, 720 - h * 0.88, x + w, 720], lin(c, x - w, 0, x + w, 0, 'rgba(244,255,255,.96)', 'rgba(143,212,255,.93)', 'rgba(58,110,216,.95)')); poly(c, [x - w * 0.6, 720, x - w * 0.5, 720 - h * 0.86, x - w * 0.15, 720 - h * 0.95, x - w * 0.25, 720], 'rgba(255,255,255,.42)'); }
    c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 2.5; for (let i = 0; i < 16; i++) { const x = 20 + r() * 130, y = 120 + r() * 560; c.beginPath(); c.moveTo(x, y); c.lineTo(x + r() * 30 - 15, y + 18 + r() * 22); c.lineTo(x + r() * 44 - 22, y + 40 + r() * 30); c.stroke(); }
    c.save(); c.translate(85, 520); flakeShape(c, 44, 9, '#ffffff'); c.restore(); for (let i = 0; i < 9; i++) oval(c, 8 + i * 19, 714, 18, 11, 0, '#ffffff');
  });
  tex(s, 'icicle', 40, 64, SS, (c) => { for (const [x, w, h] of [[9, 7, 34], [31, 7, 28], [20, 12, 62]]) { poly(c, [x - w, 0, x + w, 0, x, h], lin(c, x - w, 0, x + w, 0, '#ffffff', '#8fdcff', '#3a86dc')); poly(c, [x - w * 0.6, 0, x - w * 0.1, 0, x - 1, h * 0.8], 'rgba(255,255,255,.75)'); } });
  tex(s, 'icechunk', 26, 26, SS, (c) => poly(c, [4, 6, 18, 2, 24, 14, 14, 24, 3, 18], lin(c, 0, 0, 26, 26, '#ffffff', '#6fc4f8')));
  // Scoop Troopers: angry scoops marching about in a cone
  tex(s, 'scoop', 74, 92, SS, (c) => { for (const x of [28, 46]) { rr(c, x - 6, 76, 12, 12, 4, '#8f4e34'); rr(c, x - 8, 83, 19, 8, 4, '#3a2a7a'); } cone(c, 37, 48, 26, 36); scoop(c, 37, 38, 27, BERRY); angryEyes(c, 41, 36, 10, 6.4); c.strokeStyle = '#4a1840'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(33, 52); c.quadraticCurveTo(42, 46, 51, 52); c.stroke();
    // a wafer helmet
    c.fillStyle = lin(c, 14, 0, 60, 0, '#6a8cff', '#3a4ac0', '#1f2470'); c.beginPath(); c.moveTo(11, 27); c.bezierCurveTo(12, 0, 62, 0, 63, 27); c.quadraticCurveTo(37, 17, 11, 27); c.fill(); rr(c, 33, 1, 8, 12, 3, '#ffd76a'); c.strokeStyle = '#ffd76a'; c.lineWidth = 3; c.beginPath(); c.moveTo(11, 27); c.quadraticCurveTo(37, 17, 63, 27); c.stroke(); });
  tex(s, 'flake', 62, 62, SS, (c) => { c.translate(31, 31); c.shadowColor = '#8fe4ff'; c.shadowBlur = 8; flakeShape(c, 26, 5, '#d8f6ff'); c.shadowBlur = 0; circle(c, 0, 0, 14, rad(c, -4, -5, 18, '#ffffff', '#a8e4ff', '#4a8ae0')); angryEyes(c, 0, 0, 5.4, 3.6); });
  tex(s, 'snowball', 40, 40, SS, (c) => circle(c, 20, 20, 18, rad(c, 14, 12, 28, '#ffffff', '#e2f3ff', '#86b4e8')));
  tex(s, 'icewave', 84, 70, SS, (c) => { for (const [x, w, h] of [[14, 12, 34], [68, 12, 30], [30, 14, 54], [54, 14, 50], [42, 13, 68]]) poly(c, [x - w, 70, x + (x - 42) * 0.12, 70 - h, x + w, 70], lin(c, x - w, 0, x + w, 0, '#ffffff', '#9fe6ff', '#3f8ce4')); });
  tex(s, 'icewall', 70, 330, 1, (c) => { for (const [x, w, h] of [[14, 16, 240], [56, 16, 260], [35, 22, 325]]) { poly(c, [x - w, 330, x - w * 0.7, 330 - h * 0.8, x, 330 - h, x + w * 0.7, 330 - h * 0.78, x + w, 330], lin(c, x - w, 0, x + w, 0, '#f4ffff', '#8fdcff', '#3a7ad8')); poly(c, [x - w * 0.6, 330, x - w * 0.45, 330 - h * 0.74, x - w * 0.1, 330 - h * 0.86, x - w * 0.2, 330], 'rgba(255,255,255,.55)'); } });
  tex(s, 'cocoa', 60, 62, SS, (c) => { circle(c, 30, 32, 29, rad(c, 30, 32, 29, 'rgba(255,200,120,.75)', 'rgba(255,200,120,0)')); c.strokeStyle = '#d8344e'; c.lineWidth = 6; c.beginPath(); c.arc(44, 37, 8, -1.4, 1.4); c.stroke(); rr(c, 13, 22, 31, 32, 7, lin(c, 13, 0, 44, 0, '#ff7a84', '#e0344e', '#8f1838')); oval(c, 28.5, 23, 15.5, 5, 0, '#6a3322'); for (const [x, y] of [[22, 21], [31, 20], [36, 23]]) rr(c, x - 4, y - 4, 8, 7, 2.5, '#fffaf4'); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 2.4; for (const x of [22, 32]) { c.beginPath(); c.moveTo(x, 14); c.quadraticCurveTo(x - 5, 9, x, 5); c.stroke(); } });
  // the Abominable Snow Cone
  tex(s, 'snowcone', 190, 230, SS, (c) => {
    for (const d of [-1, 1]) { oval(c, 95 + d * 26, 220, 25, 11, 0, '#3f86d8'); oval(c, 95 + d * 26, 216, 24, 10, 0, '#d8efff'); }
    poly(c, [38, 122, 152, 122, 118, 218, 72, 218], lin(c, 38, 0, 152, 0, '#ffffff', '#dcecff', '#8fb0e4')); c.save(); c.beginPath(); c.moveTo(38, 122); c.lineTo(152, 122); c.lineTo(118, 218); c.lineTo(72, 218); c.closePath(); c.clip(); for (let i = 0; i < 6; i++) poly(c, [30 + i * 26, 118, 42 + i * 26, 118, 74 + i * 9, 222, 68 + i * 9, 222], i % 2 ? '#ff5f8f' : '#4fb0f8'); c.restore();
    // shaggy crushed ice, in three flavours
    const r = rng(6); for (let i = 0; i < 260; i++) { const a = r() * TAU, k = Math.sqrt(r()), x = 95 + Math.cos(a) * k * 74, y = 78 + Math.sin(a) * k * 62, q = 6 + r() * 8; const pal = x < 72 ? ['#ff9cb8', '#ff5f8f'] : x < 120 ? ['#ffffff', '#cfe8ff'] : ['#8fd8ff', '#4fa8f4']; poly(c, [x - q, y + q * 0.6, x + (r() - 0.5) * q, y - q, x + q, y + q * 0.7], pal[i % 2]); }
    for (let i = 0; i < 13; i++) poly(c, [24 + i * 11.4, 112, 38 + i * 11.4, 112, 31 + i * 11.4, 130 + (i % 3) * 7], i < 4 ? '#ff7a9f' : i < 9 ? '#f0f8ff' : '#6cc0fa');
    // a very bad mood
    oval(c, 98, 82, 46, 36, 0, '#eef8ff'); angryEyes(c, 102, 72, 18, 11); c.fillStyle = '#3a1450'; c.beginPath(); c.moveTo(70, 94); c.quadraticCurveTo(102, 84, 134, 94); c.quadraticCurveTo(126, 120, 102, 120); c.quadraticCurveTo(78, 120, 70, 94); c.fill(); for (const x of [80, 122]) poly(c, [x - 7, 91, x + 7, 90, x, 107], '#fff'); for (const x of [92, 110]) poly(c, [x - 6, 119, x + 6, 119, x, 108], '#fff');
    // a paper umbrella for a hat
    c.save(); c.translate(112, 18); c.rotate(0.24); rr(c, -2, 0, 4, 30, 2, '#c98a4a'); for (let i = 0; i < 6; i++) poly(c, [0, -14, -34 + i * 11.4, 8, -22.6 + i * 11.4, 8], i % 2 ? '#ffd23f' : '#ff5f8f'); c.restore();
  });
  tex(s, 'conefist', 62, 62, SS, (c) => { const r = rng(9); for (let i = 0; i < 70; i++) { const a = r() * TAU, k = Math.sqrt(r()) * 20, x = 31 + Math.cos(a) * k, y = 31 + Math.sin(a) * k, q = 5 + r() * 6; poly(c, [x - q, y + q * 0.6, x, y - q, x + q, y + q * 0.7], ['#ffffff', '#cfe8ff', '#9fd0ff'][i % 3]); } });
  // Queen Frostbite, painted by the same brush as in the films
  for (const [k, p] of Object.entries({ idle: { tilt: 0.7, smile: -0.3 }, cast: { tilt: 1, open: 0.7, hands: [[-92, -262], [96, -286]] as [[number, number], [number, number]] }, spin: { tilt: 0.8, smile: 0.7, hands: [[-128, -188], [128, -188]] as [[number, number], [number, number]], cane: false }, dizzy: { tilt: -0.7, smile: -0.7, lid: 0.45, look: [0.5, -0.7] as [number, number], hands: [[-74, -96], [80, -92]] as [[number, number], [number, number]] } })) tex(s, 'q-' + k, 330, 400, 1.5, (c) => frostbite(c, 165, 394, 0.98, { t: 0.9, piece: 1, ...p }));
  tex(s, 'bigflake', 130, 130, SS, (c) => { c.translate(65, 65); c.shadowColor = '#5fd0ff'; c.shadowBlur = 12; flakeShape(c, 56, 11, '#4aa8f0'); c.shadowBlur = 0; flakeShape(c, 55, 5, '#ffffff'); circle(c, 0, 0, 13, '#fff'); });
  tex(s, 'crystal', 90, 170, SS, (c) => { for (const [x, w, h] of [[18, 13, 90], [73, 13, 80], [32, 15, 130], [59, 14, 122], [45, 16, 166]]) { poly(c, [x - w, 170, x - w * 0.6, 170 - h * 0.78, x, 170 - h, x + w * 0.6, 170 - h * 0.76, x + w, 170], lin(c, x - w, 0, x + w, 0, '#ffffff', '#a8b8ff', '#5a5ad8')); poly(c, [x - w * 0.5, 170, x - w * 0.35, 170 - h * 0.74, x, 170 - h * 0.9, x - 1, 170], 'rgba(255,255,255,.5)'); } });
  tex(s, 'icefloor', 1300, 40, 1, (c) => glass(c, 0, 4, 1300, 34, 8, 5));
}
