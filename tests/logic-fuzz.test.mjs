import './compile.mjs'; // compiles lib/ first
// Mini Fit logic test harness: compiles lib/*.ts to ESM under node_modules/.cache and fuzzes it.
// Run from the project root: node <this file>
import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';
import { createRequire } from 'module';

const root = process.cwd();
const require = createRequire(path.join(root, 'package.json'));
const ts = require('typescript');
const out = path.join(root, 'node_modules/.cache/minifit-test');
fs.mkdirSync(out, { recursive: true });
for (const f of ['data', 'engine', 'demos', 'progress', 'rig', 'ranks', 'training']) {
  let src = fs.readFileSync(path.join(root, 'lib', f + '.ts'), 'utf8');
  let js = ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.ES2020, target: ts.ScriptTarget.ES2020 } }).outputText;
  js = js.replace(/from '\.\/(\w+)'/g, "from './$1.mjs'");
  fs.writeFileSync(path.join(out, f + '.mjs'), js);
}
const imp = f => import(pathToFileURL(path.join(out, f + '.mjs')).href);
const data = await imp('data'), engine = await imp('engine'), demos = await imp('demos'), progress = await imp('progress');

const issues = [];
const bad = (area, msg, ctx) => { if (issues.filter(i => i.msg === msg).length < 3) issues.push({ area, msg, ctx }); else issues.find(i => i.msg === msg).count = (issues.find(i => i.msg === msg).count || 1) + 1; };
let seed = 12345; const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const pick = a => a[Math.floor(rnd() * a.length)];
const subset = a => a.filter(() => rnd() < 0.4);

const goals = data.GOALS.map(g => g[0]), levels = data.LEVELS.map(l => l[0]);
const eqs = data.EQUIP.map(e => e[0]), injs = data.INJ.map(i => i[0]);
const prompts = ['', 'legs', 'push day', 'back and biceps', 'quick full body', 'shoulders', 'upper body 30 min', 'hiit cardio', 'chest and triceps 60 min', 'glutes', '45 min', 'I want 1000 min', 'arms 5 min', '90 minutes legs'];
const timedPats = ['core', 'carry', 'cond'];

// ---------- A. rule-based workouts ----------
let runs = 0, small = 0;
for (let r = 0; r < 600; r++) {
  const p = { units: pick(['imperial', 'metric']), name: '', age: 30, sex: 'male', heightCm: 180, weightKg: 80, goal: pick(goals), level: pick(levels), days: 1 + Math.floor(rnd() * 7), minutes: pick([20, 30, 45, 60, 90]), injuries: subset(injs), injuryNotes: '', equipment: r % 10 === 0 ? [] : subset(eqs), other: '' };
  const ans = {};
  engine.FIXED.session.forEach(q => { ans[q.q] = q.multi ? subset(q.options).join(', ') : pick(q.options); });
  const text = pick(prompts);
  let w;
  try { w = engine.ruleWorkout(p, text, ans); runs++; } catch (e) { bad('workout', 'ruleWorkout threw: ' + e.message, { p, text }); continue; }
  const exs = w.blocks.flatMap(b => b.exercises);
  if (!exs.length) bad('workout', 'workout has no exercises', { eq: p.equipment, inj: p.injuries, text });
  if (exs.length < 3) small++;
  if (!(w.durationMin >= 10 && w.durationMin <= 180)) bad('workout', `durationMin out of range: ${w.durationMin}`, { text, ans: Object.values(ans) });
  const names = exs.map(e => e.name);
  if (new Set(names).size !== names.length) bad('workout', 'duplicate exercise in one workout', { names });
  for (const e of exs) {
    const m = data.findMove(e.name);
    if (!m) { bad('workout', 'exercise not in library: ' + e.name); continue; }
    if (!data.eqOK(m, p.equipment)) bad('workout', 'exercise needs gear the user lacks', { name: e.name, eq: m.eq, have: p.equipment });
    if (m.avoid.some(a => p.injuries.includes(a))) bad('workout', 'exercise conflicts with an injury', { name: e.name, avoid: m.avoid, inj: p.injuries });
    if (!(e.sets >= 1 && e.sets <= 10)) bad('workout', 'bad set count ' + e.sets, { name: e.name });
    if (e.rest !== '—' && !(engine.parseRest(e.rest) > 0)) bad('workout', 'rest not parseable: ' + e.rest);
    if (!timedPats.includes(m.pat) && !progress.repRange(e.reps)) bad('workout', 'no rep range for target system: ' + e.reps, { name: e.name });
  }
}

// ---------- B. weekly plans ----------
for (let d = 0; d <= 8; d++) for (const goal of goals) {
  const p = { units: 'metric', goal, level: 'intermediate', days: d, minutes: 45, injuries: [], equipment: eqs, heightCm: 180, weightKg: 80 };
  try {
    const plan = engine.rulePlan(p, '', {});
    if (plan.days.length !== 7) bad('plan', 'plan does not have 7 days', { d });
    const train = plan.days.filter(x => !x.rest);
    if (d >= 1 && d <= 7 && train.length !== d) bad('plan', `asked for ${d} days, got ${train.length}`, { goal });
    if (train.some(x => !x.exercises.length)) bad('plan', 'training day with no exercises', { d, goal });
  } catch (e) { bad('plan', `rulePlan threw for days=${d}: ${e.message}`, { goal }); }
}

// ---------- C. AI-output normalizers with junk ----------
const junk = [null, undefined, 0, '', 'x', [], {}, { blocks: 'x' }, { blocks: [{}] }, { blocks: [{ exercises: [{ name: 'A', sets: 'many' }] }] }, { blocks: [{ exercises: [{ name: 12, sets: -3, reps: null }] }] }, { days: [{ day: 'Mon', exercises: [{ name: 'Squat' }] }] }, { days: 'x' }, { questions: [{ q: 'Q', options: [1, 2] }] }, { questions: [{ q: 'Q', options: [null, { a: 1 }] }] }, { title: { a: 1 }, blocks: [{ exercises: [{ name: 'Squat', cues: [1, null, 'ok'] }] }], durationMin: 'abc' }];
const P0 = { minutes: 45 };
for (const j of junk) for (const fn of ['normWorkout', 'normPlan', 'normQuestions']) {
  try { const r = engine[fn](j, P0); if (r && fn === 'normWorkout' && r.blocks.some(b => b.exercises.some(e => !(e.sets >= 1)))) bad('ai', 'normWorkout produced bad sets', { j }); }
  catch (e) { bad('ai', `${fn} threw on ${JSON.stringify(j)}: ${e.message}`); }
}
const nw = engine.normWorkout({ blocks: [{ exercises: [{ name: 'X', sets: 3 }] }], durationMin: 0 }, P0);
if (nw && nw.durationMin !== 45) bad('ai', `normWorkout durationMin 0 became ${nw.durationMin}`);
const npl = engine.normPlan({ days: [{ day: 'Mon', exercises: [{ name: 'Squat', sets: 3 }], minutes: 999 }] }, P0);
if (npl && npl.days[0].minutes > 180) bad('ai', `normPlan accepts minutes=${npl.days[0].minutes} without a cap`);

// ---------- D. helpers ----------
const restCases = { '90s': 90, '2 min': 120, '2–3 min': 120, '60–90s': 60, '1:30': 90, '1.5 min': 90, '45 sec': 45, '30s hard / 30s easy': 30, 'none': 60, '2m': 120 };
for (const [k, v] of Object.entries(restCases)) { const g = engine.parseRest(k); if (g !== v) bad('helpers', `parseRest('${k}') = ${g}, expected ${v}`); }
const minCases = { '1000 min workout': 180, 'I have 5 min': 10, '30 min': 30, '90 minutes': 90, '1 hour': 60 };
for (const [k, v] of Object.entries(minCases)) { const g = engine.pickMin(k, {}, { minutes: 45 }); if (g !== v) bad('helpers', `pickMin('${k}') = ${g}, expected ${v}`); }
const focusCases = { 'legs': 'lower', 'back day': 'pull', 'shoulders': 'upper', 'chest': 'push', 'biceps and back': 'pull', 'fat burning legs': 'cardio', 'pushups': 'push', 'leg press and calves': 'lower', 'abs': 'full' };
for (const [k, v] of Object.entries(focusCases)) { const g = engine.detectFocus(k); if (g !== v) bad('helpers', `detectFocus('${k}') = ${g}, expected ${v}`); }

// ---------- E. library and muscle maps ----------
for (const m of data.LIB) {
  if (data.findMove(m.name) !== m) bad('library', 'findMove does not return itself', { name: m.name, got: data.findMove(m.name)?.name });
  if (!data.MUS[m.id]) bad('library', 'no muscle map entry', { id: m.id });
  if (!demos.DEMOS[m.id]) bad('library', 'no 3D demo (falls back to 2D map)', { id: m.id });
  const mu = data.musFor(m.name); if (!mu.p.length) bad('library', 'no primary muscles', { id: m.id });
  m.eq.split(/[,|]/).filter(Boolean).forEach(e => { if (!eqs.includes(e)) bad('library', 'unknown equipment key ' + e, { id: m.id }); });
  m.avoid.forEach(a => { if (!injs.includes(a)) bad('library', 'unknown injury key ' + a, { id: m.id }); });
}
for (const id of Object.keys(demos.DEMOS)) if (!data.LIB.find(m => m.id === id)) bad('library', 'demo with no library entry', { id });
const aiNames = ['Dumbbell row', 'Incline push-up', 'Cable lateral raise', 'Hammer curl', 'Barbell back squat', 'Seated row', 'Romanian deadlifts', 'Lat pull-down', 'Shoulder press', 'Rear delt flyes'];
for (const n of aiNames) { const m = data.findMove(n); if (m) { const ok = m.name.toLowerCase().split(/\W+/).some(w => w.length > 3 && n.toLowerCase().includes(w)); if (!ok) bad('library', `AI name "${n}" maps to unrelated "${m.name}"`); } }

// ---------- F. 2D demo geometry ----------
for (const [id, D] of Object.entries(demos.DEMOS)) {
  for (let s = 0; s <= 1.0001; s += 0.05) {
    const f = demos.demoFrame(id, s);
    const nums = JSON.stringify(f).match(/-?\d+(\.\d+)?(e-?\d+)?|null|NaN/g) || [];
    if (JSON.stringify(f).includes('null')) bad('demo2d', 'NaN/undefined in pose', { id, s });
  }
  const vb = demos.demoVB(id); if (!vb.every(Number.isFinite) || vb[2] <= 0 || vb[3] <= 0) bad('demo2d', 'bad viewbox', { id, vb });
}

// ---------- G. progression targets ----------
for (let r = 0; r < 500; r++) {
  const n = 1 + Math.floor(rnd() * 5), lo = 1 + Math.floor(rnd() * 12), hi = lo + Math.floor(rnd() * 6);
  const reps = pick([`${lo}–${hi}`, `${lo}`, `${lo}-${hi}`, `${lo} each side`]);
  const last = rnd() < 0.15 ? undefined : { date: 'x', name: 'n', sets: Array.from({ length: 1 + Math.floor(rnd() * 5) }, () => ({ kg: rnd() < 0.1 ? null : Math.round(rnd() * 200), reps: rnd() < 0.05 ? null : Math.floor(rnd() * 20) })) };
  const o = { bw: rnd() < 0.3, imperial: rnd() < 0.5, bigLift: rnd() < 0.3 };
  try {
    const t = progress.nextTarget(last, reps, n, o);
    if (!t) { bad('targets', 'no target for ' + reps); continue; }
    if (t.sets.length !== n) bad('targets', 'target set count mismatch', { n, got: t.sets.length });
    for (const s of t.sets) {
      if (s.kg != null && !(Number.isFinite(s.kg) && s.kg >= 0)) bad('targets', 'bad target weight ' + s.kg);
      if (!(Number.isFinite(s.reps) && s.reps >= 1)) bad('targets', `bad target reps ${s.reps}`, { last: last?.sets, reps, kind: t.kind });
    }
    if (t.kind === 'add-weight' && last && t.sets[0].kg === 0) bad('targets', 'add-weight from 0');
  } catch (e) { bad('targets', 'nextTarget threw: ' + e.message, { last, reps }); }
}

fs.writeFileSync(path.join(out, 'results.json'), JSON.stringify({ runs, small, issues }, null, 1));
console.log(`workouts generated: ${runs}, with <3 exercises: ${small}`);
console.log(`issues: ${issues.length}`);
for (const i of issues) console.log(`- [${i.area}] ${i.msg}${i.count ? ` (x${i.count}+)` : ''}${i.ctx ? '  ' + JSON.stringify(i.ctx).slice(0, 220) : ''}`);
if (issues.length) process.exitCode = 1;
