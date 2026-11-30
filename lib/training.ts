// Training helpers: personal records, plate maths, exercise swaps and the weekly summary.
// Pure functions (no React) so they can be unit-tested.
import { LIB, MUS, Move, eqOK, findMove } from './data';
import type { SetEntry } from './engine';

type Lift = { date: string; name: string; sets: SetEntry[] };
const key = (name: string) => String(name).toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).map(w => (w.length >= 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w)).join('');
const e1rm = (kg: number, reps: number) => (reps <= 1 ? kg : kg * (1 + reps / 30));

// Best set score: estimated 1RM for weighted sets, reps for bodyweight-only sets.
export function bestScore(sets: SetEntry[]) {
  let w = 0, r = 0;
  for (const s of sets) {
    if (s.kg != null && s.kg > 0 && s.reps) w = Math.max(w, e1rm(s.kg, s.reps));
    else if (s.reps) r = Math.max(r, s.reps);
  }
  return w > 0 ? { kind: 'kg' as const, v: w } : { kind: 'reps' as const, v: r };
}

// Exercises in `today` that beat every earlier session of the same exercise. First-ever sessions don't count.
export function findPRs(today: Lift[], history: Lift[]) {
  const out: { name: string; kind: 'kg' | 'reps'; before: number; now: number }[] = [];
  for (const l of today) {
    const prev = history.filter(h => key(h.name) === key(l.name));
    if (!prev.length) continue;
    const now = bestScore(l.sets);
    if (!now.v) continue;
    const before = Math.max(0, ...prev.map(h => { const b = bestScore(h.sets); return b.kind === now.kind ? b.v : 0; }));
    if (before > 0 && now.v > before + 1e-6) out.push({ name: l.name, kind: now.kind, before, now: now.v });
  }
  return out;
}

// Plates per side for a barbell load. Bar is 45 lb / 20 kg. Returns null if the weight is under the bar
// or can't be made exactly with standard plates (the closest lower load is then given as `made`).
const PLATES = { lb: [45, 35, 25, 10, 5, 2.5], kg: [25, 20, 15, 10, 5, 2.5, 1.25] };
export function platesPerSide(total: number, unit: 'lb' | 'kg') {
  const bar = unit === 'lb' ? 45 : 20;
  if (!(total > bar)) return { bar, plates: [] as number[], made: bar, exact: Math.abs(total - bar) < 0.01 };
  let side = (total - bar) / 2;
  const plates: number[] = [];
  for (const p of PLATES[unit]) while (side >= p - 1e-6) { plates.push(p); side -= p; }
  const made = bar + plates.reduce((a, b) => a + b, 0) * 2;
  return { bar, plates, made, exact: Math.abs(made - total) < 0.01 };
}

// Alternatives for an exercise: same movement pattern first, then same group with overlapping muscles.
// Must fit the user's gear and injuries and not already be in the workout.
// `allow` (optional): extra filter, e.g. skill level and exercises you've blocked.
export function swapOptions(name: string, equipment: string[], injuries: string[], exclude: string[], limit = 4, allow: (m: Move) => boolean = () => true): Move[] {
  const m = findMove(name);
  const ex = new Set(exclude.map(key));
  const ok = (x: Move) => !ex.has(key(x.name)) && eqOK(x, equipment) && !x.avoid.some(a => injuries.includes(a)) && allow(x);
  if (!m) return LIB.filter(ok).slice(0, limit);
  const prim = (x: Move) => (MUS[x.id]?.[0] || '').split(' ').filter(Boolean);
  const mine = prim(m);
  const samePat = LIB.filter(x => x.id !== m.id && x.pat === m.pat && ok(x));
  const overlap = LIB.filter(x => x.id !== m.id && x.pat !== m.pat && x.group === m.group && ok(x) && prim(x).some(p => mine.includes(p)));
  return [...samePat, ...overlap].slice(0, limit);
}

// Monday (local) of the week containing `iso` (YYYY-MM-DD).
export function weekStart(iso: string) {
  const d = new Date(iso + 'T12:00'); d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
const addDays = (iso: string, n: number) => { const d = new Date(iso + 'T12:00'); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

// This week vs last week: volume (kg x reps), hard sets per primary muscle, and lifts that set a new best.
export function weekSummary(lifts: Lift[], today: string) {
  const ws = weekStart(today), prevWs = addDays(ws, -7);
  const thisWeek = lifts.filter(l => l.date >= ws), lastWeek = lifts.filter(l => l.date >= prevWs && l.date < ws);
  const vol = (ls: Lift[]) => ls.reduce((a, l) => a + l.sets.reduce((b, s) => b + (s.kg && s.reps ? s.kg * s.reps : 0), 0), 0);
  const sets: Record<string, number> = {};
  for (const l of thisWeek) {
    const m = findMove(l.name);
    const prim = m && MUS[m.id] ? MUS[m.id][0].split(' ').filter(Boolean) : [];
    for (const p of prim) sets[p] = (sets[p] || 0) + l.sets.length;
  }
  const before = lifts.filter(l => l.date < ws);
  const ups = findPRs(thisWeek.reduce((acc: Lift[], l) => {
    const i = acc.findIndex(a => key(a.name) === key(l.name));
    if (i < 0) acc.push({ ...l, sets: [...l.sets] }); else acc[i] = { ...acc[i], sets: [...acc[i].sets, ...l.sets] };
    return acc;
  }, []), before);
  return { volume: vol(thisWeek), lastVolume: vol(lastWeek), sets, ups, sessions: new Set(thisWeek.map(l => l.date)).size };
}

// One point per session for a movement's progress chart, oldest first.
// Weighted: heaviest set and best estimated 1RM. Bodyweight: best reps.
export function progressSeries(lifts: Lift[], name: string) {
  const k = key(name), byDate: Record<string, { date: string; top: number; e1rm: number; reps: number }> = {};
  for (const l of lifts) {
    if (key(l.name) !== k) continue;
    const p = byDate[l.date] || (byDate[l.date] = { date: l.date, top: 0, e1rm: 0, reps: 0 });
    for (const s of l.sets) {
      if (s.kg && s.kg > 0) { p.top = Math.max(p.top, s.kg); if (s.reps) p.e1rm = Math.max(p.e1rm, e1rm(s.kg, s.reps)); }
      if (s.reps) p.reps = Math.max(p.reps, s.reps);
    }
  }
  return Object.values(byDate).sort((a, b) => (a.date < b.date ? -1 : 1));
}
