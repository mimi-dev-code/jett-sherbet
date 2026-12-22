import { expect, it } from 'vitest';
import { detect, steps } from '../src/install';

it('gives each device the right guide', () => {
  expect(detect('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', 5)).toBe('iphone');
  expect(detect('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 5)).toBe('ipad');
  expect(detect('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 0)).toBe('computer');
  expect(detect('Mozilla/5.0 (Linux; Android 15; Pixel 9)', 5)).toBe('android');
  expect(steps('iphone').join()).toContain('Safari');
  expect(steps('android').join()).toContain('Chrome');
});
