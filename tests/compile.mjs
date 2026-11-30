// Compiles lib/*.ts (and the server handler) to plain ES modules under node_modules/.cache/minifit-test,
// so the Node test scripts can import the app's logic without a bundler. Imported by every test.
import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';
import { createRequire } from 'module';

export const root = process.cwd();
export const out = path.join(root, 'node_modules/.cache/minifit-test');
const require = createRequire(path.join(root, 'package.json'));
const ts = require('typescript');

fs.mkdirSync(out, { recursive: true });
const emit = (src, name) => {
  const js = ts.transpileModule(fs.readFileSync(src, 'utf8'), { compilerOptions: { module: ts.ModuleKind.ES2020, target: ts.ScriptTarget.ES2020 } }).outputText;
  fs.writeFileSync(path.join(out, name + '.mjs'), js.replace(/from '\.\/(\w+)'/g, "from './$1.mjs'"));
};
for (const f of fs.readdirSync(path.join(root, 'lib'))) if (/^[a-z]+\.ts$/.test(f)) emit(path.join(root, 'lib', f), f.slice(0, -3));
emit(path.join(root, 'server/api/minifit.ts'), 'server');

export const lib = name => import(pathToFileURL(path.join(out, name + '.mjs')).href);
