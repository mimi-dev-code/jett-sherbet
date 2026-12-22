import { describe, expect, it } from 'vitest';
import { COMBO, Combo, cheer, comboFizz, slideBack } from '../src/combo';
import { keyFor, pressed } from '../src/pad';

describe('combos', () => {
  it('count quick hits, and run out if you stop', () => { const c = new Combo(); for (let i = 0; i < 3; i++) { c.hit(); expect(c.update(1)).toBe(false); } expect(c.n).toBe(3); expect(c.update(COMBO.wait)).toBe(true); expect(c.n).toBe(0); });
  it('end when you are hurt', () => { const c = new Combo(); c.hit(); c.hit(); c.end(); expect(c.n).toBe(0); });
  it('give a bit more fizz, but not a silly amount', () => { expect(comboFizz(1)).toBe(1); expect(comboFizz(10)).toBeGreaterThan(comboFizz(3)); expect(comboFizz(999)).toBeLessThanOrEqual(1.5); });
  it('cheer at the big ones', () => { expect(cheer(5)).toBe('SWEET!'); expect(cheer(6)).toBeNull(); });
});
it('knocks people back, but never off their platform', () => {
  expect(slideBack(100, 20, 100, 60)).toBe(120); expect(slideBack(150, 40, 100, 60)).toBe(160); expect(slideBack(50, -40, 100, 60)).toBe(40);
  expect(slideBack(100, 50, 100, 0)).toBe(100); // somebody who stands still stays put
  expect(slideBack(200, 10, 100, 60)).toBe(200); // a ghost already outside is not snapped back
});
describe('game controllers', () => {
  const pad = (on: number[], axes = [0, 0]) => ({ buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: on.includes(i) })), axes });
  it('read the stick and the buttons', () => { expect(pressed(pad([], [0.9, 0])).right).toBe(true); expect(pressed(pad([], [0.2, 0.2])).right).toBe(false); expect(pressed(pad([0, 14])).a).toBe(true); expect(pressed(pad([14])).left).toBe(true); });
  it('jump, hit and pop in a level, and choose and go back in menus', () => { expect([keyFor('a', true), keyFor('x', true), keyFor('b', true), keyFor('start', true)]).toEqual(['space', 'j', 'k', 'p']); expect([keyFor('a', false), keyFor('b', false), keyFor('down', false)]).toEqual(['space', 'esc', 'down']); });
  it('never jump by pushing the stick up in a level', () => expect(keyFor('up', true)).toBeNull());
});
