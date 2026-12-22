import type Phaser from 'phaser';
import { LW, SS, circle, lin, oval, rad, rng, tex, wrap, type C } from './art';
import { bitter } from './film/cast';
import { HUES } from './dark';

/** The same picture with all its colour gone. half saves memory on big, far away things. */
export function greyTex(s: Phaser.Scene, key: string, scale = 1, dim = 'rgb(150,146,176)'): string {
  const k = key + '-g'; if (s.textures.exists(k)) return k; const i = s.textures.get(key).getSourceImage() as HTMLCanvasElement;
  const w = Math.ceil(i.width * scale), h = Math.ceil(i.height * scale), t = s.textures.createCanvas(k, w, h)!, c = t.getContext();
  c.drawImage(i, 0, 0, w, h); for (const [mode, f] of [['saturation', '#808080'], ['multiply', dim]] as const) { c.globalCompositeOperation = mode; c.fillStyle = f; c.fillRect(0, 0, w, h); } c.globalCompositeOperation = 'destination-in'; c.drawImage(i, 0, 0, w, h); c.globalCompositeOperation = 'source-over'; t.refresh(); return k;
}
export const GREY = 0.5;
/** Scenery made of broken bits of all four worlds. Painted only when somebody gets there. */
export function darkBackdrop(s: Phaser.Scene): void {
  if (s.textures.exists('k-sky')) return;
  const src = (k: string) => s.textures.get(k).getSourceImage() as HTMLCanvasElement;
  tex(s, 'k-sky', 1280, 720, 1, (c) => {
    c.fillStyle = lin(c, 0, 0, 0, 720, '#1c1250', '#4a2c9a', '#9a4ac0', '#ff8fb8', '#ffd8a0'); c.fillRect(0, 0, 1280, 720); const r = rng(9); for (let i = 0; i < 150; i++) circle(c, r() * 1280, r() * r() * 400, 0.5 + r() * 1.6, `rgba(255,255,255,${0.3 + r() * 0.6})`);
    // a rainbow, waiting for its colours
    c.lineCap = 'butt'; ['255,90,110', '255,160,70', '255,226,90', '110,232,140', '90,180,255', '180,130,255'].forEach((q, i) => { c.strokeStyle = `rgba(${q},.5)`; c.lineWidth = 19; c.beginPath(); c.arc(640, 690, 560 - i * 18, Math.PI, Math.PI * 2); c.stroke(); });
    // the empty place in the sky where the star used to be
    circle(c, 640, 170, 210, rad(c, 640, 170, 210, 'rgba(255,240,190,.6)', 'rgba(255,200,150,.16)', 'rgba(255,200,150,0)')); c.save(); c.translate(640, 170); c.setLineDash([14, 12]); c.strokeStyle = 'rgba(255,250,220,.85)'; c.lineWidth = 5; c.beginPath(); for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + (i / 10) * Math.PI * 2, q = i % 2 ? 40 : 88; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); c.stroke(); c.restore();
  });
  const bit = LW / 4, edge = 80, stitch = (key: string, from: [string, number][]) => tex(s, key, LW, 720, 1, (c) => from.forEach(([k, sx], i) => {
    const o = document.createElement('canvas'); o.width = bit + edge * 2; o.height = 720; const q = o.getContext('2d')!; for (const d of [0, LW]) q.drawImage(src(k), d - sx, 0); q.globalCompositeOperation = 'destination-in'; const g = q.createLinearGradient(0, 0, o.width, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop((edge * 1.6) / o.width, '#000'); g.addColorStop(1 - (edge * 1.6) / o.width, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = g; q.fillRect(0, 0, o.width, 720);
    wrap(c, i * bit + bit / 2, o.width, () => c.drawImage(o, -o.width / 2, 0)); }));
  stitch('k-far', [['far', 200], ['v-far', 500], ['s-far', 640], ['f-far', 560]]); stitch('k-mid', [['mid', 700], ['v-mid', 500], ['s-mid', 900], ['f-mid', 850]]); stitch('k-near', [['near', 300], ['v-near', 600], ['s-near', 900], ['f-near', 200]]);
  // ink, with every colour asleep inside it
  tex(s, 'k-syrup', LW, 270, 1, (c) => { const y = (x: number, o = 0) => 14 + o + Math.sin((x / LW) * Math.PI * 14) * 6 + Math.sin((x / LW) * Math.PI * 30) * 3; c.fillStyle = lin(c, 0, 0, 0, 270, '#b48cff', '#5a34c0', '#241068', '#0c0430'); c.beginPath(); c.moveTo(0, 270); for (let x = 0; x <= LW; x += 6) c.lineTo(x, y(x)); c.lineTo(LW, 270); c.fill(); HUES.forEach((h, i) => { c.strokeStyle = h.css; c.globalAlpha = 0.8 - i * 0.12; c.lineWidth = 5; c.beginPath(); for (let x = 0; x <= LW; x += 6) c.lineTo(x, y(x, 2 + i * 8)); c.stroke(); }); c.globalAlpha = 1; });
  for (const k of ['k-far', 'k-mid', 'k-near', 'k-syrup', 'front']) greyTex(s, k, GREY); greyTex(s, 'k-sky', GREY, 'rgb(96,92,128)');
}
/** Bitter, his tricks, the lost colours and the gate. */
export function darkArt(s: Phaser.Scene): void {
  const pose = (k: string, w: number, h: number, f: (c: C) => void) => tex(s, 'x-' + k, w, h, SS, (c) => { c.translate(w / 2, h - 122); f(c); }), rim = '190,160,255';
  pose('idle', 300, 270, (c) => bitter(c, 0, 0, 0.92, { t: 1.2, angry: 0.8, look: [0.6, 0], rim })); pose('wide', 340, 280, (c) => bitter(c, 0, 0, 0.92, { t: 2.2, angry: 1, spread: 1.32, look: [0, -0.4], rim })); pose('grab', 380, 270, (c) => bitter(c, 0, 0, 0.92, { t: 0.8, angry: 1, look: [0.9, 0], reach: [150, 10], rim }));
  pose('low', 340, 270, (c) => { c.translate(0, 58); c.scale(1.25, 0.6); bitter(c, 0, 0, 0.92, { t: 3, angry: 1, look: [0.9, 0], rim }); }); pose('dizzy', 300, 270, (c) => bitter(c, 0, 8, 0.88, { t: 1.7, angry: 0, sad: 1, look: [-0.2, 0.7], rim })); pose('sad', 300, 270, (c) => bitter(c, 0, 0, 0.92, { t: 1.2, angry: 0, sad: 1, look: [-0.8, 0.4], cry: 1, rim: '255,225,170' }));
  tex(s, 'wisp', 62, 62, SS, (c) => { circle(c, 31, 31, 30, rad(c, 31, 31, 30, 'rgba(150,110,255,.75)', 'rgba(110,70,220,.25)', 'rgba(90,50,200,0)')); c.fillStyle = '#0c0428'; c.beginPath(); c.moveTo(31, 6); c.bezierCurveTo(54, 14, 52, 44, 44, 50); c.quadraticCurveTo(38, 44, 32, 54); c.quadraticCurveTo(25, 44, 18, 50); c.bezierCurveTo(8, 40, 12, 14, 31, 6); c.fill(); c.strokeStyle = 'rgba(190,160,255,.9)'; c.lineWidth = 2; c.stroke(); for (const d of [-1, 1]) { oval(c, 31 + d * 8, 28, 5.4, 6.4, d * 0.4, '#f4f8ff'); } });
  tex(s, 'shadowspear', 330, 34, 1, (c) => { c.fillStyle = lin(c, 0, 0, 330, 0, 'rgba(20,6,60,0)', '#1c0a4a', '#0c0428'); c.beginPath(); c.moveTo(0, 17); c.lineTo(250, 5); c.lineTo(328, 17); c.lineTo(250, 29); c.closePath(); c.fill(); c.strokeStyle = 'rgba(200,170,255,.9)'; c.lineWidth = 2; c.stroke(); });
  tex(s, 'shadowspike', 74, 150, SS, (c) => { for (const [x, w, h] of [[18, 14, 90], [56, 14, 100], [37, 18, 146]]) { c.fillStyle = lin(c, 0, 150 - h, 0, 150, '#5a34c0', '#160838', '#080218'); c.beginPath(); c.moveTo(x - w, 150); c.quadraticCurveTo(x - w * 0.2, 150 - h * 0.6, x, 150 - h); c.quadraticCurveTo(x + w * 0.2, 150 - h * 0.6, x + w, 150); c.fill(); c.strokeStyle = 'rgba(200,170,255,.8)'; c.lineWidth = 2; c.stroke(); } });
  tex(s, 'shadowwave', 90, 62, SS, (c) => { c.fillStyle = lin(c, 0, 0, 0, 62, '#7a50e0', '#1c0a4a', '#0a0322'); c.beginPath(); c.moveTo(0, 62); c.quadraticCurveTo(24, 58, 36, 14); c.quadraticCurveTo(50, -8, 72, 14); c.quadraticCurveTo(56, 14, 62, 34); c.quadraticCurveTo(70, 56, 90, 62); c.fill(); c.strokeStyle = 'rgba(210,184,255,.9)'; c.lineWidth = 2; c.stroke(); });
  HUES.forEach((h, i) => tex(s, 'drop' + i, 64, 72, SS, (c) => { circle(c, 32, 40, 31, rad(c, 32, 40, 31, h.css + 'cc', h.css + '00')); c.fillStyle = rad(c, 24, 32, 40, '#ffffff', h.css, '#' + ((h.hex >> 1) & 0x7f7f7f).toString(16).padStart(6, '0')); c.beginPath(); c.moveTo(32, 6); c.bezierCurveTo(40, 24, 53, 32, 53, 45); c.arc(32, 45, 21, 0, Math.PI); c.bezierCurveTo(11, 32, 24, 24, 32, 6); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke(); oval(c, 24, 40, 4.5, 9, 0.35, 'rgba(255,255,255,.85)'); }));
  tex(s, 'darkgate', 170, 720, 1, (c) => { const r = rng(5); for (let i = 0; i < 7; i++) { const x = 20 + i * 22; c.strokeStyle = i % 2 ? '#1c0a4a' : '#0a0322'; c.lineWidth = 34; c.beginPath(); c.moveTo(x, 720); for (let y = 700; y > 10 + r() * 40; y -= 40) c.lineTo(x + Math.sin(y * 0.018 + i * 2) * 16, y); c.stroke(); c.strokeStyle = 'rgba(170,130,255,.4)'; c.lineWidth = 2.5; c.stroke(); } for (const [x, y, q] of [[60, 420, 1], [112, 500, 0.8], [84, 610, 0.7], [70, 280, 0.7]]) for (const d of [-1, 1]) oval(c, x + d * 11 * q, y, 7 * q, 10 * q, d * 0.35, '#f0f4ff'); });
}
