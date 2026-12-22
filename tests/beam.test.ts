import { expect, it } from 'vitest';
import { PULSE, pulseOn } from '../src/beam';

const resting = PULSE.off + 0.5;
it('lets new players into a pulsing beam only while it shines', () => {
  expect(pulseOn(1, false)).toBe(true);
  expect(pulseOn(resting, false)).toBe(false);
  expect(pulseOn(PULSE.every + 1, false)).toBe(true);
});
it('never drops someone who is already riding', () => {
  for (let t = 0; t < PULSE.every * 2; t += 0.1) expect(pulseOn(t, true)).toBe(true);
});
