import { describe, expect, it } from 'vitest';
import { HEROES } from '../src/heroes';
import { LEVELS } from '../src/level';
import { STORIES, firstName, storyFor, twoLines } from '../src/story';

describe.each(LEVELS)('the story before $name', (l) => {
  it('has 2 or 3 panels of one or two short sentences', () => {
    const s = STORIES[l.id];
    expect(s.length).toBeGreaterThanOrEqual(2); expect(s.length).toBeLessThanOrEqual(3);
    for (const p of s) { expect(p.words.length, p.words).toBeLessThanOrEqual(95); expect(p.words.match(/[.!?]+”?(?=\s[A-Z“]|$)/g)!.length, p.words).toBeLessThanOrEqual(2); }
  });
  it('names whichever hero you picked', () => {
    for (const h of HEROES) for (const p of storyFor(l.id, h)) { expect(p.words).not.toContain('{'); for (const o of HEROES) if (o !== h) expect(p.words).not.toContain(firstName(o) + '’'); }
  });
});
it('puts one sentence on each line when the words are long', () => {
  expect(twoLines('Two pieces were safe. Then the tiny star went dark and fell asleep.')).toBe('Two pieces were safe.\nThen the tiny star went dark and fell asleep.');
  expect(twoLines('Short one. Fine.')).toBe('Short one. Fine.');
});
it('never uses the same picture twice', () => { const all = Object.values(STORIES).flat().map((p) => p.picture); expect(new Set(all).size).toBe(all.length); });
it('turns a hero’s full name into a first name', () => expect(HEROES.map(firstName)).toEqual(['Jett', 'Luna', 'Pip', 'Bruno']));
