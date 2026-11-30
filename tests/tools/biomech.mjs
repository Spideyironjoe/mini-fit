import '../compile.mjs'; // compiles lib/ first
// Measures form metrics for each side-view demo at both keyframes, to compare against coaching standards.
import fs from 'fs'; import path from 'path'; import { pathToFileURL } from 'url'; import { createRequire } from 'module';
const root = process.cwd(), require = createRequire(path.join(root, 'package.json')), ts = require('typescript');
const out = path.join(root, 'node_modules/.cache/minifit-test'); fs.mkdirSync(out, { recursive: true });
for (const f of ['data', 'demos']) {
  const js = ts.transpileModule(fs.readFileSync(path.join(root, 'lib', f + '.ts'), 'utf8'), { compilerOptions: { module: ts.ModuleKind.ES2020, target: ts.ScriptTarget.ES2020 } }).outputText;
  fs.writeFileSync(path.join(out, f + '.mjs'), js.replace(/from '\.\/(\w+)'/g, "from './$1.mjs'"));
}
const { DEMOS, demoFrame } = await import(pathToFileURL(path.join(out, 'demos.mjs')).href);
const ang = (a, b, c) => { const v1 = [a[0] - b[0], a[1] - b[1]], v2 = [c[0] - b[0], c[1] - b[1]]; return Math.round(Math.acos((v1[0] * v2[0] + v1[1] * v2[1]) / (Math.hypot(...v1) * Math.hypot(...v2))) * 180 / Math.PI); };
const fromVert = (a, b) => Math.round(Math.atan2(b[0] - a[0], a[1] - b[1]) * 180 / Math.PI); // + = top leans forward (+x)
const only = process.argv[2] ? process.argv[2].split(',') : null;
for (const id of Object.keys(DEMOS)) {
  if (only && !only.includes(id)) continue;
  const D = DEMOS[id]; if (D.m === 'front') { console.log(`${id}: front view wr ${JSON.stringify(D.f.map(f => f.wr))}${D.lean ? ' lean ' + D.lean : ''}`); continue; }
  const rows = [0, 1].map(s => {
    const { J } = demoFrame(id, s);
    const mid = J.Y1[0] + 4; // midfoot ~ ankle + 4 units forward
    return `s${s}: knee ${ang(J.hip, J.K1, J.Y1)}° hip ${ang(J.sho, J.hip, J.K1)}° torso ${fromVert(J.hip, J.sho)}° shin ${fromVert(J.Y1, J.K1)}° elbow ${ang(J.sho, J.E1, J.X1)}° | hand x${Math.round(J.X1[0] - mid)} y${Math.round(J.X1[1])} hipY ${Math.round(J.hip[1])} kneeY ${Math.round(J.K1[1])} shoY ${Math.round(J.sho[1])}`;
  });
  console.log(`${id}:\n   ${rows.join('\n   ')}`);
}
