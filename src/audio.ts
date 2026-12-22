/** All sound is made live with Web Audio: no sound files. */
let ctx: AudioContext | null = null;
let master: GainNode;
let muted = false;
let timer = 0;
let step = 0;
let nextAt = 0;
let mood: 'calm' | 'boss' = 'calm';

export function unlock(): void {
  if (!ctx) {
    try { ctx = new AudioContext(); } catch { return; }
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  }
  void ctx.resume();
}
export function toggleMute(): boolean {
  muted = !muted;
  if (ctx) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
function tone(f: number, dur: number, type: OscillatorType, vol: number, slide = 1, at = 0): void {
  if (!ctx) return;
  const t = at || ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (slide !== 1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.02);
}
function noise(dur: number, vol: number, freq: number, at = 0): void {
  if (!ctx) return;
  const t = at || ctx.currentTime, n = Math.floor(ctx.sampleRate * dur), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = vol;
  s.connect(f).connect(g).connect(master);
  s.start(t);
}
export const sfx = {
  jump: () => tone(330, 0.16, 'triangle', 0.25, 1.9),
  double: () => { tone(520, 0.18, 'triangle', 0.25, 2); noise(0.12, 0.2, 5000); },
  star: () => { tone(1050, 0.1, 'sine', 0.18); tone(1570, 0.16, 'sine', 0.14, 1, ctx ? ctx.currentTime + 0.05 : 0); },
  swing: () => noise(0.14, 0.35, 2600),
  zap: () => { tone(760, 0.2, 'sine', 0.22, 2.2); tone(1140, 0.16, 'triangle', 0.1, 1.8); },
  ice: () => { tone(1500, 0.22, 'sine', 0.16, 0.5); noise(0.12, 0.2, 7000); },
  hit: () => { noise(0.12, 0.6, 900); tone(190, 0.12, 'square', 0.12, 0.5); },
  hurt: () => tone(300, 0.3, 'sawtooth', 0.18, 0.3),
  pop: () => { for (let i = 0; i < 9; i++) noise(0.05, 0.6, 1500 + Math.random() * 5000, ctx ? ctx.currentTime + i * 0.03 : 0); tone(160, 0.4, 'sawtooth', 0.2, 3); },
  boing: () => tone(180, 0.32, 'sine', 0.4, 3),
  check: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.25, 'triangle', 0.18, 1, ctx ? ctx.currentTime + i * 0.08 : 0)),
  slam: () => { tone(90, 0.5, 'sine', 0.7, 0.35); noise(0.35, 0.6, 300); },
  warn: () => tone(880, 0.12, 'square', 0.08, 1.4),
  win: () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, 0.4, 'triangle', 0.22, 1, ctx ? ctx.currentTime + i * 0.13 : 0)),
};

const CALM = [[261.6, 329.6, 392, 493.9], [220, 261.6, 329.6, 392], [174.6, 220, 261.6, 329.6], [196, 246.9, 293.7, 392]];
const BOSS = [[146.8, 174.6, 220, 277.2], [146.8, 174.6, 233.1, 293.7], [130.8, 164.8, 196, 233.1], [110, 138.6, 164.8, 220]];
function schedule(): void {
  if (!ctx) return;
  if (nextAt < ctx.currentTime) nextAt = ctx.currentTime + 0.05;
  while (nextAt < ctx.currentTime + 0.25) {
    const boss = mood === 'boss', len = boss ? 0.13 : 0.17, chord = (boss ? BOSS : CALM)[Math.floor(step / 16) % 4], s = step % 16;
    if (s % 8 === 0) tone(chord[0] / 2, len * 6, 'triangle', 0.22, 1, nextAt);
    if (boss && s % 4 === 2) tone(chord[0] / 2, len * 1.5, 'sawtooth', 0.07, 1, nextAt);
    if ([0, 3, 6, 8, 11, 14].includes(s)) tone(chord[(s * 3 + Math.floor(step / 16)) % 4] * 2, len * 2.4, boss ? 'square' : 'sine', boss ? 0.035 : 0.09, 1, nextAt);
    if (s % 4 === 0) tone(boss ? 120 : 100, 0.12, 'sine', 0.3, 0.4, nextAt);
    if (s % 8 === 4) noise(0.1, 0.16, 1800, nextAt);
    if (s % 2 === 1) noise(0.03, 0.07, 8000, nextAt);
    nextAt += len;
    step++;
  }
}
export function music(m: 'calm' | 'boss'): void {
  if (mood !== m) step = 0;
  mood = m;
  if (!timer) timer = window.setInterval(schedule, 80);
}
