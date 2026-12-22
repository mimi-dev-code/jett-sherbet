import type Phaser from 'phaser';
import { LW, SS, circle, gloss, lin, oval, poly, rad, rng, rr, swirl, tex, wrap, type C } from './art';

const TAU = Math.PI * 2;
/** One cherry blossom petal, pointing up, with its notch at the top. */
function petal(c: C, x: number, y: number, q: number, rot: number, fill: string | CanvasGradient): void {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(q, q); c.fillStyle = fill;
  c.beginPath(); c.moveTo(0, 1); c.bezierCurveTo(-0.95, 0.35, -0.75, -0.75, -0.22, -1); c.lineTo(0, -0.72); c.lineTo(0.22, -1); c.bezierCurveTo(0.75, -0.75, 0.95, 0.35, 0, 1); c.fill(); c.restore();
}
/** A lifelike petal: pale and thin at the notched tip, deep pink at the base, with veins and a curled edge. */
function realPetal(c: C, x: number, y: number, q: number, rot: number, curl = 1): void {
  const edge = new Path2D('M0 1 C-.2 .82 -.72 .42 -.76 -.14 C-.79 -.56 -.5 -.9 -.2 -.98 C-.12 -.99 -.06 -.9 0 -.78 C.07 -.9 .15 -.97 .24 -.95 C.56 -.86 .8 -.5 .74 -.08 C.68 .44 .2 .84 0 1 Z');
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(q, q);
  c.fillStyle = lin(c, 0, -1, 0, 1, '#fffafc', '#ffe9f1', '#fdc9dc', '#f190b6', '#c9527f'); c.fill(edge); c.clip(edge);
  // one side catches the light, the other falls into shade
  c.fillStyle = lin(c, -0.8, -0.2, 0.8, 0.2, 'rgba(255,255,255,.65)', 'rgba(255,255,255,0)', 'rgba(190,70,125,0)', 'rgba(190,70,125,.38)'); c.fillRect(-1, -1, 2, 2);
  // veins fan out from the base
  c.lineCap = 'round';
  for (let i = -4; i <= 4; i++) { const k = i / 4; c.strokeStyle = `rgba(205,85,135,${0.34 - Math.abs(k) * 0.12})`; c.lineWidth = i ? 0.018 : 0.03; c.beginPath(); c.moveTo(k * 0.03, 0.92); c.bezierCurveTo(k * 0.42, 0.4, k * 0.72, -0.1, k * 0.56, -0.74 + Math.abs(k) * 0.16); c.stroke(); }
  // the curled edge: a soft shadow, then a bright fold
  c.lineWidth = 0.15; c.strokeStyle = 'rgba(200,85,135,.2)'; c.beginPath(); c.moveTo(0.52 * curl, -0.8); c.quadraticCurveTo(0.74 * curl, -0.2, 0.28 * curl, 0.56); c.stroke();
  c.lineWidth = 0.07; c.strokeStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.moveTo(0.58 * curl, -0.74); c.quadraticCurveTo(0.8 * curl, -0.2, 0.34 * curl, 0.56); c.stroke();
  c.restore();
}
const PETAL_EDGE = 'M0 1 C-.16 .84 -.7 .46 -.77 -.1 C-.82 -.55 -.56 -.88 -.27 -.96 C-.16 -.99 -.09 -.9 -.02 -.76 C.06 -.9 .16 -.98 .28 -.94 C.6 -.84 .84 -.5 .77 -.06 C.69 .46 .18 .84 0 1 Z';
/** The petal you collect, lit pixel by pixel like a real one: cupped, veined, and thin enough for light to glow through. */
function litPetal(size: number): HTMLCanvasElement {
  const out = document.createElement('canvas'); out.width = out.height = size;
  const c = out.getContext('2d')!, img = c.createImageData(size, size), r = rng(77), grain = Array.from({ length: 64 }, () => r());
  const smooth = (t: number) => { const i = Math.floor(t), f = t - i, k = f * f * (3 - 2 * f); return grain[((i % 64) + 64) % 64] * (1 - k) + grain[(((i + 1) % 64) + 64) % 64] * k; };
  const vein = (x: number, y: number) => { const a = Math.atan2(x, 1.12 - y) * (1 + 0.25 * (y + 1) * Math.abs(x)); return Math.pow(0.5 + 0.5 * Math.cos(a * 38 + smooth(y * 5 + 9) * 1.4), 7) * Math.min(1, (1.05 - y) * 1.1); };
  // the shape of the surface: cupped in the middle, rippled at the rim, with one side curling up
  const height = (x: number, y: number) => 0.62 * x * x + 0.24 * (y + 0.1) ** 2 - 0.0035 * vein(x, y) + 0.035 * Math.sin(x * 6 + y * 3) * Math.max(0, -y) + 0.3 * Math.max(0, x - 0.34) ** 2 * 3 - 0.035 * Math.exp(-((x / 0.13) ** 2)) * (y + 1) * 0.5;
  for (let py = 0; py < size; py++) for (let px = 0; px < size; px++) {
    const x = (px / size) * 2 - 1, y = (py / size) * 2 - 1, e = 0.012, nx = -(height(x + e, y) - height(x - e, y)) / (2 * e), ny = -(height(x, y + e) - height(x, y - e)) / (2 * e), n = Math.hypot(nx, ny, 1);
    const lit = Math.max(0, (nx * -0.42 + ny * -0.5 + 0.76) / n), shine = Math.pow(Math.max(0, (nx * -0.22 + ny * -0.3 + 0.93) / n), 34) * 0.16;
    const d = Math.min(1, Math.max(0, (y + 0.95) / 1.95)), deep = Math.pow(d, 1.9), fleck = smooth(Math.atan2(x, 1.12 - y) * 60) * 0.05, v = vein(x, y);
    const light = 0.7 + 0.38 * lit - fleck * 0.6, i = (py * size + px) * 4;
    // pale at the tip, flushing to deep pink at the base; shadows go warm because light passes through
    const col = [255 - 26 * deep - 4 * v, 226 - 128 * deep - 20 * v, 238 - 84 * deep - 12 * v], glow = [30, 4, 14];
    for (let k = 0; k < 3; k++) img.data[i + k] = Math.min(255, col[k] * light + glow[k] * (1 - lit) + 255 * shine);
    img.data[i + 3] = 255;
  }
  c.putImageData(img, 0, 0);
  // cut out the shape, then soften the thin rim
  c.globalCompositeOperation = 'destination-in'; c.translate(size / 2, size / 2); c.scale(size / 2, size / 2); c.fill(new Path2D(PETAL_EDGE));
  c.globalCompositeOperation = 'source-atop'; c.lineWidth = 0.035; c.strokeStyle = 'rgba(255,248,252,.45)'; c.stroke(new Path2D(PETAL_EDGE));
  return out;
}
/** A cloud of blossom: dark puffs behind, bright ones on top. */
function blossom(c: C, x: number, y: number, w: number, h: number, seed: number): void {
  const r = rng(seed);
  for (const [col, k, dy] of [['#8a3f86', 1, 14], ['#c95d9f', 0.95, 6], ['#f28fbe', 0.84, -4], ['#ffc4dc', 0.66, -14], ['#fff0f5', 0.42, -24]] as const)
    for (let i = 0; i < 15; i++) { const a = r() * TAU, d = Math.sqrt(r()) * k; circle(c, x + Math.cos(a) * w * d * 0.8, y + dy + Math.sin(a) * h * d * 0.72, (0.18 + r() * 0.16) * Math.min(w, h) * (1.25 - k * 0.25), col); }
  for (let i = 0; i < 34; i++) petal(c, x + (r() - 0.5) * w * 1.7, y + (r() - 0.5) * h * 1.4, 3 + r() * 4, r() * TAU, r() > 0.5 ? '#ffffff' : '#ff9cc8');
}
function tree(c: C, h: number, seed: number): void {
  c.lineCap = 'round';
  for (const [col, o, k] of [['#2c1638', 0, 1], ['#7a4a63', -6, 0.3]] as const) { c.strokeStyle = col; for (const [ex, ey, w] of [[18, -h * 0.72, 34], [-96, -h * 0.66, 17], [104, -h * 0.7, 16], [40, -h * 0.88, 12]]) { c.lineWidth = w * k; c.beginPath(); c.moveTo(o, 6); c.bezierCurveTo(-34 + o, -h * 0.25, 24 + o, -h * 0.4, ex + o, ey); c.stroke(); } }
  blossom(c, -104, -h * 0.7, 92, 62, seed); blossom(c, 108, -h * 0.72, 94, 64, seed + 1); blossom(c, 4, -h * 0.86, 122, 78, seed + 2);
}
function torii(c: C, w: number, h: number): void {
  const red = lin(c, -w / 2, 0, w / 2, 0, '#ff7a58', '#d92f2c', '#7c1428');
  for (const d of [-1, 1]) { poly(c, [d * w * 0.34 - 10, 0, d * w * 0.3 - 8, -h * 0.86, d * w * 0.3 + 8, -h * 0.86, d * w * 0.34 + 10, 0], red); rr(c, d * w * 0.34 - 14, -16, 28, 18, 4, '#2a1838'); }
  rr(c, -w * 0.41, -h * 0.7, w * 0.82, 14, 3, red); rr(c, -9, -h * 0.84, 18, h * 0.16, 2, '#ffd36a');
  for (const [y, t, col] of [[-h * 0.84, 16, red], [-h * 0.93, 15, lin(c, 0, -h, 0, -h * 0.85, '#5a5a9a', '#1f1c4a')]] as const) { c.fillStyle = col; c.beginPath(); c.moveTo(-w * 0.5, y - 12); c.quadraticCurveTo(0, y + 10, w * 0.5, y - 12); c.lineTo(w * 0.47, y + t - 4); c.quadraticCurveTo(0, y + t + 10, -w * 0.47, y + t - 4); c.fill(); }
}
function pagoda(c: C, w: number, floors: number): void {
  let y = 0;
  for (let i = 0; i < floors; i++) {
    const k = 1 - i * 0.14, W = w * k, H = 58 * k;
    rr(c, -W * 0.34, y - H, W * 0.68, H + 4, 2, lin(c, -W * 0.34, 0, W * 0.34, 0, '#f06a55', '#b32a38', '#5c1434'));
    for (const d of [-1, 0, 1]) rr(c, d * W * 0.2 - W * 0.055, y - H * 0.78, W * 0.11, H * 0.52, 2, '#ffe39a');
    y -= H; c.fillStyle = lin(c, 0, y - 32 * k, 0, y + 10, '#6d78c4', '#343a80', '#1a1b4c'); c.beginPath(); c.moveTo(-W * 0.62, y - 6); c.quadraticCurveTo(-W * 0.36, y - 4, -W * 0.27, y - 32 * k); c.lineTo(W * 0.27, y - 32 * k); c.quadraticCurveTo(W * 0.36, y - 4, W * 0.62, y - 6); c.quadraticCurveTo(0, y + 16, -W * 0.62, y - 6); c.fill(); y -= 28 * k;
  }
  rr(c, -3, y - 46, 6, 50, 3, '#ffd36a'); for (let i = 0; i < 3; i++) rr(c, -9 + i * 2, y - 14 - i * 11, 18 - i * 4, 4, 2, '#ffd36a');
}
/** Everything painted for Sakura Valley, and Shogun Ramen. */
export function sakuraArt(s: Phaser.Scene): void {
  tex(s, 's-sky', 1280, 720, 1, (c) => {
    c.fillStyle = lin(c, 0, 0, 0, 720, '#1e1e5c', '#4a3f9a', '#a868bd', '#f694b8', '#ffc9b8', '#fff0d2'); c.fillRect(0, 0, 1280, 720);
    const r = rng(88);
    for (let i = 0; i < 90; i++) circle(c, r() * 1280, r() * r() * 250, 0.5 + r() * 1.3, `rgba(255,240,255,${0.2 + r() * 0.6})`);
    circle(c, 860, 215, 330, rad(c, 860, 215, 330, 'rgba(255,235,200,.75)', 'rgba(255,170,170,.25)', 'rgba(255,170,170,0)')); circle(c, 860, 215, 96, lin(c, 0, 119, 0, 311, '#ff5a5a', '#ff7d62', '#ffb27a'));
    for (let i = 0; i < 10; i++) oval(c, r() * 1280, 190 + r() * 200, 130 + r() * 170, 6 + r() * 9, 0, 'rgba(255,240,245,.22)');
    // Mount Fuji, with snow running down its gullies
    const side = (d: number) => { c.bezierCurveTo(640 + d * 150, 330, 640 + d * 270, 480, 640 + d * 610, 612); };
    c.beginPath(); c.moveTo(640 - 72, 214); side(-1); c.lineTo(1250, 612); c.bezierCurveTo(910, 480, 790, 330, 712, 214); c.quadraticCurveTo(690, 224, 668, 215); c.quadraticCurveTo(640, 228, 612, 216); c.quadraticCurveTo(590, 224, 568, 214); c.closePath(); c.fillStyle = lin(c, 300, 0, 980, 0, '#8f82d8', '#5a57ae', '#343478'); c.fill();
    c.save(); c.clip(); c.beginPath(); c.moveTo(540, 190); c.lineTo(740, 190); c.lineTo(850, 372);
    for (const [x, y] of [[822, 352], [800, 410], [774, 346], [748, 430], [716, 350], [690, 412], [660, 346], [628, 440], [600, 350], [566, 408], [540, 344], [505, 418], [478, 350], [440, 392]]) c.lineTo(x, y);
    c.closePath(); c.fillStyle = lin(c, 480, 0, 820, 0, '#ffffff', '#f3ecff', '#a7a6e2'); c.fill(); c.restore();
    for (let i = 0; i < 9; i++) oval(c, 120 + i * 135 + r() * 50, 560 + r() * 56, 170 + r() * 80, 15 + r() * 15, 0, 'rgba(255,235,240,.45)');
    c.fillStyle = lin(c, 0, 500, 0, 720, 'rgba(255,220,220,0)', 'rgba(255,214,220,.95)'); c.fillRect(0, 500, 1280, 220);
  });
  tex(s, 's-far', LW, 720, 1, (c) => {
    for (const [col, y, a, k, n] of [['rgba(150,120,205,.75)', 520, 34, 3, 5], ['rgba(190,112,180,.85)', 565, 26, 5, 8]] as const) { c.fillStyle = col; c.beginPath(); c.moveTo(0, 720); for (let x = 0; x <= LW; x += 8) c.lineTo(x, y + Math.sin((x / LW) * TAU * k) * a + Math.sin((x / LW) * TAU * n + 2) * a * 0.5); c.lineTo(LW, 720); c.fill(); }
    const r = rng(9); for (let i = 0; i < 60; i++) { const x = r() * LW, q = 16 + r() * 22; wrap(c, x, q, () => circle(c, 0, 585 + r() * 40, q, ['#d06fae', '#ee9ac6', '#ffc6de'][i % 3])); }
    c.fillStyle = lin(c, 0, 560, 0, 720, 'rgba(255,214,228,0)', 'rgba(255,214,228,.85)'); c.fillRect(0, 560, LW, 160);
  });
  tex(s, 's-mid', LW, 720, 1, (c) => {
    c.fillStyle = lin(c, 0, 560, 0, 720, '#a04f94', '#5e3178', '#372058'); c.beginPath(); c.moveTo(0, 720); for (let x = 0; x <= LW; x += 8) c.lineTo(x, 602 + Math.sin((x / LW) * TAU * 4) * 17 + Math.sin((x / LW) * TAU * 7) * 8); c.lineTo(LW, 720); c.fill();
    for (const [x, w, f] of [[380, 190, 4], [1180, 230, 5], [1780, 170, 3]]) wrap(c, x, 170, () => { c.save(); c.translate(0, 612); pagoda(c, w, f); c.restore(); });
    for (const x of [760, 1500]) wrap(c, x, 90, () => { c.save(); c.translate(0, 612); torii(c, 150, 140); c.restore(); });
    const r = rng(23); for (let i = 0; i < 13; i++) { const x = (i / 13) * LW + r() * 70, w = 62 + r() * 34; wrap(c, x, 130, () => { rr(c, -5, 560, 10, 60, 4, '#3a1c48'); blossom(c, 0, 556, w, w * 0.6, i * 9 + 3); }); }
  });
  tex(s, 's-near', LW, 720, 1, (c) => {
    const r = rng(61);
    // a bamboo grove
    for (let i = 0; i < 26; i++) { const x = (i / 26) * LW + r() * 40, w = 8 + r() * 9, lean = (r() - 0.5) * 50, h = 260 + r() * 210; if (i % 9 > 4) continue; wrap(c, x, 90, () => { c.lineCap = 'butt'; for (let k = 0; k < 9; k++) { const y0 = 720 - (h * k) / 9, y1 = 720 - (h * (k + 1)) / 9 + 3, x0 = (lean * k) / 9, x1 = (lean * (k + 1)) / 9; poly(c, [x0 - w / 2, y0, x1 - w / 2, y1, x1 + w / 2, y1, x0 + w / 2, y0], lin(c, x0 - w / 2, 0, x0 + w / 2, 0, '#8fd6a4', '#3d8f7c', '#1c4a5c')); } for (let k = 0; k < 7; k++) { const y = 720 - h * (0.55 + k * 0.07), d = k % 2 ? 1 : -1; oval(c, lean * 0.8 + d * 26, y, 27, 5, d * 0.5, k % 3 ? '#57b08c' : '#a5e0a8'); } }); }
    for (let i = 0; i < 26; i++) { const x = (i / 26) * LW + r() * 60, q = 34 + r() * 38; wrap(c, x, q + 20, () => { circle(c, 0, 726, q, lin(c, 0, 726 - q, 0, 726, i % 3 ? '#57a088' : '#f39cc6', i % 3 ? '#234f63' : '#8a4488')); }); }
  });
  // the river: blue water, white ripples and floating petals
  tex(s, 's-syrup', LW, 270, 1, (c) => {
    const at = (x: number, o = 0) => 14 + o + Math.sin((x / LW) * TAU * 9) * 5 + Math.sin((x / LW) * TAU * 16) * 3;
    c.fillStyle = lin(c, 0, 0, 0, 270, '#c9f6ff', '#5fb7e8', '#3a5fb8', '#2a2f80'); c.beginPath(); c.moveTo(0, 270); for (let x = 0; x <= LW; x += 6) c.lineTo(x, at(x)); c.lineTo(LW, 270); c.fill();
    c.strokeStyle = '#ffffff'; c.lineWidth = 4; c.beginPath(); for (let x = 0; x <= LW; x += 6) c.lineTo(x, at(x, 1)); c.stroke();
    const r = rng(5); for (let i = 0; i < 90; i++) { const x = r() * LW; wrap(c, x, 30, () => { if (i % 2) petal(c, 0, 24 + r() * 80, 5 + r() * 5, r() * TAU, i % 4 > 2 ? '#ffd9e8' : '#ff9fca'); else rr(c, -20, 32 + r() * 80, 26 + r() * 20, 3, 1.5, 'rgba(255,255,255,.35)'); }); }
  });
  tex(s, 's-front', LW, 150, 1, (c) => {
    c.filter = 'blur(3px)'; const r = rng(71);
    for (let i = 0; i < 5; i++) { const x = (i / 5) * LW + r() * 200; wrap(c, x, 170, () => { for (let k = 0; k < 9; k++) { const a = -Math.PI / 2 + (k - 4) * 0.24, l = 60 + r() * 45; poly(c, [Math.cos(a) * l + (k - 4) * 9, 150 + Math.sin(a) * l, (k - 4) * 9 - 8, 156, (k - 4) * 9 + 8, 156], k % 2 ? '#1c3550' : '#2a4a62'); } }); }
  });
  tex(s, 's-cloud', LW, 420, 1, (c) => {
    const r = rng(15);
    for (const [col, y0, q0] of [['rgba(150,120,205,.5)', 150, 62], ['rgba(246,170,205,.6)', 215, 56], ['rgba(255,240,246,.85)', 285, 50]] as const) for (let i = 0; i < 46; i++) { const x = (i / 46) * LW + r() * 40, q = q0 * (0.6 + r() * 0.7), y = y0 + r() * 46; wrap(c, x, q, () => circle(c, 0, y, q, col)); }
    c.globalCompositeOperation = 'destination-in'; c.fillStyle = lin(c, 0, 40, 0, 420, 'rgba(0,0,0,.2)', '#000', '#000', 'rgba(0,0,0,0)'); c.fillRect(0, 0, LW, 420);
  });
  // things that stand on the ground
  tex(s, 'd-tree', 460, 440, 1, (c) => { c.translate(230, 434); tree(c, 380, 4); });
  tex(s, 'd-tree2', 460, 360, 1, (c) => { c.translate(230, 354); c.scale(-1, 1); tree(c, 300, 31); });
  tex(s, 'd-torii', 260, 240, 1, (c) => { c.translate(130, 238); torii(c, 240, 230); });
  tex(s, 'd-lantern', 60, 120, SS, (c) => { circle(c, 30, 44, 30, rad(c, 30, 44, 30, 'rgba(255,190,90,.8)', 'rgba(255,190,90,0)')); rr(c, 25, 62, 10, 50, 2, '#6a628f'); rr(c, 16, 108, 28, 12, 3, '#4a4470'); rr(c, 15, 32, 30, 26, 3, '#57507e'); rr(c, 20, 35, 20, 20, 2, '#ffe08a'); poly(c, [4, 34, 18, 18, 42, 18, 56, 34], lin(c, 0, 18, 0, 34, '#a49cd0', '#4a4470')); circle(c, 30, 15, 5, '#8a82b8'); });
  tex(s, 'd-stall', 250, 210, 1, (c) => {
    for (const x of [24, 218]) rr(c, x, 60, 9, 150, 2, '#5a2a3a'); rr(c, 14, 136, 222, 74, 5, lin(c, 0, 136, 0, 210, '#c8744a', '#6a3038')); rr(c, 8, 128, 234, 13, 4, '#ffcf96');
    c.fillStyle = lin(c, 0, 14, 0, 62, '#ff6a58', '#a81e34'); c.beginPath(); c.moveTo(2, 62); c.lineTo(34, 14); c.lineTo(216, 14); c.lineTo(248, 62); c.fill();
    for (let i = 0; i < 5; i++) { rr(c, 24 + i * 41, 62, 38, 36, 3, i % 2 ? '#fff4e6' : '#d9303a'); swirl(c, 43 + i * 41, 80, 11, '#ffffff', i % 2 ? '#ff7ab0' : '#ffb0c8', 3); }
    for (const x of [62, 124, 186]) { poly(c, [x - 20, 112, x + 20, 112, x + 11, 129, x - 11, 129], '#2c2150'); oval(c, x, 112, 20, 5, 0, '#ffd27a'); circle(c, x + 6, 110, 5, '#fff'); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 4, 105); c.quadraticCurveTo(x - 11, 98, x - 3, 91); c.stroke(); }
  });
  tex(s, 'seal', 120, 700, 1, (c) => {
    c.fillStyle = lin(c, 0, 0, 120, 0, 'rgba(255,150,205,0)', 'rgba(255,175,220,.8)', 'rgba(255,255,255,.95)', 'rgba(255,175,220,.8)', 'rgba(255,150,205,0)'); c.fillRect(0, 0, 120, 700);
    for (let y = 60; y < 700; y += 120) for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; realPetal(c, 60 + Math.sin(a) * 21, y - Math.cos(a) * 21, 20, a); }
  });
  tex(s, 'petal', 100, 100, SS, (c) => {
    const p = litPetal(280), put = () => { c.save(); c.translate(50, 50); c.rotate(0.3); c.drawImage(p, -35, -35, 70, 70); c.restore(); };
    // a halo that hugs the petal's own shape, so it stands out against the sunset
    c.shadowColor = 'rgba(255,240,250,.95)'; c.shadowBlur = 26; put(); put(); c.shadowColor = 'rgba(110,20,80,.6)'; c.shadowBlur = 7; c.shadowOffsetY = 4; put(); c.shadowColor = 'transparent'; put();
  });
  tex(s, 'petalbit0', 26, 26, SS, (c) => realPetal(c, 13, 13, 12, 0));
  tex(s, 'petalbit1', 26, 26, SS, (c) => { c.translate(13, 13); c.scale(0.72, 1); realPetal(c, 0, 0, 12, 0.2, -1); });
  // one seen nearly edge-on, folded like a little boat
  tex(s, 'petalbit2', 26, 26, SS, (c) => { c.fillStyle = lin(c, 6, 0, 20, 0, '#fff4f8', '#f7b2cd', '#d9739f'); c.beginPath(); c.moveTo(13, 1); c.bezierCurveTo(4, 8, 6, 19, 13, 25); c.bezierCurveTo(17, 18, 17, 8, 13, 1); c.fill(); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 1; c.beginPath(); c.moveTo(13, 2); c.quadraticCurveTo(10, 13, 13, 24); c.stroke(); });
  tex(s, 'shuriken', 34, 34, SS, (c) => { c.translate(17, 17); for (let i = 0; i < 4; i++) { c.rotate(TAU / 4); poly(c, [0, -16, 6, -4, -4, -5], lin(c, -5, -16, 5, 0, '#ffffff', '#6a78b0')); } circle(c, 0, 0, 7, '#8a96c8'); circle(c, 0, 0, 3, '#2a2454'); });
  tex(s, 'ninja', 76, 84, SS, (c) => {
    // knotted headband tails, legs, body, mask and eyes
    c.strokeStyle = '#ffd23f'; c.lineWidth = 6; c.beginPath(); c.moveTo(20, 24); c.quadraticCurveTo(6, 18, 3, 32); c.moveTo(20, 26); c.quadraticCurveTo(8, 30, 8, 43); c.stroke();
    for (const x of [24, 41]) { rr(c, x, 62, 13, 18, 5, '#6a1030'); rr(c, x - 1, 75, 17, 8, 4, '#240820'); }
    rr(c, 18, 40, 41, 29, 12, lin(c, 18, 40, 58, 69, '#ff5a52', '#c41c3c', '#6a1030')); c.strokeStyle = '#5a0c2a'; c.lineWidth = 4; c.beginPath(); c.moveTo(24, 43); c.lineTo(50, 64); c.stroke(); rr(c, 18, 58, 41, 7, 2, '#ffd23f');
    circle(c, 39, 26, 23, rad(c, 31, 16, 34, '#ff6a5e', '#c41c3c', '#64102e')); rr(c, 24, 20, 38, 15, 7, '#ffdcb8'); rr(c, 17, 11, 45, 8, 3, '#ffd23f');
    for (const x of [38, 52]) { oval(c, x, 27, 4, 5, 0, '#fff'); circle(c, x + 1.3, 27.5, 2.6, '#1a0830'); } c.strokeStyle = '#3a0820'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(32, 20); c.lineTo(42, 24); c.moveTo(58, 20); c.lineTo(49, 24); c.stroke();
    circle(c, 60, 54, 7, '#ffdcb8');
  });
  tex(s, 'samurai', 130, 130, SS, (c) => {
    c.shadowColor = '#7fe6ff'; c.shadowBlur = 16;
    // a ghostly robe that trails away to nothing
    c.fillStyle = lin(c, 0, 40, 0, 126, '#e6fbff', '#8fd4ff', 'rgba(110,130,255,.05)'); c.beginPath(); c.moveTo(34, 58); c.quadraticCurveTo(60, 38, 88, 58); c.quadraticCurveTo(94, 92, 76, 104); c.quadraticCurveTo(58, 112, 40, 126); c.quadraticCurveTo(44, 110, 24, 116); c.quadraticCurveTo(38, 96, 34, 58); c.fill(); c.shadowBlur = 0;
    for (let i = 0; i < 3; i++) for (const x of [28, 74]) rr(c, x, 56 + i * 9, 22, 8, 2, lin(c, 0, 56 + i * 9, 0, 64 + i * 9, '#7a86e8', '#363a94')); rr(c, 44, 60, 34, 24, 5, lin(c, 0, 60, 0, 84, '#5a62cc', '#2a2c7c')); for (let y = 66; y < 84; y += 7) rr(c, 46, y, 30, 2.5, 1, '#ffd76a');
    // face and helmet
    circle(c, 62, 42, 17, '#d8f7ff'); rr(c, 47, 47, 32, 12, 5, '#2c2a70'); poly(c, [54, 51, 58, 57, 62, 51, 66, 57, 70, 51], '#fff');
    for (const [x, d] of [[56, 1], [70, -1]]) poly(c, [x - 5 * d, 36, x + 5 * d, 41, x - 3 * d, 44], '#ff3f5e');
    c.fillStyle = lin(c, 0, 12, 0, 40, '#8a94f2', '#2c2e84'); c.beginPath(); c.moveTo(38, 36); c.bezierCurveTo(38, 6, 86, 6, 86, 36); c.quadraticCurveTo(62, 26, 38, 36); c.fill(); for (const d of [-1, 1]) poly(c, [62 + d * 22, 32, 62 + d * 39, 47, 62 + d * 34, 53, 62 + d * 20, 41], '#363a94');
    c.strokeStyle = '#ffe07a'; c.lineWidth = 5; c.beginPath(); c.moveTo(42, 4); c.quadraticCurveTo(62, 34, 82, 4); c.stroke(); circle(c, 62, 21, 5, '#ff5a6e');
    // katana
    c.save(); c.translate(90, 74); c.rotate(-0.5); rr(c, -9, -3, 17, 7, 3, '#e0405e'); rr(c, 7, -8, 5, 17, 2, '#ffd76a'); poly(c, [12, -4, 47, -8, 52, -3, 12, 4], lin(c, 0, -8, 0, 4, '#ffffff', '#8fdcff')); c.restore(); circle(c, 90, 74, 7, '#d8f7ff');
  });
  // Shogun Ramen
  tex(s, 'r-body', 260, 290, SS, (c) => {
    // the helmet's neck guard sits behind
    for (const d of [-1, 1]) poly(c, [130 + d * 62, 66, 130 + d * 122, 104, 130 + d * 112, 128, 130 + d * 60, 108], lin(c, 0, 66, 0, 128, '#ff6a4e', '#8a1430'));
    // noodles and toppings piled up under the helmet
    const r = rng(12); for (const [col, w] of [['#b8742e', 11], ['#ffdf8c', 8], ['#fff3c4', 3]] as const) { const q = rng(12); c.strokeStyle = col; c.lineWidth = w; for (let i = 0; i < 17; i++) { const x = 38 + i * 11.5, d = 26 + q() * 46; c.beginPath(); c.moveTo(130 + (x - 130) * 0.6, 92); c.bezierCurveTo(x - 10, 84, x + 12, 112, x + (q() - 0.5) * 16, 118 + d); c.stroke(); } } void r;
    // the bowl
    c.fillStyle = lin(c, 14, 0, 246, 0, '#ff6a5a', '#c91f38', '#5e0c2c'); c.beginPath(); c.moveTo(12, 128); c.bezierCurveTo(14, 226, 66, 270, 92, 272); c.lineTo(168, 272); c.bezierCurveTo(194, 270, 246, 226, 248, 128); c.closePath(); c.fill(); rr(c, 78, 266, 104, 20, 6, lin(c, 78, 0, 182, 0, '#e04a4a', '#5e0c2c'));
    c.save(); c.beginPath(); c.moveTo(12, 128); c.bezierCurveTo(14, 226, 66, 270, 92, 272); c.lineTo(168, 272); c.bezierCurveTo(194, 270, 246, 226, 248, 128); c.clip(); c.strokeStyle = '#ffd76a'; c.lineWidth = 4; for (let x = 6; x < 260; x += 30) { c.beginPath(); c.moveTo(x, 164); c.lineTo(x, 148); c.lineTo(x + 20, 148); c.lineTo(x + 20, 160); c.lineTo(x + 9, 160); c.lineTo(x + 9, 155); c.stroke(); } oval(c, 48, 196, 9, 34, 0.35, 'rgba(255,255,255,.4)'); c.restore();
    c.strokeStyle = lin(c, 12, 0, 248, 0, '#fff2b8', '#f0a63a', '#9a4a24'); c.lineWidth = 11; c.beginPath(); c.moveTo(12, 128); c.quadraticCurveTo(130, 148, 248, 128); c.stroke();
    // noodles slopping over the rim
    for (const [x, l] of [[44, 30], [58, 44], [208, 40], [222, 26]]) for (const [col, w] of [['#b8742e', 11], ['#ffe39a', 7]] as const) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x, 120); c.quadraticCurveTo(x + 5, 130 + l / 2, x - 2, 134 + l); c.stroke(); }
    // toppings: egg, fish cake, seaweed
    poly(c, [178, 60, 214, 52, 222, 118, 186, 124], lin(c, 178, 52, 222, 124, '#3d7a62', '#0f2a30')); oval(c, 66, 106, 27, 21, -0.3, '#fffaf0'); circle(c, 67, 107, 12, rad(c, 63, 103, 13, '#ffd45a', '#ff8a1e')); swirl(c, 196, 114, 20, '#ffffff', '#ff7ab4', 3);
    // face
    for (const d of [-1, 1]) { oval(c, 130 + d * 40, 184, 23, 19, d * 0.25, '#fff6d8'); circle(c, 130 + d * 36, 187, 10, rad(c, 130 + d * 36, 187, 10, '#ffd23f', '#e8361e')); circle(c, 130 + d * 36, 187, 4.5, '#1a0410'); c.strokeStyle = '#2a0618'; c.lineWidth = 11; c.beginPath(); c.moveTo(130 + d * 70, 154); c.lineTo(130 + d * 16, 176); c.stroke(); }
    c.fillStyle = '#2a0618'; c.beginPath(); c.moveTo(80, 216); c.quadraticCurveTo(130, 204, 180, 216); c.quadraticCurveTo(172, 258, 130, 258); c.quadraticCurveTo(88, 258, 80, 216); c.fill(); for (let i = 0; i < 6; i++) poly(c, [87 + i * 15, 213, 100 + i * 15, 212, 94 + i * 15, 227], '#fff'); oval(c, 130, 249, 25, 9, 0, '#ff9a3d');
    // samurai helmet, with a golden crescent
    c.fillStyle = lin(c, 60, 0, 200, 0, '#6a70c8', '#2f3180', '#15143e'); c.beginPath(); c.moveTo(54, 86); c.bezierCurveTo(56, 16, 204, 16, 206, 86); c.quadraticCurveTo(130, 60, 54, 86); c.fill(); c.strokeStyle = '#ffd76a'; c.lineWidth = 6; c.beginPath(); c.moveTo(52, 87); c.quadraticCurveTo(130, 60, 208, 87); c.stroke(); c.lineWidth = 2; for (const d of [-44, -22, 22, 44]) { c.beginPath(); c.moveTo(130 + d * 0.4, 36); c.lineTo(130 + d * 1.2, 72); c.stroke(); }
    c.fillStyle = lin(c, 0, 0, 0, 62, '#fff6b8', '#ffc23a', '#c06a1e'); c.beginPath(); c.moveTo(72, 0); c.quadraticCurveTo(130, 92, 188, 0); c.quadraticCurveTo(130, 56, 72, 0); c.fill(); circle(c, 130, 52, 11, rad(c, 127, 49, 12, '#ff9a9a', '#d01c3c'));
  });
  tex(s, 'chop', 250, 22, SS, (c) => { poly(c, [6, 3, 200, 5, 248, 11, 200, 17, 6, 19], lin(c, 0, 3, 0, 19, '#ffdf9e', '#d88a42', '#7a3a24')); rr(c, 4, 2, 58, 18, 4, lin(c, 0, 2, 0, 20, '#ff6a5a', '#8a1430')); for (const x of [18, 32, 46]) rr(c, x, 2, 4, 18, 1, '#ffd76a'); poly(c, [198, 5, 249, 11, 198, 17], lin(c, 0, 5, 0, 17, '#ffffff', '#c8d4f4')); });
  tex(s, 'naruto', 56, 56, SS, (c) => { c.translate(28, 28); for (let i = 0; i < 12; i++) circle(c, Math.cos((i / 12) * TAU) * 21, Math.sin((i / 12) * TAU) * 21, 6.5, '#f0dfe8'); circle(c, 0, 0, 23, '#fffaf6'); c.strokeStyle = '#ff5fa6'; c.lineWidth = 6; c.beginPath(); for (let a = 0; a < 11; a += 0.2) c.lineTo(Math.cos(a) * a * 1.5, Math.sin(a) * a * 1.5); c.stroke(); });
  tex(s, 'broth', 110, 84, SS, (c) => { c.fillStyle = lin(c, 0, 0, 0, 84, '#fff3b8', '#ffb03a', '#c8521e'); c.beginPath(); c.moveTo(0, 84); c.quadraticCurveTo(26, 74, 40, 38); c.quadraticCurveTo(56, -4, 96, 10); c.quadraticCurveTo(76, 18, 80, 38); c.quadraticCurveTo(86, 66, 110, 84); c.fill(); c.strokeStyle = '#fffbe0'; c.lineWidth = 5; c.beginPath(); c.moveTo(28, 62); c.quadraticCurveTo(48, 6, 92, 11); c.stroke(); for (const [x, y, q] of [[50, 58, 6], [66, 70, 5], [62, 40, 4]]) circle(c, x, y, q, 'rgba(255,250,200,.7)'); });
  tex(s, 'lane', 1280, 40, 1, (c) => { c.fillStyle = lin(c, 0, 0, 0, 40, 'rgba(255,60,80,0)', 'rgba(255,80,90,.85)', 'rgba(255,60,80,0)'); c.fillRect(0, 0, 1280, 40); });
}
