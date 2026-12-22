import { asMusic, noise, now, pad, sfx, sweep, syllable, tone } from '../audio';
import type { Who } from './player';

const ROOT = 523.25, hz = (n: number, root = ROOT) => root * 2 ** (n / 12);
/** Glint's tune: [note, beats]. It gets grander every time she remembers something. */
export const GLINT: [number, number][] = [[0, 1], [4, 1], [7, 2], [12, 1], [11, 1], [7, 2], [9, 1], [5, 1], [4, 1], [2, 1], [0, 4]];
/** Bitter's tune is hers, played backwards. */
export const BITTER: [number, number][] = [...GLINT].reverse();
const CHORDS = [[0, 4, 7], [0, 4, 9], [-3, 0, 5], [-5, 2, 7]];

/** stage 0 is a tiny music box; stage 3 is the whole orchestra. */
export const glintTune = (stage: number, beat = 0.34, vol = 1, from = 0): void => asMusic(() => playGlint(stage, beat, vol, from));
function playGlint(stage: number, beat: number, vol: number, from: number): void {
  let t = now() + 0.03 + from, b = 0;
  for (const [n, d] of GLINT) {
    tone(hz(n + 12), beat * d * 2.4, 'sine', 0.13 * vol, 1, t); tone(hz(n + 24), beat * d * 1.2, 'sine', 0.035 * vol, 1, t);
    if (stage > 0) tone(hz(n), beat * d * 1.8, 'triangle', 0.07 * vol, 1, t);
    if (stage > 1) tone(hz(n - 5), beat * d * 1.6, 'triangle', 0.05 * vol, 1, t);
    if (stage > 2) { tone(hz(n - 12), beat * d * 1.5, 'sawtooth', 0.035 * vol, 1, t); if (b % 4 === 0) { tone(82, 0.9, 'sine', 0.4 * vol, 0.7, t); noise(0.5, 0.1 * vol, 6000, t); } }
    t += beat * d; b += d;
  }
  if (stage > 0) CHORDS.forEach((c, i) => pad(c.map((n) => hz(n - 12)), beat * 5, (0.022 + stage * 0.009) * vol, stage > 2 ? 'sawtooth' : 'triangle', now() + from + i * beat * 4));
}
/** The same notes, backwards, low, and cold. */
export const bitterTune = (beat = 0.36, vol = 1): void => asMusic(() => playBitter(beat, vol));
function playBitter(beat: number, vol: number): void {
  let t = now() + 0.03;
  for (const [n, d] of BITTER) { tone(hz(n - 24), beat * d * 1.9, 'triangle', 0.17 * vol, 0.985, t); tone(hz(n - 12) * 1.01, beat * d * 1.7, 'sine', 0.05 * vol, 0.97, t); t += beat * d; }
  pad([hz(-36), hz(-33), hz(-29)], beat * 17, 0.07 * vol, 'sawtooth', 0, 420);
}
export const warm = (notes: number[], dur: number, vol = 0.035): void => asMusic(() => pad(notes.map((n) => hz(n - 12)), dur, vol));
export const cold = (dur: number, vol = 0.06): void => asMusic(() => pad([65.4, 77.8, 98], dur, vol, 'sawtooth', 0, 380));
/** Noises that go with things happening on screen. */
export const fx = {
  boom: () => { tone(74, 1.6, 'sine', 0.95, 0.3); tone(118, 0.5, 'triangle', 0.5, 0.3); noise(0.9, 0.8, 220); noise(0.25, 0.6, 1800); },
  crack: () => { noise(0.09, 1, 3200); noise(0.2, 0.7, 1500, now() + 0.07); tone(1900, 0.12, 'square', 0.1, 0.2); },
  whoosh: (d = 0.7, v = 0.4) => sweep(300, 2600, d, v), fall: (d = 2) => { tone(1500, d, 'sine', 0.13, 0.22); sweep(3000, 500, d, 0.12); },
  rumble: (d = 2, v = 0.7) => { sweep(60, 110, d, v, 0.8); tone(42, d, 'sawtooth', 0.09, 1.3); }, wind: (d = 5, v = 0.13) => sweep(420, 760, d, v, 2.5), fire: (d = 3, v = 0.3) => sweep(700, 480, d, v, 0.7),
  hiss: () => sweep(6000, 1600, 1.8, 0.4, 0.7), thud: () => { tone(100, 0.3, 'sine', 0.7, 0.4); noise(0.12, 0.4, 300); }, step: () => { tone(140, 0.07, 'sine', 0.16, 0.6); noise(0.05, 0.12, 900); },
  bonk: () => { tone(620, 0.13, 'triangle', 0.5, 0.45); tone(1250, 0.3, 'sine', 0.2, 0.9); noise(0.06, 0.4, 1600); }, boing: sfx.boing, pop: () => { tone(420, 0.08, 'sine', 0.4, 2.4); }, clink: () => { tone(2100, 0.3, 'sine', 0.12); tone(3170, 0.2, 'sine', 0.07); },
  chime: (up = 0) => [0, 4, 7, 12, 16].forEach((n, i) => tone(hz(n + 12 + up), 0.9, 'sine', 0.1, 1, now() + i * 0.07)), out: (i = 0) => { tone(hz(7 - i * 3 - 12), 0.8, 'triangle', 0.22, 0.6); noise(0.3, 0.12, 700); },
  heart: () => { tone(58, 0.16, 'sine', 0.7, 0.7); tone(52, 0.2, 'sine', 0.5, 0.7, now() + 0.24); }, gate: () => { fx.boom(); tone(190, 0.8, 'square', 0.09, 0.5); }, slam: sfx.slam, sniff: () => sweep(1500, 3200, 0.35, 0.1, 3), bubble: () => { for (let i = 0; i < 4; i++) tone(140 + Math.random() * 160, 0.12, 'sine', 0.22, 2.1, now() + i * 0.11); },
  word: (i = 0) => { tone(105 + i * 7, 0.35, 'sawtooth', 0.2, 0.45); noise(0.18, 0.5, 420); }, gong: () => { for (const f of [98, 147.6, 233, 311]) tone(f, 2.6, 'triangle', 0.16, 0.985); noise(0.6, 0.22, 900); }, title: () => { fx.boom(); [0, 4, 7, 12, 16, 19].forEach((n) => tone(hz(n - 12), 2.4, 'triangle', 0.11)); fx.chime(12); },
};
/** Everybody mumbles in their own voice. */
const VOICE: Record<Who, { f: number; type: OscillatorType; vowel: number; vol: number; pace: number; wild: number }> = {
  glint: { f: 720, type: 'triangle', vowel: 2600, vol: 0.2, pace: 0.105, wild: 0.32 }, bitter: { f: 82, type: 'sawtooth', vowel: 520, vol: 0.14, pace: 0.19, wild: 0.07 },
  jett: { f: 330, type: 'sawtooth', vowel: 1500, vol: 0.07, pace: 0.105, wild: 0.2 }, luna: { f: 440, type: 'triangle', vowel: 1700, vol: 0.18, pace: 0.16, wild: 0.24 }, pip: { f: 300, type: 'square', vowel: 1100, vol: 0.05, pace: 0.13, wild: 0.07 }, bruno: { f: 150, type: 'sawtooth', vowel: 900, vol: 0.12, pace: 0.16, wild: 0.12 },
  ziggy: { f: 520, type: 'square', vowel: 2100, vol: 0.05, pace: 0.085, wild: 0.34 }, coco: { f: 215, type: 'triangle', vowel: 1000, vol: 0.22, pace: 0.15, wild: 0.1 },
  gingerdread: { f: 125, type: 'sawtooth', vowel: 1000, vol: 0.13, pace: 0.15, wild: 0.16 }, mallowmaw: { f: 98, type: 'sawtooth', vowel: 760, vol: 0.16, pace: 0.18, wild: 0.14 }, ramen: { f: 138, type: 'square', vowel: 860, vol: 0.08, pace: 0.14, wild: 0.18 }, frostbite: { f: 262, type: 'triangle', vowel: 1500, vol: 0.2, pace: 0.16, wild: 0.2 },
};
/** One mumbled noise for each bit of a word. */
export const syllables = (text: string): number => Math.max(1, (text.toLowerCase().match(/[aeiouy]+/g) ?? []).length);
export const talkTime = (who: Who, text: string): number => syllables(text) * VOICE[who].pace;
export function mumble(who: Who, text: string, soft = 1): void {
  const v = VOICE[who], n = syllables(text), up = /\?\W*$/.test(text), loud = /[A-Z]{3}|!/.test(text) ? 1.12 : 1;
  for (let i = 0; i < n; i++) { const k = i / Math.max(1, n - 1), end = i === n - 1; syllable(v.f * loud * (1 + Math.sin(i * 2.3 + n) * v.wild) * (up ? 0.94 + k * 0.3 : 1.06 - k * 0.14), end ? (up ? 1.3 : 0.8) : 1 + Math.sin(i * 1.7) * 0.12, v.pace * (end ? 1.5 : 0.86), v.type, v.vol * soft, v.vowel * (0.75 + Math.abs(Math.sin(i * 1.9)) * 0.6), now() + 0.02 + i * v.pace); }
  if (who === 'bitter') sweep(2600, 1500, n * v.pace + 0.4, 0.13, 1.5);
}
