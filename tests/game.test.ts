import { describe, expect, it } from 'vitest';
import { HERO, MOVE, TILE } from '../src/config';
import { Jumper, stepVx } from '../src/movement';
import * as L from '../src/level';
import { medal } from '../src/save';

const under = (l: L.Level, x: number, y: number) => [...l.ground, ...l.platforms].some((g) => g.y === y && x >= g.x && x <= g.x + g.w);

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
  it('starts every moving platform somewhere on its own trip', () => {
    l.movers.forEach((m, i) => { const t = L.trip(m, i); expect(t.x, `mover ${i}`).toBeGreaterThanOrEqual(m.x + m.w / 2); expect(t.x, `mover ${i}`).toBeLessThanOrEqual(m.x + m.w / 2 + (m.dx ?? 0)); expect(t.y).toBe(m.y); expect(t.lo).toBeLessThan(t.hi); });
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
  expect(L.LEVELS.map((l) => l.training)).toEqual([true, true, false, false, false]);
  expect(L.LEVELS[2].petals).toHaveLength(5);
  expect(L.LEVELS[2].len).toBeGreaterThan(L.LEVELS[0].len * 2);
});
it('gives you five hearts in the big levels, and never fewer for a boss', () => {
  expect(L.LEVELS.map((l) => [l.lives, l.bossLives])).toEqual([[3, 4], [3, 4], [5, 5], [5, 5], [5, 6]]);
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

describe('The Frozen Sundae', () => {
  const l = L.levelById('frost');
  it('has slippery ice, but always a snowy place to rest at a checkpoint near the boss and the Snow Cone', () => {
    expect(l.ground.some((g) => g.ice)).toBe(true); expect(l.platforms.every((p) => p.ice)).toBe(true);
    expect(L.onIce(l, 50, 12)).toBe(true); expect(L.onIce(l, 10, 12)).toBe(false); expect(L.onIce(l, 120, 4)).toBe(true);
    for (const x of [l.arena + 5, l.mini!.l + 1, l.mini!.x]) expect(l.ground.some((g) => g.ice && x > g.x && x < g.x + g.w && g.y === (x > 200 ? 12 : l.mini!.y))).toBe(false);
  });
  it('slides on ice: slower to start, and much slower to stop', () => {
    const stop = (grip: number) => { let v = MOVE.speed as number, x = 0; while (v > 0) { v = stepVx(v, 0, MOVE.speed, true, 1 / 60, grip); x += v / 60; } return x / TILE; };
    expect(stop(1)).toBeLessThan(0.6); expect(stop(MOVE.iceGrip)).toBeGreaterThan(1.5); expect(stop(MOVE.iceGrip)).toBeLessThan(4);
    expect(stepVx(0, 1, MOVE.speed, false, 1 / 60, MOVE.iceGrip)).toBe(stepVx(0, 1, MOVE.speed, false, 1 / 60));
  });
  it('hangs every icicle from something, with room to run underneath before it lands', () => {
    for (const q of l.icicles!) {
      const top = q.y - 1.05, plat = l.platforms.some((p) => q.x > p.x && q.x < p.x + p.w && top > p.y && top < p.y + 0.7), arch = l.decor.some((d) => d.kind === 'arch' && Math.abs(d.x - q.x) < 2 && d.y - top > 4 && d.y - top < 5.2);
      expect(plat || arch, `icicle ${q.x},${q.y}`).toBe(true); expect(L.landing(l, q.x, q.y) - q.y, `icicle ${q.x}`).toBeGreaterThan(1.6);
      for (const c of l.checkpoints) expect(Math.abs(c.x - q.x) > 1.6 || Math.abs(c.y - q.y) > 9, `icicle ${q.x} over checkpoint ${c.x}`).toBe(true);
    }
  });
  it('hides five frozen villagers all along the way', () => {
    expect(l.goal).toBe('folk'); expect(l.petals).toHaveLength(5); const parts = l.petals.map((p) => Math.floor((p.x / l.arena) * 6)); expect(new Set(parts).size).toBeGreaterThanOrEqual(4);
    for (const p of l.petals) expect(l.icicles!.every((q) => Math.abs(q.x - p.x) > 1 || Math.abs(q.y - p.y) > 9)).toBe(true);
  });
  it('is harder than Sakura Valley: fewer checkpoints and spare hearts, but more stars than Sakura Valley', () => {
    expect(l.checkpoints.length).toBeGreaterThanOrEqual(8); expect(l.checkpoints.length).toBeLessThanOrEqual(9); expect(l.hearts.length + 1, 'and one from the Snow Cone').toBe(4);
    expect(l.igloos!.filter((q) => q.c === 0)).toHaveLength(1); expect(L.stars(l).length).toBeGreaterThan(L.stars(L.levelById('sakura')).length); expect(l.checkpoints.some((c) => l.arena - c.x > 3 && l.arena - c.x < 10)).toBe(true);
  });
  it('teaches each danger on its own before mixing them', () => {
    const on = (x: number, y: number) => l.ground.find((g) => g.y === y && x > g.x && x < g.x + g.w)!, first = <Q extends { x: number }>(q: Q[]) => Math.min(...q.map((o) => o.x)), icyFoe = l.foes.filter((f) => f.kind === 'scoop' && on(f.x, f.y)?.ice);
    expect(on(first(l.foes.filter((f) => f.kind === 'scoop')), 12).ice).toBeFalsy(); expect(on(first(l.icicles!), 11).ice).toBeFalsy();
    const ice = l.ground.find((g) => g.ice)!; expect([...l.foes, ...l.icicles!].some((o) => o.x > ice.x && o.x < ice.x + ice.w)).toBe(false); expect(first(icyFoe)).toBeGreaterThan(126);
  });
  it('goes up and down a lot, with a big climb and a big drop', () => {
    const ys = l.ground.filter((g) => g.x < l.arena - 20).map((g) => g.y); let turns = 0; for (let i = 2; i < ys.length; i++) if (Math.max(...ys.slice(i - 2, i + 1)) - Math.min(...ys.slice(i - 2, i + 1)) >= 8) turns++;
    expect(turns).toBeGreaterThanOrEqual(5); expect(l.movers.filter((m) => m.dy).length).toBe(2); expect(l.movers.some((m) => m.dy && m.ice), 'lifts are never slippery').toBe(false); expect(l.beams.length).toBe(1);
  });
  it('puts every igloo on solid snow, in lots of colours', () => {
    for (const q of l.igloos!) { const g = l.ground.find((s) => s.y === q.y && q.x - 2.2 >= s.x && q.x + 2.2 <= s.x + s.w); expect(g, `igloo ${q.x}`).toBeTruthy(); expect(!!g!.ice).toBe(false); }
    expect(new Set(l.igloos!.map((q) => q.c)).size).toBe(4);
  });
  it('keeps the Snow Cone on flat ground, with a checkpoint outside his reach', () => {
    const m = l.mini!, g = l.ground.find((q) => m.x > q.x && m.x < q.x + q.w && q.y === m.y)!; expect(g.x).toBeLessThanOrEqual(m.l); expect(g.x + g.w).toBeGreaterThanOrEqual(m.r); expect(l.checkpoints.some((c) => c.x >= m.l && m.x - c.x > 13 && c.y === m.y)).toBe(true);
  });
});
