import { describe, expect, it } from 'vitest';
import { HEROES, heroById } from '../src/heroes';
import { LEVELS } from '../src/level';
import { SUPER, WEAK, experts, power, weakness } from '../src/weak';

describe('boss weaknesses', () => {
  it('gives every boss exactly two heroes to fear, with a reason each', () => {
    for (const l of LEVELS) { expect(experts(l.boss), l.boss).toHaveLength(2); for (const w of WEAK[l.boss]) { expect(w.why.length).toBeGreaterThan(8); expect(w.why.length).toBeLessThan(40); } }
  });
  it('gives every hero at least one boss they are super against', () => { for (const h of HEROES) expect(LEVELS.some((l) => weakness(l.boss, h.id)), h.name).toBe(true); });
  it('makes super hits stronger, and leaves everybody else alone', () => {
    expect(power('frostbite', 'coco', 2)).toBe(2 * SUPER); expect(power('frostbite', 'luna', 2)).toBe(2);
    expect(SUPER).toBeGreaterThan(1.2); expect(SUPER).toBeLessThan(2);
  });
});
describe('Ziggy and Coco', () => {
  const ziggy = heroById('ziggy'), coco = heroById('coco');
  it('throws a boomerang that turns round before it leaves the screen', () => { const d = ziggy.disc!, far = d.speed ** 2 / (2 * d.slow); expect(far, 'reaches everybody it can lock on to').toBeGreaterThanOrEqual(d.range); expect(far).toBeLessThan(660); expect(ziggy.wand).toBeNull(); });
  it('jumps higher than anybody else', () => { for (const h of HEROES) if (h !== ziggy) expect(h.jump).toBeLessThan(ziggy.jump); });
  it('gives only Coco an extra heart, and gentler hits than the other blades', () => { for (const h of HEROES) expect(h.extra).toBe(h === coco ? 1 : 0); for (const id of ['jett', 'bruno']) { const h = heroById(id); expect(coco.damage / coco.cooldown).toBeLessThan(h.damage / h.cooldown); } });
});
