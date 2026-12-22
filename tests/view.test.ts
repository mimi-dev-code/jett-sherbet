import { expect, it } from 'vitest';
import { fitView } from '../src/view';

const screens: [string, number, number][] = [['iPhone SE', 667, 375], ['iPhone', 844, 390], ['iPhone in Safari', 750, 331], ['big Android', 915, 412], ['iPad', 1024, 768], ['iPad Air', 1180, 820], ['laptop', 1440, 900], ['monitor', 1920, 1080]];
it('fills the whole screen on phones, tablets and computers', () => {
  for (const [name, w, h] of screens) {
    const v = fitView(w, h);
    expect(v.w / v.h, name).toBeCloseTo(w / h, 2);
    expect(v.w >= 1280 && v.h >= 720, name).toBe(true);
  }
});
it('leaves room for notches', () => {
  const v = fitView(844, 390, { left: 47, right: 47, bottom: 21 });
  expect(v.left).toBeGreaterThan(80);
  expect(v.bottom).toBeGreaterThan(35);
});
