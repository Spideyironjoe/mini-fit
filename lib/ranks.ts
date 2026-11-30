// Strength ranks per muscle group, in the style of common online strength standards:
// your estimated one-rep max on a lift divided by bodyweight is compared with tier thresholds
// (bodyweight moves use best-set reps). Each muscle takes the best tier among the lifts that
// train it as a main mover. Thresholds are approximate population standards for adult men;
// women's thresholds are scaled down, as typical standards tables do.
import { LIB, MUS, SKILL } from './data';
import type { SetEntry } from './engine';

type Lift = { date: string; name: string; sets: SetEntry[] };

export const TIERS = [
  { name: 'Starter', color: '#6f6f7a' },
  { name: 'Beginner', color: '#c07a45' },     // bronze
  { name: 'Novice', color: '#c3ccd6' },       // silver
  { name: 'Intermediate', color: '#f0c13b' }, // gold
  { name: 'Advanced', color: '#4fd8d0' },     // platinum
  { name: 'Elite', color: '#b07cff' },        // elite
] as const;

// [Beginner, Novice, Intermediate, Advanced, Elite] thresholds.
// kind 'bw': 1RM ÷ bodyweight (dumbbell lifts are per dumbbell). kind 'reps': best-set reps.
type Std = { kind: 'bw' | 'reps'; t: [number, number, number, number, number]; lower?: boolean };
const S = (t: Std['t'], lower = false): Std => ({ kind: 'bw', t, lower });
const R = (t: Std['t'], lower = false): Std => ({ kind: 'reps', t, lower });
export const STANDARDS: Record<string, Std> = {
  // Barbell
  'back-squat': S([0.75, 1.25, 1.5, 2.25, 2.75], true),
  'deadlift': S([1.0, 1.5, 2.0, 2.5, 3.0], true),
  'romanian-deadlift': S([0.75, 1.0, 1.5, 1.9, 2.3], true),
  'rack-pull': S([1.25, 1.75, 2.25, 2.75, 3.25], true),
  'hip-thrust': S([0.5, 1.0, 1.5, 2.25, 3.0], true),
  'bench-press': S([0.5, 0.75, 1.25, 1.75, 2.0]),
  'overhead-press': S([0.35, 0.55, 0.8, 1.1, 1.4]),
  'barbell-row': S([0.5, 0.75, 1.0, 1.5, 1.75]),
  'upright-row': S([0.3, 0.45, 0.65, 0.9, 1.15]),
  'skull-crusher': S([0.2, 0.35, 0.55, 0.8, 1.0]),
  // Dumbbell / kettlebell (per dumbbell)
  'goblet-squat': S([0.2, 0.35, 0.5, 0.7, 0.9], true),
  'dumbbell-bench-press': S([0.2, 0.35, 0.5, 0.75, 0.95]),
  'incline-dumbbell-press': S([0.17, 0.3, 0.45, 0.65, 0.85]),
  'dumbbell-floor-press': S([0.19, 0.33, 0.48, 0.7, 0.9]),
  'seated-dumbbell-shoulder-press': S([0.12, 0.22, 0.35, 0.5, 0.65]),
  'arnold-press': S([0.11, 0.2, 0.32, 0.45, 0.6]),
  'lateral-raise': S([0.05, 0.08, 0.13, 0.2, 0.27]),
  'front-raise': S([0.05, 0.09, 0.14, 0.21, 0.28]),
  'rear-delt-fly': S([0.04, 0.07, 0.11, 0.16, 0.22]),
  'dumbbell-curl': S([0.1, 0.15, 0.25, 0.37, 0.5]),
  'hammer-curl': S([0.1, 0.17, 0.27, 0.4, 0.52]),
  'one-arm-dumbbell-row': S([0.2, 0.35, 0.5, 0.7, 0.9]),
  'chest-supported-dumbbell-row': S([0.15, 0.25, 0.4, 0.55, 0.7]),
  'overhead-triceps-extension': S([0.1, 0.18, 0.3, 0.45, 0.6]),
  'kettlebell-swing': S([0.2, 0.3, 0.45, 0.6, 0.8], true),
  // Machines / cable (stack weight)
  'leg-press': S([1.0, 1.75, 2.5, 3.5, 4.5], true),
  'leg-extension': S([0.5, 0.75, 1.1, 1.5, 2.0], true),
  'hamstring-curl': S([0.3, 0.5, 0.75, 1.0, 1.3], true),
  'lat-pulldown': S([0.5, 0.75, 1.0, 1.25, 1.5]),
  'seated-cable-row': S([0.5, 0.75, 1.0, 1.3, 1.6]),
  'straight-arm-pulldown': S([0.2, 0.3, 0.45, 0.6, 0.8]),
  'triceps-pushdown': S([0.25, 0.4, 0.6, 0.85, 1.1]),
  'cable-fly': S([0.1, 0.2, 0.3, 0.45, 0.6]),
  'face-pull': S([0.2, 0.3, 0.45, 0.6, 0.8]),
  'cable-glute-kickback': S([0.05, 0.1, 0.18, 0.28, 0.4], true),
  // Bodyweight (best-set reps)
  'pull-up': R([1, 5, 10, 16, 22]),
  'push-up': R([5, 15, 30, 45, 60]),
  'incline-push-up': R([8, 20, 35, 50, 70]),
  'bench-dip': R([5, 12, 25, 40, 55]),
  'bodyweight-squat': R([10, 25, 45, 70, 100], true),
  'glute-bridge': R([10, 20, 35, 50, 70], true),
  'calf-raise': R([10, 20, 35, 50, 70], true),
  'reverse-lunge': R([5, 10, 18, 28, 40], true),
  'step-up': R([5, 10, 18, 28, 40], true),
  'single-leg-rdl': R([5, 10, 15, 22, 30], true),
  'band-pulldown': R([10, 20, 30, 40, 50]),
  'box-squat': R([10, 20, 35, 55, 80], true),
  'bulgarian-split-squat': R([5, 10, 15, 22, 30], true),
  'band-row': R([10, 20, 30, 40, 50]),
  'band-pull-apart': R([10, 20, 30, 40, 55]),
  // Gap-fillers
  'kettlebell-press': S([0.12, 0.22, 0.35, 0.5, 0.65]),
  'kettlebell-row': S([0.2, 0.35, 0.5, 0.7, 0.9]),
  'kettlebell-curl': S([0.1, 0.15, 0.25, 0.37, 0.5]),
  'bent-over-dumbbell-row': S([0.15, 0.25, 0.4, 0.55, 0.7]),
  'dumbbell-fly': S([0.07, 0.12, 0.2, 0.3, 0.4]),
  'dumbbell-kickback': S([0.05, 0.09, 0.14, 0.2, 0.27]),
  'dumbbell-pullover': S([0.12, 0.2, 0.3, 0.45, 0.6]),
  'barbell-curl': S([0.25, 0.4, 0.6, 0.85, 1.1]),
  'machine-chest-press': S([0.5, 0.75, 1.1, 1.5, 1.9]),
  'machine-shoulder-press': S([0.3, 0.5, 0.75, 1.0, 1.3]),
  'cable-pull-through': S([0.25, 0.4, 0.6, 0.85, 1.1], true),
  'seated-calf-raise': S([0.5, 0.9, 1.3, 1.8, 2.4], true),
  'chin-up': R([2, 6, 12, 18, 25]),
  'inverted-row': R([3, 8, 14, 20, 28]),
  'pike-push-up': R([2, 6, 12, 18, 25]),
  'diamond-push-up': R([3, 10, 20, 30, 40]),
  'band-chest-press': R([10, 20, 30, 40, 50]),
  'band-overhead-press': R([10, 20, 30, 40, 50]),
  'prone-y-t-w-raise': R([5, 10, 15, 20, 30]),
  'jump-squat': R([5, 12, 20, 30, 40], true),
  'split-squat': R([5, 10, 18, 28, 40], true),
  'sliding-leg-curl': R([3, 8, 12, 18, 25], true),
  'single-leg-glute-bridge': R([5, 12, 20, 30, 40], true),
  'single-leg-calf-raise': R([5, 12, 20, 30, 40], true),
  'superman': R([8, 15, 25, 35, 50], true),
  // Niche and specialist variations
  'front-squat': S([0.6, 1.0, 1.3, 1.8, 2.3], true),
  'zercher-squat': S([0.5, 0.9, 1.2, 1.6, 2.0], true),
  'heels-elevated-goblet-squat': S([0.2, 0.35, 0.5, 0.7, 0.9], true),
  'hack-squat': S([0.75, 1.25, 1.75, 2.5, 3.25], true),
  'good-morning': S([0.3, 0.5, 0.75, 1.0, 1.3], true),
  'kettlebell-deadlift': S([0.3, 0.5, 0.7, 0.9, 1.1], true),
  'close-grip-bench-press': S([0.45, 0.65, 1.05, 1.5, 1.75]),
  'barbell-floor-press': S([0.45, 0.7, 1.1, 1.5, 1.8]),
  'jm-press': S([0.3, 0.45, 0.7, 1.0, 1.25]),
  'pendlay-row': S([0.5, 0.75, 1.0, 1.4, 1.7]),
  'renegade-row': S([0.1, 0.2, 0.3, 0.45, 0.6]),
  'gorilla-row': S([0.2, 0.35, 0.5, 0.7, 0.9]),
  'concentration-curl': S([0.07, 0.12, 0.18, 0.26, 0.35]),
  'incline-dumbbell-curl': S([0.07, 0.12, 0.18, 0.26, 0.35]),
  'zottman-curl': S([0.08, 0.13, 0.2, 0.3, 0.4]),
  'lu-raise': S([0.03, 0.05, 0.08, 0.12, 0.16]),
  'sissy-squat': R([3, 8, 15, 22, 30], true),
  'pistol-squat': R([1, 3, 6, 10, 15], true),
  'spanish-squat': R([10, 20, 30, 40, 50], true),
  'back-extension': R([8, 15, 25, 35, 50], true),
  'nordic-hamstring-curl': R([1, 3, 5, 8, 12], true),
  'reverse-hyperextension': R([10, 15, 25, 35, 50], true),
  'donkey-kick': R([10, 20, 30, 40, 55], true),
  'frog-pump': R([15, 25, 40, 60, 80], true),
  'single-leg-hip-thrust': R([5, 12, 20, 30, 40], true),
  'monster-walk': R([10, 20, 30, 40, 60], true),
  'walking-lunge': R([6, 12, 20, 30, 40], true),
  'curtsy-lunge': R([5, 10, 18, 28, 40], true),
  'deficit-split-squat': R([5, 10, 18, 28, 40], true),
  'tibialis-raise': R([10, 20, 30, 40, 50], true),
  'decline-push-up': R([3, 10, 20, 30, 40]),
  'parallel-bar-dip': R([1, 5, 12, 20, 30]),
  'scapular-pull-up': R([3, 8, 12, 16, 20]),
  'band-curl': R([10, 20, 30, 40, 50]),
  // Dumbbell versions (per dumbbell) and their barbell twins
  'dumbbell-overhead-press': S([0.12, 0.22, 0.35, 0.5, 0.65]),
  'dumbbell-romanian-deadlift': S([0.3, 0.4, 0.6, 0.75, 0.9], true),
  'dumbbell-upright-row': S([0.08, 0.13, 0.2, 0.28, 0.36]),
  'dumbbell-skull-crusher': S([0.06, 0.1, 0.15, 0.22, 0.3]),
  'z-press': S([0.3, 0.45, 0.65, 0.9, 1.15]),
  'dumbbell-z-press': S([0.1, 0.17, 0.27, 0.38, 0.5]),
  'push-press': S([0.45, 0.7, 1.0, 1.35, 1.7]),
  'dumbbell-push-press': S([0.15, 0.25, 0.37, 0.5, 0.62]),
  'preacher-curl': S([0.2, 0.3, 0.45, 0.65, 0.85]),
  'dumbbell-preacher-curl': S([0.07, 0.12, 0.18, 0.26, 0.35]),
  'doorframe-row': R([5, 12, 20, 30, 40]),
  'sliding-chest-fly': R([3, 8, 12, 18, 25]),
  'lateral-lunge': R([5, 10, 18, 28, 40], true),
  'cossack-squat': R([3, 6, 10, 15, 20], true),
  'lateral-band-walk': R([10, 20, 30, 40, 60], true),
  'standing-hip-abduction': R([10, 20, 30, 40, 55], true),
  'fire-hydrant': R([10, 20, 30, 40, 55], true),
  'dumbbell-shrug': S([0.25, 0.4, 0.6, 0.8, 1.0]),
  'svend-press': S([0.05, 0.08, 0.12, 0.17, 0.22]),
  'barbell-shrug': S([0.6, 1.0, 1.4, 1.9, 2.4]),
};

// Women's thresholds as a share of men's (typical of published standards tables).
const FEMALE = { upper: 0.6, lower: 0.72, reps: 0.6, pullup: 0.35 };

// Muscle groups shown on the body model, with the MUS keys that count toward each.
export const GROUPS: { key: string; name: string; mus: string[] }[] = [
  { key: 'chest', name: 'Chest', mus: ['chest'] },
  { key: 'shoulders', name: 'Shoulders', mus: ['delts', 'frontdelts', 'reardelts'] },
  { key: 'biceps', name: 'Biceps', mus: ['biceps'] },
  { key: 'triceps', name: 'Triceps', mus: ['triceps'] },
  { key: 'forearms', name: 'Forearms', mus: ['forearms'] },
  { key: 'lats', name: 'Lats', mus: ['lats'] },
  { key: 'upperback', name: 'Upper back', mus: ['upperback'] },
  { key: 'traps', name: 'Traps', mus: ['traps'] },
  { key: 'lowerback', name: 'Lower back', mus: ['lowerback'] },
  { key: 'abs', name: 'Abs', mus: ['abs', 'obliques'] },
  { key: 'quads', name: 'Quads', mus: ['quads'] },
  { key: 'hamstrings', name: 'Hamstrings', mus: ['hamstrings'] },
  { key: 'glutes', name: 'Glutes', mus: ['glutes'] },
  { key: 'calves', name: 'Calves', mus: ['calves'] },
];
// Body-figure regions coloured by each group's rank.
export const REGION_GROUP: Record<string, string> = {
  chest: 'chest', delts: 'shoulders', biceps: 'biceps', triceps: 'triceps', forearms: 'forearms', lats: 'lats',
  upperback: 'upperback', traps: 'traps', lowerback: 'lowerback', abs: 'abs', obliques: 'abs', serratus: 'abs',
  quads: 'quads', hamstrings: 'hamstrings', glutes: 'glutes', calves: 'calves',
};

const key = (name: string) => String(name).toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).map(w => (w.length >= 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w)).join('');
const idByKey: Record<string, string> = Object.fromEntries(LIB.map(m => [key(m.name), m.id]));
const e1rm = (kg: number, reps: number) => (reps <= 1 ? kg : kg * (1 + reps / 30));

// Continuous level 0..5: 0 = below Beginner, 1 = Beginner … 5 = Elite (capped). Fractions show progress to the next tier.
export function levelFor(value: number, t: Std['t']) {
  if (!(value > 0)) return 0;
  if (value < t[0]) return value / t[0];
  for (let i = 0; i < 4; i++) if (value < t[i + 1]) return i + 1 + (value - t[i]) / (t[i + 1] - t[i]);
  return 5;
}
export const tierOf = (level: number) => TIERS[Math.min(5, Math.floor(level))];

export type LiftRank = { id: string; name: string; level: number; value: number; kind: 'bw' | 'reps'; best: SetEntry; date: string };
export type GroupRank = { key: string; name: string; level: number | null; from?: LiftRank };

// Bodyweight multiple at a continuous level (the inverse of levelFor).
function ratioAt(level: number, t: Std['t']) {
  if (level <= 1) return t[0] * Math.max(0, level);
  if (level >= 5) return t[4];
  const i = Math.floor(level), f = level - i;
  return t[i - 1] + f * (t[i] - t[i - 1]);
}

// Suggested first-session working weight (kg) for a weighted lift you haven't logged yet.
// Your strength level comes from your other ranked lifts minus half a tier (a new movement starts
// conservatively), or from your experience level if there are none. Returns null for bodyweight moves or without bodyweight.
export function startWeight(name: string, lifts: Lift[], bodyKg: number | null, sex: string, level: string, lowReps: number, imperial: boolean, today: string, gear?: string[]) {
  const id = idByKey[key(name)], std = id ? STANDARDS[id] : undefined;
  if (!id || !std || std.kind !== 'bw' || !bodyKg) return null;
  // Standards for lifts that can be done with a barbell or dumbbells ("barbell|dumbbells") are barbell
  // numbers, so only suggest a weight when you have a barbell and no dumbbells.
  const mv = LIB.find(x => x.id === id)!;
  if (/barbell\|dumbbells|dumbbells\|barbell/.test(mv.eq) && !(gear && gear.includes('barbell') && !gear.includes('dumbbells'))) return null;
  const r = computeRanks(lifts, bodyKg, sex, today);
  const weighted = r.lifts.filter(l => l.kind === 'bw' && l.id !== id);
  const fromLifts = weighted.length > 0;
  const lv = fromLifts ? weighted.reduce((a, l) => a + l.level, 0) / weighted.length : ({ beginner: 1, intermediate: 2.3, advanced: 3.3 } as Record<string, number>)[level] ?? 1;
  const female = sex === 'female', scale = female ? (std.lower ? FEMALE.lower : FEMALE.upper) : 1;
  const est1rm = ratioAt(Math.max(0.5, Math.min(4, fromLifts ? lv - 0.5 : lv)), std.t.map(x => x * scale) as Std['t']) * bodyKg;
  // Working weight that leaves about 2 reps in the tank at the bottom of the rep range.
  const work = est1rm / (1 + (lowReps + 2) / 30);
  const step = imperial ? 5 / 2.20462 : 2.5;
  const m = LIB.find(x => x.id === id)!;
  const barOnly = m.eq.startsWith('barbell') && !m.eq.includes('|');
  const min = barOnly ? (imperial ? 45 / 2.20462 : 20) : step;
  return { kg: Math.max(min, Math.floor(work / step) * step), fromLifts };
}

// Ranks from lifts logged in the last `days` days (current strength, not lifetime).
export function computeRanks(lifts: Lift[], bodyKg: number | null, sex: string, today: string, days = 90) {
  const cut = new Date(today + 'T12:00'); cut.setDate(cut.getDate() - days);
  const cutISO = cut.toISOString().slice(0, 10);
  const female = sex === 'female';
  const perLift: Record<string, LiftRank> = {};
  for (const l of lifts) {
    if (l.date < cutISO) continue;
    const id = idByKey[key(l.name)], std = id ? STANDARDS[id] : undefined;
    if (!id || !std) continue;
    for (const s of l.sets) {
      let value = 0;
      if (std.kind === 'reps') value = s.reps || 0;
      else if (s.kg && s.reps && bodyKg) value = e1rm(s.kg, s.reps) / bodyKg;
      if (!value) continue;
      const scale = !female ? 1 : std.kind === 'reps' ? (id === 'pull-up' || id === 'chin-up' ? FEMALE.pullup : FEMALE.reps) : std.lower ? FEMALE.lower : FEMALE.upper;
      const t = std.t.map(x => x * scale) as Std['t'];
      const level = levelFor(value, t);
      if (!perLift[id] || level > perLift[id].level) perLift[id] = { id, name: LIB.find(m => m.id === id)!.name, level, value, kind: std.kind, best: s, date: l.date };
    }
  }
  const groups: GroupRank[] = GROUPS.map(g => {
    let best: LiftRank | undefined;
    for (const r of Object.values(perLift)) {
      const prim = (MUS[r.id]?.[0] || '').split(' ');
      if (prim.some(p => g.mus.includes(p)) && (!best || r.level > best.level)) best = r;
    }
    return { key: g.key, name: g.name, level: best ? best.level : null, from: best };
  });
  const ranked = groups.filter(g => g.level != null) as (GroupRank & { level: number })[];
  const overall = ranked.length ? ranked.reduce((a, g) => a + g.level, 0) / ranked.length : null;
  return { groups, overall, lifts: Object.values(perLift).sort((a, b) => b.level - a.level), needsBodyweight: !bodyKg };
}

// Harder moves (SKILL) unlock once your rank for the muscle they train is high enough:
// "intermediate" moves at an Intermediate rank, "advanced" moves at an Advanced rank.
export function unlockedMoves(lifts: Lift[], bodyKg: number | null, sex: string, today: string) {
  const out = new Set<string>();
  if (!lifts.length) return out;
  const r = computeRanks(lifts, bodyKg, sex, today);
  for (const [id, need] of Object.entries(SKILL)) {
    const prim = (MUS[id]?.[0] || '').split(' ').filter(Boolean);
    const lv = Math.max(-1, ...r.groups.filter(g => GROUPS.find(x => x.key === g.key)!.mus.some(k => prim.includes(k))).map(g => g.level ?? -1));
    if (lv >= (need === 'advanced' ? 4 : 3)) out.add(id);
  }
  return out;
}
