import { readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const pkgRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const libDir = join(pkgRoot, 'src', 'lib');
const tests = readdirSync(libDir)
  .filter((name) => name.endsWith('.test.mjs') && !name.endsWith('.browser.test.mjs'))
  .sort()
  .map((name) => join(libDir, name));

const result = spawnSync(process.execPath, ['--experimental-strip-types', '--test', ...tests], {
  stdio: 'inherit',
  cwd: pkgRoot,
  // React's `act()` is only available in the development build, regardless of the caller's NODE_ENV.
  env: { ...process.env, NODE_ENV: 'development' },
});
process.exit(result.status ?? 1);
