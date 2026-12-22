import type Phaser from 'phaser';
import { SS, circle, gloss, lin, oval, poly, rad, rng, rr, swirl, tex, type C } from './art';

const TAU = Math.PI * 2;
function eyes(c: C, iris: string, brow: string, angry = 0): void {
  for (const [x, w] of [[44, 4.6], [57, 4]]) { oval(c, x, 49, w, 6, 0, '#fff'); oval(c, x + 1, 49.4, w * 0.68, 4.8, 0, iris); circle(c, x + 1.4, 49.8, 2, '#170a30'); circle(c, x - 0.2, 46.6, 1.5, '#fff'); }
  c.strokeStyle = brow; c.lineWidth = 2.4; c.beginPath(); c.moveTo(39, 41 - angry); c.lineTo(48, 41 + angry); c.moveTo(62, 41.5 - angry); c.lineTo(54, 41.5 + angry); c.stroke();
}
function body(s: Phaser.Scene, id: string, a: string, b: string, trim: string, boot: string, glove: string, wide: number, robe: boolean): void {
  tex(s, id + '-torso', 40, 42, SS, (c) => {
    const w = 11 * wide, hem = robe ? w + 5 : w - 2;
    c.beginPath(); c.moveTo(20 - w, 6); c.quadraticCurveTo(20, 0, 20 + w, 6); c.lineTo(20 + hem, 37); c.quadraticCurveTo(20, 42, 20 - hem, 37); c.closePath(); c.fillStyle = lin(c, 20 - w, 0, 20 + w, 0, a, b); c.fill();
    c.strokeStyle = trim; c.lineWidth = 2; c.beginPath(); c.moveTo(20 - w + 2, 8); c.lineTo(20, 17); c.lineTo(20 + w - 2, 8); c.stroke();
    if (robe) { c.beginPath(); c.moveTo(20 - hem + 1, 36); c.quadraticCurveTo(20, 41, 20 + hem - 1, 36); c.stroke(); }
    rr(c, 20 - w, 25, w * 2, 5, 2, trim); gloss(c, 20, 27.5, 4, '#fff', trim, b);
  });
  tex(s, id + '-leg', 22, 36, SS, (c) => { rr(c, 4.5, 1, 12, 26, 5, lin(c, 5, 0, 16, 0, a, b)); rr(c, 3, 21, 18, 12, 5, boot); rr(c, 3, 30, 18, 3.5, 1.7, trim); });
  tex(s, id + '-arm', 16, 30, SS, (c) => { rr(c, 2.5, 1, 10.5, 21, 5, lin(c, 3, 0, 12, 0, a, b)); rr(c, 2, 15, 11.5, 4, 2, trim); circle(c, 7.5, 23, 5.4, glove); });
}
export function moreHeroes(s: Phaser.Scene): void {
  body(s, 'luna', '#a878f5', '#4a2499', '#ffd75e', '#ff7fc8', '#ffd9c9', 1, true);
  body(s, 'pip', '#6fd3ff', '#1e63b8', '#ffffff', '#ff5a6e', '#d8f7ff', 1, true);
  body(s, 'ziggy', '#ffd92e', '#d9870f', '#5fd62a', '#3f9a1c', '#8fdc2a', 0.94, false);
  body(s, 'coco', '#8a4a34', '#351612', '#ffcf6a', '#5a2a20', '#ffe3b0', 1.18, false);
  body(s, 'bruno', '#c97a35', '#6e3420', '#4fe0a0', '#3a2030', '#ffd08a', 1.4, false);

  tex(s, 'luna-head', 84, 84, SS, (c) => {
    // a cloud of candyfloss hair
    const r = rng(6), puff = (x: number, y: number, q: number, a: string, b: string) => circle(c, x, y, q, rad(c, x - q * 0.3, y - q * 0.4, q * 1.3, '#fff', a, b));
    c.shadowColor = '#ff8fe0'; c.shadowBlur = 9;
    for (const [x, y, q] of [[22, 62, 13], [16, 50, 12], [20, 38, 13], [32, 30, 13], [47, 28, 12], [60, 33, 9], [28, 70, 10]]) puff(x, y, q, r() > 0.45 ? '#ff9fdc' : '#a5d8ff', '#b05ad8');
    c.shadowBlur = 0;
    circle(c, 44, 51, 20, rad(c, 50, 42, 30, '#fff0e6', '#ffcdbb', '#d98aa8'));
    puff(34, 35, 9, '#ff9fdc', '#c95ac0'); puff(47, 34, 9, '#a5d8ff', '#7a6ad8'); puff(58, 38, 6, '#ff9fdc', '#c95ac0');
    eyes(c, '#9a4be8', '#7a3aa0');
    oval(c, 38, 58, 4, 2.4, 0, 'rgba(255,90,140,.45)'); oval(c, 61, 58, 3, 2.2, 0, 'rgba(255,90,140,.45)');
    c.strokeStyle = '#8a2a5a'; c.lineWidth = 2; c.beginPath(); c.arc(51, 58, 4.5, 0.25, 2.8); c.stroke();
    // wizard hat
    c.save(); c.translate(43, 31); c.rotate(-0.2);
    c.beginPath(); c.moveTo(-17, 0); c.quadraticCurveTo(-8, -18, -13, -28); c.quadraticCurveTo(8, -20, 17, 0); c.closePath(); c.fillStyle = lin(c, -17, 0, 17, 0, '#b98aff', '#6a35c8', '#3a1a80'); c.fill();
    oval(c, 0, 0, 25, 5.5, 0, lin(c, -25, 0, 25, 0, '#b98aff', '#4a2499')); rr(c, -16, -6, 32, 5, 2, '#ffd75e'); circle(c, -13, -28, 4, '#fff3b0');
    c.restore();
  });
  tex(s, 'luna-weapon', 96, 44, SS, (c) => {
    rr(c, 2, 19.5, 58, 5, 2.5, lin(c, 0, 19, 0, 25, '#fff', '#ff9fdc', '#b04aa8')); rr(c, 10, 18.5, 12, 7, 3, '#ffd75e');
    circle(c, 72, 22, 21, rad(c, 72, 22, 21, 'rgba(255,240,170,.9)', 'rgba(255,150,230,.3)', 'rgba(255,150,230,0)'));
    c.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU, q = i % 2 ? 7 : 16; c.lineTo(72 + Math.cos(a) * q, 22 + Math.sin(a) * q); } c.closePath(); c.fillStyle = lin(c, 58, 8, 86, 36, '#fffbd0', '#ffd23d', '#ff7fc8'); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.6; c.stroke();
  });

  tex(s, 'pip-head', 84, 84, SS, (c) => {
    // a rocket-lolly hood in three frozen stripes
    c.shadowColor = '#8ff0ff'; c.shadowBlur = 9;
    const hood = () => { c.beginPath(); c.moveTo(18, 70); c.quadraticCurveTo(12, 34, 32, 14); c.quadraticCurveTo(42, 3, 52, 14); c.quadraticCurveTo(68, 30, 67, 52); c.lineTo(62, 70); c.closePath(); };
    hood(); c.fillStyle = '#fff'; c.fill(); c.shadowBlur = 0;
    c.save(); hood(); c.clip(); c.fillStyle = '#ff5a6e'; c.fillRect(0, 0, 84, 26); c.fillStyle = '#fff3e0'; c.fillRect(0, 26, 84, 13); c.fillStyle = '#3fb4f0'; c.fillRect(0, 39, 84, 45);
    c.fillStyle = lin(c, 14, 0, 70, 0, 'rgba(255,255,255,.45)', 'rgba(255,255,255,0)', 'rgba(10,20,90,.4)'); c.fillRect(0, 0, 84, 84); c.restore();
    oval(c, 34, 24, 3, 9, 0.5, 'rgba(255,255,255,.8)');
    circle(c, 47, 52, 18.5, '#e8fbff'); circle(c, 47, 52, 16.5, rad(c, 52, 44, 26, '#ffffff', '#cfeeff', '#7fb0e8'));
    eyes(c, '#18a0d8', '#2a5aa0'); oval(c, 40, 59, 3.4, 2.2, 0, 'rgba(255,110,150,.5)'); oval(c, 60, 59, 2.6, 2, 0, 'rgba(255,110,150,.5)');
    c.fillStyle = '#7a2348'; c.beginPath(); c.arc(51, 59, 4, 0, Math.PI); c.fill();
  });
  tex(s, 'pip-weapon', 96, 44, SS, (c) => {
    rr(c, 2, 18.5, 54, 7, 3.5, lin(c, 0, 18, 0, 26, '#ffe6b8', '#c98a4a'));
    circle(c, 72, 22, 21, rad(c, 72, 22, 21, 'rgba(200,250,255,.9)', 'rgba(100,210,255,.3)', 'rgba(100,210,255,0)'));
    poly(c, [52, 22, 62, 8, 80, 6, 94, 22, 80, 38, 62, 36], lin(c, 54, 6, 90, 38, '#ffffff', '#8ff0ff', '#2f7fe0')); poly(c, [52, 22, 62, 8, 72, 22, 62, 36], 'rgba(255,255,255,.5)'); poly(c, [72, 22, 80, 6, 94, 22], 'rgba(255,255,255,.35)');
    c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(62, 8); c.lineTo(80, 6); c.lineTo(94, 22); c.stroke();
  });

  tex(s, 'bruno-head', 84, 84, SS, (c) => {
    // spiky toffee hair and a big brittle beard
    c.shadowColor = '#ffb84d'; c.shadowBlur = 8;
    for (const [x, y, t] of [[24, 34, -14], [33, 25, -8], [44, 21, 0], [55, 25, 7], [22, 48, -15]]) poly(c, [x - 9, y + 12, x + t, y - 13, x + 10, y + 10], lin(c, x - 9, y - 13, x + 10, y + 12, '#fff0a8', '#f09a2e', '#8a3a1a')); c.shadowBlur = 0;
    circle(c, 44, 50, 22, rad(c, 50, 42, 32, '#ffdca0', '#e8a35a', '#9a5a34'));
    poly(c, [23, 54, 34, 58, 45, 56, 56, 59, 66, 53, 64, 68, 57, 74, 51, 71, 44, 80, 37, 72, 29, 73], lin(c, 24, 54, 60, 80, '#ffd060', '#d9782a', '#7a3018'));
    c.fillStyle = '#5a1a18'; c.beginPath(); c.arc(50, 62, 5, 0, Math.PI); c.fill(); rr(c, 46, 62, 8, 2, 1, '#fff');
    c.strokeStyle = '#35c98a'; c.lineWidth = 6; c.beginPath(); c.moveTo(23, 40); c.quadraticCurveTo(44, 30, 65, 40); c.stroke(); gloss(c, 50, 35, 4.5, '#fff', '#4fe0a0', '#0f6a48');
    eyes(c, '#2aa86a', '#7a3018', 1.5);
  });
  tex(s, 'bruno-weapon', 96, 44, SS, (c) => {
    rr(c, 2, 18, 62, 8, 4, lin(c, 0, 18, 0, 26, '#fff', '#ffb0c8', '#c94a7a')); for (let x = 8; x < 50; x += 12) poly(c, [x, 26, x + 5, 18, x + 10, 18, x + 5, 26], '#e3326a');
    c.shadowColor = '#ff9a3d'; c.shadowBlur = 7;
    poly(c, [54, 6, 64, 0, 86, 2, 94, 10, 93, 36, 85, 43, 62, 43, 53, 35], lin(c, 54, 0, 94, 43, '#ffe9a0', '#ff8a3d', '#b02a6a')); c.shadowBlur = 0;
    poly(c, [54, 6, 64, 0, 74, 18, 60, 24], 'rgba(255,255,255,.5)'); poly(c, [64, 0, 86, 2, 74, 18], 'rgba(255,255,255,.28)'); poly(c, [74, 18, 93, 36, 85, 43, 66, 40], 'rgba(90,10,60,.22)'); swirl(c, 74, 22, 9, '#fff', '#ff3f86', 5);
  });
  tex(s, 'ziggy-head', 84, 84, SS, (c) => {
    // lemon-lime lightning hair and lemon-slice goggles
    c.shadowColor = '#d8ff3d'; c.shadowBlur = 9;
    for (const [i, a] of [-2.9, -2.5, -2.1, -1.7, -1.3, -0.95].entries()) { c.save(); c.translate(43, 50); c.rotate(a); const r = [31, 38, 43, 44, 39, 32][i]; poly(c, [11, -9, 25, -7, 23, -2, r, 0, 27, 6, 28, 2, 11, 9], lin(c, 11, 0, r, 0, i % 2 ? '#e8a81a' : '#4fae1e', i % 2 ? '#ffe83a' : '#a6ec3a', '#ffffe0')); c.restore(); } c.shadowBlur = 0;
    circle(c, 44, 51, 20, rad(c, 50, 42, 30, '#fff8d8', '#f6d68c', '#c98a4a'));
    c.strokeStyle = '#2f7a12'; c.lineWidth = 4; c.beginPath(); c.moveTo(24, 43); c.quadraticCurveTo(46, 31, 64, 41); c.stroke();
    for (const x of [40, 55]) { circle(c, x, 35, 7.6, '#2f7a12'); circle(c, x, 35, 6.4, '#ffe83a'); circle(c, x, 35, 5, '#fffbd0'); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; poly(c, [x, 35, x + Math.cos(a - 0.36) * 4.6, 35 + Math.sin(a - 0.36) * 4.6, x + Math.cos(a + 0.36) * 4.6, 35 + Math.sin(a + 0.36) * 4.6], '#ffd01e'); } }
    eyes(c, '#58b81e', '#5a8a12', -0.8); c.fillStyle = '#7a2a12'; c.beginPath(); c.arc(51, 59, 5.6, 0, Math.PI); c.fill(); rr(c, 46.6, 59, 8.8, 2.2, 1, '#fff');
  });
  /** A slice of lemon, big enough to throw. */
  const slice = (c: C, x: number, y: number, r: number): void => {
    c.shadowColor = '#d8ff3d'; c.shadowBlur = 8; circle(c, x, y, r, rad(c, x, y, r, '#ffe83a', '#ffd01e', '#8fc41a')); c.shadowBlur = 0; circle(c, x, y, r * 0.82, '#fffde0');
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, p = (q: number, k: number): [number, number] => [x + Math.cos(a + q) * r * k, y + Math.sin(a + q) * r * k]; poly(c, [...p(0, 0.12), ...p(-0.32, 0.74), ...p(0.32, 0.74)], lin(c, x - r, y - r, x + r, y + r, '#fff27a', '#ffc81a')); }
    oval(c, x - r * 0.35, y - r * 0.5, r * 0.3, r * 0.12, -0.7, 'rgba(255,255,255,.85)');
  };
  tex(s, 'ziggy-weapon', 96, 44, SS, (c) => slice(c, 34, 22, 19));
  tex(s, 'lemon', 64, 64, SS, (c) => slice(c, 32, 32, 25));

  tex(s, 'coco-head', 84, 84, SS, (c) => {
    // a chocolate helmet, cream drips and a gold foil plume
    for (let i = 0; i < 5; i++) { c.save(); c.translate(42, 27); c.rotate(-1.9 - i * 0.27); poly(c, [0, -3, 13, -5, 25 - i * 1.6, 0, 13, 5, 0, 3], lin(c, 0, 0, 25, 0, '#b8720f', '#ffcf5a', '#fff6cc')); c.restore(); }
    c.beginPath(); c.moveTo(19, 68); c.bezierCurveTo(15, 36, 28, 23, 45, 23); c.bezierCurveTo(61, 23, 71, 38, 67, 68); c.closePath(); c.fillStyle = rad(c, 36, 32, 50, '#b8704c', '#6e3826', '#351612'); c.fill();
    circle(c, 47, 52, 18, rad(c, 53, 44, 28, '#dba078', '#b4734e', '#74402c'));
    c.beginPath(); c.moveTo(22, 45); c.quadraticCurveTo(46, 31, 67, 44); c.quadraticCurveTo(62, 27, 45, 26); c.quadraticCurveTo(27, 27, 22, 45); c.closePath(); c.fillStyle = lin(c, 0, 26, 0, 44, '#fff', '#ffe2c0'); c.fill(); for (const [x, q] of [[29, 3], [38, 3.8], [47, 2.8], [56, 3.8], [63, 2.6]]) circle(c, x, 39 + Math.abs(x - 46) * 0.13, q, '#ffe9d2');
    gloss(c, 48, 31.5, 4, '#fff7c8', '#ffc53d', '#a85f0c'); c.strokeStyle = '#ffcf6a'; c.lineWidth = 2; c.beginPath(); c.moveTo(26, 45); c.quadraticCurveTo(30, 58, 28, 68); c.stroke();
    eyes(c, '#c8801e', '#3a1610', 0.4); c.strokeStyle = '#4a1a18'; c.lineWidth = 2; c.beginPath(); c.arc(51, 57, 4.5, 0.3, 2.7); c.stroke();
  });
  tex(s, 'coco-weapon', 96, 44, SS, (c) => {
    // a golden cocoa spoon
    rr(c, 2, 19, 56, 6, 3, lin(c, 0, 19, 0, 25, '#fff3b0', '#ffc53d', '#a85f0c')); circle(c, 6, 22, 5, '#ffcf6a'); c.shadowColor = '#ffc46b'; c.shadowBlur = 6;
    oval(c, 74, 22, 21, 16, 0, lin(c, 54, 6, 94, 38, '#fff6c8', '#ffc53d', '#a85f0c')); c.shadowBlur = 0; oval(c, 75, 22, 16, 11.5, 0, rad(c, 70, 17, 20, '#9a5638', '#5a2a1c', '#2e120c')); oval(c, 70, 17, 6, 2.6, -0.3, 'rgba(255,240,220,.8)'); circle(c, 80, 24, 3.4, '#fff4ea');
  });
  for (const [k, a, b, d] of [['orb-luna', '#fff6c0', '#ff7fd8', '#8a3ae0'], ['orb-pip', '#ffffff', '#8ff0ff', '#2f7fe0']]) tex(s, k, 56, 56, SS, (c) => { circle(c, 28, 28, 27, rad(c, 28, 28, 27, b, 'rgba(255,255,255,.15)', 'rgba(255,255,255,0)')); gloss(c, 28, 28, 13, a, b, d); });
  tex(s, 'aim', 60, 60, SS, (c) => { c.strokeStyle = '#fff'; c.lineWidth = 3; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(30, 30, 24, i * (TAU / 4) + 0.35, (i + 1) * (TAU / 4) - 0.35); c.stroke(); } });
  tex(s, 'ring', 300, 300, 1, (c) => { circle(c, 150, 150, 149, rad(c, 150, 150, 149, 'rgba(255,255,255,0)', 'rgba(255,255,255,.05)', 'rgba(255,255,255,.55)')); c.strokeStyle = '#fff'; c.lineWidth = 7; c.beginPath(); c.arc(150, 150, 144, 0, TAU); c.stroke(); });
}
