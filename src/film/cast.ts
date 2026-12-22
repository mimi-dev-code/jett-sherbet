import type { HeroId } from '../heroes';
import { wornScarf } from '../wallet';
import { type C, E, TAU, alpha, at, box, clamp, dot, fog, glow, lerp, lin, line, oval, poly, rad, rnd, seg, sin, wob } from './draw';

/** How somebody feels right now. tilt: -1 is sad, 1 is angry. lid: 0 is wide awake, 1 is shut. */
export interface Mood { look?: [number, number]; lid?: number; tilt?: number; open?: number; smile?: number; brow?: number; pupil?: number }
export type P = [number, number];
/** Everybody blinks now and then, at their own times. */
export const blink = (t: number, n = 0): number => { const p = (t + n * 1.37) % (2.7 + rnd(n) * 1.4); return p < 0.16 ? Math.sin((p / 0.16) * Math.PI) : 0; };

function eye(c: C, x: number, y: number, rx: number, ry: number, side: number, iris: [string, string], skin: string, m: Mood, lash = '#241036'): void {
  const [lx, ly] = m.look ?? [0, 0], lid = clamp(m.lid ?? 0), tilt = m.tilt ?? 0;
  c.save(); c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.clip();
  c.fillStyle = lin(c, 0, y - ry, 0, y + ry, '#c9cfee', '#ffffff', '#ffffff'); c.fillRect(x - rx, y - ry, rx * 2, ry * 2);
  const ix = x + lx * rx * 0.42, iy = y + ly * ry * 0.34, q = rx * 0.76;
  oval(c, ix, iy, q, q * 1.18, 0, lin(c, 0, iy - q, 0, iy + q * 1.1, iris[1], iris[0])); oval(c, ix, iy, q * 0.5 * (m.pupil ?? 1), q * 0.62 * (m.pupil ?? 1), 0, '#12061f');
  oval(c, ix, iy + q * 0.62, q * 0.55, q * 0.3, 0, 'rgba(255,255,255,.28)'); dot(c, ix - q * 0.3, iy - q * 0.46, q * 0.3, '#fff'); dot(c, ix + q * 0.36, iy + q * 0.3, q * 0.14, '#fff');
  // the eyelid slants to show feelings
  const top = y - ry + ry * 2.05 * lid, a = top - tilt * side * ry * 0.5 - (lid < 0.02 ? ry * 0.42 : 0) * (1 - Math.abs(tilt)), b = top + tilt * side * ry * 0.5 - (lid < 0.02 ? ry * 0.42 : 0) * (1 - Math.abs(tilt));
  poly(c, [x - rx - 4, y - ry - 40, x + rx + 4, y - ry - 40, x + rx + 4, b, x - rx - 4, a], skin); line(c, rx * 0.16, lash, x - rx - 4, a, x + rx + 4, b);
  c.restore();
  if (lid < 0.93) { c.strokeStyle = lash; c.lineWidth = rx * 0.15; c.beginPath(); c.ellipse(x, y, rx, ry, 0, Math.PI * 1.12, Math.PI * 1.88); if (lid < 0.12 && Math.abs(tilt) < 0.4) c.stroke(); }
}
function brows(c: C, x0: number, x1: number, y: number, w: number, size: number, color: string, m: Mood): void {
  const t = m.tilt ?? 0, up = (m.brow ?? 0) * w * 0.5;
  for (const [x, d] of [[x0, 1], [x1, -1]]) line(c, size, color, x - w, y - up - d * t * w * 0.42 + (t < 0 ? -d * t * 0 : 0), x, y - up - w * 0.24, x + w, y - up + d * t * w * 0.42);
}
function mouth(c: C, x: number, y: number, w: number, m: Mood, ink = '#5a1636', teeth = false): void {
  const o = clamp(m.open ?? 0), s = m.smile ?? 0.4;
  if (o < 0.07) { line(c, w * 0.16, ink, x - w, y - s * w * 0.3, x, y + s * w * 0.62, x + w, y - s * w * 0.3); return; }
  const h = w * (0.35 + o * 1.15), k = w * (1.02 - o * 0.2);
  c.save(); c.beginPath(); c.moveTo(x - k, y - s * w * 0.2); c.quadraticCurveTo(x, y - w * 0.12 + s * w * 0.12, x + k, y - s * w * 0.2); c.bezierCurveTo(x + k * 0.9, y + h, x - k * 0.9, y + h, x - k, y - s * w * 0.2); c.closePath();
  c.fillStyle = '#4a0f2c'; c.fill(); c.clip(); oval(c, x, y + h * 0.82, k * 0.66, h * 0.42, 0, '#ff6f8f'); if (teeth) box(c, x - k * 0.7, y - w * 0.4, k * 1.4, w * 0.52, 5, '#fff'); c.restore();
}
/** An arm or leg that bends in the middle. */
function limb(c: C, x0: number, y0: number, x1: number, y1: number, w: number, color: string, shade: string, bend: number): void {
  const mx = (x0 + x1) / 2 - (y1 - y0) * bend, my = (y0 + y1) / 2 + (x1 - x0) * bend; line(c, w, shade, x0, y0 + 2, mx, my + 3, x1, y1 + 2); line(c, w * 0.72, color, x0, y0 - 1, mx, my - 1, x1, y1 - 1);
}
const tear = (c: C, x: number, y: number, s: number): void => { c.fillStyle = 'rgba(190,240,255,.95)'; c.beginPath(); c.moveTo(x, y - s * 1.7); c.quadraticCurveTo(x + s * 1.2, y, x, y + s); c.quadraticCurveTo(x - s * 1.2, y, x, y - s * 1.7); c.fill(); dot(c, x - s * 0.25, y, s * 0.25, '#fff'); };

/* ---------------------------------------------------------------- Glint */
export interface GlintPose extends Mood { t: number; glow?: number; asleep?: number; hot?: number; arms?: number; stretch?: number; rot?: number; stage?: number; dim?: number; fear?: number }
/** The littlest piece of the Shattered Star. About 60 wide at size 1. */
export function glint(c: C, x: number, y: number, s: number, p: GlintPose): void {
  const { t } = p, dim = p.dim ?? p.asleep ?? 0, hot = p.hot ?? 0, stage = p.stage ?? 0, sq = p.stretch ?? 1 + sin(t, 4, 0.03), rgb = hot > 0.4 ? '255,90,40' : '255,214,96';
  glow(c, x, y, s * (92 + stage * 14 + sin(t, 3, 5)), rgb, (p.glow ?? 0.85) * (1 - dim * 0.9)); glow(c, x, y, s * 50, '255,250,210', (p.glow ?? 0.85) * 0.6 * (1 - dim));
  // the pieces she has won back circle around her
  for (let i = 0; i < stage; i++) { const a = t * 1.5 + (i / Math.max(1, stage)) * TAU, z = Math.sin(a); alpha(c, (1 - dim * 0.7) * (0.65 + z * 0.35), () => at(c, x + Math.cos(a) * 54 * s, y + z * 17 * s, s * (0.8 + z * 0.2), 0.3, () => poly(c, [0, -10, 6, 2, 0, 9, -6, 2], '#fff0a0'))); }
  at(c, x + wob(t * 22, 3) * (p.fear ?? 0) * 2 * s, y, [s / Math.sqrt(sq), s * sq], (p.rot ?? 0) + sin(t, 2.1, 0.04), () => {
    const arm = p.arms ?? sin(t, 3, 0.12), pt: P[] = [];
    for (let i = 0; i < 10; i++) { let a = -Math.PI / 2 + (i / 10) * TAU, r = i % 2 ? 19.5 : 35; if (i === 2) { a -= arm * 0.55; r += Math.abs(arm) * 3; } if (i === 8) { a += arm * 0.55; r += Math.abs(arm) * 3; } if (i === 4 || i === 6) r -= 3; pt.push([Math.cos(a) * r, Math.sin(a) * r]); }
    const shape = () => { c.beginPath(); pt.forEach(([px, py]) => c.lineTo(px, py)); c.closePath(); };
    const mix = (a: string, b: string, h: string) => (dim > 0.55 ? b : hot > 0.5 ? h : a);
    c.lineJoin = 'round'; shape(); c.strokeStyle = mix('#c95f12', '#3b3260', '#a81a10'); c.lineWidth = 15; c.stroke(); c.strokeStyle = c.fillStyle = lin(c, -26, -34, 24, 34, mix('#fffbd2', '#a99fca', '#ffe2a0'), mix('#ffdf5a', '#7d72a4', '#ff8a3a'), mix('#ff9f2a', '#51477c', '#e8301e')); c.lineWidth = 11; c.stroke(); c.fill();
    c.save(); shape(); c.lineWidth = 11; c.clip(); poly(c, [0, 0, pt[2][0], pt[2][1], pt[3][0], pt[3][1], pt[4][0], pt[4][1]], 'rgba(200,70,10,.16)'); poly(c, [0, 0, pt[8][0], pt[8][1], pt[9][0], pt[9][1], pt[0][0], pt[0][1]], 'rgba(255,255,255,.3)'); c.restore();
    // the chip where she broke off
    poly(c, [15, 27, 27, 23, 23, 30, 31, 37, 19, 39], mix('#d8691a', '#443a6c', '#a81a10'));
    const m: Mood = { ...p, lid: Math.max(p.lid ?? 0, (p.asleep ?? 0) > 0.5 ? 1 : blink(t, 3)) };
    if ((p.asleep ?? 0) > 0.5) for (const d of [-1, 1]) { c.strokeStyle = '#231a40'; c.lineWidth = 2.6; c.beginPath(); c.arc(d * 10.5, -3, 5.6, 0.25, Math.PI - 0.25); c.stroke(); }
    else { eye(c, -10.5, -3, 7.8, 10, 1, ['#c46cff', '#3a1470'], mix('#ffe37a', '#8d82b2', '#ff9a4a'), m, '#3a1430'); eye(c, 10.5, -3, 7.8, 10, -1, ['#c46cff', '#3a1470'], mix('#ffd552', '#8d82b2', '#ff7a3a'), m, '#3a1430'); }
    for (const d of [-1, 1]) oval(c, d * 20, 8, 5, 3, 0, 'rgba(255,90,120,.5)');
    mouth(c, 0, 10, 6, { ...m, open: (p.asleep ?? 0) > 0.5 ? 0.12 + sin(t, 1.6, 0.1) : m.open }, '#7a1e3a');
    dot(c, -13, -20, 3, 'rgba(255,255,255,.85)');
  });
}

/* ---------------------------------------------------------------- Bitter */
export interface BitterPose { t: number; eyes?: number; angry?: number; sad?: number; look?: P; spread?: number; reach?: P; body?: number; cry?: number; rim?: string }
/** A living shadow with two cold white eyes. About 200 wide at size 1. */
export function bitter(c: C, x: number, y: number, s: number, p: BitterPose): void {
  const { t } = p, a = p.body ?? 1, sp = p.spread ?? 1, rim = p.rim ?? '150,110,255';
  at(c, x, y, s, 0, () => {
    for (let i = 0; i < 9; i++) { const k = (t * 0.22 + rnd(i)) % 1; fog(c, (rnd(i * 3) - 0.5) * 230 * sp + wob(t, i) * 26, 120 - k * 250, 74 * (1 - k * 0.4), 66 * (1 - k * 0.4), '14,4,34', a * 0.85 * Math.sin(k * Math.PI)); }
    if (p.reach) for (let i = 0; i < 4; i++) { const [rx, ry] = p.reach, o = (i - 1.5) * 13; alpha(c, a, () => { line(c, 30 - i * 3, '#0a0320', 30, 10 + i * 6, rx * 0.5, ry * 0.2 + 46 + wob(t * 2, i) * 16, rx, ry + o); line(c, 9, '#0a0320', rx, ry + o, rx + 15, ry + o * 1.4 - 4, rx + 30, ry + o * 1.7 + wob(t * 3, i) * 6); }); }
    for (let l = 2; l >= 0; l--) {
      c.beginPath();
      for (let i = 0; i <= 90; i++) { const q = (i / 90) * TAU, dn = E.io(clamp(Math.sin(q) * 0.9 + 0.35)), r = lerp(94, 118, dn) * (1 + l * 0.13) + Math.sin(q * 5 + t * 1.7 + l) * (2 + dn * 7) + Math.sin(q * 9 - t * 2.3) * dn * 9 + Math.max(0, Math.sin(q * 13 + t * 1.1)) * dn * 26; c.lineTo(Math.cos(q) * r * 0.9 * sp, Math.sin(q) * r * 1.12); }
      c.closePath(); alpha(c, a * [1, 0.42, 0.2][l], () => { c.fillStyle = l ? '#1c0a44' : lin(c, 0, -110, 0, 130, '#180a38', '#07021a', 'rgba(5,1,16,.72)'); c.fill(); if (!l) { c.strokeStyle = lin(c, 0, -110, 0, 90, `rgba(${rim},.75)`, `rgba(${rim},.3)`, `rgba(${rim},0)`); c.lineWidth = 2; c.stroke(); } });
    }
    const o = p.eyes ?? 1, sad = p.sad ?? 0, an = p.angry ?? 0.6, [lx, ly] = p.look ?? [0, 0], b = 1 - blink(t, 7) * 0.9;
    if (o > 0.01) for (const d of [-1, 1]) {
      const ex = d * 33 + lx * 13, ey = -26 + ly * 9, w = 21, h = 14 * o * b * (1 + sad * 0.35), slant = d * (an * 7 - sad * 9);
      glow(c, ex, ey, 52, '150,190,255', 0.55 * o); c.beginPath(); c.moveTo(ex - w, ey - slant * -1); c.quadraticCurveTo(ex, ey - h * (1.15 - an * 0.5) * 1.5, ex + w, ey - slant); c.quadraticCurveTo(ex, ey + h * 1.5, ex - w, ey + slant); c.fillStyle = lin(c, 0, ey - 12, 0, ey + 14, '#ffffff', '#dbe8ff', '#9fb8ff'); c.fill();
      if (p.cry) for (let i = 0; i < 2; i++) { const k = (t * 0.55 + i / 2 + (d > 0 ? 0.2 : 0)) % 1; alpha(c, p.cry * Math.sin(k * Math.PI), () => tear(c, ex + d * 5, ey + 14 + k * 66, 6)); }
    }
  });
}

/* ---------------------------------------------------------------- Heroes */
export interface HeroPose2 extends Mood { t: number; face?: number; hands?: [P, P]; feet?: [P, P]; lean?: number; sq?: number; wind?: number; nod?: number; hat?: boolean; hold?: () => void; armed?: boolean; shade?: number; turn?: number }
interface Look { skin: [string, string]; iris: [string, string]; suit: [string, string]; trim: string; boot: string; glove: string; scarf: [string, string]; wide: number; brow: string }
const LOOKS: Record<HeroId, Look> = {
  jett: { skin: ['#ffe2cf', '#eaa089'], iris: ['#59c8ff', '#0d3f9c'], suit: ['#4b3a86', '#1c123e'], trim: '#4df3ff', boot: '#ff5f9f', glove: '#ff5f9f', scarf: ['#ff5a98', '#a80f52'], wide: 1, brow: '#2a1a5e' },
  luna: { skin: ['#fff0e6', '#ecaaa8'], iris: ['#c98aff', '#5a1fa8'], suit: ['#a878f5', '#4a2499'], trim: '#ffd75e', boot: '#ff7fc8', glove: '#ffe2d4', scarf: ['#c79aff', '#5a2aa8'], wide: 1, brow: '#8a48b8' },
  pip: { skin: ['#f4fdff', '#9cc6ee'], iris: ['#54d6ff', '#0f5aa0'], suit: ['#6fd3ff', '#1e63b8'], trim: '#ffffff', boot: '#ff5a6e', glove: '#e4faff', scarf: ['#5cc6f8', '#1a5a9a'], wide: 1, brow: '#2a5aa0' },
  bruno: { skin: ['#ffdca8', '#cf8248'], iris: ['#5ad69a', '#0f6a48'], suit: ['#c97a35', '#6e3420'], trim: '#4fe0a0', boot: '#4a2a38', glove: '#ffd08a', scarf: ['#46d69a', '#1a6a4a'], wide: 1.42, brow: '#7a3018' },
  ziggy: { skin: ['#fff2c4', '#e8b868'], iris: ['#b6f03a', '#2f7a12'], suit: ['#ffd92e', '#d98a12'], trim: '#5fd62a', boot: '#3f9a1c', glove: '#8fdc2a', scarf: ['#a6ec3a', '#2f7a12'], wide: 0.94, brow: '#5a8a12' },
  coco: { skin: ['#c98a62', '#8a4a34'], iris: ['#ffc46b', '#8a4a12'], suit: ['#7a4230', '#351612'], trim: '#ffcf6a', boot: '#5a2a20', glove: '#ffe3b0', scarf: ['#f0485c', '#8a1230'], wide: 1.14, brow: '#3a1610' },
};
/** A big, detailed head, about 200 across. */
export function head(c: C, id: HeroId, p: HeroPose2): void {
  const { t } = p, L = LOOKS[id], w = p.wind ?? 0.3, m: Mood = { ...p, lid: Math.max(p.lid ?? 0, blink(t, id.length)) }, tx = (p.turn ?? 1) * 15, look = m.look ?? [0.2, 0];
  m.look = look; const sway = (i: number) => sin(t * (2 + w * 3), 1, 0.05 + w * 0.05) + wob(t * 2, i) * 0.04 * (1 + w * 2);
  if (id === 'jett') {
    glow(c, -20, -50, 150, '90,190,255', 0.4);
    for (let i = 0; i < 11; i++) { const a = -2.95 + i * 0.235 - w * 0.12 + sway(i), r = 158 + (i % 2) * 24 - Math.abs(i - 5) * 4; at(c, -8, -18, 1, a, () => { poly(c, [50, -25, r, sin(t, 5 + i, 4), 50, 25], lin(c, 60, 0, r, 0, '#5a3ad8', '#8a6cff', '#7df3ff')); poly(c, [60, -13, r - 14, sin(t, 5 + i, 4), 60, 1], 'rgba(255,255,255,.28)'); }); }
  } else if (id === 'luna') for (const [i, [hx, hy, q]] of ([[-78, 30, 50], [-96, -12, 48], [-82, -56, 48], [-44, -86, 46], [4, -96, 42], [52, -78, 40], [-56, 74, 44], [76, 40, 34], [84, 4, 32]] as [number, number, number][]).entries()) { const px = hx - w * 9 + sway(i) * 50, py = hy + sway(i + 4) * 34; dot(c, px, py, q, rad(c, px - q * 0.3, py - q * 0.4, q * 1.35, '#ffffff', i % 2 ? '#ff9fdc' : '#a5d8ff', i % 2 ? '#b85ac8' : '#6a70d8')); }
  else if (id === 'pip') {
    const hood = () => { c.beginPath(); c.moveTo(-104, 88); c.bezierCurveTo(-134, -30, -84, -120, -40, -164); c.quadraticCurveTo(-4, -196 + sin(t, 3, 3), 34, -160); c.bezierCurveTo(92, -100, 118, -20, 98, 92); c.closePath(); };
    glow(c, -10, -40, 190, '140,230,255', 0.32); hood(); c.save(); c.clip(); c.fillStyle = '#ff5a6e'; c.fillRect(-150, -200, 300, 120); c.fillStyle = '#fff3e0'; c.fillRect(-150, -98, 300, 50); c.fillStyle = '#3fb4f0'; c.fillRect(-150, -50, 300, 160); c.fillStyle = lin(c, -120, 0, 110, 0, 'rgba(255,255,255,.5)', 'rgba(255,255,255,0)', 'rgba(10,20,90,.42)'); c.fillRect(-150, -200, 300, 320); c.restore(); oval(c, -56, -104, 10, 40, 0.5, 'rgba(255,255,255,.8)');
  } else if (id === 'ziggy') {
    // hair like a lemon-lime thunderstorm
    glow(c, -10, -60, 170, '215,255,70', 0.4);
    for (const [i, [a, r]] of ([[-2.85, 146], [-2.5, 176], [-2.12, 190], [-1.72, 200], [-1.32, 184], [-0.95, 164], [-0.62, 136]] as P[]).entries()) at(c, 0, 0, 1, a + sway(i) - w * 0.1, () => { const j = sin(t, 6 + i, 5); poly(c, [56, -34, 112, -24, 104, -8, r, j, 118, 20, 122, 6, 56, 36], lin(c, 56, 0, r, 0, i % 2 ? '#e8a81a' : '#4fae1e', i % 2 ? '#ffe83a' : '#a6ec3a', '#ffffe0')); poly(c, [62, -20, 108, -14, 102, -6, 62, 0], 'rgba(255,255,255,.35)'); });
  } else if (id === 'coco') {
    // a chocolate helmet with a plume of gold foil
    for (let i = 0; i < 6; i++) at(c, -8, -112, 1, -1.75 - i * 0.24 - w * 0.2 + sway(i) * 1.6, () => { poly(c, [0, -11, 62, -21, 116 - i * 7, sin(t, 4 + i, 6), 62, 19, 0, 11], lin(c, 0, -20, 110, 20, '#b8720f', '#ffcf5a', '#fff6cc')); line(c, 2.5, 'rgba(255,255,255,.6)', 12, 0, 92 - i * 7, sin(t, 4 + i, 5)); });
    c.beginPath(); c.moveTo(-116, 74); c.bezierCurveTo(-138, -60, -78, -132, 0, -134); c.bezierCurveTo(82, -132, 134, -62, 112, 74); c.closePath(); c.fillStyle = rad(c, -36, -84, 230, '#b06a48', '#6e3826', '#3a1812'); c.fill(); oval(c, -58, -86, 14, 34, 0.7, 'rgba(255,235,215,.5)');
  } else for (const [i, [a, r]] of ([[-2.75, 150], [-2.35, 166], [-1.95, 172], [-1.55, 164], [-1.15, 150], [-0.8, 136]] as P[]).entries()) at(c, 0, 0, 1, a + sway(i) * 0.7, () => { poly(c, [60, -36, r, sin(t, 4 + i, 4), 60, 36], lin(c, 60, 0, r, 0, '#8a3a1a', '#f09a2e', '#fff0a8')); });
  // the face
  const R = id === 'bruno' ? 104 : 96; dot(c, 0, 0, R, rad(c, 26, -34, R * 1.55, L.skin[0], L.skin[0], L.skin[1], '#8a4a7a'));
  if (id === 'pip') { c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 7; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.stroke(); }
  const ey = id === 'jett' ? -10 : -2, ex = id === 'bruno' ? 34 : 36, rx = id === 'bruno' ? 18 : 23, ry = id === 'bruno' ? 23 : 30;
  for (const d of [-1, 1]) oval(c, tx + d * (ex + 26), ey + 34, 15, 9, 0, id === 'pip' ? 'rgba(255,110,160,.35)' : 'rgba(255,80,110,.32)');
  eye(c, tx - ex, ey, rx, ry, 1, L.iris, L.skin[0], m); eye(c, tx + ex * 0.94, ey, rx * 0.94, ry, -1, L.iris, L.skin[0], m);
  if (id === 'luna') for (const d of [-1, 1]) for (let i = 0; i < 3; i++) line(c, 3.4, '#3a1450', tx + d * (ex + 14 + i * 3), ey - 23 + i * 7, tx + d * (ex + 25 + i * 4), ey - 32 + i * 8);
  brows(c, tx - ex, tx + ex * 0.94, ey - ry - (id === 'jett' ? 7 : 11), 20, id === 'bruno' ? 13 : 7.5, L.brow, m);
  const o = m.open ?? 0;
  if (id === 'jett') {
    const j = o * 11; c.beginPath(); c.moveTo(-94, 20); c.quadraticCurveTo(tx, 40, 95, 16); c.bezierCurveTo(100, 74 + j, 52, 108 + j, 0, 106 + j); c.bezierCurveTo(-58, 106 + j, -98, 72, -94, 20); c.fillStyle = lin(c, -60, 20, 60, 110, '#3d2d78', '#1a1140', '#0d0826'); c.fill(); line(c, 6, '#4df3ff', -94, 20, tx, 40, 95, 16);
    line(c, 3, 'rgba(120,150,255,.35)', tx - 26, 66 + j * 0.6, tx + 4, 66 + (m.smile ?? 0.4) * 14 + j, tx + 34, 63 + j * 0.6); line(c, 3, 'rgba(120,150,255,.2)', -70, 58, -50, 66, -34, 86);
    line(c, 27, '#c3125c', -92, -46, tx, -78, 94, -50); line(c, 21, '#ff4f8d', -92, -48, tx, -80, 94, -52); line(c, 5, 'rgba(255,255,255,.4)', -82, -56, tx - 10, -85, 60, -66); dot(c, tx + 8, -68, 15, '#7a4408'); dot(c, tx + 8, -69, 12.5, rad(c, tx + 3, -75, 18, '#fff7b0', '#ffc53d', '#b8690f'));
    for (const i of [0, 1]) line(c, 13, i ? '#ff4f8d' : '#c3125c', -90, -46, -128 - w * 20, -36 + i * 20 + sin(t, 5 + w * 5, 9), -158 - w * 40, -22 + i * 32 + sin(t + i, 5 + w * 6, 16));
  } else if (id === 'luna') {
    mouth(c, tx, 48, 15, m, '#8a2a5a');
    for (const [hx, hy, q, k] of [[-52, -64, 30, 0], [-10, -76, 32, 1], [34, -70, 27, 0]] as const) dot(c, hx + 8, hy, q, rad(c, hx - 2, hy - 12, q * 1.35, '#fff', k ? '#a5d8ff' : '#ff9fdc', k ? '#7a6ad8' : '#c95ac0'));
    at(c, 0, -82, 1, -0.16 + sway(1) * 0.3, () => { const f = sin(t, 2.4, 10) - w * 34; c.beginPath(); c.moveTo(-82, 0); c.bezierCurveTo(-50, -70, -34, -112, -36 + f, -152); c.bezierCurveTo(16 + f * 0.4, -124, 52, -70, 82, 0); c.closePath(); c.fillStyle = lin(c, -80, 0, 80, 0, '#b98aff', '#6a35c8', '#371678'); c.fill(); oval(c, 0, 2, 124, 25, 0, lin(c, -120, 0, 120, 0, '#c49aff', '#4a2499')); oval(c, 0, -4, 82, 14, 0, '#ffd75e'); oval(c, 0, -11, 78, 11, 0, '#5a2ab0'); for (const [sx, sy] of [[-22, -52], [16, -40], [0, -90]]) at(c, sx, sy, 1, sx, () => star5(c, 9, '#ffe98a')); glow(c, -36 + f, -152, 40, '255,240,160', 0.8); dot(c, -36 + f, -152, 15, rad(c, -40 + f, -157, 20, '#ffffff', '#fff0a0', '#ffb83d')); });
  } else if (id === 'pip') mouth(c, tx + 4, 47, 13, m, '#3a3a78');
  else if (id === 'ziggy') {
    mouth(c, tx, 48, 19, m, '#7a3a12', true); for (const d of [-1, 1]) for (const [fx, fy] of [[50, 26], [60, 32], [52, 38]]) dot(c, tx + d * fx, fy, 3, 'rgba(200,120,30,.6)');
    // goggles made from two lemon slices
    line(c, 17, '#2f7a12', -95, -44, tx, -74, 96, -48); for (const d of [-1, 1]) at(c, tx + d * 33, -76, 1, d * 0.12, () => { dot(c, 0, 0, 31, '#2f7a12'); dot(c, 0, 0, 27, '#ffe83a'); dot(c, 0, 0, 22, '#fffbd0'); for (let i = 0; i < 6; i++) at(c, 0, 0, 1, (i / 6) * TAU, () => poly(c, [4, -2, 19, -8, 19, 8, 4, 2], '#ffd92e')); oval(c, -9, -10, 8, 4, -0.7, 'rgba(255,255,255,.85)'); });
  } else if (id === 'coco') {
    mouth(c, tx, 50, 15, m, '#4a1a18');
    // cream dripping over the brow of the helmet, with a gold band and cheek guards
    for (const d of [-1, 1]) { c.beginPath(); c.moveTo(d * 114, -40); c.quadraticCurveTo(d * 78, 14, d * 84, 78); c.quadraticCurveTo(d * 106, 74, d * 114, 44); c.closePath(); c.fillStyle = lin(c, d * 76, 0, d * 116, 0, '#8a4a34', '#4a2018'); c.fill(); line(c, 5, '#ffcf6a', d * 104, -34, d * 80, 16, d * 84, 76); }
    c.beginPath(); c.moveTo(-116, -44); c.quadraticCurveTo(tx, -112, 116, -48); c.quadraticCurveTo(108, -88, 74, -112); c.quadraticCurveTo(0, -140, -74, -110); c.quadraticCurveTo(-108, -86, -116, -44); c.closePath(); c.fillStyle = lin(c, 0, -130, 0, -50, '#ffffff', '#ffe9d0', '#e8bf98'); c.fill(); for (const [dx, dy, q] of [[-84, -62, 13], [-44, -72, 17], [4, -76, 12], [44, -72, 18], [84, -62, 12]]) dot(c, dx, dy, q, '#ffe6cb');
    dot(c, tx - 6, -92, 17, '#8a5a12'); dot(c, tx - 6, -93, 14, rad(c, tx - 11, -99, 20, '#fff7c8', '#ffc53d', '#b8690f'));
  }
  else {
    c.beginPath(); c.moveTo(-100, 14); c.bezierCurveTo(-60, 44, -20, 28, tx, 36); c.bezierCurveTo(48, 26, 78, 40, 102, 10); c.bezierCurveTo(112, 80, 84, 128 + o * 8, 58, 140 + o * 10); for (const [bx, by] of [[36, 122], [10, 164], [-14, 126], [-42, 150], [-60, 112]]) c.lineTo(bx + sway(bx) * 18, by + o * 10); c.quadraticCurveTo(-104, 86, -100, 14); c.fillStyle = lin(c, -60, 20, 50, 150, '#ffd060', '#e08430', '#7a3018'); c.fill();
    for (let i = 0; i < 6; i++) line(c, 4, 'rgba(255,240,170,.4)', -70 + i * 27, 56, -66 + i * 25, 82, -56 + i * 22, 104); mouth(c, tx, 58, 21, m, '#5a1a18', true); oval(c, tx, 34, 17, 12, 0, rad(c, tx - 5, 28, 20, '#ffe0b0', '#e89a5a', '#b0603a'));
    line(c, 25, '#1a7a54', -98, -48, tx, -92, 98, -52); line(c, 19, '#4fe0a0', -98, -50, tx, -94, 98, -54); dot(c, tx + 6, -71, 15, rad(c, tx, -78, 22, '#ffffff', '#4fe0a0', '#0f6a48'));
  }
  if (p.hat) at(c, id === 'luna' ? 74 : 20, id === 'luna' ? -96 : -88, id === 'luna' ? 0.62 : 0.95, 0.2 + sin(t, 2, 0.03), () => partyHat(c));
}
export function star5(c: C, r: number, f: string | CanvasGradient, inner = 0.45): void { c.fillStyle = f; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i / 10) * TAU, q = i % 2 ? r * inner : r; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); c.fill(); }
export function partyHat(c: C): void { poly(c, [-40, 6, 0, -98, 40, 6], lin(c, -40, 0, 40, 0, '#8ff6ff', '#37b8f0', '#1a5ac0')); for (const [x, y, q] of [[-14, -14, 7], [12, -30, 6], [-3, -54, 5], [20, -6, 6]]) dot(c, x, y, q, '#ffe04d'); oval(c, 0, 6, 41, 8, 0, '#ffe9a0'); for (let i = 0; i < 9; i++) at(c, 0, -98, 1, i * 0.7, () => line(c, 5, '#ff6fb8', 0, 0, 0, -18)); }
/** The whole hero, standing on x, y. About 330 tall at size 1. */
export function hero(c: C, id: HeroId, x: number, y: number, s: number, p: HeroPose2): void {
  const { t } = p, worn = wornScarf(), hex = (n: number) => '#' + n.toString(16).padStart(6, '0'), L = worn.colors ? { ...LOOKS[id], scarf: [hex(worn.colors[1]), hex(worn.colors[0])] } : LOOKS[id], W = L.wide, br = sin(t, 2.6, 2.4), sq = p.sq ?? 1, wind = p.wind ?? 0.3, H = p.hands ?? [[-48 * W, -72], [50 * W, -74]], F = p.feet ?? [[-20 * W, 0], [22 * W, 0]];
  at(c, x, y, [((p.face ?? 1) * s) / Math.sqrt(sq), s * sq], 0, () => {
    c.save(); c.rotate(p.lean ?? 0);
    // the scarf streams out behind
    const n = 9, sx = (i: number) => -14 - i * 21 * (0.55 + wind * 0.75), sy = (i: number) => -150 + br + i * (15 - wind * 11) + sin(t * (3 + wind * 5) - i * 0.75, 1, 2 + i * (1.6 + wind)); for (const [q, w0] of [[1, 27], [0, 19]]) { c.strokeStyle = L.scarf[q]; for (let i = 0; i < n; i++) { if (!q && worn.stripes) c.strokeStyle = hex(worn.stripes[i % 6]); c.lineWidth = w0 - i * 1.6; c.beginPath(); c.moveTo(sx(i), sy(i)); c.lineTo(sx(i + 1), sy(i + 1)); c.stroke(); } }
    limb(c, -24 * W, -138 + br, H[0][0], H[0][1], 25 * (W > 1 ? 1.25 : 1), L.suit[1], '#120a2a', 0.18); dot(c, H[0][0], H[0][1], W > 1 ? 19 : 14, L.glove); c.restore();
    for (const [i, [fx, fy]] of F.entries()) { const hx = (i ? 15 : -15) * W; limb(c, hx, -62, fx, fy - 16, 27, L.suit[i ? 0 : 1], L.suit[1], i ? -0.12 : 0.05); box(c, fx - 17, fy - 25, 46, 25, 12, L.boot); box(c, fx - 17, fy - 7, 47, 8, 4, L.trim); }
    c.save(); c.rotate(p.lean ?? 0);
    const w = 38 * W, robe = id === 'luna' || id === 'pip'; c.beginPath(); c.moveTo(-w * 0.8, -148 + br); c.quadraticCurveTo(0, -166 + br, w * 0.8, -148 + br); c.bezierCurveTo(w * 1.12, -110, w * (robe ? 1.4 : 0.95), -70, w * (robe ? 1.5 : 0.9), -48); c.quadraticCurveTo(0, robe ? -30 : -40, -w * (robe ? 1.5 : 0.9), -48); c.bezierCurveTo(-w * (robe ? 1.4 : 0.95), -70, -w * 1.12, -110, -w * 0.8, -148 + br); c.fillStyle = lin(c, -w, -150, w, -40, L.suit[0], L.suit[0], L.suit[1]); c.fill();
    if (robe) line(c, 6, L.trim, -w * 1.46, -50, 0, -32, w * 1.46, -50); line(c, 6, L.trim, -w * 0.66, -142 + br, 4, -112, w * 0.72, -142 + br); box(c, -w * 0.98, -86, w * 1.96, 13, 6, L.trim); dot(c, 6, -80, 11, rad(c, 2, -84, 14, '#ffffff', L.trim, L.suit[1]));
    p.hold?.();
    at(c, 4, -212 + br * 1.4, 0.66 * (W > 1 ? 1.06 : 1), (p.nod ?? 0) + sin(t, 1.7, 0.012), () => head(c, id, p));
    line(c, 23, L.scarf[1], -30, -150 + br, 2, -138 + br, 32, -151 + br); line(c, 16, L.scarf[0], -30, -152 + br, 2, -141 + br, 32, -153 + br);
    limb(c, 27 * W, -136 + br, H[1][0], H[1][1], 26 * (W > 1 ? 1.25 : 1), L.suit[0], L.suit[1], -0.2); dot(c, H[1][0], H[1][1], W > 1 ? 21 : 15.5, L.glove); dot(c, H[1][0] - 4, H[1][1] - 5, 5, 'rgba(255,255,255,.4)');
    c.restore();
  });
}

/* ---------------------------------------------------------------- Lord Gingerdread */
export interface BossPose extends Mood { t: number; face?: number; hands?: [P, P]; cane?: boolean; piece?: number; sit?: boolean; heat?: number; cry?: number; helmet?: number; sq?: number; lean?: number; hat?: boolean; eyes?: number; arms?: boolean; lift?: number }
const icing = (c: C, w: number, ...p: number[]): void => { line(c, w + 5, 'rgba(120,40,30,.4)', ...p.map((v, i) => (i % 2 ? v + 4 : v))); line(c, w, '#fff4f8', ...p); };
/** His head, about 240 across, centred on his nose. */
export function gingerHead(c: C, p: BossPose): void {
  const { t } = p, o = p.open ?? 0, m: Mood = { ...p, lid: Math.max(p.lid ?? 0, blink(t, 5)) }, tl = m.tilt ?? 0, [lx, ly] = m.look ?? [0, 0];
  // a burnt sugar crown, with the star piece set in the middle
  at(c, 0, -104, 1, sin(t, 1.8, 0.012), () => { poly(c, [-82, 16, -92, -46, -56, -14, -38, -70, -12, -20, 0, -88, 14, -20, 40, -70, 57, -14, 92, -46, 82, 16], lin(c, -80, -80, 80, 20, '#ffe9a0', '#ffae2e', '#b8560f')); line(c, 5, 'rgba(255,255,235,.7)', -78, 6, 0, 17, 78, 6); if (p.piece) { glow(c, 0, -20, 95 + sin(t, 3, 10), '255,220,110', p.piece); } });
  dot(c, 0, 0, 122, '#6b2f1c'); dot(c, 0, -3, 118, rad(c, -34, -46, 205, '#f2ad68', '#d3813f', '#a4532a', '#6b2f1c'));
  for (let i = 0; i < 46; i++) { const a = rnd(i) * TAU, r = Math.sqrt(rnd(i * 3)) * 108; oval(c, Math.cos(a) * r, Math.sin(a) * r, 1.6 + rnd(i * 5) * 3.4, 1.4 + rnd(i * 7) * 2, rnd(i) * 3, i % 3 ? 'rgba(90,34,20,.42)' : 'rgba(255,214,150,.45)'); }
  if (p.piece) alpha(c, p.piece, () => shard(c, 0, -126, 0.66, 0, t));
  line(c, 5, 'rgba(255,225,170,.55)', -92, -52, -70, -98, -22, -108); line(c, 5, '#5a2416', -46, -112, -34, -90, -48, -76, -30, -58);
  c.lineCap = 'round'; for (const d of [-1, 1]) { c.strokeStyle = 'rgba(120,40,30,.4)'; c.lineWidth = 15; c.beginPath(); c.arc(0, 4, 98, d > 0 ? 0.5 : Math.PI - 1.1, d > 0 ? 1.1 : Math.PI - 0.5); c.stroke(); c.strokeStyle = '#fff4f8'; c.lineWidth = 10; c.beginPath(); c.arc(0, 1, 98, d > 0 ? 0.5 : Math.PI - 1.1, d > 0 ? 1.1 : Math.PI - 0.5); c.stroke(); }
  for (const d of [-1, 1]) {
    const ex = d * 45, ey = -16, open = clamp(1 - (m.lid ?? 0)) * (p.eyes ?? 1);
    c.save(); c.beginPath(); c.ellipse(ex, ey, 33, 27 + (tl < 0 ? 5 : 0), 0, 0, TAU); c.clip(); c.fillStyle = '#2a0d10'; c.fillRect(ex - 40, ey - 40, 80, 80); if (p.eyes !== 0) { glow(c, ex + lx * 9, ey + ly * 6, 32, tl > 0.2 ? '255,110,20' : '255,190,90', 0.9 * open); dot(c, ex + lx * 9, ey + ly * 6, 15.5, rad(c, ex + lx * 9, ey + ly * 6, 16, '#fffbd0', '#ffc83d', '#e8740f')); oval(c, ex + lx * 11, ey + ly * 7, tl > 0.2 ? 3.6 : 7, 8, 0, '#2a0d10'); dot(c, ex + lx * 9 - 5, ey + ly * 6 - 6, 4, '#fff'); }
    const top = ey - 32 + 62 * (1 - open) + Math.max(0, tl) * 11, k = d * tl * 15; poly(c, [ex - 42, ey - 80, ex + 42, ey - 80, ex + 42, top + k * -1, ex - 42, top + k], '#c4753a'); c.restore();
    icing(c, 12, ex - 34, -58 - (m.brow ?? 0) * 12 + d * tl * 17, ex, -64 - (m.brow ?? 0) * 12, ex + 34, -58 - (m.brow ?? 0) * 12 + d * tl * -17);
  }
  // teeth when he is angry, a wobbly line when he is sad
  if (tl > 0.15 || o > 0.35) {
    const h = 24 + o * 40, s = tl > 0.15 ? 1 : -0.35, top = 42; c.save(); c.beginPath(); c.moveTo(-60, top - 6 * s); c.quadraticCurveTo(0, top + 14 * s, 60, top - 6 * s); c.quadraticCurveTo(48, top + h, 0, top + h + 6); c.quadraticCurveTo(-48, top + h, -60, top - 6 * s); c.closePath(); c.fillStyle = '#2a070e'; c.fill(); c.clip(); oval(c, 0, top + h, 30, h * 0.36, 0, '#d8405a');
    if (tl > 0.15) for (let i = 0; i < 9; i++) { const x = -56 + i * 14; poly(c, [x - 8, top - 10, x + 8, top - 10, x, top + 15], '#fffaf0'); if (i % 2) poly(c, [x - 7, top + h + 8, x + 7, top + h + 8, x, top + h - 9], '#fff0d8'); } c.restore(); c.strokeStyle = '#fff4f8'; c.lineWidth = 5; c.beginPath(); c.moveTo(-60, top - 6 * s); c.quadraticCurveTo(0, top + 14 * s, 60, top - 6 * s); c.stroke();
  } else icing(c, 9, -34, 58 - (m.smile ?? 0) * 12, 0, 58 + (m.smile ?? 0) * 26 + sin(t, 7, (p.cry ?? 0) * 3), 34, 58 - (m.smile ?? 0) * 12);
  if (p.cry) for (const d of [-1, 1]) { const k = (t * 0.45 + (d > 0 ? 0.5 : 0)) % 1; alpha(c, p.cry * Math.sin(k * Math.PI), () => tear(c, d * 56, 14 + k * 74, 8)); }
  if (p.hat) at(c, 60, -92, 0.8, 0.45, () => partyHat(c));
}
export function ginger(c: C, x: number, y: number, s: number, p: BossPose): void {
  const { t } = p, br = sin(t, 2.2, 3), sq = p.sq ?? 1, H = p.hands ?? [[-128, -120], [126, -120]], cook = (x0: number, x1: number) => lin(c, x0, 0, x1, 0, '#e89c58', '#c4713a', '#8a4424');
  at(c, x, y, [((p.face ?? 1) * s) / Math.sqrt(sq), s * sq], 0, () => { c.save(); c.rotate(p.lean ?? 0);
    c.beginPath(); c.moveTo(-66, -238); c.quadraticCurveTo(0, -262, 66, -238); c.bezierCurveTo(130 + sin(t, 2, 6), -130, 142 + sin(t, 1.6, 12), -60, 128 + sin(t, 1.6, 15), -6); for (let i = 1; i < 6; i++) c.lineTo(128 - i * 43 + sin(t + i, 2, 6), i % 2 ? -30 : -4); c.bezierCurveTo(-142 + sin(t, 1.5, 12), -60, -130, -130, -66, -238); c.fillStyle = lin(c, 0, -240, 0, 0, '#c81d5a', '#7a0f4c', '#34083a'); c.fill();
    limb(c, -66, -206 + br, H[0][0], H[0][1], 56, '#bd6c38', '#7a3a20', 0.16); dot(c, H[0][0], H[0][1], 31, '#c4713a');
    c.restore(); for (const d of [-1, 1]) { const fx = p.sit ? d * 44 + 62 : d * 42, fy = p.sit ? -14 : -4; line(c, 62, '#7a3a20', d * 38, -84, d * 40 + (p.sit ? 34 : 0), p.sit ? -78 : -50, fx, fy - 26); line(c, 52, cook(-60, 80), d * 38, -86, d * 40 + (p.sit ? 34 : 0), p.sit ? -80 : -52, fx, fy - 28); icing(c, 6, fx - 25, fy - 24, fx, fy - 13, fx + 25, fy - 24); }
    c.save(); c.rotate(p.lean ?? 0); c.beginPath(); c.moveTo(-62, -236 + br); c.quadraticCurveTo(0, -256 + br, 62, -236 + br); c.bezierCurveTo(98, -180, 96, -100, 74, -66); c.quadraticCurveTo(0, -44, -74, -66); c.bezierCurveTo(-96, -100, -98, -180, -62, -236 + br); c.fillStyle = cook(-90, 90); c.fill(); for (let i = 0; i < 18; i++) oval(c, (rnd(i) - 0.5) * 140, -230 + rnd(i * 3) * 165, 3, 2, 1, 'rgba(90,34,20,.4)');
    icing(c, 7, -70, -84, -46, -72, -24, -86, 0, -72, 24, -86, 46, -72, 70, -84); for (const [i, k] of ['#ff3d6e', '#3dc86a', '#3da0ff'].entries()) { dot(c, 3, -204 + i * 42, 15, '#5a1a1a'); dot(c, 2, -206 + i * 42, 13.5, rad(c, -3, -211 + i * 42, 20, '#fff', k, '#3a0a2a')); }
    at(c, 0, -320 + br * 1.5, 1, sin(t, 1.5, 0.014), () => gingerHead(c, p));
    if (p.cane) at(c, H[1][0], H[1][1], 1, -0.5, () => cane(c)); limb(c, 66, -206 + br, H[1][0], H[1][1], 56, '#cc7a40', '#8a4424', -0.16); dot(c, H[1][0], H[1][1], 32, '#d3813f'); icing(c, 6, H[1][0] - 26, H[1][1] - 22, H[1][0], H[1][1] - 12, H[1][0] + 26, H[1][1] - 22);
    c.restore(); });
}
export function cane(c: C): void { c.save(); c.beginPath(); c.moveTo(-150, -11); c.lineTo(120, -12); c.lineTo(218, 0); c.lineTo(120, 12); c.lineTo(-150, 11); c.closePath(); c.fillStyle = '#fff'; c.fill(); c.clip(); for (let i = -8; i < 12; i++) poly(c, [i * 34, -16, i * 34 + 17, -16, i * 34 + 2, 16, i * 34 - 15, 16], '#ff2f55'); c.fillStyle = lin(c, 0, -12, 0, 12, 'rgba(255,255,255,.55)', 'rgba(255,255,255,0)', 'rgba(60,0,50,.4)'); c.fillRect(-160, -14, 400, 28); c.restore(); }

/* ---------------------------------------------------------------- King Mallowmaw */
/** Standing on x, y. About 300 tall and 280 wide at size 1: he is nearly all face. */
export function mallow(c: C, x: number, y: number, s: number, p: BossPose): void {
  const { t } = p, h = p.heat ?? 1, o = p.open ?? 0, sq = p.sq ?? 1 + sin(t, 2.6, 0.018), m: Mood = { ...p, lid: Math.max(p.lid ?? 0, blink(t, 6)) }, tl = m.tilt ?? 0, [lx, ly] = m.look ?? [0, 0], H = p.hands ?? [[-176, -96], [178, -100]];
  if (h > 0.02) { glow(c, x, y - 160 * s, 330 * s, '255,120,30', h * 0.6); }
  at(c, x, y, [((p.face ?? 1) * s) / Math.sqrt(sq), s * sq], p.lean ?? 0, () => {
    if (h > 0.02) for (const [k, col] of [[1, 'rgba(255,80,20,.85)'], [0.72, 'rgba(255,170,40,.9)'], [0.42, 'rgba(255,245,170,.95)']] as [number, string][]) { c.fillStyle = col; c.beginPath(); c.moveTo(-138, -190); for (let i = 0; i <= 14; i++) { const fx = -138 + i * 19.7, f = (i % 2 ? 1 : 0.38) * (110 + wob(t * 5, i) * 60) * k * h * (1 - Math.abs(i - 7) / 11); c.quadraticCurveTo(fx - 10 + wob(t * 6, i) * 9, -262 - f * 0.4, fx + wob(t * 4, i) * 12, -262 - f); } c.lineTo(138, -190); c.closePath(); c.fill(); }
    if (p.arms !== false) { limb(c, -118, -130, H[0][0], H[0][1], 40, '#f6e6da', '#b98a86', 0.2); dot(c, H[0][0], H[0][1], 34, rad(c, H[0][0] - 9, H[0][1] - 11, 50, '#fff', '#f4dfd2', '#c08a78')); }
    const body = () => { c.beginPath(); c.moveTo(-128, -262); c.bezierCurveTo(-60, -290, 60, -290, 128, -262); c.bezierCurveTo(158, -210, 158, -70, 136, -20); c.bezierCurveTo(70, 10, -70, 10, -136, -20); c.bezierCurveTo(-158, -70, -158, -210, -128, -262); };
    body(); c.fillStyle = lin(c, -140, 0, 150, 0, '#ffffff', '#fff3ea', '#e9cbbb', '#b98a86'); c.fill(); c.save(); body(); c.clip();
    c.fillStyle = lin(c, 0, -285, 0, -120, '#7a3a1c', '#c4793e', 'rgba(236,190,130,.6)', 'rgba(255,240,225,0)'); c.fillRect(-170, -300, 340, 200); for (let i = 0; i < 26; i++) oval(c, (rnd(i) - 0.5) * 270, -272 + rnd(i * 3) * 70, 5 + rnd(i * 5) * 8, 4 + rnd(i) * 4, 0, 'rgba(80,32,14,.35)'); fog(c, 90, -20, 150, 80, '150,80,90', 0.35);
    // cracks that glow when he is burning
    for (const q of [[-134, -120, -100, -104, -112, -80, -84, -62], [128, -170, 104, -150, 116, -128, 92, -112], [-70, -262, -62, -238, -78, -222], [116, -60, 98, -44, 106, -26]]) { line(c, 9, `rgba(110,40,24,${0.4})`, ...q); if (h > 0.02) { alpha(c, h, () => { line(c, 10, '#ff7a1e', ...q); line(c, 4, '#fff3a0', ...q); }); } }
    c.restore(); line(c, 7, 'rgba(255,255,255,.8)', -118, -190, -132, -130, -124, -70);
    // a crown of biscuit points and cherries
    if ((p.helmet ?? 1) > 0) at(c, 0, -276, p.helmet ?? 1, sin(t, 1.8, 0.012), () => { for (let i = 0; i < 5; i++) { const cx = (i - 2) * 33, u = 46 - Math.abs(i - 2) * 9; poly(c, [cx - 19, 14, cx, -u, cx + 19, 14], lin(c, cx - 18, 0, cx + 18, 0, '#ffe3a0', '#e39a4a', '#8a4a24')); dot(c, cx, -u - 6, 9, rad(c, cx - 3, -u - 9, 13, '#ffd0d8', '#ff2f55', '#7a0a30')); } });
    for (const d of [-1, 1]) {
      const ex = d * 55, ey = -176, op = clamp(1 - (m.lid ?? 0)) * (p.eyes ?? 1); c.save(); c.beginPath(); c.ellipse(ex, ey, 38, 34, 0, 0, TAU); c.clip(); c.fillStyle = tl > 0.2 ? '#2a0c10' : '#3a1c26'; c.fillRect(ex - 44, ey - 44, 88, 88);
      if (p.eyes !== 0) { if (tl > 0.2) glow(c, ex, ey, 44, '255,120,20', 0.8); dot(c, ex + lx * 11, ey + ly * 8, 20, rad(c, ex + lx * 11, ey + ly * 8, 21, '#fffde0', '#ffd24a', tl > 0.2 ? '#ff6a10' : '#c98a3a')); oval(c, ex + lx * 13, ey + ly * 9, tl > 0.2 ? 5 : 10, 12, 0, '#2a0c10'); dot(c, ex + lx * 11 - 7, ey + ly * 8 - 8, 5.5, '#fff'); }
      const top = ey - 38 + 74 * (1 - op); poly(c, [ex - 48, ey - 90, ex + 48, ey - 90, ex + 48, top - d * tl * 18, ex - 48, top + d * tl * 18], '#dba877'); c.restore(); line(c, 15, '#5a2a18', ex - 37, ey - 44 - (m.brow ?? 0) * 13 + d * tl * 18, ex, ey - 50 - (m.brow ?? 0) * 13, ex + 37, ey - 44 - (m.brow ?? 0) * 13 - d * tl * 18);
    }
    if (tl > 0.15) { const hh = 34 + o * 46, top = -112; c.save(); c.beginPath(); c.moveTo(-88, top - 8); c.quadraticCurveTo(0, top + 16, 88, top - 8); c.quadraticCurveTo(74, top + hh, 0, top + hh + 8); c.quadraticCurveTo(-74, top + hh, -88, top - 8); c.closePath(); c.fillStyle = '#3a0a0a'; c.fill(); c.clip(); glow(c, 0, top + hh + 10, 90, '255,140,30', 0.9); oval(c, 0, top + hh + 4, 58, hh * 0.32, 0, '#ffb12e'); for (let i = 0; i < 9; i++) { const q = -80 + i * 20; poly(c, [q - 11, top - 14, q + 11, top - 14, q, top + 19], '#fff'); if (i % 2) poly(c, [q - 9, top + hh + 10, q + 9, top + hh + 10, q, top + hh - 12], '#ffe9d0'); } c.restore(); line(c, 5, '#7a3020', -88, top - 8, 0, top + 16, 88, top - 8); }
    else { for (const d of [-1, 1]) oval(c, d * 98, -128, 20, 12, 0, 'rgba(255,120,130,.45)'); at(c, 0, -108, 1, 0, () => mouth(c, 0, 0, 27, m, '#6a2a24')); }
    if (p.cry) for (const d of [-1, 1]) { const k = (t * 0.42 + (d > 0 ? 0.5 : 0)) % 1; alpha(c, p.cry * Math.sin(k * Math.PI), () => tear(c, d * 70, -140 + k * 80, 9)); }
    if (p.arms !== false) { if (p.cane) at(c, H[1][0], H[1][1], 1, 0.12, () => fork(c)); limb(c, 118, -134, H[1][0], H[1][1], 40, '#fff3ea', '#b98a86', -0.2); dot(c, H[1][0], H[1][1], 35, rad(c, H[1][0] - 9, H[1][1] - 11, 52, '#fff', '#f4dfd2', '#b97a68')); }
  });
}
export function fork(c: C): void { line(c, 17, '#7a1a44', 0, 90, 0, -10); line(c, 11, '#e23f78', 0, 90, 0, -10); line(c, 12, '#7f8bb0', 0, -8, 0, -190); line(c, 5, '#f4f8ff', -2, -8, -2, -190); for (const d of [-1, 0, 1]) { line(c, 11, '#8a96bc', 0, -186, d * 34, -196, d * 34, -290); line(c, 4, '#ffffff', d * 34 - 2, -205, d * 34 - 2, -286); } }

/* ---------------------------------------------------------------- Shogun Ramen */
/** Standing on x, y. About 330 tall at size 1. helmet: 1 is on, 0 is off. */
export function ramen(c: C, x: number, y: number, s: number, p: BossPose): void {
  const { t } = p, o = p.open ?? 0, m: Mood = { ...p, lid: Math.max(p.lid ?? 0, blink(t, 8)) }, tl = m.tilt ?? 0, [lx, ly] = m.look ?? [0, 0], sq = p.sq ?? 1 + sin(t, 2.8, 0.014), H = p.hands ?? [[-196, -130], [198, -130]], hm = p.helmet ?? 1;
  at(c, x, y, [((p.face ?? 1) * s) / Math.sqrt(sq), s * sq], p.lean ?? 0, () => {
    for (let i = 0; i < 6; i++) { const k = (t * 0.28 + rnd(i)) % 1; fog(c, (rnd(i * 3) - 0.5) * 220 + wob(t, i) * 24, -230 - k * 190, 34 + k * 60, 30 + k * 50, '255,244,232', 0.42 * Math.sin(k * Math.PI)); }
    const noodle = (x0: number, y0: number, q: P, bend: number) => { for (let i = 0; i < 4; i++) { const e = (i - 1.5) * 9; line(c, 10, '#b8742a', x0, y0 + e, (x0 + q[0]) / 2 + e, (y0 + q[1]) / 2 + bend + wob(t * 2, i) * 12 + 2, q[0], q[1] + e * 0.6); line(c, 7, i % 2 ? '#ffe9a8' : '#ffd878', x0, y0 + e, (x0 + q[0]) / 2 + e, (y0 + q[1]) / 2 + bend + wob(t * 2, i) * 12, q[0], q[1] + e * 0.6); } };
    if (p.arms !== false) { noodle(-128, -170, H[0], 52); if (p.cane) at(c, H[0][0], H[0][1], 1, -0.3, () => chop(c)); }
    box(c, -66, -24, 132, 26, 8, lin(c, -66, 0, 66, 0, '#b0222e', '#6a1024'));
    // what is in the bowl
    oval(c, 0, -206, 152, 36, 0, '#8a1a26'); oval(c, 0, -210, 140, 30, 0, lin(c, 0, -240, 0, -180, '#ffc46a', '#d97a24')); for (let i = 0; i < 15; i++) { const nx = -108 + i * 15.5; line(c, 9, i % 2 ? '#ffedb0' : '#f3c05c', nx, -208, nx + 12, -262 - (i % 3) * 13, nx + 30, -206); }
    at(c, 86, -236, 1, 0.2, () => { oval(c, 0, 0, 33, 26, 0, '#fff'); dot(c, 3, 1, 15, rad(c, -1, -4, 18, '#ffe27a', '#ff9a1e', '#e0700f')); }); at(c, -92, -238, 1, -0.2, () => { c.fillStyle = '#fff'; c.beginPath(); for (let i = 0; i <= 24; i++) { const a = (i / 24) * TAU, r = 27 + Math.sin(a * 9) * 3; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.fill(); c.strokeStyle = '#ff6a9a'; c.lineWidth = 5; c.beginPath(); for (let i = 0; i < 26; i++) c.lineTo(Math.cos(i * 0.42) * i * 0.72, Math.sin(i * 0.42) * i * 0.72); c.stroke(); }); poly(c, [-138, -214, -150, -292, -112, -298, -104, -214], lin(c, -150, 0, -104, 0, '#2f6a4a', '#123a2c'));
    const bowl = () => { c.beginPath(); c.moveTo(-156, -208); c.bezierCurveTo(-160, -110, -110, -30, -62, -16); c.lineTo(62, -16); c.bezierCurveTo(110, -30, 160, -110, 156, -208); c.quadraticCurveTo(0, -152, -156, -208); c.closePath(); };
    bowl(); c.fillStyle = lin(c, -150, -200, 130, -20, '#ff6a5a', '#d92638', '#8a1230', '#4a0a26'); c.fill(); c.save(); bowl(); c.clip();
    // the gold key pattern round the rim
    for (let i = -7; i <= 7; i++) { const kx = i * 23, ky = -182 + (1 - (i / 7) ** 2) * 26; line(c, 4, '#ffcf5e', kx - 8, ky + 8, kx - 8, ky - 8, kx + 8, ky - 8, kx + 8, ky + 5, kx - 1, ky + 5, kx - 1, ky); } fog(c, 120, -40, 110, 120, '40,0,30', 0.5); c.restore(); line(c, 9, '#ffcf5e', -156, -208, 0, -152, 156, -208); line(c, 6, 'rgba(255,255,255,.5)', -138, -160, -128, -100, -96, -58);
    for (const d of [-1, 1]) {
      const ex = d * 50, ey = -106, op = clamp(1 - (m.lid ?? 0)) * (p.eyes ?? 1); c.save(); c.beginPath(); c.ellipse(ex, ey, 31, 28, 0, 0, TAU); c.clip(); c.fillStyle = '#fff4e0'; c.fillRect(ex - 40, ey - 40, 80, 80); if (p.eyes !== 0) { dot(c, ex + lx * 11, ey + ly * 8, 15, rad(c, ex + lx * 11, ey + ly * 8, 16, '#ffd060', '#f07a1a', '#8a2a0a')); dot(c, ex + lx * 12, ey + ly * 8, tl > 0.2 ? 5 : 8, '#2a0810'); dot(c, ex + lx * 11 - 5, ey + ly * 8 - 6, 4, '#fff'); }
      const top = ey - 32 + 62 * (1 - op); poly(c, [ex - 40, ey - 70, ex + 40, ey - 70, ex + 40, top - d * tl * 15, ex - 40, top + d * tl * 15], '#c02034'); c.restore(); line(c, 14, '#2a0a18', ex - 34, ey - 36 - (m.brow ?? 0) * 12 + d * tl * 16, ex, ey - 42 - (m.brow ?? 0) * 12, ex + 34, ey - 36 - (m.brow ?? 0) * 12 - d * tl * 16);
    }
    if (tl > 0.15) { const top = -62, hh = 24 + o * 26; c.save(); c.beginPath(); c.moveTo(-58, top - 5); c.quadraticCurveTo(0, top + 9, 58, top - 5); c.quadraticCurveTo(46, top + hh, 0, top + hh + 4); c.quadraticCurveTo(-46, top + hh, -58, top - 5); c.closePath(); c.fillStyle = '#30060e'; c.fill(); c.clip(); oval(c, 0, top + hh, 30, hh * 0.4, 0, '#ff9a4a'); for (let i = 0; i < 8; i++) { const q = -52 + i * 15; poly(c, [q - 8, top - 8, q + 8, top - 8, q, top + 13], '#fffaf0'); } c.restore(); } else mouth(c, 0, -56, 20, m, '#3a0610');
    // the samurai helmet
    if (hm > 0.01) at(c, 0, -262 - (1 - hm) * 0 - (p.lift ?? 0), 1, (p.lift ?? 0) * 0.0016, () => helmet(c));
    if (p.arms !== false) { noodle(128, -170, H[1], 52); if (p.cane) at(c, H[1][0], H[1][1], 1, 0.3, () => chop(c)); dot(c, H[1][0], H[1][1], 15, '#ffd878'); }
  });
}
export function helmet(c: C): void {
  poly(c, [-120, 26, -146, 72, -108, 62, -92, 30], '#1f2a6a'); poly(c, [120, 26, 146, 72, 108, 62, 92, 30], '#141c4a'); c.beginPath(); c.moveTo(-122, 28); c.bezierCurveTo(-112, -84, 112, -84, 122, 28); c.quadraticCurveTo(0, 4, -122, 28); c.fillStyle = lin(c, -110, -60, 110, 30, '#6a7ce0', '#2c3a9a', '#111848'); c.fill(); for (let i = -3; i <= 3; i++) line(c, 3, 'rgba(255,214,110,.6)', i * 32, 16 - Math.abs(i) * -2, i * 24, -30, i * 7, -57); line(c, 10, '#ffcf5e', -124, 30, 0, 5, 124, 30);
  c.beginPath(); c.moveTo(-84, -104); c.bezierCurveTo(-60, -14, 60, -14, 84, -104); c.bezierCurveTo(44, -48, -44, -48, -84, -104); c.fillStyle = lin(c, -80, -100, 80, -20, '#fff3b0', '#ffc53d', '#b8690f'); c.fill(); dot(c, 0, -28, 17, '#7a0a1e'); dot(c, 0, -29, 14, rad(c, -4, -34, 20, '#ffd0d8', '#ff2f45', '#8a0a26'));
}
export function chop(c: C): void { poly(c, [-9, 130, 9, 130, 7, -170, 0, -262, -7, -170], lin(c, -9, 0, 9, 0, '#ffd9a0', '#c9793a', '#7a3a1c')); poly(c, [-7, -170, 7, -170, 0, -262], '#fff3d8'); for (const y of [96, 74, 52]) box(c, -10, y, 20, 9, 3, '#d92638'); }
/** A large piece of the Shattered Star. */
export function shard(c: C, x: number, y: number, s: number, r = 0, t = 0): void { glow(c, x, y, 95 * s, '255,220,120', 0.7); at(c, x, y, s, r + sin(t, 1.4, 0.08), () => { poly(c, [0, -62, 27, 6, 9, 50, -22, 34, -28, 4], lin(c, -28, -60, 28, 50, '#fffbe0', '#ffd94f', '#ff9a2a', '#d8641e')); poly(c, [0, -62, 27, 6, 0, 8], 'rgba(200,80,20,.28)'); poly(c, [0, -62, -28, 4, 0, 8], 'rgba(255,255,255,.42)'); c.strokeStyle = 'rgba(255,255,240,.95)'; c.lineWidth = 3; c.beginPath(); for (const [a, b] of [[0, -62], [27, 6], [9, 50], [-22, 34], [-28, 4]]) c.lineTo(a, b); c.closePath(); c.stroke(); }); }
void E; void lerp; void seg;

/* ---------------------------------------------------------------- Queen Frostbite */
/** Standing on x, y. About 360 tall at size 1. helmet is her crown: 1 is on, 0 is off. heat melts the frost off her. */
export function frostbite(c: C, x: number, y: number, s: number, p: BossPose): void {
  const { t } = p, m: Mood = { ...p, lid: Math.max(p.lid ?? 0, blink(t, 11)) }, sq = p.sq ?? 1 + sin(t, 2.1, 0.01), warm = p.heat ?? 0, H = p.hands ?? [[-84, -128], [96, -150]], low = p.sit ? 44 : 0;
  at(c, x, y, [((p.face ?? 1) * s) / Math.sqrt(sq), s * sq], p.lean ?? 0, () => {
    // her cape, edged with snow
    c.beginPath(); c.moveTo(-34, -196 + low); c.bezierCurveTo(-112, -140, -132 + sin(t, 1.6, 8), -60, -146 + sin(t, 1.6, 12), 0); c.quadraticCurveTo(0, 22, 146 + sin(t, 1.9, 10), 0); c.bezierCurveTo(130, -60, 112, -140, 34, -196 + low); c.closePath(); c.fillStyle = lin(c, 0, -200, 0, 10, '#6a5ae0', '#3c2f9c', '#1d1658'); c.fill(); for (let i = 0; i <= 14; i++) dot(c, -146 + i * 20.8, 2 + Math.sin(i * 1.9) * 5, 13, i % 2 ? '#ffffff' : '#dcefff');
    // a gown of swirled soft ice cream
    const n = 6; for (let i = 0; i < n; i++) { const k = i / n, r = 112 - k * 84, gy = -14 - i * (25 - low * 0.12), col = i % 2 ? ['#ffffff', '#cfeaff', '#7fa8e8'] : ['#d4f4ff', '#8fd2fb', '#4a7cd4']; oval(c, sin(t * 2 + i, 1, 1.4), gy + 5, r, 23, -0.05, 'rgba(40,40,120,.35)'); oval(c, sin(t * 2 + i, 1, 1.4), gy, r, 23, -0.05, lin(c, -r, 0, r, 0, ...col)); line(c, 3.5, 'rgba(255,255,255,.75)', -r * 0.82, gy - 6, -r * 0.3, gy - 19, r * 0.3, gy - 17); }
    for (let i = 0; i < 11; i++) dot(c, -76 + i * 15.2, -26 - ((i * 37) % 70) * (1 - Math.abs(i - 5) / 8), 3.4, ['#ff9cc8', '#ffe27a', '#ffffff'][i % 3]);
    c.save(); c.translate(0, low);
    limb(c, -26, -184, H[0][0], H[0][1], 24, '#8fc8f8', '#3a58b8', 0.16); dot(c, H[0][0], H[0][1], 13, '#5a4ad0');
    box(c, -29, -202, 58, 56, 20, lin(c, -29, 0, 29, 0, '#bfeaff', '#6fa8f0', '#3a52b8')); for (let i = 0; i < 3; i++) dot(c, 0, -190 + i * 15, 4, '#ffe27a');
    // a fluffy collar
    for (let i = 0; i < 9; i++) dot(c, -44 + i * 11, -198 + Math.sin((i / 8) * Math.PI) * 12, 14, i % 2 ? '#ffffff' : '#e0f2ff');
    // head: whipped hair, piled up in a swirl
    at(c, 0, -250, 1, (p.lift ?? 0) + sin(t, 1.5, 0.014), () => {
      const hair = ['#ffffff', '#d8f0ff', '#8fb8f4']; for (const d of [-1, 1]) for (let i = 0; i < 4; i++) dot(c, d * (52 - i * 2), 4 + i * 17 + sin(t * 2 + i, 1, 2), 21 - i * 3.4, rad(c, d * (52 - i * 2) - 6, -4 + i * 17, 30, ...hair)); for (let i = 0; i < 4; i++) oval(c, sin(i * 2, 1, 5), -44 - i * 19, 50 - i * 12, 18, -0.12, lin(c, -50, 0, 50, 0, ...hair));
      const skin = warm > 0.5 ? ['#fff4ee', '#ffdcd4', '#d8a0b8'] : ['#f2fbff', '#c8e6fb', '#7f9fdc']; dot(c, 0, 0, 53, '#5a6ab8'); dot(c, 0, -1, 51, rad(c, -15, -20, 90, ...skin)); for (const d of [-1, 1]) fog(c, d * 32, 20, 16, 11, '255,130,170', 0.5 + warm * 0.35);
      c.fillStyle = lin(c, 0, -56, 0, -18, ...hair); c.beginPath(); c.moveTo(-54, -4); c.bezierCurveTo(-54, -64, 54, -64, 54, -4); c.quadraticCurveTo(40, -36, 8, -34); c.quadraticCurveTo(-30, -34, -54, -4); c.fill();
      for (const d of [-1, 1]) eye(c, d * 20, 2, 12.5, 15.5, -d, ['#7ae0ff', '#2a3ab0'], skin[1], m, '#2a2470'); brows(c, -20, 20, -21, 14, 6, '#4a5ab8', m); poly(c, [-3, 14, 3, 14, 0, 19], '#8fa8e0'); mouth(c, 0, 29, 13, m, '#4a2a80');
      if ((m.smile ?? 0) < 0.3 || (p.cry ?? 0)) { const cry = p.cry ?? 0; if (cry) for (const d of [-1, 1]) { const k = (t * 0.45 + (d > 0 ? 0.5 : 0)) % 1; alpha(c, cry * Math.sin(k * Math.PI), () => tear(c, d * 24, 16 + k * 40, 4.5)); } }
      if ((p.helmet ?? 1) > 0) at(c, 0, -52, 1, 0, () => crown(c, p.piece ?? 0, t));
    });
    // her sceptre: an ice lolly topped with a snowflake
    if (p.cane !== false) at(c, H[1][0], H[1][1], 1, 0.06 + (p.arms === false ? 0.2 : 0), () => sceptre(c, t));
    limb(c, 26, -184, H[1][0], H[1][1], 24, '#a8dcff', '#3a58b8', -0.16); dot(c, H[1][0], H[1][1], 13.5, '#6a5ae0'); c.restore();
  });
}
export function crown(c: C, piece: number, t: number): void { poly(c, [-44, 14, -52, -26, -32, -8, -24, -52, -9, -14, 0, -78, 9, -14, 24, -52, 32, -8, 52, -26, 44, 14, 0, 24], lin(c, -46, -60, 46, 20, '#ffffff', '#9fe4ff', '#4a78e0')); line(c, 4, 'rgba(255,255,255,.85)', -42, 8, 0, 18, 42, 8); if (piece) shard(c, 0, -10, 0.34 * piece, 0, t); }
export function sceptre(c: C, t: number): void { line(c, 10, '#7a4a3a', 0, 140, 0, -60); line(c, 5, '#f0c08a', -1, 140, -1, -60); glow(c, 0, -96, 74 + sin(t, 3, 6), '150,225,255', 0.7); at(c, 0, -96, 1, t * 0.5, () => { for (const [w, col] of [[11, '#4a86e0'], [5, '#ffffff']] as [number, string][]) for (let i = 0; i < 6; i++) at(c, 0, 0, 1, (i / 6) * TAU, () => { line(c, w, col, 0, 0, 0, -40); line(c, w * 0.8, col, -11, -34, 0, -23, 11, -34); }); }); }
