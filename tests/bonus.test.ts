import { expect, it } from 'vitest';
import { type Bonus, clearBonus, heartsDue, sweep } from '../src/bonus';

it('takes away leftover bonus hearts when you respawn, and nothing else', () => {
  const removed: Bonus[] = [], star = {}, levelHeart = {}, a = { bonus: true }, b = { bonus: true };
  expect(clearBonus<Bonus>([star, a, levelHeart, b], (p) => removed.push(p))).toEqual([star, levelHeart]);
  expect(removed).toEqual([a, b]);
});
it('throws out three hearts in a whole fight, however hard you hit', () => {
  for (const hit of [1, 2, 4, 10, 30]) {
    let hp = 85, hearts = 0;
    while (hp > 0) { const now = Math.max(0, hp - hit); hearts += heartsDue(hp, now, 85); hp = now; }
    expect(hearts, `hits of ${hit}`).toBe(3);
  }
});
it('keeps the crystal that grows when a warning mark runs out', () => {
  let list = ['mark', 'flake', 'ball'];
  list = sweep(list, (l) => { list = l; }, (h) => { if (h === 'mark') list.push('crystal'); return h === 'flake'; });
  expect(list).toEqual(['flake', 'crystal']);
});
