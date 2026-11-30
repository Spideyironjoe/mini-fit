import { lib } from './compile.mjs';
// Plan-day start, replaced-workout rotation, favourites/blocks, earned unlocks, per-day rotation,
// swap filtering, owned-gear demo props and front-view leg demos.
const E = await lib('engine'), R = await lib('ranks'), T = await lib('training'), D = await lib('data'), M = await lib('demos');
let f = 0; const ok = (n, c, info = '') => { if (!c) f++; console.log((c ? 'ok   ' : 'FAIL ') + n + (c ? '' : '  ' + info)); };
const L = (date, name, sets) => ({ date, name, sets: sets.map(([kg, reps]) => ({ kg, reps })) });
const names = w => w.blocks.flatMap(b => b.exercises.map(e => e.name));
const gym = { units: 'metric', sex: 'male', weightKg: 80, goal: 'muscle', level: 'beginner', days: 5, minutes: 60, injuries: [], equipment: ['barbell', 'rack', 'bench', 'dumbbells', 'cable', 'machines', 'pullup', 'bands', 'kettlebell', 'cardio'] };
const today = '2026-11-28';

// 1. Starting a plan day uses exactly the plan's exercises, sets and reps.
const plan = E.rulePlan(gym, '', {}, { lifts: [], today });
const day = plan.days.find(d => !d.rest);
const w = E.workoutFromPlanDay(gym, day);
ok('plan day: same exercises in the same order', names(w).join() === day.exercises.map(e => e.name).join(), names(w).join());
ok('plan day: same sets and reps', w.blocks.flatMap(b => b.exercises).every((e, i) => e.sets === day.exercises[i].sets && e.reps === day.exercises[i].reps));
ok('plan day: library form cues filled in', w.blocks.flatMap(b => b.exercises).every(e => e.cues.length > 0));
const aiDay = { day: 'Mon', rest: false, title: 'Custom', focus: [], minutes: 30, exercises: [{ name: 'Mystery move', sets: 3, reps: '10' }] };
ok('plan day: unknown (AI) exercise names still work', names(E.workoutFromPlanDay(gym, aiDay))[0] === 'Mystery move');

// 5. A replaced workout counts as seen, so the next build rotates away from it.
const first = E.ruleWorkout(gym, 'push day', {}, undefined, undefined, { lifts: [], today });
const seen = E.rememberSeen([], { ...first, id: 'x', source: 'rules', prompt: '', created: 0, done: {} }, today);
const next = E.ruleWorkout(gym, 'push day', {}, undefined, undefined, { lifts: [], sessions: seen, today });
ok('replaced workout is remembered with its title', seen[0].title === 'Push day' && seen[0].ex.length === names(first).length);
ok('next build after a replace is different', names(next).join() !== names(first).join());

// 6. Blocked exercises never appear; favourites appear more often.
const blockedP = { ...gym, blocked: ['bench-press', 'cable-fly'] };
let leaks = 0, favHits = 0, baseHits = 0;
for (let i = 0; i < 20; i++) {
  const lifts = [];
  for (let k = 0; k < 6; k++) {
    const d = `2026-11-${String(1 + k * 4).padStart(2, '0')}`;
    const wb = E.ruleWorkout(blockedP, 'push day', {}, undefined, undefined, { lifts, today: d });
    if (names(wb).some(n => n === 'Bench press' || n === 'Cable fly')) leaks++;
    lifts.push(...names(wb).map(n => L(d, n, [[20, 10]])));
  }
}
for (const [prof, inc] of [[{ ...gym, favs: ['lu-raise'] }, n => favHits += n], [gym, n => baseHits += n]]) {
  const lifts = [];
  for (let k = 0; k < 8; k++) {
    const d = `2026-11-${String(1 + k * 3).padStart(2, '0')}`;
    const wb = E.ruleWorkout(prof, 'push day', {}, undefined, undefined, { lifts, today: d });
    inc(names(wb).includes('Lu raise') ? 1 : 0);
    lifts.push(...names(wb).map(n => L(d, n, [[20, 10]])));
  }
}
ok('blocked exercises never suggested (120 builds)', leaks === 0, String(leaks));
ok('favourite picked more often than without favouriting', favHits > baseHits, `fav ${favHits} vs base ${baseHits}`);
ok('swap options skip blocked exercises', !T.swapOptions('Dumbbell bench press', gym.equipment, [], [], 10, m => !['bench-press'].includes(m.id)).some(m => m.id === 'bench-press'));

// 7. Harder moves unlock from strength rank; beginners never see them otherwise.
const strongLegs = [L('2026-11-20', 'Back squat', [[160, 5]]), L('2026-11-20', 'Leg press', [[250, 8]])];
const un = R.unlockedMoves(strongLegs, 80, 'male', today);
ok('Intermediate+ leg moves unlock with an Advanced squat', un.has('sissy-squat') && un.has('front-squat'), [...un].join());
ok('no lifts -> nothing unlocked', R.unlockedMoves([], 80, 'male', today).size === 0);
const beginnerSwaps = T.swapOptions('Pull-up', gym.equipment, [], [], 20, m => D.skillOK(m, 'beginner'));
ok('beginner swaps exclude skill-gated moves', !beginnerSwaps.some(m => D.SKILL[m.id]), beginnerSwaps.map(m => m.id).join());

// 8. Main lifts rotate within each day type.
const sess = [{ date: '2026-11-20', title: 'Push day', ex: ['Bench press'] }, { date: '2026-11-22', title: 'Upper body', ex: ['Dumbbell bench press'] }];
const pd = E.ruleWorkout(gym, 'push day', {}, undefined, undefined, { lifts: [], sessions: sess, today });
ok('push day alternates from the last push day, ignoring upper days', names(pd)[0] !== 'Bench press', names(pd)[0]);

// 12. Demos show the equipment you own.
ok('dumbbell demo shows a kettlebell for kettlebell-only users', M.propsFor('overhead-triceps-extension', ['kettlebell']).kb && !M.propsFor('overhead-triceps-extension', ['kettlebell']).db);
ok('dumbbell demo unchanged when you own dumbbells', M.propsFor('overhead-triceps-extension', ['dumbbells']).db === 1);
ok('lateral raise shows a band for band-only users', !!M.propsFor('lateral-raise', ['bands']).band);

// 10. Front-view leg demos and the leg-override demo exist for every lateral move.
for (const id of ['lateral-lunge', 'cossack-squat', 'lateral-band-walk', 'standing-hip-abduction', 'dumbbell-shrug', 'barbell-shrug', 'fire-hydrant']) ok('demo exists: ' + id, !!M.DEMOS[id] && !!D.LIB.find(m => m.id === id));

// 3. Barbell-or-dumbbell lifts are split.
for (const id of ['overhead-press', 'romanian-deadlift', 'upright-row', 'skull-crusher', 'z-press', 'push-press', 'preacher-curl']) {
  const m = D.LIB.find(x => x.id === id);
  ok('barbell-only now: ' + id, !/dumbbells/.test(m.eq) && !!D.LIB.find(x => x.id === 'dumbbell-' + id), m.eq);
}
console.log(f ? f + ' FAILED' : 'all passed');
if (f) process.exitCode = 1;
