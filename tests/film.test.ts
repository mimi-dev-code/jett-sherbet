import { beforeAll, describe, expect, it } from 'vitest';
import { CHAT, CLUES } from '../src/chat';
import { AFTER, BEFORE, ENTRANCES, MOVIES } from '../src/film/library';
import { FILMS, filmById } from '../src/film/films';
import { readTime, words } from '../src/film/player';
import { useArt } from '../src/film/sets';
import { HEROES } from '../src/heroes';
import { LEVELS } from '../src/level';

/** A pretend canvas that complains if it is ever given a broken number. */
let bad: string[] = [];
const pretend = (): CanvasRenderingContext2D => new Proxy({} as Record<string, unknown>, {
  get: (t, k: string) => k in t ? t[k] : (...a: unknown[]) => { if (a.some((v) => typeof v === 'number' && !Number.isFinite(v))) bad.push(k); return k === 'measureText' ? { width: 100 } : k.startsWith('create') ? { addColorStop: () => undefined } : undefined; },
  set: (t, k: string, v) => { t[k] = v; return true; },
}) as unknown as CanvasRenderingContext2D;
beforeAll(() => { const canvas = () => ({ width: 10, height: 10, getContext: () => pretend() }); (globalThis as Record<string, unknown>).document = { createElement: canvas }; useArt(() => canvas() as unknown as HTMLCanvasElement); });

describe('films', () => {
  it('has every movie the game asks for', () => {
    for (const m of MOVIES) expect(m in ENTRANCES || !!filmById(m), m).toBe(true);
    for (const l of LEVELS) { expect(filmById(BEFORE[l.id])).toBeTruthy(); expect(filmById(AFTER[l.id])).toBeTruthy(); expect(ENTRANCES[l.boss].level).toBe(l.id); }
  });
  it.each(FILMS.map((f) => [f.id, f] as const))('%s: words stay up long enough to read, and nobody is cut off', (_, f) => {
    f.shots.forEach((s, i) => { const say = s.say ?? []; say.forEach((l, k) => { const until = Math.min(s.d, say[k + 1]?.at ?? s.d); for (const h of HEROES) { const w = words(l, h.id), need = readTime(w), shown = Math.min(l.d ?? need, until - l.at); expect(w.length).toBeGreaterThan(0); expect(shown, `${f.id} shot ${i + 1}: ${w}`).toBeGreaterThanOrEqual(need - 0.35); } }); });
  });
  it('gives every hero their own words', () => { for (const f of FILMS) for (const s of f.shots) for (const l of s.say ?? []) if (l.who === 'hero') expect(new Set(HEROES.map((h) => words(l, h.id))).size).toBe(HEROES.length); });
  it('keeps the opening to about 40 seconds', () => { const n = filmById('opening')!.shots.reduce((a, s) => a + s.d, 0); expect(n).toBeGreaterThan(35); expect(n).toBeLessThan(52); });
  it.each(FILMS.map((f) => [f.id, f] as const))('%s: draws every moment with every hero', (_, f) => {
    bad = []; for (const h of HEROES) f.shots.forEach((s) => { for (let k = 0; k <= 24; k++) s.draw(pretend(), (s.d * k) / 24, { hero: h.id, talk: () => 0.5 }); }); expect(bad).toEqual([]);
  });
});
describe('Glint and the clues', () => {
  it('hides three clues in every level, standing on the ground and out in the open', () => {
    for (const l of LEVELS) { const c = CLUES[l.id]; expect(c).toHaveLength(3); for (const q of c) { expect(l.ground.some((g) => q.x >= g.x + 1 && q.x <= g.x + g.w - 1 && g.y === q.y), `${l.id} ${q.x} on the ground`).toBe(true); expect(l.platforms.some((p) => q.x + 1.6 > p.x && q.x - 1.6 < p.x + p.w && p.y < q.y && p.y > q.y - 3.2), `${l.id} ${q.x} hidden by a platform`).toBe(false); expect(q.x, l.id).toBeLessThan(l.arena); } }
  });
  it('keeps everything Glint says short', () => { for (const all of Object.values(CHAT)) for (const s of all) expect(s.length).toBeLessThan(42); });
});
