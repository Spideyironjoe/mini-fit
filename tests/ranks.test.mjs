import './compile.mjs'; // compiles lib/ first
import fs from 'fs'; import path from 'path'; import { pathToFileURL } from 'url'; import { createRequire } from 'module';
const root = process.cwd(), require = createRequire(path.join(root, 'package.json')), ts = require('typescript');
const out = path.join(root, 'node_modules/.cache/minifit-test'); fs.mkdirSync(out, { recursive: true });
for (const f of ['data', 'engine', 'training', 'ranks']) { const js = ts.transpileModule(fs.readFileSync(path.join(root, 'lib', f + '.ts'), 'utf8'), { compilerOptions: { module: ts.ModuleKind.ES2020, target: ts.ScriptTarget.ES2020 } }).outputText; fs.writeFileSync(path.join(out, f + '.mjs'), js.replace(/from '\.\/(\w+)'/g, "from './$1.mjs'")); }
const R = await import(pathToFileURL(path.join(out, 'ranks.mjs')).href), T = await import(pathToFileURL(path.join(out, 'training.mjs')).href), D = await import(pathToFileURL(path.join(out, 'data.mjs')).href);
let f = 0; const eq = (n, g, w) => { const ok = JSON.stringify(g) === JSON.stringify(w); if (!ok) f++; console.log((ok ? 'ok   ' : 'FAIL ') + n + (ok ? '' : `  got ${JSON.stringify(g)} want ${JSON.stringify(w)}`)); };
const L = (date, name, sets) => ({ date, name, sets: sets.map(([kg, reps]) => ({ kg, reps })) });
// every standard maps to a real exercise with a main muscle that is on the body model
const groupMus = R.GROUPS.flatMap(g => g.mus);
for (const id of Object.keys(R.STANDARDS)) { const m = D.LIB.find(x => x.id === id); if (!m) { f++; console.log('FAIL unknown id', id); continue; } const prim = D.MUS[id][0].split(' '); if (!prim.some(p => groupMus.includes(p))) { f++; console.log('FAIL no group for', id, prim); } const t = R.STANDARDS[id].t; if (!t.every((v, i) => i === 0 || v > t[i - 1])) { f++; console.log('FAIL thresholds not increasing', id); } }
console.log('standards:', Object.keys(R.STANDARDS).length, 'of', D.LIB.length, 'exercises');
eq('levelFor below beginner', Math.round(R.levelFor(0.25, [0.5, 0.75, 1.25, 1.75, 2]) * 100) / 100, 0.5);
eq('levelFor at intermediate', R.levelFor(1.25, [0.5, 0.75, 1.25, 1.75, 2]), 3);
eq('levelFor elite cap', R.levelFor(3, [0.5, 0.75, 1.25, 1.75, 2]), 5);
// 80 kg man, bench 100x1 -> 1.25 BW = Intermediate
const r1 = R.computeRanks([L('2026-11-20', 'Bench press', [[100, 1]])], 80, 'male', '2026-11-28');
eq('bench 1.25xBW -> Intermediate chest', R.tierOf(r1.groups.find(g => g.key === 'chest').level).name, 'Intermediate');
eq('unlogged groups are unranked', r1.groups.find(g => g.key === 'quads').level, null);
// same lift for a woman ranks higher
const r2 = R.computeRanks([L('2026-11-20', 'Bench press', [[66, 1]])], 60, 'female', '2026-11-28');
eq('female 1.1xBW bench -> Advanced', R.tierOf(r2.groups.find(g => g.key === 'chest').level).name, 'Advanced');
// pull-ups by reps; name variants; best lift wins for a group
const r3 = R.computeRanks([L('2026-11-20', 'Pull-ups', [[null, 12]]), L('2026-11-21', 'Lat pulldown', [[40, 10]])], 80, 'male', '2026-11-28');
eq('pull-ups 12 reps -> Intermediate lats', R.tierOf(r3.groups.find(g => g.key === 'lats').level).name, 'Intermediate');
eq('lats rank comes from pull-up', r3.groups.find(g => g.key === 'lats').from.name, 'Pull-up');
// old lifts ignored
eq('lifts older than 90 days ignored', R.computeRanks([L('2026-06-01', 'Deadlift', [[200, 1]])], 80, 'male', '2026-11-28').overall, null);
eq('no bodyweight -> weighted lifts unranked', R.computeRanks([L('2026-11-20', 'Deadlift', [[140, 5]])], null, 'male', '2026-11-28').overall, null);
// progress series
const ps = T.progressSeries([L('2026-11-10', 'Goblet squat', [[20, 10], [22.5, 8]]), L('2026-11-17', 'goblet squats', [[25, 8]]), L('2026-11-17', 'Bench press', [[60, 5]])], 'Goblet squat');
eq('series dates', ps.map(p => p.date), ['2026-11-10', '2026-11-17']);
eq('series top', ps.map(p => p.top), [22.5, 25]);
eq('series e1rm', ps.map(p => Math.round(p.e1rm * 10) / 10), [Math.round(Math.max(20 * (1 + 10 / 30), 22.5 * (1 + 8 / 30)) * 10) / 10, Math.round(25 * (1 + 8 / 30) * 10) / 10]);
console.log(f ? f + ' FAILED' : 'all passed');
if (f) process.exitCode = 1;
