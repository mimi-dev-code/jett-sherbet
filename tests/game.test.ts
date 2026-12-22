import { describe, expect, it } from 'vitest';
import { HERO, MOVE, TILE } from '../src/config';
import { Jumper, stepVx } from '../src/movement';
import * as L from '../src/level';

const under = (x: number, y: number) => L.ground.some((g) => g.y === y && x >= g.x && x <= g.x + g.w);

describe('level', () => {
  it('can be finished, and every platform can be reached', () => {
    expect(L.reachable().size).toBe(L.ground.length + L.platforms.length);
  });
  it('assumes less jumping power than the physics gives', () => {
    const h = (MOVE.jump ** 2 + MOVE.doubleJump ** 2) / (2 * MOVE.gravity) / TILE;
    expect(h).toBeGreaterThan(5);
    expect((MOVE.speed * (2 * MOVE.jump)) / MOVE.gravity / TILE).toBeGreaterThan(7);
  });
  it('can cross every main gap without double jump, so being flat never traps you', () => {
    const main = [...L.ground, ...L.platforms].sort((a, b) => a.x - b.x);
    for (let i = 1; i < L.ground.length; i++) {
      const g = L.ground[i];
      expect(main.some((s) => s.x < g.x && s.y - g.y <= 3 && g.x - (s.x + s.w) <= 5)).toBe(true);
    }
  });
  it('puts foes, spikes, jellies and checkpoints on solid ground', () => {
    for (const f of L.foes.filter((f) => f.kind === 'gummy')) {
      expect(under(f.x - f.range, f.y) && under(f.x + f.range, f.y), `gummy ${f.x}`).toBe(true);
    }
    for (const s of L.spikes) expect(under(s.x, s.y) && under(s.x + s.w, s.y)).toBe(true);
    for (const c of [...L.checkpoints, ...L.jellies]) expect(under(c.x, c.y)).toBe(true);
  });
  it('never puts a checkpoint on spikes or next to a foe', () => {
    for (const c of L.checkpoints) {
      for (const s of L.spikes) expect(c.x < s.x - 1 || c.x > s.x + s.w + 1).toBe(true);
      for (const f of L.foes.filter((f) => f.kind === 'gummy')) expect(Math.abs(f.x - c.x) - f.range).toBeGreaterThan(1);
    }
  });
});

describe('movement', () => {
  it('reaches top speed and stops', () => {
    let v = 0;
    for (let i = 0; i < 30; i++) v = stepVx(v, 1, MOVE.speed, true, 1 / 60);
    expect(v).toBe(MOVE.speed);
    for (let i = 0; i < 30; i++) v = stepVx(v, 0, MOVE.speed, true, 1 / 60);
    expect(v).toBe(0);
  });
  it('allows one jump and one double jump', () => {
    const j = new Jumper();
    expect(j.update(0.016, true, true, true)).toBe('jump');
    expect(j.update(0.016, false, true, true)).toBe('double');
    expect(j.update(0.016, false, true, true)).toBe('none');
  });
  it('forgives late and early presses', () => {
    const late = new Jumper();
    late.update(0.016, true, false, true);
    expect(late.update(0.05, false, true, true)).toBe('jump');
    const early = new Jumper();
    early.update(0.016, false, true, false);
    expect(early.update(0.05, true, false, false)).toBe('jump');
  });
  it('blocks the double jump while flat', () => {
    const j = new Jumper();
    j.update(0.016, true, true, false);
    expect(j.update(0.016, false, true, false)).toBe('none');
  });
});

it('keeps the hero balanced: fragile, and slower after the special', () => {
  expect(HERO.hearts).toBeLessThanOrEqual(3);
  expect(MOVE.flatSpeed).toBeLessThan(MOVE.speed * 0.7);
});
