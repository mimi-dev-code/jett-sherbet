import { FONT } from '../config';
import type { HeroDef, HeroId } from '../heroes';
import { view } from '../view';
import * as audio from '../audio';
import { FRIEND } from './crew';
import { type C, E, alpha, clamp, seg } from './draw';
import { mumble, syllables, talkTime } from './score';

export type Who = 'glint' | 'bitter' | HeroId | 'gingerdread' | 'mallowmaw' | 'ramen' | 'frostbite';
/** Something said. 'hero' is whoever you picked; words can be different for each hero. */
export interface Line { at: number; who: Who | 'hero' | 'friend'; text: string | Record<HeroId, string>; /** seconds on screen */ d?: number }
/** 'friend' is the best friend of whoever you picked, and says their own words. */
export interface Frame { hero: HeroId; /** 0 to 1: how far open this character's mouth is right now */ talk(who: Who | 'hero' | 'friend'): number }
export interface Shot { d: number; draw(c: C, t: number, f: Frame): void; say?: Line[]; cues?: [number, () => void][]; /** seconds of fading from, or to, black */ fadeIn?: number; fadeOut?: number }
export interface Film { id: string; name: string; shots: Shot[]; /** which moment makes the best picture for the Movies page: [shot, seconds] */ still: [number, number] }

const COLOR: Record<Who, string> = { glint: '#ffe66b', bitter: '#c3d2ff', jett: '#8ff6ff', luna: '#ffb4ec', pip: '#c4f6ff', bruno: '#ffd28a', ziggy: '#e4ff6a', coco: '#ffd79a', gingerdread: '#ffb47a', mallowmaw: '#ffd9c4', ramen: '#ff9f8f', frostbite: '#a8d4ff' };
const NAME: Record<Who, string> = { glint: 'Glint', bitter: 'Bitter', jett: 'Jett', luna: 'Luna', pip: 'Pip', bruno: 'Bruno', ziggy: 'Ziggy', coco: 'Coco', gingerdread: 'Gingerdread', mallowmaw: 'Mallowmaw', ramen: 'Shogun Ramen', frostbite: 'Queen Frostbite' };
/** Long enough for a slow reader. */
export const readTime = (text: string): number => Math.max(1.9, 1 + text.length / 14);
export const words = (l: Line, h: HeroId): string => (typeof l.text === 'string' ? l.text : l.text[l.who === 'friend' ? FRIEND[h] : h]);
/** The black film bars at the top and bottom. The words sit in the bottom one, so they never cover the picture. */
export const BAR = { top: 54, bottom: 114 };
export const PICTURE = 720 - BAR.top - BAR.bottom;

/** One see-through canvas on top of the game, where films are drawn. */
class Screen {
  readonly el = document.createElement('canvas'); readonly c = this.el.getContext('2d')!; readonly skip = document.createElement('button');
  private detail = Math.min(2, window.devicePixelRatio || 1); private slow = 0; onSkip: (() => void) | null = null; onTap: (() => void) | null = null;
  constructor() {
    this.el.className = 'film'; this.el.hidden = true; this.skip.className = 'skip'; this.skip.innerHTML = matchMedia('(pointer: coarse)').matches ? 'SKIP ▶▶' : 'SKIP ▶▶ <small>Esc</small>'; this.skip.hidden = true; this.skip.tabIndex = -1;
    document.body.append(this.el, this.skip);
    this.el.addEventListener('pointerup', () => { audio.unlock(); this.onTap?.(); });
    this.skip.addEventListener('click', () => this.onSkip?.());
    // films get the keys first, so nothing in the game moves
    addEventListener('keydown', (e) => {
      if (this.el.hidden || e.metaKey || e.ctrlKey || e.key.toLowerCase() === 'f') return;
      e.stopImmediatePropagation(); if ([' ', 'ArrowUp', 'ArrowDown'].includes(e.key)) e.preventDefault(); if (e.repeat) return;
      audio.unlock(); if (e.key === 'Escape' || e.key.toLowerCase() === 's') this.onSkip?.(); else if (e.key.toLowerCase() === 'm') audio.toggleMute(); else if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') this.onTap?.();
    }, true);
  }
  open(skip: () => void, tap: () => void): void { this.onSkip = skip; this.onTap = tap; this.el.hidden = this.skip.hidden = false; }
  close(): void { this.onSkip = this.onTap = null; this.el.hidden = this.skip.hidden = true; }
  /** Gets ready to draw. Slower devices get a slightly less detailed picture, so films always run smoothly. */
  begin(ms: number): C {
    this.slow = clamp(this.slow + (ms > 26 ? 1 : -0.25), 0, 60); if (this.slow > 40 && this.detail > 0.8) { this.detail *= 0.8; this.slow = 0; }
    const w = innerWidth, h = this.el.clientHeight || innerHeight, k = Math.min(this.detail, 1920 / w), pw = Math.round(w * k), ph = Math.round(h * k);
    if (this.el.width !== pw || this.el.height !== ph) { this.el.width = pw; this.el.height = ph; }
    this.c.setTransform(pw / view.w, 0, 0, ph / view.h, 0, 0); this.c.clearRect(0, 0, view.w, view.h); this.c.lineCap = this.c.lineJoin = 'round'; return this.c;
  }
}
let made: Screen | null = null;
export const screen = (): Screen => (made ??= new Screen());

/** Splits words over lines that fit. */
function wrap(c: C, s: string, w: number): string[] { const out: string[] = []; let l = ''; for (const q of s.split(' ')) { const n = l ? l + ' ' + q : q; if (l && c.measureText(n).width > w) { out.push(l); l = q; } else l = n; } out.push(l); if (out.length === 2 && c.measureText(out[1]).width < w * 0.3) return wrap(c, s, w * 0.72); return out; }
export function subtitle(c: C, who: Who, text: string, a: number): void {
  const w = Math.min(1120, view.w - view.left - view.right - 80), size = 38, name = NAME[who] + ':  '; c.save(); c.font = `700 ${size}px ${FONT}`; c.textBaseline = 'middle'; c.textAlign = 'left';
  const ls = wrap(c, name + text, w), y = view.h - (view.h - 720) * 0.2 - BAR.bottom / 2 - view.bottom * 0.45 - ((ls.length - 1) * size * 1.14) / 2 + 2;
  alpha(c, a, () => ls.forEach((l, i) => { let x = view.w / 2 - c.measureText(l).width / 2; const ly = y + i * size * 1.14; c.lineWidth = 7; c.strokeStyle = '#08020f'; c.strokeText(l, x, ly); if (!i) { c.fillStyle = COLOR[who]; c.fillText(name, x, ly); x += c.measureText(name).width; l = l.slice(name.length); } c.fillStyle = '#fff'; c.fillText(l, x, ly); }));
  c.restore();
}
/** k is how far in the bars have slid. */
export function bars(c: C, k: number): void { const [t, b] = barSize(); c.fillStyle = '#05010c'; c.fillRect(0, 0, view.w, t * k); c.fillRect(0, view.h - b * k, view.w, b * k + 1); }
export const barSize = (): [number, number] => { const extra = view.h - 720; return [BAR.top + extra * 0.45, BAR.bottom + extra * 0.55]; };
/** Draws one shot into the space between the bars. x runs from -640 to 640 (more on wide phones), y from -276 to 276. */
export function drawShot(c: C, s: Shot, t: number, f: Frame): void {
  const [top] = barSize(); c.save(); c.beginPath(); c.rect(0, top, view.w, PICTURE); c.clip(); c.fillStyle = '#05010c'; c.fillRect(0, top, view.w, PICTURE); c.translate(view.w / 2, top + PICTURE / 2); s.draw(c, t, f); c.restore();
  const dark = Math.max(s.fadeIn ? 1 - seg(t, 0, s.fadeIn) : 0, s.fadeOut ? seg(t, s.d - s.fadeOut, s.d) : 0); if (dark) alpha(c, dark, () => { c.fillStyle = '#05010c'; c.fillRect(0, 0, view.w, view.h); });
}
/** Plays a film from start to finish. */
export class Projector {
  private i = 0; private t = 0; private fired = 0; private said = -1; private rush = -1; private started = 0; done = false;
  constructor(readonly film: Film, private hero: HeroDef) {}
  get shot(): Shot { return this.film.shots[this.i]; }
  get where(): string { return `${this.i}:${this.t.toFixed(2)}`; }
  /** Hurries along to the next thing somebody says, or the next shot. */
  hurry(): void { if (this.rush >= 0) return; const next = (this.shot.say ?? []).find((l) => l.at > this.t + 0.1); this.rush = next ? next.at : this.shot.d; }
  /** Jumps to a moment. Used for taking pictures. */
  seek(shot: number, t: number): void { this.i = shot; this.t = t; this.fired = (this.shot.cues ?? []).filter((q) => q[0] <= t).length; this.said = (this.shot.say ?? []).filter((q) => q.at <= t).length - 1; this.rush = -1; }
  step(dt: number): void {
    if (this.done) return; this.started += dt;
    this.t += dt * (this.rush >= 0 ? 7 : 1); if (this.rush >= 0 && this.t >= this.rush) { this.t = this.rush; this.rush = -1; }
    const s = this.shot, cues = s.cues ?? [], say = s.say ?? [];
    while (this.fired < cues.length && cues[this.fired][0] <= this.t) cues[this.fired++][1]();
    while (this.said + 1 < say.length && say[this.said + 1].at <= this.t) { const l = say[++this.said]; mumble(this.who(l), words(l, this.hero.id)); }
    if (this.t >= s.d) { if (this.i + 1 >= this.film.shots.length) { this.done = true; return; } this.i++; this.t = 0; this.fired = 0; this.said = -1; this.rush = -1; }
  }
  private who(l: Line): Who { return l.who === 'hero' ? this.hero.id : l.who === 'friend' ? FRIEND[this.hero.id] : l.who; }
  private line(): Line | null { const l = (this.shot.say ?? []).filter((q) => q.at <= this.t).pop(); return l && this.t < l.at + (l.d ?? readTime(words(l, this.hero.id))) ? l : null; }
  talk(who: Who | 'hero' | 'friend'): number { const l = this.line(); if (!l || l.who !== who) return 0; const w = this.who(l), text = words(l, this.hero.id), k = this.t - l.at, n = talkTime(w, text); return k > n ? 0 : Math.abs(Math.sin((k / n) * syllables(text) * Math.PI)) * 0.75 + 0.1; }
  draw(c: C): void {
    drawShot(c, this.shot, this.t, { hero: this.hero.id, talk: (w) => this.talk(w) }); const slide = this.i === 0 ? E.out(clamp(this.started / 0.5)) : 1; void slide; bars(c, 1);
    const l = this.line(); if (l) { const len = l.d ?? readTime(words(l, this.hero.id)); subtitle(c, this.who(l), words(l, this.hero.id), Math.min(1, (this.t - l.at) * 7, (l.at + len - this.t) * 7)); }
  }
}
