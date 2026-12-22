import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flyOut, pickTarget, throwAt } from '../src/aim';
import { BEFORE, remember, toLevel } from '../src/film/library';
import { HEROES, heartsFor, heroById } from '../src/heroes';
import { LEVELS } from '../src/level';
import { USUAL, readSettings } from '../src/settings';
import { titleLine } from '../src/words';

describe('Ziggy\'s boomerang', () => {
  const w = heroById('ziggy').disc!, me = { x: 0, y: 0 };
  const closest = (to: { x: number; y: number } | null, from = me) => { const d = throwAt(from, 1, to, w); let best = Infinity, far = 0; for (let i = 0; i < 200; i++) { const on = flyOut(d, to, w, 1 / 60); if (to) best = Math.min(best, Math.hypot(to.x - d.x, to.y - d.y)); far = Math.max(far, d.x); if (!on) break; } return { best, far, y: d.y }; };
  it.each([['above', { x: 220, y: -200 }], ['below', { x: 220, y: 190 }], ['level', { x: 330, y: 0 }], ['far away', { x: 590, y: 0 }]])('hits somebody %s', (_, t) => {
    expect(pickTarget(me, 1, [t], w.range)).toBe(t); expect(closest(t).best).toBeLessThan(30);
  });
  it('curves after a target that moves', () => { const to = { x: 260, y: 0 }, d = throwAt(me, 1, to, w); let best = Infinity; for (let i = 0; i < 60; i++) { to.y -= 3; flyOut(d, to, w, 1 / 60); best = Math.min(best, Math.hypot(to.x - d.x, to.y - d.y)); } expect(best).toBeLessThan(45); });
  it('aims less far than Luna', () => { expect(pickTarget(me, 1, [{ x: 620, y: 0 }], w.range)).toBeNull(); expect(pickTarget(me, 1, [{ x: 620, y: 0 }])).not.toBeNull(); });
  it('flies straight with nobody to aim at, then stops to come home', () => { const f = closest(null); expect(f.y).toBeCloseTo(0); expect(f.far).toBeGreaterThan(560); expect(f.far).toBeLessThan(660); });
  it('does not say he has no aim assist', () => expect(HEROES.flatMap((h) => h.cons)).not.toContain('No aim assist'));
});
describe('hearts', () => {
  it('start full, with Coco\'s extra one included', () => { for (const l of LEVELS) { expect(heartsFor(heroById('coco'), l.lives)).toBe(l.lives + 1); expect(heartsFor(heroById('jett'), l.lives)).toBe(l.lives); } });
});
it('counts its own heroes and levels on the title screen', () => { expect(titleLine()).toContain(`${HEROES.length} heroes`); expect(titleLine()).toContain(`${LEVELS.length} levels`); });
describe('settings', () => {
  it('start with everything on', () => expect(readSettings(null)).toEqual(USUAL));
  it('remember what you chose', () => { const s = { music: 4, sound: 0, mute: true, shake: false }; expect(readSettings(JSON.stringify(s))).toEqual(s); });
  it('ignore broken values', () => { expect(readSettings('{"music":99,"sound":"loud","shake":0}')).toEqual({ music: 10, sound: 10, mute: false, shake: true }); expect(readSettings('oops')).toEqual(USUAL); });
});
describe('films before levels', () => {
  beforeEach(() => vi.stubGlobal('location', { search: '' })); afterEach(() => vi.unstubAllGlobals());
  it('play every single time, even when you have seen them', () => {
    for (const l of LEVELS) { const start = vi.fn(), s = { scene: { start } } as never; remember(BEFORE[l.id], 'jett'); toLevel(s, 'jett', l.id); toLevel(s, 'jett', l.id); expect(start.mock.calls.map((c) => [c[0], c[1].ids])).toEqual([['film', [BEFORE[l.id]]], ['film', [BEFORE[l.id]]]]); }
  });
});
