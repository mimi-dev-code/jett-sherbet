import { describe, expect, it } from 'vitest';
import { FRIEND, crew, secretOf, starOf } from '../src/film/crew';
import { filmById } from '../src/film/films';
import { EXTRA_IDS } from '../src/film/library';
import { HEROES } from '../src/heroes';
import { LEVELS } from '../src/level';
import { PALS } from '../src/friendly';
import { hasWon, readFound, readRecords, winners, withClue, withWin } from '../src/records';

describe('the six friends', () => {
  it('are all in the story, whoever you pick', () => { for (const h of HEROES) { const c = crew(h.id); expect(c).toHaveLength(5); expect(c).not.toContain(h.id); expect(c[0]).toBe(FRIEND[h.id]); } });
  it('cheer you on in every level\'s films', () => { for (const f of ['peaks-in', 'peaks-out', 'volcano-in', 'volcano-out', 'sakura-in', 'finale', 'frost-in', 'frost-out']) expect(filmById(f)!.shots.some((s) => s.say?.some((l) => l.who === 'friend')), f).toBe(true); });
  it('each have a secret scene that stars them', () => { for (const h of HEROES) { const f = filmById(secretOf(h.id))!; expect(f.shots.flatMap((s) => s.say ?? []).every((l) => l.who === h.id)).toBe(true); expect(starOf(f.id)).toBe(h.id); } });
  it('has a film for every extra', () => { for (const id of EXTRA_IDS) expect(filmById(id), id).toBeTruthy(); for (const l of LEVELS) expect(EXTRA_IDS).toContain('pic-' + l.id); });
});
describe('who has beaten what', () => {
  it('keeps each hero\'s best time', () => { let r = withWin({}, 'world1', 'luna', 90); expect(r.best).toBe(true); r = withWin(r.records, 'world1', 'luna', 120); expect(r.best).toBe(false); expect(r.records.world1.luna).toBe(90); r = withWin(r.records, 'world1', 'luna', 80); expect(r.best).toBe(true); expect(r.records.world1.luna).toBe(80); expect(withWin(r.records, 'world1', 'pip', 200).best).toBe(true); });
  it('counts wins from before times were kept', () => { const r = readRecords('{"world1":{"jett":0}}'); expect(winners(r, 'world1')).toEqual(['jett']); expect(hasWon(r, 'jett')).toBe(true); expect(hasWon(r, 'coco')).toBe(false); expect(withWin(r, 'world1', 'jett', 99).records.world1.jett).toBe(99); });
  it('ignores broken saves', () => { expect(readRecords('nope')).toEqual({}); expect(readRecords('{"world1":{"jett":"fast","bob":3},"moon":{"jett":1}}')).toEqual({}); });
});
describe('clues', () => {
  it('add up over as many goes as you like, and never count twice', () => { let f = withClue({}, 'frost', 0); f = withClue(f, 'frost', 0); f = withClue(f, 'frost', 2); expect(f.frost).toEqual([0, 2]); expect(readFound(JSON.stringify(f))).toEqual(f); expect(readFound('{"frost":[0,0,7,"x"]}')).toEqual({ frost: [0] }); });
});
it('puts the friendly bosses on solid ground, in levels after their own', () => {
  for (const [id, all] of Object.entries(PALS)) { const i = LEVELS.findIndex((l) => l.id === id), l = LEVELS[i]; for (const p of all) { expect(l.ground.some((g) => p.x > g.x + 1 && p.x < g.x + g.w - 1 && g.y === p.y), `${p.who} in ${id}`).toBe(true); expect(LEVELS.findIndex((q) => q.boss === p.who)).toBeLessThan(i); } }
});
