import { describe, expect, it } from 'vitest';
import { HEROES } from '../src/heroes';
import { LEVELS, stars } from '../src/level';
import { SCARVES, TRAILS, UPGRADES, boosts, buyUpgrade, nextCost, owns, readWallet, wear } from '../src/wallet';

const rich = () => readWallet('{"stars":5000}');
describe('the star jar', () => {
  it('starts empty, or with a gift for levels already beaten', () => { expect(readWallet(null).stars).toBe(0); expect(readWallet(null, 90)).toMatchObject({ stars: 90, gift: 90 }); });
  it('survives being saved and opened again', () => { const w = wear(buyUpgrade(rich(), 'pip', 'might')!, 'gold')!; expect(readWallet(JSON.stringify(w))).toEqual(w); });
  it('ignores broken or cheeky saves', () => {
    expect(readWallet('oops').stars).toBe(0); expect(readWallet('{"stars":-9}').stars).toBe(0);
    const w = readWallet('{"stars":5,"up":{"jett":{"might":99},"bob":{"might":1}},"own":["nope"],"scarf":"gold","trail":"nope"}');
    expect(w.up).toEqual({ jett: { might: 3 } }); expect(w.own).toEqual([]); expect(w.scarf).toBe('classic'); expect(w.trail).toBe('none');
  });
});
describe('the shop', () => {
  it('takes the right number of stars, for that hero only', () => { const w = buyUpgrade(rich(), 'luna', 'might')!; expect(w.stars).toBe(5000 - UPGRADES[0].cost[0]); expect(boosts(w, 'luna').might).toBeCloseTo(1.1); expect(boosts(w, 'jett').might).toBe(1); });
  it('never lets you spend stars you do not have', () => { const w = readWallet('{"stars":10}'); for (const u of UPGRADES) expect(buyUpgrade(w, 'jett', u.id)).toBeNull(); expect(wear(w, 'gold')).toBeNull(); expect(w.stars).toBe(10); });
  it('stops at the top, and each step costs more', () => { for (const u of UPGRADES) { let w = rich(); u.cost.forEach((c, i) => { expect(nextCost(w, 'coco', u.id)).toBe(c); if (i) expect(c).toBeGreaterThan(u.cost[i - 1]); w = buyUpgrade(w, 'coco', u.id)!; }); expect(nextCost(w, 'coco', u.id)).toBeNull(); expect(buyUpgrade(w, 'coco', u.id)).toBeNull(); } });
  it('charges once for a scarf or trail, then it is yours', () => { const a = wear(rich(), 'rainbow')!, b = wear(wear(a, 'classic')!, 'rainbow')!; expect(owns(a, 'rainbow')).toBe(true); expect(b.stars).toBe(a.stars); expect(b.scarf).toBe('rainbow'); expect(wear(b, 'hearts')!.trail).toBe('hearts'); });
  it('keeps upgrades helpful, not overpowered', () => { let w = rich(); for (const h of HEROES) for (const u of UPGRADES) for (const _ of u.cost) w = { ...buyUpgrade({ ...w, stars: 9999 }, h.id, u.id)! }; for (const h of HEROES) { const b = boosts(w, h.id); expect(b.might).toBeLessThanOrEqual(1.31); expect(b.hearts).toBe(1); } });
  it('has something you can afford after one level, and a different name for everything', () => { expect(Math.min(...UPGRADES.map((u) => u.cost[0]))).toBeLessThan(stars(LEVELS[0]).length); const ids = [...SCARVES, ...TRAILS].map((s) => s.id); expect(new Set(ids).size).toBe(ids.length); });
});
