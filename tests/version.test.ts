import { expect, it } from 'vitest';
import { version } from '../package.json';
import readme from '../README.md?raw';
import changelog from '../CHANGELOG.md?raw';

it('has the current version in the README and changelog', () => {
  expect(readme).toContain(`version-${version}-`);
  expect(changelog).toContain(`## v${version}`);
});
