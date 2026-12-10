import { readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
// Expand test filenames here because cmd.exe does not expand shell globs.
const files = readdirSync('tests').filter(name => name.endsWith('.test.ts')).map(name => `tests/${name}`);
if (!files.length) throw new Error('No test files found.');
const result = spawnSync(process.execPath, ['--import', 'tsx', '--test', ...files], {stdio:'inherit'});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
