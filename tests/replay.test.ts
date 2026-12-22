import { describe, expect, it, vi } from 'vitest';
vi.mock('phaser', () => ({ default: { Scene: class {}, Math: {}, Display: {} } }));
const { spot } = await import('../src/win');
const { clockText } = await import('../src/levels');
describe('the win screen', () => {
  it('has buttons big enough to tap that never overlap', () => { for (const n of [3, 5]) { const all = Array.from({ length: n }, (_, i) => spot(i, n)); all.forEach((a, i) => { expect(a.h).toBeGreaterThanOrEqual(56); expect(Math.abs(a.x) + a.w / 2).toBeLessThan(530); expect(Math.abs(a.y) + a.h / 2).toBeLessThan(305); all.slice(i + 1).forEach((b) => expect(Math.abs(a.x - b.x) >= (a.w + b.w) / 2 || Math.abs(a.y - b.y) >= (a.h + b.h) / 2, `${i}`).toBe(true)); }); } });
  it('shows times you can read', () => { expect(clockText(83.46)).toBe('1:23'); expect(clockText(83.46, true)).toBe('1:23.4'); expect(clockText(9)).toBe('0:09'); });
});
