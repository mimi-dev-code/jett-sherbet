import { describe, expect, it } from 'vitest';
import { AIM_RANGE, pickTarget, steer } from '../src/aim';
import { HERO, MOVE, TILE } from '../src/config';
import { HEROES, heroById } from '../src/heroes';

describe('heroes', () => {
  it('all jump well enough to finish the level', () => {
    for (const h of HEROES) {
      expect(h.jump ** 2 / (2 * MOVE.gravity) / TILE, h.name).toBeGreaterThan(3.2);
      expect((h.speed * 2 * h.jump) / MOVE.gravity / TILE, h.name).toBeGreaterThan(5.5);
      expect((h.jump ** 2 + h.doubleJump ** 2) / (2 * MOVE.gravity) / TILE, h.name).toBeGreaterThan(5.5);
    }
  });
  it('have pros and cons, and nobody is best at everything', () => {
    const top = Math.max(...HEROES.map((h) => h.speed)), dps = (h: (typeof HEROES)[0]) => h.damage / h.cooldown, power = Math.max(...HEROES.map(dps));
    for (const h of HEROES) { expect(h.speed === top && dps(h) === power).toBe(false); if (h.wand) expect(dps(h)).toBeLessThan(power * 0.7); }
  });
  it('keeps Pip about as strong as Luna, but never better in every way', () => {
    const pip = heroById('pip'), luna = heroById('luna'), rate = (h: typeof pip) => h.damage / h.cooldown;
    expect(rate(pip)).toBeGreaterThanOrEqual(rate(luna));
    expect(rate(pip)).toBeLessThan(rate(luna) * 1.15);
    expect(pip.wand!.speed).toBeGreaterThan(luna.wand!.speed * 0.9);
    expect(pip.wand!.speed).toBeLessThan(luna.wand!.speed);
  });
  it('get an extra heart for the boss', () => expect(HERO.bossHearts).toBe(4));
  it('falls back to Jett for unknown names', () => expect(heroById('nobody').id).toBe('jett'));
});
describe('aim assist', () => {
  const me = { x: 0, y: 0 };
  it('picks the closest target in front, never one behind', () => {
    expect(pickTarget(me, 1, [{ x: 400, y: 0 }, { x: 200, y: 50 }, { x: -60, y: 0 }])).toEqual({ x: 200, y: 50 });
    expect(pickTarget(me, 1, [{ x: -60, y: 0 }])).toBeNull();
    expect(pickTarget(me, -1, [{ x: -60, y: 0 }])).toEqual({ x: -60, y: 0 });
  });
  it('ignores targets that are too far away', () => expect(pickTarget(me, 1, [{ x: AIM_RANGE + 10, y: 0 }])).toBeNull());
  it('curves a ball onto its target', () => {
    let x = 0, y = 0, v = { vx: 700, vy: 0 }, close = Infinity;
    for (let i = 0; i < 60; i++) { v = steer(v.vx, v.vy, { x: 350 - x, y: -160 - y }, 6, 1 / 60); x += v.vx / 60; y += v.vy / 60; close = Math.min(close, Math.hypot(350 - x, -160 - y)); }
    expect(close).toBeLessThan(20);
    expect(Math.hypot(v.vx, v.vy)).toBeCloseTo(700);
  });
});
