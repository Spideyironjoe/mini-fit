import './compile.mjs'; // compiles lib/ first
import fs from 'fs'; import path from 'path'; import { pathToFileURL } from 'url'; import { createRequire } from 'module';
const root = process.cwd(), require = createRequire(path.join(root, 'package.json')), ts = require('typescript');
const out = path.join(root, 'node_modules/.cache/minifit-test'); fs.mkdirSync(out, { recursive: true });
for (const f of ['data', 'engine', 'training']) {
  let js = ts.transpileModule(fs.readFileSync(path.join(root, 'lib', f + '.ts'), 'utf8'), { compilerOptions: { module: ts.ModuleKind.ES2020, target: ts.ScriptTarget.ES2020 } }).outputText;
  fs.writeFileSync(path.join(out, f + '.mjs'), js.replace(/from '\.\/(\w+)'/g, "from './$1.mjs'"));
}
const T = await import(pathToFileURL(path.join(out, 'training.mjs')).href);
const E = await import(pathToFileURL(path.join(out, 'engine.mjs')).href);
let fails = 0; const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) fails++; console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : `  got ${JSON.stringify(got)} want ${JSON.stringify(want)}`)); };
const L = (date, name, sets) => ({ date, name, sets: sets.map(([kg, reps]) => ({ kg, reps })) });

// plates
eq('135 lb', T.platesPerSide(135, 'lb').plates, [45]);
eq('185 lb', T.platesPerSide(185, 'lb').plates, [45, 25]);
eq('100 kg', T.platesPerSide(100, 'kg').plates, [25, 15]);
eq('62.5 kg', T.platesPerSide(62.5, 'kg').plates, [20, 1.25]);
eq('46 lb not exact', T.platesPerSide(46, 'lb').exact, false);
eq('bar only', T.platesPerSide(45, 'lb').plates, []);
// PRs
const hist = [L('2026-11-20', 'Goblet squat', [[20, 10]]), L('2026-11-20', 'Push-up', [[null, 12]])];
eq('weight PR', T.findPRs([L('2026-11-27', 'Goblet squats', [[22.5, 10]])], hist).map(p => p.name), ['Goblet squats']);
eq('no PR when lower', T.findPRs([L('2026-11-27', 'Goblet squat', [[20, 8]])], hist).length, 0);
eq('reps PR bodyweight', T.findPRs([L('2026-11-27', 'Push-up', [[null, 14]])], hist).map(p => p.kind), ['reps']);
eq('first time is not PR', T.findPRs([L('2026-11-27', 'Deadlift', [[100, 5]])], hist).length, 0);
// swaps
const sw = T.swapOptions('Barbell row', ['dumbbells', 'bench'], [], ['Barbell row']).map(m => m.name);
eq('swap barbell row with dumbbells', sw.includes('One-arm dumbbell row') && !sw.includes('Barbell row'), true);
eq('swap respects injuries', T.swapOptions('Goblet squat', ['dumbbells', 'barbell', 'rack', 'bench', 'machines'], ['knee'], []).every(m => !m.avoid.includes('knee')), true);
eq('swap excludes workout', T.swapOptions('Goblet squat', ['dumbbells', 'bench'], [], ['Bodyweight squat', 'Box squat']).some(m => /^(Bodyweight|Box) squat$/.test(m.name)), false);
// week
eq('weekStart Sat', T.weekStart('2026-11-28'), '2026-11-23');
eq('weekStart Mon', T.weekStart('2026-11-23'), '2026-11-23');
const wk = T.weekSummary([L('2026-11-18', 'Goblet squat', [[20, 10], [20, 10]]), L('2026-11-24', 'Goblet squat', [[25, 10], [25, 8]]), L('2026-11-26', 'Bench press', [[60, 5]])], '2026-11-28');
eq('week volume', wk.volume, 25 * 10 + 25 * 8 + 60 * 5);
eq('last week volume', wk.lastVolume, 400);
eq('week sets quads', wk.sets.quads, 2);
eq('week ups', wk.ups.map(u => u.name), ['Goblet squat']);
eq('sessions', wk.sessions, 2);
// edge-case fixes in engine
const P = { minutes: 45 };
for (const [k, v] of Object.entries({ '1000 min workout': 180, 'I have 5 min': 10, '30 min': 30, '90 minutes': 90, '1 hour': 60, 'an hour': 60, '1.5 hours': 90, 'legs': 45 })) eq(`pickMin ${k}`, E.pickMin(k, {}, P), v);
for (const [k, v] of Object.entries({ '1:30': 90, '2m': 120, '90s': 90, '2–3 min': 120, '60–90s': 60, 'none': 60 })) eq(`parseRest ${k}`, E.parseRest(k), v);
eq('detectFocus pushups', E.detectFocus('pushups'), 'push');
eq('detectFocus push-ups', E.detectFocus('push-ups and dips'), 'push');
eq('plan days 0 safe', E.rulePlan({ units: 'metric', goal: 'muscle', level: 'beginner', days: 0, minutes: 45, injuries: [], equipment: [] }, '', {}).days.filter(d => !d.rest).length, 3);
console.log(fails ? `${fails} FAILED` : 'all passed');
if (fails) process.exitCode = 1;
