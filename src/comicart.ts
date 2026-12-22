import type Phaser from 'phaser';
import { SS, circle, gloss, lin, oval, poly, rad, rng, swirl, tex, type C } from './art';

const TAU = Math.PI * 2;
/** The outline of a chunky five-pointed star, as x, y pairs. */
const starPts = (r: number, inner = 0.52): [number, number][] => Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i / 10) * TAU, q = i % 2 ? r * inner : r; return [Math.cos(a) * q, Math.sin(a) * q]; });
const gold = (c: C, r: number) => lin(c, -r, -r, r, r, '#fffbe0', '#ffe36a', '#ffac2e', '#d8641e');
/** One wedge of the star, with a bevelled edge. */
function wedge(c: C, i: number, r: number, push: number): void {
  const p = starPts(r), a = -Math.PI / 2 + (i / 5) * TAU, l = p[(i * 2 + 9) % 10], t = p[i * 2], q = p[(i * 2 + 1) % 10];
  c.save(); c.translate(Math.cos(a) * push, Math.sin(a) * push);
  const path = () => { c.beginPath(); c.moveTo(0, 0); c.lineTo(l[0], l[1]); c.lineTo(t[0], t[1]); c.lineTo(q[0], q[1]); c.closePath(); };
  path(); c.fillStyle = gold(c, r); c.fill(); c.beginPath(); c.moveTo(0, 0); c.lineTo(t[0], t[1]); c.lineTo(q[0], q[1]); c.fillStyle = 'rgba(190,70,20,.28)'; c.fill();
  path(); c.strokeStyle = 'rgba(255,255,240,.9)'; c.lineWidth = r * 0.025; c.stroke(); c.restore();
}
/** Pictures for the story panels. */
export function comicArt(s: Phaser.Scene): void {
  tex(s, 'st-space', 1160, 440, 1, (c) => {
    c.fillStyle = lin(c, 0, 0, 1160, 440, '#0d0828', '#2b1160', '#52207e', '#1a0e44'); c.fillRect(0, 0, 1160, 440); const r = rng(8);
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 12; i++) { const x = r() * 1160, y = r() * 440, q = 90 + r() * 190; circle(c, x, y, q, rad(c, x, y, q, ['rgba(255,90,190,.18)', 'rgba(90,120,255,.18)', 'rgba(255,170,90,.12)'][i % 3], 'rgba(0,0,0,0)')); }
    c.globalCompositeOperation = 'source-over'; for (let i = 0; i < 230; i++) circle(c, r() * 1160, r() * 440, 0.6 + r() * r() * 2.4, `rgba(255,245,255,${0.3 + r() * 0.7})`);
  });
  tex(s, 'st-star', 420, 420, 1, (c) => { c.translate(210, 214); circle(c, 0, 0, 205, rad(c, 0, 0, 205, 'rgba(255,255,220,1)', 'rgba(255,200,90,.55)', 'rgba(255,160,60,0)')); for (let i = 0; i < 5; i++) wedge(c, i, 150, 20); });
  tex(s, 'st-piece', 120, 130, SS, (c) => { circle(c, 60, 66, 58, rad(c, 60, 66, 58, 'rgba(255,240,150,.9)', 'rgba(255,190,70,0)')); c.translate(60, 112); wedge(c, 0, 92, 0); });
  // the tiny star, awake and asleep
  for (const asleep of [false, true]) tex(s, asleep ? 'st-shard-sleep' : 'st-shard', 120, 120, SS, (c) => {
    if (!asleep) circle(c, 60, 60, 59, rad(c, 60, 60, 59, 'rgba(255,255,230,1)', 'rgba(255,225,110,.5)', 'rgba(255,200,80,0)')); c.translate(60, 63); c.rotate(0.12);
    c.lineJoin = 'round'; c.beginPath(); starPts(34, 0.6).forEach(([x, y]) => c.lineTo(x, y)); c.closePath(); c.fillStyle = c.strokeStyle = asleep ? lin(c, -30, -30, 30, 30, '#b0a6cc', '#6d628f', '#3e3560') : gold(c, 34); c.lineWidth = 9; c.stroke(); c.fill();
    // a chip out of one point shows it broke off something bigger
    poly(c, [20, 22, 32, 20, 30, 36, 18, 38], asleep ? '#574c7c' : '#e8862a');
    for (const d of [-1, 1]) if (asleep) { c.strokeStyle = '#241a44'; c.lineWidth = 3; c.beginPath(); c.arc(d * 10, -1, 5, 0.2, Math.PI - 0.2); c.stroke(); } else { oval(c, d * 10, 0, 4.6, 6.4, 0, '#3a1440'); circle(c, d * 10 + 1.5, -2.4, 1.9, '#fff'); oval(c, d * 18, 8, 4.5, 2.6, 0, 'rgba(255,110,130,.65)'); }
    if (!asleep) { c.fillStyle = '#7a1e3a'; c.beginPath(); c.arc(0, 8, 4, 0, Math.PI); c.fill(); }
  });
  // three little worlds
  const world = (k: string, a: string, b: string, d: string, more: (c: C) => void) => tex(s, k, 130, 130, SS, (c) => { circle(c, 65, 65, 64, rad(c, 65, 65, 64, 'rgba(255,255,255,.5)', 'rgba(255,255,255,0)')); c.save(); c.beginPath(); c.arc(65, 65, 46, 0, TAU); c.clip(); circle(c, 65, 65, 47, rad(c, 48, 46, 66, a, b, d)); more(c); circle(c, 65, 65, 47, rad(c, 46, 44, 78, 'rgba(255,255,255,.25)', 'rgba(255,255,255,0)', 'rgba(20,0,50,.65)')); c.restore(); });
  world('st-world0', '#ffd0ea', '#ff6fb8', '#8a2a7a', (c) => { for (const [x, y, q] of [[48, 48, 16], [84, 74, 19], [52, 90, 12]]) swirl(c, x, y, q, '#fff0f8', '#7de8f4', 5); });
  world('st-world1', '#ffb06a', '#a83c3a', '#3a1230', (c) => { for (const [x, w] of [[46, 26], [82, 30]]) { poly(c, [x - w, 112, x - 6, 48, x + 6, 48, x + w, 112], '#4a1c34'); poly(c, [x - 6, 48, x + 6, 48, x + 11, 78, x + 3, 70, x - 2, 92, x - 7, 68], '#ffc23a'); } });
  world('st-world2', '#ffd8e8', '#a884d8', '#33307a', (c) => { poly(c, [12, 100, 56, 40, 74, 40, 118, 100, 118, 120, 12, 120], '#5a58b0'); poly(c, [56, 40, 74, 40, 88, 60, 78, 56, 70, 68, 62, 56, 52, 66, 43, 58], '#fff'); for (const [x, y, q] of [[30, 98, 15], [54, 106, 13], [96, 100, 17]]) circle(c, x, y, q, '#ff9cc8'); });
  // the villain behind it all: a hooded shadow whose face stays secret
  tex(s, 'st-shadow', 460, 440, 1, (c) => {
    circle(c, 230, 200, 215, rad(c, 230, 200, 215, 'rgba(170,70,255,.75)', 'rgba(110,30,200,.3)', 'rgba(80,20,160,0)'));
    const cloak = lin(c, 0, 40, 0, 440, '#1d0b3a', '#0c0420', '#05010f'); c.fillStyle = cloak; c.beginPath(); c.moveTo(230, 34); c.bezierCurveTo(300, 40, 322, 110, 316, 170); c.bezierCurveTo(380, 210, 412, 300, 424, 440); for (let i = 0; i <= 10; i++) c.lineTo(424 - i * 39, i % 2 ? 392 : 440); c.bezierCurveTo(48, 300, 80, 210, 144, 170); c.bezierCurveTo(138, 110, 160, 40, 230, 34); c.fill();
    c.strokeStyle = 'rgba(190,110,255,.8)'; c.lineWidth = 4; c.beginPath(); c.moveTo(40, 420); c.bezierCurveTo(48, 300, 80, 210, 144, 170); c.bezierCurveTo(138, 110, 160, 40, 230, 34); c.bezierCurveTo(300, 40, 322, 110, 316, 170); c.bezierCurveTo(380, 210, 412, 300, 420, 420); c.stroke();
    oval(c, 230, 138, 60, 72, 0, '#02000a'); for (const d of [-1, 1]) { circle(c, 230 + d * 27, 134, 32, rad(c, 230 + d * 27, 134, 32, 'rgba(255,60,200,.75)', 'rgba(255,60,200,0)')); poly(c, [230 + d * 9, 143, 230 + d * 44, 118, 230 + d * 37, 146, 230 + d * 20, 150], '#ffd9ff'); }
    // long fingers
    for (const d of [-1, 1]) { c.strokeStyle = '#12062a'; c.lineCap = 'round'; for (let i = 0; i < 4; i++) { const x = 230 + d * (104 + i * 17), y = 262 + i * 7; c.lineWidth = 11; c.beginPath(); c.moveTo(230 + d * 120, 238); c.quadraticCurveTo(x + d * 8, y - 8, x - d * 8, y + 46); c.stroke(); c.strokeStyle = '#a65cff'; c.lineWidth = 2; c.stroke(); c.strokeStyle = '#12062a'; } }
    void gloss;
  });
}
