import { describe, expect, it } from 'vitest';
import { HERO, MOVE, TILE } from '../src/config';
import { Jumper, stepVx } from '../src/movement';
import * as L from '../src/level';
import { medal } from '../src/save';

const under = (l: L.Level, x: number, y: number) => l.ground.some((g) => g.y === y && x >= g.x && x <= g.x + g.w);

describe.each(L.LEVELS)('level $name', (l) => {
  it('can be finished, and every platform can be reached', () => {
    expect(L.reachable(l).size).toBe(L.nodes(l).length);
  });
  it('lets you go back for anything you missed, and puts petals within reach', () => {
    const all = L.nodes(l);
    if (l.petals.length) for (let i = 0; i < all.length; i++) expect(L.reachable(l, i).size, `from ${all[i].x},${all[i].y}`).toBe(all.length);
    for (const p of l.petals) expect(L.surfaces(l).some((s) => p.x > s.x && p.x < s.x + s.w && s.y - p.y > 0 && s.y - p.y < 3)).toBe(true);
    for (const p of l.petals) expect(p.x).toBeLessThan(l.arena);
  });
  it('lets wands shoot from everywhere you can stand, even under a floating island', () => {
    for (const s of l.ground) for (let x = s.x + 0.5; x < s.x + s.w; x++) expect(L.insideGround(l, x, s.y - 1), `${x},${s.y}`).toBe(false);
    for (const s of l.ground) expect(L.insideGround(l, s.x + 1, s.y + 0.5)).toBe(true);
  });
  it('assumes less jumping power than the physics gives', () => {
    const h = (MOVE.jump ** 2 + MOVE.doubleJump ** 2) / (2 * MOVE.gravity) / TILE;
    expect(h).toBeGreaterThan(5);
    expect((MOVE.speed * (2 * MOVE.jump)) / MOVE.gravity / TILE).toBeGreaterThan(7);
  });
  it('can cross every main gap without double jump, so being flat never traps you', () => {
    const main = L.nodes(l).sort((a, b) => a.x - b.x);
    for (let i = 1; i < l.ground.length; i++) {
      const g = l.ground[i];
      expect(main.some((s) => s.x < g.x && s.hi - g.y <= 3 && g.x - (s.x + s.w) <= 5)).toBe(true);
    }
  });
  it('puts foes, spikes, jellies and checkpoints on solid ground', () => {
    for (const f of l.foes.filter((f) => L.walks(f.kind))) {
      expect(under(l, f.x - f.range, f.y) && under(l, f.x + f.range, f.y), `gummy ${f.x}`).toBe(true);
    }
    for (const s of l.spikes) expect(under(l, s.x, s.y) && under(l, s.x + s.w, s.y)).toBe(true);
    for (const c of [...l.checkpoints, ...l.jellies, ...l.geysers]) expect(under(l, c.x, c.y)).toBe(true);
  });
  it('never puts a checkpoint on spikes or next to a foe', () => {
    for (const c of l.checkpoints) {
      for (const s of l.spikes) expect(c.x < s.x - 1 || c.x > s.x + s.w + 1).toBe(true);
      for (const f of l.foes.filter((f) => L.walks(f.kind))) expect(Math.abs(f.x - c.x) - f.range).toBeGreaterThan(1);
    }
  });
});

it('lets a ball fly right under a floating island, but not through one', () => {
  const l = L.levelById('sakura'), island = l.ground.find((g) => g.x === 219 && g.h)!;
  const fly = (y: number) => { let x = island.x - 1; while (x < island.x + island.w + 1 && !L.insideGround(l, x, y)) x += 0.2; return x >= island.x + island.w; };
  expect(fly(island.y + island.h! + 1)).toBe(true);
  expect(fly(island.y + island.h! / 2)).toBe(false);
  // the places where Luna's shots used to vanish
  for (const [x, y] of [[221, -1], [226, -1], [230, 4], [235, 4]]) expect(L.insideGround(l, x + 0.5, y - 1)).toBe(false);
});
it('gives every level its own boss, look and story', () => {
  for (const k of ['id', 'name', 'boss', 'theme', 'piece'] as const) expect(new Set(L.LEVELS.map((l) => l[k])).size).toBe(L.LEVELS.length);
});
it('starts with two training levels, then a much longer one with five petals', () => {
  expect(L.LEVELS.map((l) => l.training)).toEqual([true, true, false]);
  expect(L.LEVELS[2].petals).toHaveLength(5);
  expect(L.LEVELS[2].len).toBeGreaterThan(L.LEVELS[0].len * 2);
});
it('gives you five hearts in Sakura Valley, and never fewer for a boss', () => {
  expect(L.LEVELS.map((l) => [l.lives, l.bossLives])).toEqual([[3, 4], [3, 4], [5, 5]]);
});
it('gives medals for collecting stars', () => {
  const l = L.LEVELS[1], n = L.stars(l).length;
  expect([medal(l, n)?.name, medal(l, Math.ceil(n * 0.7))?.name, medal(l, Math.ceil(n * 0.4))?.name, medal(l, 0)]).toEqual(['Gold', 'Silver', 'Bronze', null]);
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
