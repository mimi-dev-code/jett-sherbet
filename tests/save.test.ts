import { describe, expect, it } from 'vitest';
import { CARD, cardX, clampSlide, fits, slack, slideTo } from '../src/cards';
import { LEVELS, levelById } from '../src/level';
import { type Run, isOpen, readRun, writeRun } from '../src/save';
import { fitView } from '../src/view';

const l = levelById('frost'), run: Run = { hero: 'luna', at: 4, taken: [0, 5, 190], stars: 40, petals: 2, time: 93.5, cone: true, met: false };
describe('carrying on where you left off', () => {
  it('remembers the checkpoint, stars, villagers and time', () => expect(readRun(l, writeRun(l, run))).toMatchObject(run));
  it('starts again if there is no save, a broken one, or one from an older map', () => {
    for (const bad of [null, '', '{', 'null', '[]', '{"at":2}']) expect(readRun(l, bad)).toBeNull();
    expect(readRun(levelById('sakura'), writeRun(l, run))).toBeNull(); expect(readRun({ ...l, len: l.len + 1 }, writeRun(l, run))).toBeNull();
    expect(readRun(l, writeRun(l, { ...run, at: 99 }))).toBeNull(); expect(readRun(l, writeRun(l, { ...run, time: NaN }))).toBeNull();
  });
});
describe('opening levels one at a time', () => {
  const open = (beaten: boolean[], any = false) => beaten.map((_, i) => isOpen(i, beaten, any));
  it('starts with only the first', () => expect(open([false, false, false, false])).toEqual([true, false, false, false]));
  it('opens the next one when you win', () => expect(open([true, false, false, false])).toEqual([true, true, false, false]));
  it('never shuts a level somebody has already beaten', () => expect(open([false, false, true, false])).toEqual([true, true, true, true]));
  it('opens everything with the switch', () => expect(open([false, false, false, false], true)).toEqual([true, true, true, true]));
});
it('shows every level card in full, however many levels there are and whatever the screen', () => {
  for (const [w, h] of [[667, 375], [844, 390], [1024, 768], [1440, 900], [1920, 1080]]) { const room = fitView(w, h).w - 32; for (const n of [LEVELS.length, 5, 6, 9]) {
    if (fits(n, room)) expect(slack(n, room)).toBe(0);
    for (let i = 0; i < n; i++) expect(Math.abs(cardX(i, n) + slideTo(i, n, room)) + CARD.w / 2, `${n} cards at ${w}`).toBeLessThanOrEqual(room / 2 + 0.01);
    expect(clampSlide(1e6, n, room)).toBe(slack(n, room));
  } }
});
