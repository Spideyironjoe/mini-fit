import './compile.mjs'; // compiles lib/ first
// 100 simulated users, each training for 4 weeks with the built-in builder.
// Every build is checked against the rules the builder promises.
import fs from 'fs'; import path from 'path'; import { pathToFileURL } from 'url'; import { createRequire } from 'module';
const root = process.cwd(), require = createRequire(path.join(root, 'package.json')), ts = require('typescript');
const out = path.join(root, 'node_modules/.cache/minifit-test'); fs.mkdirSync(out, { recursive: true });
for (const f of ['data', 'engine', 'training', 'ranks', 'progress']) { const js = ts.transpileModule(fs.readFileSync(path.join(root, 'lib', f + '.ts'), 'utf8'), { compilerOptions: { module: ts.ModuleKind.ES2020, target: ts.ScriptTarget.ES2020 } }).outputText; fs.writeFileSync(path.join(out, f + '.mjs'), js.replace(/from '\.\/(\w+)'/g, "from './$1.mjs'")); }
const imp = n => import(pathToFileURL(path.join(out, n + '.mjs')).href);
const E = await imp('engine'), R = await imp('ranks'), P = await imp('progress'), D = await imp('data');

let seed = 12345; const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const pick = a => a[Math.floor(rnd() * a.length)], some = a => a.filter(() => rnd() < 0.5);
const GEAR = ['barbell', 'rack', 'bench', 'dumbbells', 'cable', 'machines', 'pullup', 'bands', 'kettlebell', 'cardio'];
const GEARSETS = [[], ['dumbbells'], ['dumbbells', 'bench'], ['bands'], ['kettlebell'], ['pullup', 'bands'], GEAR, GEAR, ['barbell', 'rack', 'bench', 'pullup'], ['cable', 'machines', 'dumbbells']];
const INJ = ['knee', 'lowback', 'shoulder', 'elbow', 'wrist', 'ankle', 'neck'];
const iso = d => d.toISOString().slice(0, 10), addD = (s, n) => { const d = new Date(s + 'T12:00Z'); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
const names = w => w.blocks.flatMap(b => b.exercises.map(e => e.name));
const REGION = { legs: 'lower', push: 'push', pull: 'pull' };
const FOCUS_REGIONS = { push: ['push'], pull: ['pull'], lower: ['lower'], upper: ['push', 'pull'], full: ['push', 'pull', 'lower'], cardio: [] };
const TITLE_FOCUS = { 'Push day': 'push', 'Pull day': 'pull', 'Lower body': 'lower', 'Upper body': 'upper', 'Full body': 'full', 'Conditioning circuit': 'cardio' };

const fails = {}; const fail = (kind, msg) => { (fails[kind] ||= []).push(msg); };
let builds = 0, plans = 0, startsShown = 0, autoPicked = 0, scenarios = 0;
const stats = { focus: {}, mainAlt: 0, mainSame: 0, repeatSessions: 0, sameFocusPairs: 0 };

for (let u = 0; u < 100; u++) {
  scenarios++;
  const p = { units: rnd() < 0.6 ? 'imperial' : 'metric', name: '', age: 20 + Math.floor(rnd() * 40), sex: pick(['male', 'female', '']), heightCm: 155 + Math.floor(rnd() * 40), weightKg: rnd() < 0.1 ? null : 50 + Math.floor(rnd() * 60), goal: pick(['strength', 'muscle', 'fatloss', 'endurance', 'athletic', 'general']), level: pick(['beginner', 'intermediate', 'advanced']), days: 1 + Math.floor(rnd() * 7), minutes: pick([20, 30, 45, 60, 75, 90]), injuries: rnd() < 0.4 ? some(INJ).slice(0, 2) : [], injuryNotes: '', equipment: pick(GEARSETS), other: '' };
  const tag = `user${u} [${p.days}d ${p.goal} ${p.level} gear=${p.equipment.join('+') || 'none'} inj=${p.injuries.join('+') || 'none'}]`;
  let lifts = [], sessionsLog = [], today = '2026-10-05', prevByFocus = {}, mainByFocus = {}; const seen = new Set(); (globalThis.perUser ||= []).push({ seen, gear: p.equipment.length });
  const sessions = Math.min(28, p.days * 4);
  const gap = Math.max(1, Math.round(7 / p.days));
  for (let s = 0; s < sessions; s++) {
    // Mostly let the app decide; sometimes ask for a focus, mention soreness, or give a time.
    const r = rnd();
    const text = r < 0.55 ? 'Build me a good workout for my goal today' : r < 0.85 ? pick(['push day', 'pull day', 'leg day', 'upper body', 'full body', 'quick hiit', 'chest and triceps', 'back and biceps', 'glutes']) : pick(['30 min', 'an hour', '45 minutes, something good']);
    const ans = {};
    if (rnd() < 0.2) ans['Anything sore right now?'] = pick(['Legs', 'Chest / shoulders', 'Back', 'Arms', 'Legs, Back']);
    if (rnd() < 0.3) ans['How is your energy?'] = pick(['Low, tired', 'Normal', 'High, ready to push']);
    let w;
    try { w = E.ruleWorkout(p, text, ans, undefined, undefined, { lifts, sessions: sessionsLog, today }); } catch (e) { fail('crash', `${tag} "${text}": ${e.message}`); continue; }
    builds++;
    for (const b of w.blocks) for (const e of b.exercises) { seen.add(e.name); (globalThis.usage ||= {})[e.name] = (globalThis.usage[e.name] || 0) + 1; }
    const ns = names(w), ms = ns.map(n => D.findMove(n)), focus = TITLE_FOCUS[w.title];
    stats.focus[w.title] = (stats.focus[w.title] || 0) + 1;
    // 1. hard constraints
    if (new Set(ns).size !== ns.length) fail('duplicate exercise', `${tag}: ${ns.join(', ')}`);
    ms.forEach((m, i) => {
      if (!m) fail('unknown exercise', `${tag}: ${ns[i]}`);
      else { if (!D.skillOK(m, p.level) && !R.unlockedMoves(lifts, p.weightKg, p.sex, today).has(m.id)) fail('too advanced for this lifter', `${tag}: ${m.name}`); if (!D.eqOK(m, p.equipment)) fail('needs gear user lacks', `${tag}: ${m.name} (${m.eq})`); if (m.avoid.some(a => p.injuries.includes(a))) fail('hits an injury', `${tag}: ${m.name} avoid=${m.avoid}`); }
    });
    const nExp = w.durationMin <= 25 ? 4 : w.durationMin <= 40 ? 5 : w.durationMin <= 60 ? 6 : 7;
    if (ns.length < Math.min(4, nExp) || ns.length > 7) fail('exercise count', `${tag} ${w.durationMin}min: ${ns.length}`);
    if (/undefined|NaN|null/.test(w.summary + w.title + JSON.stringify(w.blocks))) fail('bad text', `${tag}: ${w.summary}`);
    for (const e of w.blocks.flatMap(b => b.exercises)) if (!(e.sets >= 2 && e.sets <= 6) || !e.reps || !e.rest) fail('bad prescription', `${tag}: ${e.name} ${e.sets}x${e.reps} rest ${e.rest}`);
    // 2. soreness respected
    const sore = ans['Anything sore right now?'] || '';
    const sorePats = [...(/Legs/.test(sore) ? ['squat', 'hinge', 'lunge', 'glute', 'calf'] : []), ...(/Chest/.test(sore) ? ['hpush', 'vpush', 'fly', 'delt'] : []), ...(/Back/.test(sore) ? ['hpull', 'vpull', 'hinge', 'rear'] : []), ...(/Arms/.test(sore) ? ['bi', 'tri'] : [])];
    ms.forEach(m => { if (m && sorePats.includes(m.pat)) fail('trains a sore area', `${tag} sore=${sore}: ${m.name}`); });
    // 3. named focus honoured
    const want = /push|chest/.test(text) ? 'Push day' : /pull|back/.test(text) ? 'Pull day' : /leg|glute/.test(text) ? 'Lower body' : /upper/.test(text) ? 'Upper body' : /full body/.test(text) ? 'Full body' : /hiit/.test(text) ? 'Conditioning circuit' : null;
    if (want && w.title !== want) fail('ignored the asked focus', `${tag} "${text}" -> ${w.title}`);
    // 4. auto focus: for 4+ days with history, never a region trained in the last 48 h if another region is rested
    if (!want) {
      autoPicked++;
      if (p.days <= 3 || !lifts.length) { if (w.title !== 'Full body' && w.title !== 'Conditioning circuit') fail('auto focus should be full body', `${tag}: ${w.title}`); }
      else {
        const opts = p.days === 4 ? ['upper', 'lower'] : ['push', 'pull', 'lower'];
        const last = {}; for (const l of lifts) { const m = D.findMove(l.name), g = m && REGION[m.group]; if (!g) continue; const reg = p.days === 4 && g !== 'lower' ? 'upper' : g; if (!last[reg] || l.date > last[reg]) last[reg] = l.date; }
        const since = r => (last[r] ? (new Date(today) - new Date(last[r])) / 864e5 : 99);
        const rested = opts.filter(r => since(r) >= 2);
        if (rested.length && focus && !rested.includes(focus)) fail('auto focus picked a muscle trained <48h ago', `${tag} ${today}: picked ${focus}, rested: ${rested.join(',')}`);
        if (!/least work/.test(w.summary)) fail('auto focus not explained', `${tag}: ${w.summary}`);
      }
    }
    // 5. rotation vs the previous session with the same focus
    if (prevByFocus[w.title] && !Object.keys(ans).length) {
      stats.sameFocusPairs++;
      if (prevByFocus[w.title].join() === ns.join()) { stats.repeatSessions++; }
      const mainNow = w.blocks.length > 1 ? w.blocks[0].exercises[0].name : null, mainPrev = mainByFocus[w.title];
      const alt = w.blocks[0]?.exercises[0]?.why?.startsWith('Main lift');
      if (mainNow && mainPrev && alt) { if (mainNow === mainPrev) { stats.mainSame++; (stats.ex ||= []).push(`${tag} ${today} ${w.title}: ${mainNow}`); } else stats.mainAlt++; }
      if (prevByFocus[w.title].join() === ns.join()) (stats.rep ||= []).push(`${tag} ${w.title}: ${ns.join(', ')}`);
    }
    prevByFocus[w.title] = ns; mainByFocus[w.title] = w.blocks.length > 1 ? w.blocks[0].exercises[0].name : null;
    // 6. starting weights: what the workout screen would show for each exercise
    for (const e of w.blocks.flatMap(b => b.exercises)) {
      const m = D.findMove(e.name); if (!m || ['core', 'carry', 'cond'].includes(m.pat)) continue;
      const bw = m.eq === '';
      const last = lifts.filter(l => D.findMove(l.name)?.id === m.id).sort((a, b) => (a.date < b.date ? 1 : -1))[0];
      const noW = !last || !last.sets.some(x => x.kg != null);
      const lo = P.repRange(e.reps)?.[0] ?? 8;
      const st = bw || !noW ? null : R.startWeight(e.name, lifts, p.weightKg, p.sex, p.level, lo, p.units === 'imperial', today, p.equipment);
      const t = P.nextTarget(last, e.reps, e.sets, { bw, imperial: p.units === 'imperial', bigLift: false, start: st });
      if (!t) { fail('no target', `${tag}: ${e.name} reps=${e.reps}`); continue; }
      if (st) {
        startsShown++;
        const std = R.STANDARDS[m.id];
        const unitKg = p.units === 'imperial' ? 5 / 2.20462 : 2.5;
        if (!(st.kg > 0) || !isFinite(st.kg)) fail('bad start weight', `${tag}: ${e.name} ${st.kg}`);
        else if (Math.abs(st.kg / unitKg - Math.round(st.kg / unitKg)) > 1e-6 && !(m.eq.startsWith('barbell') && !m.eq.includes('|'))) fail('start weight not in plate steps', `${tag}: ${e.name} ${st.kg}`);
        else if (std && st.kg > std.t[4] * p.weightKg) fail('start weight above Elite 1RM', `${tag}: ${e.name} ${st.kg} kg, bw ${p.weightKg}`);
        if (t.kind !== 'start') fail('start weight not used', `${tag}: ${e.name}`);
      }
    }
    // 7. log the session like a user would: hit the target (or a made-up start), sometimes skip an exercise
    const day = today, doneEx = [];
    for (const e of w.blocks.flatMap(b => b.exercises)) {
      const m = D.findMove(e.name);
      doneEx.push(e.name); // the app records every exercise of a finished workout, skipped or not
      if (rnd() < 0.1) continue;
      if (!m || ['core', 'carry', 'cond'].includes(m.pat)) continue;
      const lo = P.repRange(e.reps)?.[0] ?? 8, bw = m.eq === '';
      const kg = bw ? null : Math.round((p.weightKg || 70) * (0.2 + rnd() * 0.8));
      lifts.push({ date: day, name: e.name, sets: Array.from({ length: e.sets }, () => ({ kg, reps: lo + Math.floor(rnd() * 3) })) });
    }
    sessionsLog.push({ date: day, ex: doneEx, title: w.title });
    today = addD(today, gap + (rnd() < 0.15 ? 1 : 0));
  }
  // 8. weekly plan for this user
  try {
    const pl = E.rulePlan(p, '', {}, { lifts, sessions: sessionsLog, today }); plans++;
    const td = pl.days.filter(d => !d.rest);
    if (td.length !== Math.max(1, Math.min(7, p.days))) fail('plan has wrong number of days', `${tag}: ${td.length}`);
    const seen = {};
    for (const d of td) {
      const ns = d.exercises.map(e => e.name);
      for (const n of ns) { const m = D.findMove(n); if (!m || !D.eqOK(m, p.equipment) || m.avoid.some(a => p.injuries.includes(a))) fail('plan exercise breaks gear/injury', `${tag}: ${n}`); }
      const allowed = m => D.eqOK(m, p.equipment) && !m.avoid.some(a => p.injuries.includes(a));
      // Only strength slots count: core and conditioning fillers repeating isn't a real repeat of the day.
      const avoidable = ns.some(n => { const m = D.findMove(n); return !['core', 'carry', 'cond'].includes(m.pat) && D.LIB.some(x => x.pat === m.pat && allowed(x) && D.skillOK(x, p.level) && !ns.includes(x.name)); });
      if (seen[d.title] && seen[d.title] === ns.join()) (avoidable ? fail : (k, msg) => (stats.unavoidable = (stats.unavoidable || 0) + 1))('plan repeats an identical day (an alternative existed)', `${tag}: ${d.title}: ${ns.join(', ')}`);
      seen[d.title] = ns.join();
    }
  } catch (e) { fail('crash', `${tag} plan: ${e.message}`); }
}

{ const pu = globalThis.perUser.map(u => u.seen.size).sort((a, b) => a - b), med = pu[Math.floor(pu.length / 2)]; const full = globalThis.perUser.filter(u => u.gear >= 8).map(u => u.seen.size).sort((a, b) => a - b); console.log(`variety: median user saw ${med} different exercises in 4 weeks (full-gym users: ${full[Math.floor(full.length / 2)] ?? "-"}); ${Object.keys(globalThis.usage).length} of ${D.LIB.length} library moves were used at least once`); console.log("never picked:", D.LIB.filter(m => !globalThis.usage[m.name]).map(m => m.name).join(", ") || "none"); }
console.log(`scenarios: ${scenarios} users · ${builds} workouts built · ${plans} weekly plans · ${autoPicked} auto-picked focuses · ${startsShown} starting weights`);
(stats.ex||[]).slice(0,5).forEach(x=>console.log('  main same: '+x)); (stats.rep||[]).slice(0,400).forEach(x=>console.log('  repeat: '+x));
console.log('plan repeats with no alternative in the library (expected):', stats.unavoidable || 0);
console.log('focus mix:', JSON.stringify(stats.focus));
console.log(`same-focus session pairs: ${stats.sameFocusPairs}, identical repeats: ${stats.repeatSessions}; main lift alternated ${stats.mainAlt}, stayed same ${stats.mainSame}`);
const kinds = Object.keys(fails);
if (!kinds.length) console.log('NO FAILURES');
for (const k of kinds) { console.log(`\nFAIL ${k}: ${fails[k].length}`); fails[k].slice(0, 400).forEach(m => console.log('   ' + m)); }
if (kinds.length) process.exitCode = 1;
