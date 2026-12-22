import { change, onChange, settings } from './settings';

/** All sound is made live with Web Audio: no sound files. */
let ctx: AudioContext | null = null;
let master: GainNode;
/** Where new sounds go: straight out, or through the film's own volume so a skipped film falls silent. */
let out: AudioNode;
let film: GainNode | null = null;
/** Music and sounds each have their own volume. */
let tunes: GainNode, sounds: GainNode, filmTunes: GainNode | null = null;
let quiet = false;
let timer = 0;
let step = 0;
let nextAt = 0;
export type Tune = 'menu' | 'peaks' | 'gingerdread' | 'volcano' | 'mallowmaw' | 'sakura' | 'ramen' | 'frost' | 'frostbite' | 'dark' | 'bitter';
let tune: Tune = 'menu';
/** The boss is furious: faster, louder and higher. */
let fury = false;
export function furious(on: boolean): void { if (on !== fury) { fury = on; if (on) sfx.geyser(); } }

export function unlock(): void {
  if (!ctx) {
    try { ctx = new AudioContext(); } catch { return; }
    master = ctx.createGain();
    master.connect(ctx.destination); tunes = ctx.createGain(); sounds = ctx.createGain(); tunes.connect(master); sounds.connect(master); volumes(); onChange(volumes);
    out = film ?? sounds;
  }
  void ctx.resume();
}
function volumes(): void { if (!ctx) return; const s = settings(); master.gain.value = s.mute ? 0 : 0.5; tunes.gain.value = (s.music / 10) ** 1.5; sounds.gain.value = (s.sound / 10) ** 1.5; }
export function toggleMute(): boolean { change({ mute: !settings().mute }); return settings().mute; }
/** Anything played inside this counts as music, so the music volume changes it. */
export function asMusic(f: () => void): void { if (!ctx) { f(); return; } const was = out; out = film ? filmTunes! : tunes; try { f(); } finally { out = was; } }
export const now = (): number => ctx?.currentTime ?? 0;
export const running = (): boolean => ctx?.state === 'running';
/** Stops the background music until music() is called again. */
export function hush(): void { quiet = true; }
/** Films get their own volume, so everything still ringing can fade away when they end. */
export function openFilm(): void { hush(); if (!ctx) return; film = ctx.createGain(); film.connect(sounds); filmTunes = ctx.createGain(); filmTunes.connect(tunes); out = film; }
export function closeFilm(): void { const all = [film, filmTunes]; film = filmTunes = null; out = sounds; if (!ctx) return; for (const f of all) if (f) { f.gain.setTargetAtTime(0, ctx.currentTime, 0.07); setTimeout(() => f.disconnect(), 500); } }
export function tone(f: number, dur: number, type: OscillatorType, vol: number, slide = 1, at = 0): void {
  if (!ctx) return;
  const t = at || ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (slide !== 1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.02);
}
export function noise(dur: number, vol: number, freq: number, at = 0): void {
  if (!ctx) return;
  const t = at || ctx.currentTime, n = Math.floor(ctx.sampleRate * dur), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = vol;
  s.connect(f).connect(g).connect(out);
  s.start(t);
}
export const sfx = {
  jump: () => tone(330, 0.16, 'triangle', 0.25, 1.9),
  double: () => { tone(520, 0.18, 'triangle', 0.25, 2); noise(0.12, 0.2, 5000); },
  star: () => { tone(1050, 0.1, 'sine', 0.18); tone(1570, 0.16, 'sine', 0.14, 1, ctx ? ctx.currentTime + 0.05 : 0); },
  swing: () => noise(0.14, 0.35, 2600),
  bolt: () => { noise(0.3, 0.4, 3200); tone(1500, 0.3, 'sawtooth', 0.09, 0.2); },
  zap: () => { tone(760, 0.2, 'sine', 0.22, 2.2); tone(1140, 0.16, 'triangle', 0.1, 1.8); },
  ice: () => { tone(1500, 0.22, 'sine', 0.16, 0.5); noise(0.12, 0.2, 7000); },
  clue: () => { tone(622, 0.5, 'sine', 0.12, 0.94); tone(440, 0.8, 'sine', 0.1, 0.9, ctx ? ctx.currentTime + 0.12 : 0); },
  hit: () => { noise(0.12, 0.6, 900); tone(190, 0.12, 'square', 0.12, 0.5); },
  hurt: () => tone(300, 0.3, 'sawtooth', 0.18, 0.3),
  pop: () => { for (let i = 0; i < 9; i++) noise(0.05, 0.6, 1500 + Math.random() * 5000, ctx ? ctx.currentTime + i * 0.03 : 0); tone(160, 0.4, 'sawtooth', 0.2, 3); },
  boing: () => tone(180, 0.32, 'sine', 0.4, 3),
  check: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.25, 'triangle', 0.18, 1, ctx ? ctx.currentTime + i * 0.08 : 0)),
  slam: () => { tone(90, 0.5, 'sine', 0.7, 0.35); noise(0.35, 0.6, 300); },
  warn: () => tone(880, 0.12, 'square', 0.08, 1.4),
  beam: () => { tone(300, 0.7, 'sine', 0.2, 2.6); tone(450, 0.7, 'triangle', 0.08, 2.6); },
  petal: () => [659, 880, 988, 1319, 1760].forEach((f, i) => tone(f, 0.45, 'sine', 0.2, 1, ctx ? ctx.currentTime + i * 0.07 : 0)),
  geyser: () => { noise(0.7, 0.35, 700); tone(110, 0.6, 'sawtooth', 0.1, 2.4); },
  power: () => [392, 523, 659, 880, 1047].forEach((f, i) => tone(f, 0.2, 'square', 0.07, 1, ctx ? ctx.currentTime + i * 0.05 : 0)),
  win: () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, 0.4, 'triangle', 0.22, 1, ctx ? ctx.currentTime + i * 0.13 : 0)),
};

/** A slow, soft chord that swells and fades. */
export function pad(freqs: number[], dur: number, vol: number, type: OscillatorType = 'triangle', at = 0, cut = 1400): void {
  if (!ctx) return;
  const t = at || ctx.currentTime, g = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.35); g.gain.setValueAtTime(vol, t + dur * 0.6); g.gain.linearRampToValueAtTime(0.0001, t + dur); f.connect(g).connect(out);
  for (const q of freqs) for (const d of [-4, 5]) { const o = ctx.createOscillator(); o.type = type; o.frequency.value = q; o.detune.value = d; o.connect(f); o.start(t); o.stop(t + dur + 0.05); }
}
/** Wind, rumbles and whooshes: noise that slides from one pitch to another. */
export function sweep(from: number, to: number, dur: number, vol: number, q = 1.2, at = 0): void {
  if (!ctx) return;
  const t = at || ctx.currentTime, n = Math.floor(ctx.sampleRate * dur), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = b; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.4); g.gain.linearRampToValueAtTime(0.0001, t + dur); s.connect(f).connect(g).connect(out); s.start(t);
}
/** One syllable of a mumble: a buzz shaped by a mouth opening and closing. */
export function syllable(f: number, to: number, dur: number, type: OscillatorType, vol: number, vowel: number, at: number): void {
  if (!ctx) return;
  const o = ctx.createOscillator(), a = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); o.frequency.linearRampToValueAtTime(f * to, at + dur);
  a.type = 'lowpass'; a.Q.value = 5; a.frequency.setValueAtTime(vowel * 0.6, at); a.frequency.linearRampToValueAtTime(vowel * 1.5, at + dur * 0.4); a.frequency.linearRampToValueAtTime(vowel * 0.7, at + dur);
  g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(vol, at + dur * 0.2); g.gain.linearRampToValueAtTime(vol * 0.7, at + dur * 0.7); g.gain.linearRampToValueAtTime(0.0001, at + dur); o.connect(a).connect(g).connect(out); o.start(at); o.stop(at + dur + 0.02);
}

/**
 * A tune is four bars of sixteen steps. Notes are semitones above the root; a dot is a rest.
 * lead is the melody, bass and kick say which steps they play on.
 */
interface Song { step: number; root: number; chords: number[][]; lead: string[]; voice: OscillatorType; vol: number; bass: number[]; bassVoice: OscillatorType; arp: number[]; kick: number[]; snare: number[]; hat: number }
const SONGS: Record<Tune, Song> = {
  // dreamy and slow
  menu: { step: 0.2, root: 261.6, chords: [[0, 4, 7, 11], [-3, 0, 4, 7], [-7, -3, 0, 4], [-5, -1, 2, 5]], voice: 'sine', vol: 0.13, bassVoice: 'triangle', bass: [0, 8], arp: [2, 4, 6, 10, 12, 14], kick: [0], snare: [], hat: 0,
    lead: ['7 . . . 11 . . 12 11 . 7 . 4 . . .', '9 . . . 7 . . 4 7 . . . . . . .', '9 . . . 12 . . 14 16 . 14 . 12 . . .', '11 . . . 14 . . 12 11 . . . 7 . . .'] },
  // bright and bouncy
  peaks: { step: 0.17, root: 261.6, chords: [[0, 4, 7, 11], [-3, 0, 4, 7], [-7, -3, 0, 4], [-5, -1, 2, 7]], voice: 'triangle', vol: 0.1, bassVoice: 'triangle', bass: [0, 6, 8, 14], arp: [0, 3, 6, 8, 11, 14], kick: [0, 4, 8, 12], snare: [4, 12], hat: 2,
    lead: ['12 . . 11 12 . 7 . . . 4 . 7 . . .', '9 . . 7 9 . 12 . . . 9 . 7 . . .', '9 . . 12 16 . 14 . 12 . . . 9 . . .', '11 . 12 . 14 . . . 11 . . . 7 . . .'] },
  // urgent
  gingerdread: { step: 0.13, root: 293.7, chords: [[0, 3, 7, 11], [0, 3, 8, 12], [-2, 2, 5, 8], [-5, -1, 2, 7]], voice: 'square', vol: 0.045, bassVoice: 'sawtooth', bass: [0, 2, 4, 6, 8, 10, 12, 14], arp: [0, 3, 6, 11], kick: [0, 4, 8, 12], snare: [4, 12], hat: 2,
    lead: ['12 . . 11 12 . . . 15 . 14 . 12 . . .', '12 . . 11 12 . . . 20 . 19 . 15 . . .', '14 . . 12 14 . . . 17 . 15 . 14 . . .', '11 . 14 . 19 . 17 . 14 . 11 . 7 . . .'] },
  // a rolling, mysterious groove for the volcano
  volcano: { step: 0.15, root: 220, chords: [[0, 3, 7, 10], [-4, 0, 3, 7], [-9, -5, 0, 3], [-2, 2, 5, 8]], voice: 'triangle', vol: 0.13, bassVoice: 'sawtooth', bass: [0, 3, 6, 8, 11, 14], arp: [2, 5, 10, 13], kick: [0, 6, 8, 14], snare: [4, 12], hat: 1,
    lead: ['12 . 15 . 19 . . 17 15 . . . 12 . 15 .', '20 . . 19 17 . 15 . 17 . . . . . . .', '19 . . . 15 . 17 . 19 . 22 . 24 . . .', '22 . . 20 19 . 17 . 14 . . . 11 . . .'] },
  // a giant, stomping march that gets silly at the end of each line
  mallowmaw: { step: 0.125, root: 146.8, chords: [[0, 3, 7, 12], [0, 3, 6, 12], [-4, 0, 3, 8], [-5, -1, 2, 5]], voice: 'sawtooth', vol: 0.06, bassVoice: 'square', bass: [0, 4, 8, 12, 14], arp: [2, 6, 10, 14], kick: [0, 3, 8, 11], snare: [4, 12, 15], hat: 1,
    lead: ['12 . 12 . 15 . 12 . 18 . 17 . 15 . . .', '12 . 12 . 15 . 12 . 21 . 20 . 18 . 15 .', '20 . 19 . 20 . 24 . 20 . 15 . 12 . . .', '19 . 18 19 . 18 19 . 23 . 19 . 14 11 7 .'] },
  // koto-like plucks on an old Japanese scale
  sakura: { step: 0.18, root: 220, chords: [[0, 2, 7, 12], [-4, 0, 3, 8], [-5, 2, 7, 8], [0, 3, 7, 12]], voice: 'triangle', vol: 0.15, bassVoice: 'triangle', bass: [0, 8, 14], arp: [2, 3, 6, 10, 11, 14], kick: [0, 8, 11], snare: [12], hat: 4,
    lead: ['12 . 14 . 15 . . . 14 12 . 8 7 . . .', '8 . 12 . 14 . 15 . 19 . . . 15 14 . .', '20 . 19 . 15 . 14 . 15 . 14 12 8 . . .', '7 . 8 . 12 . 14 . 12 . . . . . . .'] },
  // sleigh bells and a twinkly music box
  frost: { step: 0.16, root: 293.7, chords: [[0, 4, 7, 12], [-3, 0, 4, 9], [-7, -3, 0, 5], [-5, -1, 2, 7]], voice: 'sine', vol: 0.16, bassVoice: 'triangle', bass: [0, 6, 8, 14], arp: [0, 2, 4, 6, 8, 10, 12, 14], kick: [0, 8], snare: [4, 12], hat: 2,
    lead: ['12 . 16 . 19 . 16 . 24 . 23 . 19 . . .', '21 . 19 . 16 . 12 . 16 . . . 14 . 12 .', '17 . 21 . 24 . 21 . 28 . 26 . 24 . . .', '23 . 19 . 23 . 26 . 19 . . . 14 . 11 .'] },
  // a wild, icy waltz that keeps spinning faster
  frostbite: { step: 0.122, root: 185, chords: [[0, 3, 7, 12], [-4, 0, 3, 8], [-2, 2, 5, 10], [-5, -1, 2, 7]], voice: 'triangle', vol: 0.13, bassVoice: 'sawtooth', bass: [0, 3, 6, 9, 12], arp: [1, 2, 4, 5, 7, 8, 10, 11, 13, 14], kick: [0, 3, 6, 9, 12], snare: [4, 10], hat: 1,
    lead: ['12 . . 19 . . 24 . 23 24 . 19 15 . 12 .', '20 . . 24 . . 27 . 26 24 . 20 15 . 12 .', '22 . . 26 . . 29 . 27 26 . 22 17 . 14 .', '23 . 26 . 31 . 29 26 23 . 19 . 17 14 11 .'] },
  // Glint's tune backwards, slow and half asleep
  dark: { step: 0.18, root: 220, chords: [[0, 3, 7, 10], [-4, 0, 3, 7], [-7, -4, 0, 5], [-5, -2, 2, 7]], voice: 'sine', vol: 0.16, bassVoice: 'triangle', bass: [0, 10], arp: [2, 6, 8, 12, 15], kick: [0, 10], snare: [], hat: 4,
    lead: ['12 . . . 14 . 15 . . . 17 . . . 19 .', '20 . . . 19 . . . 15 . . . 12 . . .', '17 . . 15 14 . . . 12 . . . 8 . . .', '7 . . . 10 . 14 . 12 . . . . . . .'] },
  // everybody else's tunes, all stolen and tangled up
  bitter: { step: 0.116, root: 174.6, chords: [[0, 3, 7, 12], [-2, 2, 5, 10], [-4, 0, 3, 8], [-5, -1, 2, 7]], voice: 'sawtooth', vol: 0.055, bassVoice: 'square', bass: [0, 3, 6, 8, 10, 12, 14], arp: [1, 4, 7, 9, 13, 15], kick: [0, 4, 6, 8, 12, 14], snare: [4, 12], hat: 1,
    lead: ['12 . . 11 12 . 15 . 19 . 18 . 15 . 12 .', '14 . 14 . 17 . 14 . 22 . 21 . 17 . 14 .', '20 . 19 . 20 19 15 . 12 . 15 . 20 . 24 .', '23 . 26 . 23 . 19 . 17 . 14 . 11 . 7 .'] },
  // big taiko drums and a fast, sneaky melody
  ramen: { step: 0.118, root: 164.8, chords: [[0, 2, 7, 12], [0, 3, 8, 12], [-4, 0, 3, 8], [-5, 2, 7, 8]], voice: 'sawtooth', vol: 0.06, bassVoice: 'square', bass: [0, 3, 6, 8, 11, 14], arp: [4, 7, 12, 15], kick: [0, 2, 3, 6, 8, 10, 11], snare: [4, 12, 14], hat: 2,
    lead: ['12 . 12 14 15 . 14 . 12 . 8 . 7 . . .', '12 . 12 14 15 . 19 . 20 . 19 . 15 . . .', '24 . 20 . 19 . 20 19 15 . 14 . 15 . 12 .', '19 . 20 . 19 15 14 . 12 . 14 . 8 7 . .'] },
};
const hz = (root: number, semis: number) => root * 2 ** (semis / 12);
function schedule(): void { if (ctx && !quiet) asMusic(play); }
function play(): void {
  if (!ctx) return;
  if (nextAt < ctx.currentTime) nextAt = ctx.currentTime + 0.05;
  while (nextAt < ctx.currentTime + 0.25) {
    const t = SONGS[tune], bar = Math.floor(step / 16), s = step % 16, chord = t.chords[bar % 4], at = nextAt, L = t.step * (fury ? 0.87 : 1);
    if (t.bass.includes(s)) tone(hz(t.root, chord[0]) / (t.root > 200 ? 4 : 2), L * 1.9, t.bassVoice, t.bassVoice === 'triangle' ? 0.24 : 0.08, 1, at);
    if (t.arp.includes(s)) tone(hz(t.root, chord[(s * 3 + bar) % 4]) * 2, L * 2, 'sine', 0.06, 1, at);
    const n = t.lead[bar % 4].split(' ')[s];
    // the melody rests every third time round, so it never gets tiring
    if (n !== '.' && Math.floor(bar / 4) % 3 !== 2) tone(hz(t.root, Number(n)), L * 2.6, t.voice, t.vol, 1, at);
    if (fury) { if (s % 2 === 0) tone(hz(t.root, chord[0]) / 4, L * 1.2, 'sawtooth', 0.07, 1, at); if (n !== '.') tone(hz(t.root, Number(n)) * 2, L * 1.6, 'square', 0.022, 1, at); if (s % 4 === 2) noise(0.06, 0.12, 5200, at); }
    if (t.kick.includes(s)) tone(125, 0.13, 'sine', 0.32, 0.35, at);
    if (t.snare.includes(s)) noise(0.11, 0.17, 1800, at);
    if (t.hat && s % t.hat === 0) noise(0.03, s % 4 === 2 ? 0.09 : 0.045, 8000, at);
    nextAt += L; step++;
  }
}
export function music(m: Tune): void {
  if (tune !== m || quiet) step = 0;
  quiet = false;
  tune = m; fury = false;
  if (!timer) timer = window.setInterval(schedule, 80);
}
