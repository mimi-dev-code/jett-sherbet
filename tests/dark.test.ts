import { describe, expect, it } from 'vitest';
import { DARK, HUES, lookOf } from '../src/dark';
import { HELP, journey, TRIP } from '../src/journey';
import * as L from '../src/level';
import { filmById } from '../src/film/films';
import { HEROES } from '../src/heroes';

describe('The Faded World', () => {
  const kinds = new Set(DARK.foes.map((f) => f.kind)), last = (x: number) => x > 256 && x < DARK.arena;
  it('is the last and hardest level', () => {
    const frost = L.LEVELS.find((l) => l.id === 'frost')!; expect(L.LEVELS.at(-1)).toBe(DARK); expect(DARK.training).toBe(false);
    expect(DARK.foes.length).toBeGreaterThan(frost.foes.length); expect(DARK.hearts.length).toBeLessThanOrEqual(frost.hearts.length + 1); // the Snow Cone drops one too
    expect(DARK.checkpoints.length).toBeLessThanOrEqual(frost.checkpoints.length); expect(DARK.len).toBeGreaterThan(frost.len);
  });
  it('uses an idea from every other level, then mixes them', () => {
    for (const k of ['gummy', 'sour', 'mallow', 'cinder', 'ninja', 'samurai', 'scoop', 'flake'] as const) expect(kinds.has(k), k).toBe(true);
    for (const [name, all] of Object.entries({ jellies: DARK.jellies, beams: DARK.beams, geysers: DARK.geysers, movers: DARK.movers, icicles: DARK.icicles })) { expect(all!.some((o) => !last(o.x)), name + ' taught first').toBe(true); expect(all!.some((o) => last(o.x)), name + ' in the mix').toBe(true); }
    expect(new Set(DARK.ground.map((g) => lookOf(DARK, g)))).toEqual(new Set(['peaks', 'volcano', 'sakura', 'frost']));
  });
  it('has one lost colour for every hue, spread along the way', () => { expect(DARK.petals.length).toBe(HUES.length); const xs = DARK.petals.map((p) => p.x); expect(xs).toEqual([...xs].sort((a, b) => a - b)); for (let i = 1; i < xs.length; i++) expect(xs[i] - xs[i - 1]).toBeGreaterThan(40); });
  it('leaves the other levels looking like themselves', () => { for (const l of L.LEVELS) if (l !== DARK) for (const g of l.ground) expect(lookOf(l, g)).toBe(l.theme); });
});
describe('helping Glint reach him', () => {
  it('takes her a steady half a minute if you keep her safe', () => { let k = 0, t = 0; while (k < 1 && t < 200) { k = journey(k, 1 / 60, false); t += 1 / 60; } expect(k).toBe(1); expect(t).toBeCloseTo(TRIP.seconds, 0); expect(t).toBeLessThan(45); });
  it('stops her when something bumps into her, but never sends her away', () => { expect(journey(0.5, 1, true)).toBe(0.5); });
  it('brings back every old boss, one at a time, before she gets there', () => { expect(HELP.map((h) => h.who)).toEqual(L.LEVELS.slice(0, -1).map((l) => l.boss)); for (let i = 1; i < HELP.length; i++) expect(HELP[i].at).toBeGreaterThan(HELP[i - 1].at + 0.1); expect(HELP.at(-1)!.at).toBeLessThan(0.9); for (const h of HELP) expect(h.says.length).toBeLessThan(42); });
});
describe('the ending', () => {
  const says = (id: string) => filmById(id)!.shots.flatMap((s) => s.say ?? []);
  it('lets every hero say something of their own', () => { for (const id of ['dark-in', 'ending']) for (const l of says(id)) if (typeof l.text !== 'string') expect(new Set(HEROES.map((h) => (l.text as Record<string, string>)[h.id])).size).toBe(HEROES.length); expect(says('dark-in').some((l) => l.who === 'friend')).toBe(true); });
  it('has words on screen long enough to read', () => { for (const id of ['dark-in', 'ending', 'credits']) for (const l of says(id)) for (const t of typeof l.text === 'string' ? [l.text] : Object.values(l.text)) expect(l.d, t).toBeGreaterThan(t.length * 0.062); });
});
