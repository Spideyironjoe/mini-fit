// Built-in programming (works offline) plus normalizers for AI output.
import { LIB, Move, eqOK, lab, GOALS, LEVELS, INJ } from './data';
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
  lower: ['squat', 'hinge', 'lunge', 'glute', 'calf', 'core', 'core'],
  push: ['hpush', 'vpush', 'hpush', 'fly', 'delt', 'tri', 'core'],
  pull: ['vpull', 'hpull', 'hpull', 'rear', 'bi', 'core', 'carry'],
  upper: ['hpush', 'hpull', 'vpush', 'vpull', 'delt', 'bi', 'tri'],
  full: ['squat', 'hpush', 'hinge', 'hpull', 'lunge', 'core', 'carry'],
  cardio: ['cond', 'squat', 'hpush', 'hinge', 'hpull', 'core', 'cond'],
};
export const FNAME: Record<string, string> = { lower: 'Lower body', push: 'Push day', pull: 'Pull day', upper: 'Upper body', full: 'Full body', cardio: 'Conditioning circuit' };
const FTAG: Record<string, string[]> = { lower: ['Quads', 'Glutes', 'Hamstrings'], push: ['Chest', 'Shoulders', 'Triceps'], pull: ['Back', 'Biceps'], upper: ['Chest', 'Back', 'Shoulders', 'Arms'], full: ['Full body'], cardio: ['Conditioning', 'Full body'] };
const SORE: Record<string, string[]> = { legs: ['squat', 'hinge', 'lunge', 'glute', 'calf'], chest: ['hpush', 'vpush', 'fly', 'delt'], back: ['hpull', 'vpull', 'hinge', 'rear'], arms: ['bi', 'tri'] };

export function detectFocus(t: string) {
  t = t.toLowerCase();
  if (/cardio|conditioning|hiit|circuit|fat|burn|sweat/.test(t)) return 'cardio';
  if (/\bpush\b|push-?ups?|chest|tricep|bench/.test(t)) return 'push';
  if (/\bpull\b|back day|\bback\b|bicep|lats/.test(t)) return 'pull';
  if (/leg|lower|glute|quad|hamstring|squat/.test(t)) return 'lower';
  if (/upper|arm|shoulder/.test(t)) return 'upper';
  return 'full';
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
  if (m.pat === 'core') return { sets: s.acc.sets, reps: /plank/i.test(m.name) ? '30–45 sec' : '8–12 each side', rest: '45s', load: 'Slow, controlled reps' };
  if (m.pat === 'carry') return { sets: 3, reps: '40 m or 45 sec', rest: '60s', load: 'Heavy, stay upright' };
  if (m.pat === 'cond') return { sets: 6, reps: '30s hard / 30s easy', rest: '—', load: 'Hard: about 8 out of 10 effort' };
  return { ...(i < s.n && s.main ? s.main : s.acc) };
}

export function ruleWorkout(p: Profile, text: string, ans: Record<string, string> = {}, focusIn?: string, minIn?: number): Omit<Workout, 'id' | 'source' | 'prompt' | 'created' | 'done'> {
  const at = Object.values(ans).join(' ').toLowerCase();
  const focus = focusIn || detectFocus(text), min = minIn || pickMin(text, ans, p);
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
  const ok = (m: Move) => !used.has(m.id) && eqOK(m, p.equipment) && !m.avoid.some(a => p.injuries.includes(a)) && !sore.includes(m.pat);
  for (const pat of pats) { const c = LIB.find(m => m.pat === pat && ok(m)); if (c) { used.add(c.id); ex.push(c); } }
  for (const m of LIB) { if (ex.length >= Math.min(n, 4)) break; if (['core', 'glute', 'cond'].includes(m.pat) && ok(m)) { used.add(m.id); ex.push(m); } }
  const s = scheme(p.goal, p.level, at);
  const list: Exercise[] = ex.map((m, i) => ({ name: m.name, muscles: m.muscles, cues: m.cues, why: '', ...rxFor(m, i, s) }));
  const circuit = s.circuit || focus === 'cardio';
  const blocks: Block[] = circuit
    ? [{ name: 'Circuit', note: 'Move from one exercise to the next with minimal rest. Rest 90 seconds after each round.', exercises: list }]
    : [{ name: 'Main work', note: '', exercises: list.slice(0, Math.max(1, s.n)) }, { name: 'Accessories', note: '', exercises: list.slice(Math.max(1, s.n)) }].filter(b => b.exercises.length);
  const safety: string[] = [];
  if (p.injuries.length) safety.push('Skipped movements that load your ' + p.injuries.map(i => lab(INJ, i).toLowerCase()).join(' and ') + '. Stop anything that causes sharp pain.');
  if (sore.length) safety.push('Worked around the soreness you mentioned.');
  return {
    title: FNAME[focus],
    summary: `A ${min}-minute ${FNAME[focus].toLowerCase()} session set up for ${lab(GOALS, p.goal).toLowerCase()} at ${p.level === 'intermediate' ? 'an' : 'a'} ${lab(LEVELS, p.level).toLowerCase()} level, using only the gear you have.`,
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
export function rulePlan(p: Profile, text: string, ans: Record<string, string>): Omit<Plan, 'id' | 'source' | 'prompt' | 'created'> {
  const d = Math.max(1, Math.min(7, Math.round(+p.days || 3))), min = pickMin(text, ans, p), split = SPLIT[d], slots = SLOTS[d];
  const days: PlanDay[] = DAYN.map((day, i) => {
    const k = slots.indexOf(i);
    if (k < 0) return { day, rest: true, title: 'Rest', focus: [], minutes: 0, exercises: [] };
    const f = split[k], w = ruleWorkout(p, '', ans, f, min);
    return { day, rest: false, title: FNAME[f], focus: FTAG[f], minutes: min, exercises: w.blocks.flatMap(b => b.exercises).map(e => ({ name: e.name, sets: e.sets, reps: e.reps })) };
  });
  return { title: d + '-day ' + lab(GOALS, p.goal).toLowerCase() + ' plan', summary: `${d} training days with rest between hard sessions, built from the gear you have and steering clear of your listed injuries.`, days };
}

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
