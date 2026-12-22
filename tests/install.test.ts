import { expect, it } from 'vitest';
import { bugLink, detect, steps } from '../src/install';

it('gives each device the right guide', () => {
  expect(detect('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', 5)).toBe('iphone');
  expect(detect('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 5)).toBe('ipad');
  expect(detect('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 0)).toBe('computer');
  expect(detect('Mozilla/5.0 (Linux; Android 15; Pixel 9)', 5)).toBe('android');
  expect(steps('iphone').join()).toContain('Safari');
  expect(steps('android').join()).toContain('Chrome');
});

it('fills in the bug form with the version and device', () => {
  const q = new URL(bugLink('ipad', 1024, 768)).searchParams;
  expect(q.get('template')).toBe('bug.yml');
  expect(q.get('version')).toMatch(/^v\d+\.\d+\.\d+$/);
  expect(q.get('device')).toBe('iPad, screen 1024 x 768');
});
