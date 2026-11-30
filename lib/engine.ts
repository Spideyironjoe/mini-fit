// Built-in programming (works offline, no AI needed) plus normalizers for AI output.
import { LIB, Move, eqOK, findMove, lab, skillOK, GOALS, LEVELS, INJ } from './data';
import { unlockedMoves } from './ranks';
import type { Profile } from './store';

export type Exercise = { name: string; sets: number; reps: string; rest: string; load: string; muscles: string; cues: string[]; why: string };
export type Block = { name: string; note: string; exercises: Exercise[] };
export type Item = { name: string; detail: string };
export type Workout = {
  id: string; title: string; summary: string; durationMin: number; focus: string[];
  warmup: Item[]; blocks: Block[]; cooldown: Item[]; safety: string[];
  source: 'ai' | 'rules'; prompt: string; created: number; done: Record<string, boolean[]>;
  // Weight (kg) and reps typed in for each set, keyed like `done` ("block-exercise").
  entries?: Record<string, SetEntry[]>;
};
export type SetEntry = { kg: number | null; reps: number | null };
export type PlanDay = { day: string; rest: boolean; title: string; focus: string[]; minutes: number; exercises: { name: string; sets: number; reps: string }[] };
export type Plan = { id: string; title: string; summary: string; days: PlanDay[]; source: 'ai' | 'rules'; prompt: string; created: number };
export type Question = { q: string; options: string[]; multi: boolean };

export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36);

export const FIXED: Record<'session' | 'week', Question[]> = {
  session: [
    { q: 'How much time do you have today?', options: ['20 min', '30 min', '45 min', '60 min', '75+ min'], multi: false },
    { q: 'How is your energy?', options: ['Low, tired', 'Normal', 'High, ready to push'], multi: false },
    { q: 'Anything sore right now?', options: ['Nothing', 'Legs', 'Chest / shoulders', 'Back', 'Arms'], multi: true },
    { q: 'How hard do you want it?', options: ['Easy, technique focus', 'Moderate', 'All out'], multi: false },
  ],
  week: [
    { q: 'How long can each session be?', options: ['30 min', '45 min', '60 min', '75+ min'], multi: false },
    { q: 'What matters most this block?', options: ['Strength', 'Muscle size', 'Conditioning', 'Balanced'], multi: false },
    { q: 'Add a cardio or conditioning day?', options: ['Yes', 'No'], multi: false },
  ],
};

// Session length from the request/answers: "45 min", "90 minutes", "1 hour", "1.5 hrs". Clamped to 10–180.
export function pickMin(text: string, ans: Record<string, string>, p: Profile) {
  const t = Object.values(ans).join(' ') + ' ' + text;
  const m = t.match(/(\d+(?:\.\d+)?)\s*\+?\s*(?:min|mins|minutes?)\b/i);
  const h = t.match(/(\d+(?:\.\d+)?|an?|one)\s*(?:hours?|hrs?|hr)\b/i);
  const v = m ? +m[1] : h ? (/^(an?|one)$/i.test(h[1]) ? 1 : +h[1]) * 60 : null;
  return v == null || !isFinite(v) ? p.minutes : Math.max(10, Math.min(180, Math.round(v)));
}

const TEMPL: Record<string, string[]> = {
  lower: ['squat', 'hinge', 'lunge', 'glute', 'squat', 'calf', 'core'], // second squat slot = a quad accessory (leg extension, sissy, Spanish squat…)
  push: ['hpush', 'vpush', 'hpush', 'fly', 'delt', 'tri', 'core'],
  pull: ['vpull', 'hpull', 'hpull', 'rear', 'bi', 'core', 'carry'],
  upper: ['hpush', 'hpull', 'vpush', 'vpull', 'delt', 'bi', 'tri'],
  full: ['squat', 'hpush', 'hinge', 'hpull', 'lunge', 'core', 'carry'],
  cardio: ['cond', 'squat', 'hpush', 'hinge', 'hpull', 'core', 'cond'],
};
export const FNAME: Record<string, string> = { lower: 'Lower body', push: 'Push day', pull: 'Pull day', upper: 'Upper body', full: 'Full body', cardio: 'Conditioning circuit' };
const FTAG: Record<string, string[]> = { lower: ['Quads', 'Glutes', 'Hamstrings'], push: ['Chest', 'Shoulders', 'Triceps'], pull: ['Back', 'Biceps'], upper: ['Chest', 'Back', 'Shoulders', 'Arms'], full: ['Full body'], cardio: ['Conditioning', 'Full body'] };
const SORE: Record<string, string[]> = { legs: ['squat', 'hinge', 'lunge', 'glute', 'calf'], chest: ['hpush', 'vpush', 'fly', 'delt'], back: ['hpull', 'vpull', 'hinge', 'rear'], arms: ['bi', 'tri'] };

// Focus named in the request, or null if it doesn't name one.
function matchFocus(t: string) {
  t = t.toLowerCase();
  if (/cardio|conditioning|hiit|circuit|fat|burn|sweat/.test(t)) return 'cardio';
  if (/full[ -]?body|total body|whole body|everything/.test(t)) return 'full';
  if (/\bpush\b|push-?ups?|chest|tricep|bench/.test(t)) return 'push';
  if (/\bpull\b|back day|\bback\b|bicep|lats/.test(t)) return 'pull';
  if (/leg|lower|glute|quad|hamstring|squat|deadlift|\brdl\b/.test(t)) return 'lower';
  if (/upper|arm|shoulder/.test(t)) return 'upper';
  return null;
}
export const detectFocus = (t: string) => matchFocus(t) || 'full';

// ---- training history the builder learns from ----
type LiftLog = { date: string; name: string; sets: SetEntry[] };
export type BuildCtx = {
  lifts?: LiftLog[];  // logged lifts, any order
  sessions?: { date: string; ex?: string[]; title?: string }[]; // finished (or replaced) workouts and their exercises (covers timed core/cardio moves, which log no lifts)
  recent?: string[];  // exercise names to treat as the most recent session (e.g. the unfinished current workout)
  today?: string;     // YYYY-MM-DD, local
};
const isoToday = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const dayDiff = (a: string, b: string) => Math.round((new Date(b + 'T12:00').getTime() - new Date(a + 'T12:00').getTime()) / 864e5);

// How recently each exercise was done: higher = more recent, missing = never.
export function recency(ctx: BuildCtx = {}) {
  const r: Record<string, number> = {};
  const done = [...(ctx.lifts || []).map(l => ({ date: l.date, name: l.name })), ...(ctx.sessions || []).flatMap(s => (Array.isArray(s?.ex) ? s.ex : []).map(name => ({ date: String(s.date), name: String(name) })))];
  done.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  done.forEach((l, i) => { const m = findMove(l.name); if (m) r[m.id] = i + 1; });
  const top = done.length + 1;
  for (const n of ctx.recent || []) { const m = findMove(n); if (m) r[m.id] = top; }
  return r;
}

// No focus asked for: train what has had the least work lately, and rest anything trained in the
// last 48 hours. 1–3 days a week stays full body (the best use of few sessions).
const REGION: Record<string, string> = { legs: 'lower', push: 'push', pull: 'pull' };
export function autoFocus(p: Profile, ctx: BuildCtx): { f: string; why: string } {
  const lifts = ctx.lifts || [], today = ctx.today || isoToday();
  if (!lifts.length || p.days <= 3) return { f: 'full', why: '' };
  const opts = p.days === 4 ? ['upper', 'lower'] : ['push', 'pull', 'lower'];
  const sets: Record<string, number> = {}, last: Record<string, string> = {};
  for (const l of lifts) {
    const m = findMove(l.name), g = m ? REGION[m.group] : undefined;
    if (!g) continue;
    const reg = p.days === 4 && g !== 'lower' ? 'upper' : g, ago = dayDiff(l.date, today);
    if (ago < 0) continue;
    if (ago < 7) sets[reg] = (sets[reg] || 0) + l.sets.length;
    if (!last[reg] || l.date > last[reg]) last[reg] = l.date;
  }
  const since = (r: string) => (last[r] ? dayDiff(last[r], today) : Infinity);
  let pool = opts.filter(r => since(r) >= 2);
  if (!pool.length) pool = opts;
  pool.sort((a, b) => (sets[a] || 0) - (sets[b] || 0) || since(b) - since(a));
  const f = pool[0], n = sets[f] || 0, d = since(f);
  const label = FNAME[f].toLowerCase().replace(' day', '');
  const why = `Picked ${label} because it has had the least work this week (${n} set${n === 1 ? '' : 's'} logged)${!isFinite(d) ? '' : d === 0 ? ', last trained earlier today' : `, last trained ${d} day${d === 1 ? '' : 's'} ago`}.`;
  return { f, why };
}

// Main lifts favour equipment you can load heavy and alternate between two options;
// accessories rotate through similar moves. Least recently done wins.
// How heavily a move can be loaded with the gear you actually have (0 = barbell … 4 = bodyweight).
const ITEM_RANK: Record<string, number> = { barbell: 0, machines: 1, cable: 1, pullup: 1, dumbbells: 2, kettlebell: 2, bands: 3 };
const loadRank = (m: Move, gear: string[]) => Math.min(4, ...m.eq.split(/[,|]/).filter(x => x && gear.includes(x)).map(x => ITEM_RANK[x] ?? 4));
const NOT_MAIN = new Set(['leg-extension', 'box-squat', 'kettlebell-swing', 'single-leg-rdl', 'rack-pull', 'incline-push-up', 'band-pulldown', 'straight-arm-pulldown', 'jump-squat', 'superman', 'dumbbell-pullover', 'inverted-row',
  'sissy-squat', 'spanish-squat', 'good-morning', 'back-extension', 'scapular-pull-up', 'renegade-row', 'curtsy-lunge', 'zercher-squat']);
// Favourites get a head start in rotation, worth about this many logged exercises (roughly a session).
const FAV_BONUS = 8;
function choose(cands: Move[], main: boolean, rec: Record<string, number>, gear: string[], favs: Set<string> = new Set()) {
  const rank = (m: Move) => loadRank(m, gear);
  const ranked = cands.map((m, i) => ({ m, i })).sort((a, b) => rank(a.m) - rank(b.m) || Number(favs.has(b.m.id)) - Number(favs.has(a.m.id)) || a.i - b.i).map(x => x.m);
  if (!ranked.length) return null;
  const best = rank(ranked[0]);
  let pool: Move[];
  // Main lifts: two strong options. Strength accessories: skip much lighter-loading options when heavier ones exist.
  // Core, carries and conditioning: everything allowed takes turns.
  // (A bodyweight move is only a main lift when nothing loadable fits.)
  if (main) { const big = ranked.filter(m => !NOT_MAIN.has(m.id) && rank(m) <= best + 2 && (rank(m) < 4 || best === 4)); pool = (big.length ? big : ranked).slice(0, 2); }
  else if (['core', 'carry', 'cond'].includes(ranked[0].pat)) pool = ranked;
  else pool = ranked.filter(m => rank(m) <= best + 2);
  // A favourite always gets a place in the pool.
  for (const m of ranked) if (favs.has(m.id) && !pool.includes(m) && !(main && NOT_MAIN.has(m.id))) pool = main ? [m, pool[0]].filter(Boolean) : [...pool, m];
  const score = (m: Move) => (rec[m.id] ?? 0) - (favs.has(m.id) ? FAV_BONUS : 0);
  let pick = pool[0];
  for (const m of pool) if (score(m) < score(pick)) pick = m;
  return { pick, pool };
}

type Rx = { sets: number; reps: string; rest: string; load: string };
function scheme(goal: string, level: string, at: string) {
  const base: any = ({
    strength: { n: 2, main: { sets: 4, reps: '4–6', rest: '2–3 min', load: 'Heavy: 2 reps left in the tank' }, acc: { sets: 3, reps: '8–10', rest: '90s', load: 'Moderate: 2–3 reps left' } },
    muscle: { n: 2, main: { sets: 4, reps: '6–10', rest: '2 min', load: 'Hard: 1–2 reps left' }, acc: { sets: 3, reps: '10–15', rest: '60–90s', load: 'Hard: 1–2 reps left' } },
    fatloss: { n: 0, circuit: 1, acc: { sets: 3, reps: '12–15', rest: '30s', load: 'Moderate, keep moving' } },
    endurance: { n: 0, circuit: 1, acc: { sets: 3, reps: '15–20', rest: '30–45s', load: 'Light to moderate' } },
    athletic: { n: 1, main: { sets: 4, reps: '5, explosive', rest: '2 min', load: 'Fast, crisp reps' }, acc: { sets: 3, reps: '6–8', rest: '90s', load: 'Hard: 2 reps left' } },
    general: { n: 2, main: { sets: 3, reps: '8–10', rest: '90s', load: 'Moderate: 2–3 reps left' }, acc: { sets: 3, reps: '10–12', rest: '60s', load: 'Moderate' } },
  } as any)[goal] || { n: 2, main: { sets: 3, reps: '8–10', rest: '90s', load: 'Moderate' }, acc: { sets: 3, reps: '10–12', rest: '60s', load: 'Moderate' } };
  const s = JSON.parse(JSON.stringify(base));
  const adj = (level === 'beginner' ? -1 : 0) + (/low|tired|easy|technique/.test(at) ? -1 : 0) + (/high|all out|ready to push/.test(at) ? 1 : 0);
  for (const k of ['main', 'acc']) if (s[k]) s[k].sets = Math.max(2, Math.min(5, s[k].sets + adj));
  return s as { n: number; circuit?: number; main?: Rx; acc: Rx };
}
function rxFor(m: Move, i: number, s: ReturnType<typeof scheme>): Rx {
  if (m.pat === 'core') return { sets: s.acc.sets, reps: /plank/i.test(m.name) ? '30–45 sec' : /hold|l-sit/i.test(m.name) ? '15–30 sec' : /rollout|flag|toes-to-bar/i.test(m.name) ? '5–10' : '8–12 each side', rest: '45s', load: 'Slow, controlled reps' };
  if (m.pat === 'carry' && /hang/i.test(m.name)) return { sets: 3, reps: '20–40 sec', rest: '60s', load: 'Relaxed shoulders, strong grip' };
  if (m.pat === 'carry') return { sets: 3, reps: '40 m or 45 sec', rest: '60s', load: 'Heavy, stay upright' };
  if (m.pat === 'cond') return { sets: 6, reps: '30s hard / 30s easy', rest: '—', load: 'Hard: about 8 out of 10 effort' };
  return { ...(i < s.n && s.main ? s.main : s.acc) };
}

// Gear limits in the request ("just dumbbells", "no equipment") narrow your profile gear for this session.
export function gearFromText(text: string, equipment: string[]) {
  const t = text.toLowerCase();
  if (/no (equipment|gear|weights)|bodyweight only|(just|only) (my )?(own )?bodyweight/.test(t)) return [];
  const m = t.match(/\b(?:just|only)\s+(?:my\s+|a\s+|some\s+|a pair of\s+)?(dumbbells?|db|kettlebells?|kb|resistance bands?|bands?|barbell)\b|\b(dumbbells?|kettlebells?|resistance bands?|bands?|barbell)\s+only\b/);
  if (!m) return equipment;
  const w = m[1] || m[2];
  const item = /^d/.test(w) ? 'dumbbells' : /^k/.test(w) ? 'kettlebell' : /barbell/.test(w) ? 'barbell' : 'bands';
  return equipment.includes(item) ? [item, ...(item === 'dumbbells' || item === 'barbell' ? equipment.filter(e => e === 'bench' || (item === 'barbell' && e === 'rack')) : [])] : equipment;
}
// Lifts named in the request ("a stronger bench", "deadlift day") are put first in their slot.
const ALIAS: [RegExp, string][] = [[/\bbench\b(?! dips?)/, 'bench-press'], [/\bdeadlifts?\b/, 'deadlift'], [/\bsquats?\b/, 'back-squat'], [/overhead press|\bohp\b|military press/, 'overhead-press'], [/\bpull-?ups?\b|\bchin-?ups?\b/, 'pull-up'], [/\bhip thrusts?\b/, 'hip-thrust']];
export function namedLifts(text: string) {
  const t = text.toLowerCase(), ids = new Set<string>();
  for (const m of LIB) if (m.name.length > 5 && t.includes(m.name.toLowerCase())) ids.add(m.id);
  // Short words ("bench", "squat") only count when no exact name for that kind of move was given.
  const pats = new Set([...ids].map(id => LIB.find(m => m.id === id)!.pat));
  for (const [re, id] of ALIAS) if (re.test(t) && !pats.has(LIB.find(m => m.id === id)!.pat)) ids.add(id);
  // "dumbbell bench press" also matches "bench press"; keep the most specific name.
  for (const id of [...ids]) { const n = LIB.find(m => m.id === id)!.name.toLowerCase(); if ([...ids].some(o => o !== id && LIB.find(m => m.id === o)!.name.toLowerCase().includes(n))) ids.delete(id); }
  return ids;
}

// Main lifts rotate within the same kind of day (push days alternate their own main lifts), so this
// recency only counts earlier sessions with the same title.
export const recencyForDay = (ctx: BuildCtx, title: string) => recency({ sessions: (ctx.sessions || []).filter(s => s.title === title) });

export function ruleWorkout(p: Profile, text: string, ans: Record<string, string> = {}, focusIn?: string, minIn?: number, ctx: BuildCtx = {}, rec = recency(ctx), recDay?: Record<string, number>): Omit<Workout, 'id' | 'source' | 'prompt' | 'created' | 'done'> {
  const at = Object.values(ans).join(' ').toLowerCase();
  const asked = focusIn || matchFocus(text), auto = asked ? null : autoFocus(p, ctx);
  const focus = asked || auto!.f, min = minIn || pickMin(text, ans, p);
  const recM = recDay || recencyForDay(ctx, FNAME[focus]);
  const recMain = Object.keys(recM).length ? recM : rec;
  const n = min <= 25 ? 4 : min <= 40 ? 5 : min <= 60 ? 6 : 7;
  const sore: string[] = [];
  const sa = Object.entries(ans).find(([q]) => /sore/i.test(q));
  if (sa) {
    const v = sa[1].toLowerCase();
    if (v.includes('leg')) sore.push(...SORE.legs);
    if (/chest|shoulder/.test(v)) sore.push(...SORE.chest);
    if (/back/.test(v)) sore.push(...SORE.back);
    if (v.includes('arm')) sore.push(...SORE.arms);
  }
  let pats = TEMPL[focus].filter(x => !sore.includes(x));
  const fill = ['core', 'cond', 'carry', 'core']; let fi = 0;
  while (pats.length < n) pats.push(fill[fi++ % 4]);
  pats = pats.slice(0, n);
  if (p.goal === 'fatloss' && focus !== 'cardio' && n >= 5) pats[n - 1] = 'cond';
  const used = new Set<string>(), ex: Move[] = [];
  const gear = gearFromText(text, p.equipment), named = namedLifts(text);
  // Harder moves: allowed at your experience level, or unlocked once your strength rank for that muscle is high enough.
  const unlocked = unlockedMoves(ctx.lifts || [], p.weightKg, p.sex, ctx.today || isoToday());
  const blocked = new Set(p.blocked || []), favs = new Set(p.favs || []);
  const ok = (m: Move) => !used.has(m.id) && !blocked.has(m.id) && eqOK(m, gear) && (skillOK(m, p.level) || unlocked.has(m.id)) && !m.avoid.some(a => p.injuries.includes(a)) && !sore.includes(m.pat);
  const s = scheme(p.goal, p.level, at);
  const circuitMode = !!s.circuit || focus === 'cardio';
  const why: Record<string, string> = {};
  // A main lift's alternate is kept out of this session's accessories, so the two really take turns.
  const reserved = new Set<string>();
  for (const pat of pats) {
    const main = !circuitMode && ex.length < s.n && !['core', 'carry', 'cond'].includes(pat);
    let cands = LIB.filter(m => m.pat === pat && ok(m));
    // Circuits keep to moves you can set up fast: dumbbells, kettlebells, bands and bodyweight.
    if (circuitMode) { const light = gear.filter(g => !['barbell', 'rack', 'machines', 'cable'].includes(g)); const quick = cands.filter(m => eqOK(m, light)); if (quick.length) cands = quick; }
    const free = cands.filter(m => !reserved.has(m.id));
    const want = cands.find(m => named.has(m.id));
    // An accessory slot whose only options are the main lift's alternate is left for the top-up instead.
    if (!want && !free.length && !main) continue;
    const c = want ? { pick: want, pool: [want] } : choose(free.length ? free : cands, main, main ? recMain : rec, gear, favs);
    if (!c) continue;
    if (want) { named.delete(want.id); why[want.id] = 'You asked for this one, so it leads this slot.'; }
    used.add(c.pick.id); ex.push(c.pick);
    const others = c.pool.filter(m => m.id !== c.pick.id);
    if (main) others.forEach(m => reserved.add(m.id));
    if (main && others.length && !want) why[c.pick.id] = `Main lift. It alternates with ${others[0].name} from session to session, so both keep progressing.`;
    else if (others.length) why[c.pick.id] = `This slot rotates between similar moves (${others.slice(0, 2).map(m => m.name).join(', ')}). This is the one you've done least recently.`;
    if (favs.has(c.pick.id) && !want) why[c.pick.id] = (why[c.pick.id] ? why[c.pick.id] + ' ' : '') + 'One of your favourites.';
    if (unlocked.has(c.pick.id) && !skillOK(c.pick, p.level)) why[c.pick.id] = (why[c.pick.id] ? why[c.pick.id] + ' ' : '') + 'Unlocked by your strength rank.';
  }
  // A lift you asked for that today's template has no slot for (e.g. "deadlift day" on a pull day):
  // big lifts lead the session, smaller ones take the last accessory spot.
  for (const id of named) {
    const m = LIB.find(x => x.id === id)!;
    if (!ok(m)) continue;
    if (ex.length >= n) ex.splice(ex.length - 1, 1);
    const big = ['squat', 'hinge', 'hpush', 'vpush', 'hpull', 'vpull'].includes(m.pat) && !circuitMode;
    ex.splice(big ? 0 : ex.length, 0, m); used.add(m.id);
    why[m.id] = 'You asked for this one, so it leads this slot.';
  }
  // Too few moves fit the gear, injuries or soreness: first more work for today's focus, then
  // (to at least 4) easy core, glute and conditioning moves, then anything else that's allowed.
  // Strength moves go in before any core, carry or conditioning work; the rest go at the end.
  const FINISHERS = ['core', 'carry', 'cond'];
  const topUp = (f: (m: Move) => boolean, upTo: number) => {
    while (ex.length < upTo) {
      const c = choose(LIB.filter(m => f(m) && ok(m)), false, rec, gear, favs); if (!c) break;
      used.add(c.pick.id);
      const at = FINISHERS.includes(c.pick.pat) ? -1 : ex.findIndex(m => FINISHERS.includes(m.pat));
      if (at < 0) ex.push(c.pick); else ex.splice(at, 0, c.pick);
    }
  };
  if (focus !== 'cardio') topUp(m => TEMPL[focus].includes(m.pat) && !['core', 'carry', 'cond'].includes(m.pat), n);
  topUp(m => ['core', 'glute', 'cond'].includes(m.pat), Math.min(n, 4));
  topUp(() => true, Math.min(n, 4));
  // Mark these as just done, so later days in a plan rotate too.
  const top = Math.max(0, ...Object.values(rec)) + 1, topM = Math.max(0, ...Object.values(recM)) + 1;
  for (const m of ex) { rec[m.id] = top; recM[m.id] = topM; }
  const list: Exercise[] = ex.map((m, i) => ({ name: m.name, muscles: m.muscles, cues: m.cues, why: why[m.id] || '', ...rxFor(m, circuitMode ? s.n : i, s) }));
  const blocks: Block[] = circuitMode
    ? [{ name: 'Circuit', note: 'Move from one exercise to the next with minimal rest. Rest 90 seconds after each round.', exercises: list }]
    : [{ name: 'Main work', note: '', exercises: list.slice(0, Math.max(1, s.n)) }, { name: 'Accessories', note: '', exercises: list.slice(Math.max(1, s.n)) }].filter(b => b.exercises.length);
  const safety: string[] = [];
  if (p.injuries.length) safety.push('Skipped movements that load your ' + p.injuries.map(i => lab(INJ, i).toLowerCase()).join(' and ') + '. Stop anything that causes sharp pain.');
  if (sore.length) safety.push('Worked around the soreness you mentioned.');
  return {
    title: FNAME[focus],
    summary: `A ${min}-minute ${FNAME[focus].toLowerCase()} session set up for ${lab(GOALS, p.goal).toLowerCase()} at ${p.level === 'intermediate' ? 'an' : 'a'} ${lab(LEVELS, p.level).toLowerCase()} level, using only the gear you have.${auto?.why ? ' ' + auto.why : ''}`,
    durationMin: min, focus: FTAG[focus],
    warmup: [
      { name: 'Easy cardio or brisk walk', detail: '3–5 minutes at a conversational pace' },
      { name: 'Dynamic mobility', detail: focus === 'lower' ? 'Leg swings, hip circles, bodyweight squats' : focus === 'full' || focus === 'cardio' ? 'Arm circles, leg swings, inchworms' : 'Arm circles, band pull-aparts, cat-cow' },
      { name: 'Ramp-up sets', detail: '2 light sets of your first exercise' },
    ],
    blocks,
    cooldown: [{ name: 'Easy walk', detail: '2–3 minutes to bring your heart rate down' }, { name: 'Stretch what you trained', detail: '30–45 seconds per muscle' }],
    safety,
  };
}

const DAYN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const SPLIT: Record<number, string[]> = { 1: ['full'], 2: ['full', 'full'], 3: ['full', 'full', 'full'], 4: ['upper', 'lower', 'upper', 'lower'], 5: ['push', 'pull', 'lower', 'upper', 'cardio'], 6: ['push', 'pull', 'lower', 'push', 'pull', 'lower'], 7: ['push', 'pull', 'lower', 'cardio', 'push', 'pull', 'lower'] };
const SLOTS: Record<number, number[]> = { 1: [0], 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 4, 5], 6: [0, 1, 2, 3, 4, 5], 7: [0, 1, 2, 3, 4, 5, 6] };
// Which weekdays (0 = Monday … 6 = Sunday) a plan with `days` training days uses.
export const trainingDays = (days: number) => SLOTS[Math.max(1, Math.min(7, Math.round(+days || 3)))];
export const DAY_NAMES = DAYN;
export function rulePlan(p: Profile, text: string, ans: Record<string, string>, ctx: BuildCtx = {}): Omit<Plan, 'id' | 'source' | 'prompt' | 'created'> {
  const d = Math.max(1, Math.min(7, Math.round(+p.days || 3))), min = pickMin(text, ans, p), split = SPLIT[d], slots = SLOTS[d];
  const rec = recency(ctx); // shared across the week, so repeated day types get different exercises
  const recDay: Record<string, Record<string, number>> = {}; // main-lift rotation per day type
  const days: PlanDay[] = DAYN.map((day, i) => {
    const k = slots.indexOf(i);
    if (k < 0) return { day, rest: true, title: 'Rest', focus: [], minutes: 0, exercises: [] };
    const f = split[k], w = ruleWorkout(p, '', ans, f, min, ctx, rec, (recDay[f] ??= recencyForDay(ctx, FNAME[f])));
    return { day, rest: false, title: FNAME[f], focus: FTAG[f], minutes: min, exercises: w.blocks.flatMap(b => b.exercises).map(e => ({ name: e.name, sets: e.sets, reps: e.reps })) };
  });
  return { title: d + '-day ' + lab(GOALS, p.goal).toLowerCase() + ' plan', summary: `${d} training days with rest between hard sessions, built from the gear you have and steering clear of your listed injuries. Main lifts alternate between two variations and accessories rotate, so repeated day types aren't identical.`, days };
}

// A weekly-plan day turned into today's workout with exactly the exercises, sets and reps the plan lists.
// Rest, effort and form cues come from the library (built-in or AI plans alike).
export function workoutFromPlanDay(p: Profile, d: PlanDay): Omit<Workout, 'id' | 'source' | 'prompt' | 'created' | 'done'> {
  const s = scheme(p.goal, p.level, '');
  const focus = Object.entries(FNAME).find(([, v]) => v === d.title)?.[0] || detectFocus(d.title + ' ' + d.focus.join(' '));
  const circuit = !!s.circuit || focus === 'cardio';
  const list: Exercise[] = d.exercises.map((e, i) => {
    const m = findMove(e.name);
    const rx = m ? rxFor(m, circuit ? s.n : i, s) : { sets: e.sets, reps: e.reps, rest: '60–90s', load: '' };
    return { name: m?.name || e.name, muscles: m?.muscles || '', cues: m?.cues || [], why: 'From your weekly plan.', ...rx, sets: e.sets, reps: e.reps };
  });
  const nMain = circuit ? 0 : list.findIndex((e, i) => i >= s.n || ['core', 'carry', 'cond'].includes(findMove(e.name)?.pat || ''));
  const cut = nMain < 0 ? list.length : Math.max(1, nMain);
  const blocks: Block[] = circuit
    ? [{ name: 'Circuit', note: 'Move from one exercise to the next with minimal rest. Rest 90 seconds after each round.', exercises: list }]
    : [{ name: 'Main work', note: '', exercises: list.slice(0, cut) }, { name: 'Accessories', note: '', exercises: list.slice(cut) }].filter(b => b.exercises.length);
  return {
    title: d.title, summary: `${d.day}'s session from your weekly plan: ${d.exercises.length} exercises, about ${d.minutes} minutes.`,
    durationMin: d.minutes, focus: d.focus,
    warmup: [
      { name: 'Easy cardio or brisk walk', detail: '3–5 minutes at a conversational pace' },
      { name: 'Dynamic mobility', detail: focus === 'lower' ? 'Leg swings, hip circles, bodyweight squats' : focus === 'full' || focus === 'cardio' ? 'Arm circles, leg swings, inchworms' : 'Arm circles, band pull-aparts, cat-cow' },
      { name: 'Ramp-up sets', detail: '2 light sets of your first exercise' },
    ],
    blocks,
    cooldown: [{ name: 'Easy walk', detail: '2–3 minutes to bring your heart rate down' }, { name: 'Stretch what you trained', detail: '30–45 seconds per muscle' }],
    safety: p.injuries.length ? ['Stop anything that causes sharp pain, and swap it for another move.'] : [],
  };
}

// True once any set is ticked or any weight/reps typed in.
export const workoutStarted = (w: Workout | null | undefined) => !!w && (Object.values(w.done || {}).some(a => a.some(Boolean)) || Object.values(w.entries || {}).some(a => a.some(x => x && (x.kg != null || x.reps != null))));
// Exercise names in a workout. A workout that's replaced or discarded is remembered (`work.seen`) so rotation skips it next time.
export const workoutNames = (w: Workout) => w.blocks.flatMap(b => b.exercises.map(e => e.name));
export const rememberSeen = (seen: { date: string; ex: string[]; title?: string }[] | undefined, w: Workout | null | undefined, date: string) =>
  w ? [...(seen || []), { date, ex: workoutNames(w), title: w.title }].slice(-20) : seen || [];

// ---- normalize AI output so bad JSON can't break the UI ----
const str = (v: any, n = 200) => (typeof v === 'string' ? v.slice(0, n) : typeof v === 'number' ? String(v) : '');
const arr = (v: any): any[] => (Array.isArray(v) ? v : []);
const items = (v: any): Item[] => arr(v).map(x => (typeof x === 'string' ? { name: x.slice(0, 80), detail: '' } : { name: str(x?.name, 80), detail: str(x?.detail, 180) })).filter(x => x.name).slice(0, 8);
const normEx = (e: any): Exercise => ({ name: str(e?.name, 80), sets: Math.max(1, Math.min(10, parseInt(e?.sets) || 3)), reps: str(e?.reps, 40) || '10', rest: str(e?.rest, 30) || '60s', load: str(e?.load, 140), muscles: str(e?.muscles, 80), cues: arr(e?.cues).map(c => str(c, 180)).filter(Boolean).slice(0, 5), why: str(e?.why, 220) });
export function normWorkout(o: any, p: Profile) {
  if (!o || typeof o !== 'object') return null;
  const blocks = arr(o.blocks).map(b => ({ name: str(b?.name, 60) || 'Workout', note: str(b?.note, 220), exercises: arr(b?.exercises).map(normEx).filter(e => e.name).slice(0, 10) })).filter(b => b.exercises.length).slice(0, 5);
  if (!blocks.length) return null;
  return { title: str(o.title, 80) || 'Your workout', summary: str(o.summary, 400), durationMin: Math.max(10, Math.min(180, parseInt(o.durationMin) || p.minutes)), focus: arr(o.focus).map(f => str(f, 30)).filter(Boolean).slice(0, 6), warmup: items(o.warmup), blocks, cooldown: items(o.cooldown), safety: arr(o.safety).map(s => str(s, 260)).filter(Boolean).slice(0, 4) };
}
export function normPlan(o: any, p: Profile) {
  if (!o || typeof o !== 'object') return null;
  const days: PlanDay[] = arr(o.days).slice(0, 7).map(d => ({ day: str(d?.day, 10) || 'Day', rest: !!d?.rest || !arr(d?.exercises).length, title: str(d?.title, 60) || (d?.rest ? 'Rest' : 'Training'), focus: arr(d?.focus).map(f => str(f, 30)).filter(Boolean).slice(0, 5), minutes: Math.max(10, Math.min(180, parseInt(d?.minutes) || p.minutes)), exercises: arr(d?.exercises).map(e => ({ name: str(e?.name, 80), sets: Math.max(1, Math.min(10, parseInt(e?.sets) || 3)), reps: str(e?.reps, 30) || '10' })).filter(e => e.name).slice(0, 8) }));
  if (days.filter(d => !d.rest).length < 1) return null;
  return { title: str(o.title, 80) || 'Your week', summary: str(o.summary, 400), days };
}
export function normQuestions(v: any): Question[] | null {
  const out = arr(v?.questions).map(q => ({ q: str(q?.q, 140), options: arr(q?.options).map(o => String(o).slice(0, 50)).filter(Boolean).slice(0, 5), multi: !!q?.multi })).filter(q => q.q && q.options.length >= 2).slice(0, 4);
  return out.length ? out : null;
}

export function setsDone(w: Workout) {
  let d = 0, t = 0;
  w.blocks.forEach((b, bi) => b.exercises.forEach((e, ei) => { t += e.sets; d += (w.done[bi + '-' + ei] || []).filter(Boolean).length; }));
  return { d, t };
}
// Rest in seconds from text like "90s", "2 min", "2–3 min", "1:30", "2m". Defaults to 60.
export function parseRest(s: string) {
  s = String(s).toLowerCase();
  const clock = s.match(/(\d+):(\d{2})/); if (clock) return +clock[1] * 60 + +clock[2];
  const m = s.match(/(\d+(?:\.\d+)?)/); if (!m) return 60;
  const n = +m[1]; return /min|\d\s*m\b/.test(s) ? Math.round(n * 60) : n;
}
