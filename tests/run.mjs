// npm test: runs every tests/*.test.mjs in its own Node process and prints a summary.
// A test fails when it exits non-zero; its full output is shown then. `npm test -- sim` runs only matching tests.
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';

const dir = path.join(process.cwd(), 'tests');
const only = process.argv.slice(2);
const files = fs.readdirSync(dir).filter(f => f.endsWith('.test.mjs') && (!only.length || only.some(o => f.includes(o)))).sort();
let failed = 0;
for (const f of files) {
  const t0 = Date.now();
  const r = spawnSync(process.execPath, [path.join(dir, f)], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  const ok = r.status === 0, lines = (r.stdout + r.stderr).trim().split('\n');
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${f.padEnd(24)} ${((Date.now() - t0) / 1000).toFixed(1)}s  ${lines[lines.length - 1]}`);
  if (!ok) { failed++; console.log(lines.map(l => '      ' + l).join('\n')); }
}
console.log(failed ? `\n${failed} of ${files.length} test files failed` : `\nAll ${files.length} test files passed`);
process.exitCode = failed ? 1 : 0;
