import './compile.mjs'; // compiles lib/ first
import fs from 'fs'; import path from 'path'; import { pathToFileURL } from 'url'; import { createRequire } from 'module';
const root = process.cwd(), require = createRequire(path.join(root, 'package.json')), ts = require('typescript');
const out = path.join(root, 'node_modules/.cache/minifit-test'); fs.mkdirSync(out, { recursive: true });
for (const f of ['data', 'engine', 'training', 'ranks', 'progress']) { const js = ts.transpileModule(fs.readFileSync(path.join(root, 'lib', f + '.ts'), 'utf8'), { compilerOptions: { module: ts.ModuleKind.ES2020, target: ts.ScriptTarget.ES2020 } }).outputText; fs.writeFileSync(path.join(out, f + '.mjs'), js.replace(/from '\.\/(\w+)'/g, "from './$1.mjs'")); }
const imp = n => import(pathToFileURL(path.join(out, n + '.mjs')).href);
const E = await imp('engine'), R = await imp('ranks'), P = await imp('progress'), D = await imp('data');
let f = 0; const ok = (n, c, info = '') => { if (!c) f++; console.log((c ? 'ok   ' : 'FAIL ') + n + (c ? '' : '  ' + info)); };
const L = (date, name, sets) => ({ date, name, sets: sets.map(([kg, reps]) => ({ kg, reps })) });
const names = w => w.blocks.flatMap(b => b.exercises.map(e => e.name));
const gym = { units: 'imperial', name: '', age: 30, sex: 'male', heightCm: 180, weightKg: 80, goal: 'muscle', level: 'intermediate', days: 5, minutes: 60, injuries: [], injuryNotes: '', equipment: ['barbell', 'rack', 'bench', 'dumbbells', 'cable', 'machines', 'pullup', 'bands', 'kettlebell', 'cardio'], other: '' };
const today = '2026-11-28';

// Rotation: building push day after logging one should change accessories and alternate the main lift.
const w1 = E.ruleWorkout(gym, 'push day', {}, undefined, undefined, { lifts: [], today });
const log1 = names(w1).map(n => L('2026-11-24', n, [[50, 8]]));
const w2 = E.ruleWorkout(gym, 'push day', {}, undefined, undefined, { lifts: log1, today });
console.log('push A:', names(w1).join(', ')); console.log('push B:', names(w2).join(', '));
ok('main lift alternates', names(w1)[0] !== names(w2)[0], names(w2)[0]);
ok('session B differs in at least half the exercises', names(w2).filter(n => !names(w1).includes(n)).length >= Math.ceil(names(w1).length / 2));
const w3 = E.ruleWorkout(gym, 'push day', {}, undefined, undefined, { lifts: [...log1, ...names(w2).map(n => L('2026-11-26', n, [[50, 8]]))], today });
ok('session C returns to main lift A', names(w3)[0] === names(w1)[0], names(w3)[0]);
ok('main lift is a barbell lift for a full gym', /Bench press/.test(names(w1)[0]), names(w1)[0]);
ok('main lifts have a why', w1.blocks[0].exercises.every(e => e.why.startsWith('Main lift')));
// Rebuilding with an unfinished current workout gives a different session.
const re = E.ruleWorkout(gym, 'push day', {}, undefined, undefined, { lifts: [], recent: names(w1), today });
ok('rebuild without finishing changes exercises', names(re).join() !== names(w1).join());

// Auto focus: did push 1 day ago, pull 3 days ago, nothing for legs -> lower.
const hist = [L('2026-11-27', 'Bench press', [[80, 8], [80, 8], [80, 8]]), L('2026-11-25', 'Barbell row', [[60, 8], [60, 8]])];
const a1 = E.ruleWorkout(gym, 'Build me a good workout for my goal today', {}, undefined, undefined, { lifts: hist, today });
ok('no focus asked -> least-trained (lower)', a1.title === 'Lower body', a1.title);
ok('summary explains the choice', /least work this week/.test(a1.summary), a1.summary);
// Legs yesterday, push 2 days ago heavy, pull 4 days ago light -> pull
const hist2 = [L('2026-11-27', 'Back squat', [[100, 5], [100, 5], [100, 5], [100, 5]]), L('2026-11-26', 'Bench press', [[80, 8], [80, 8], [80, 8]]), L('2026-11-24', 'Barbell row', [[60, 8]])];
ok('skips muscles trained yesterday, picks fewest sets', E.autoFocus(gym, { lifts: hist2, today }).f === 'pull', E.autoFocus(gym, { lifts: hist2, today }).f);
ok('3 days a week stays full body', E.autoFocus({ ...gym, days: 3 }, { lifts: hist, today }).f === 'full');
ok('4 days a week uses upper/lower', ['upper', 'lower'].includes(E.autoFocus({ ...gym, days: 4 }, { lifts: hist, today }).f));
ok('named focus wins over history', E.ruleWorkout(gym, 'chest and triceps', {}, undefined, undefined, { lifts: hist, today }).title === 'Push day');
ok('no history -> full body', E.ruleWorkout(gym, 'anything', {}, undefined, undefined, { lifts: [], today }).title === 'Full body');
ok('explicit full body detected', E.ruleWorkout(gym, 'full body please', {}, undefined, undefined, { lifts: hist, today }).title === 'Full body');

// Weekly plan: repeated day types differ.
const plan = E.rulePlan({ ...gym, days: 6 }, '', {}, { lifts: [], today });
const td = plan.days.filter(d => !d.rest);
ok('6-day plan: push days differ', td[0].exercises.map(e => e.name).join() !== td[3].exercises.map(e => e.name).join());
const p3 = E.rulePlan({ ...gym, days: 3 }, '', {}, { lifts: [], today }).days.filter(d => !d.rest);
ok('3-day plan: full-body days differ', p3[0].exercises.map(e => e.name).join() !== p3[1].exercises.map(e => e.name).join());
console.log('3-day plan:', p3.map(d => d.exercises.map(e => e.name).join(', ')).join(' | '));

// Constraints still hold over many builds: gear, injuries, no duplicates, sensible size.
const prof = [gym, { ...gym, equipment: [] }, { ...gym, equipment: ['dumbbells'] }, { ...gym, injuries: ['knee', 'lowback'] }, { ...gym, equipment: ['bands'], goal: 'fatloss' }, { ...gym, goal: 'strength', level: 'beginner' }];
let bad = 0, builds = 0;
for (const p of prof) {
  let lifts = [];
  for (let i = 0; i < 30; i++) {
    const text = ['', 'push', 'pull', 'legs', 'upper', 'hiit'][i % 6];
    const w = E.ruleWorkout(p, text, {}, undefined, undefined, { lifts, today: '2026-11-' + String(1 + (i % 27)).padStart(2, '0') }); builds++;
    const ns = names(w), ms = ns.map(n => D.findMove(n));
    if (new Set(ns).size !== ns.length) { bad++; console.log('dup', ns); }
    if (ns.length < 4) { bad++; console.log('short', p.equipment, text, ns); }
    for (const m of ms) { if (!m || !D.eqOK(m, p.equipment) || m.avoid.some(a => p.injuries.includes(a))) { bad++; console.log('bad pick', m?.name, p.equipment, p.injuries); } }
    lifts = [...lifts, ...ns.map(n => L('2026-11-' + String(1 + (i % 27)).padStart(2, '0'), n, [[20, 10]]))];
  }
}
ok(`constraints hold over ${builds} builds`, bad === 0, bad + ' problems');

// What the request says
const req = t => E.ruleWorkout(gym, t, {}, undefined, undefined, { lifts: [], today });
const usesOnly = (w, allowed) => names(w).every(n => { const m = D.findMove(n); return !m.eq || m.eq.split(',').every(g => g.split('|').some(x => allowed.includes(x))); });
ok('"just dumbbells" only uses dumbbells', usesOnly(req('Upper body with just dumbbells'), ['dumbbells', 'bench']), names(req('Upper body with just dumbbells')).join(', '));
ok('"no equipment" is bodyweight only', names(req('leg day, no equipment')).every(n => D.findMove(n).eq === ''));
ok('"only bands" uses bands', usesOnly(req('pull day only bands'), ['bands']));
ok('"stronger bench" puts Bench press first', names(req('Push day, I want a stronger bench'))[0] === 'Bench press');
ok('"deadlift day" is lower body with deadlifts', req('deadlift day').title === 'Lower body' && names(req('deadlift day')).includes('Deadlift'));
ok('"bench dips" is read as Bench dip only', JSON.stringify([...E.namedLifts('bench dips for triceps')]) === '["bench-dip"]' && names(req('bench dips for triceps')).includes('Bench dip'));
ok('named lift outside the template still added', names(E.ruleWorkout(gym, 'pull day plus hip thrusts', {}, undefined, undefined, { lifts: [], today })).includes('Hip thrust'));
const circ = req('Quick 25 min fat-burning circuit at home');
ok('circuits skip barbell and machine lifts', names(circ).every(n => D.eqOK(D.findMove(n), ['dumbbells', 'kettlebell', 'bands', 'bench', 'pullup', 'cardio'])), names(circ).join(', '));
// Barbell and dumbbell versions are separate exercises with their own standards, so both get a start weight.
const ohpBar = R.startWeight('Overhead press', [], 80, 'male', 'beginner', 6, false, today, gym.equipment), ohpDb = R.startWeight('Dumbbell overhead press', [], 80, 'male', 'beginner', 6, false, today, gym.equipment);
ok('barbell and dumbbell overhead press each get their own start weight', ohpBar && ohpDb && ohpDb.kg < ohpBar.kg / 1.5, JSON.stringify([ohpBar, ohpDb]));
ok('"just dumbbells" picks the dumbbell press, not the barbell one', names(req('shoulders with just dumbbells')).every(n => n !== 'Overhead press'));
ok('limited gear still fills the session', names(req('Upper body with just dumbbells')).length === 6);
ok('"0 days ago" reads naturally', !/ 0 days ago/.test(E.ruleWorkout(gym, '', {}, undefined, undefined, { lifts: [L(today, 'Back squat', [[100, 5]])], today }).summary));

// Starting weight
const strong = [L('2026-11-20', 'Bench press', [[100, 5]]), L('2026-11-20', 'Back squat', [[140, 5]])];
const sw = R.startWeight('Overhead press', strong, 80, 'male', 'intermediate', 6, false, today, ['barbell', 'rack', 'bench']);
console.log('OHP start for 100x5 bench / 140x5 squat at 80 kg:', sw);
ok('start weight from other lifts', sw && sw.fromLifts && sw.kg >= 40 && sw.kg <= 65, JSON.stringify(sw));
const sw0 = R.startWeight('Dumbbell bench press', [], 80, 'male', 'beginner', 10, true, today);
console.log('DB bench start, beginner, no lifts:', sw0, (sw0.kg * 2.20462).toFixed(1) + ' lb');
ok('start from level, whole 5 lb steps', !sw0.fromLifts && Math.abs((sw0.kg * 2.20462) % 5) < 1e-6 || Math.abs((sw0.kg * 2.20462) % 5 - 5) < 1e-6, String(sw0.kg * 2.20462));
ok('barbell start never under the bar', R.startWeight('Bench press', [], 50, 'female', 'beginner', 10, false, today).kg >= 20);
ok('bodyweight move gets no start weight', R.startWeight('Push-up', strong, 80, 'male', 'beginner', 10, false, today) === null);
ok('no bodyweight -> no start weight', R.startWeight('Overhead press', strong, null, 'male', 'beginner', 6, false, today) === null);
const t = P.nextTarget(undefined, '8–10', 3, { bw: false, imperial: false, bigLift: false, start: { kg: 30, fromLifts: true } });
ok('nextTarget uses start for first session', t.kind === 'start' && t.sets.every(s => s.kg === 30 && s.reps === 8));
const t2 = P.nextTarget(L('2026-11-20', 'x', [[30, 10], [30, 10], [30, 10]]), '8–10', 3, { bw: false, imperial: false, bigLift: false, start: { kg: 99, fromLifts: true } });
ok('start ignored once weight is logged', t2.kind === 'add-weight');
console.log(f ? f + ' FAILED' : 'all passed');
if (f) process.exitCode = 1;
