import { expect, it } from 'vitest';
import { type Bonus, clearBonus, hasBonus } from '../src/bonus';

it('takes away the leftover bonus heart when you respawn, so a new one can drop', () => {
  const removed: Bonus[] = [], star = {}, levelHeart = {}, heart = { bonus: true };
  let things: Bonus[] = [star, levelHeart, heart];
  expect(hasBonus(things)).toBe(true);
  things = clearBonus(things, (p) => removed.push(p));
  expect(removed).toEqual([heart]);
  expect(things).toEqual([star, levelHeart]);
  expect(hasBonus(things)).toBe(false);
});
