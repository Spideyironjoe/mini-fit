// Progressive overload: what to aim for on each set this session, based on last time.
// Uses "double progression": add reps at the same weight until every set reaches the top of
// the rep range, then add weight and drop back to the bottom of the range.
import type { SetEntry } from './engine';
import type { Lift } from './store';

export type Target = {
  kind: 'add-weight' | 'add-reps' | 'hold' | 'bw' | 'first' | 'start';
  sets: SetEntry[]; // one per planned set, kg + reps to aim for
  note: string;     // short reason shown to the user
};

// "8–10" -> [8, 10], "12" -> [12, 12], "5, explosive" -> [5, 5]. Null if there's no number.
export function repRange(reps: string): [number, number] | null {
  const n = String(reps).match(/\d+/g)?.map(Number);
  if (!n?.length) return null;
  return [n[0], n[1] && n[1] >= n[0] ? n[1] : n[0]];
}

// Weight jump in kg: bigger for heavy lower-body barbell lifts, in round numbers of the user's unit.
export function increment(imperial: boolean, bigLift: boolean) {
  if (imperial) return (bigLift ? 10 : 5) / 2.20462;
  return bigLift ? 5 : 2.5;
}

// `start` (optional): a suggested first-session weight for a lift with no logged weight yet.
export function nextTarget(last: Lift | undefined, reps: string, nSets: number, o: { bw: boolean; imperial: boolean; bigLift: boolean; start?: { kg: number; fromLifts: boolean } | null }): Target | null {
  const range = repRange(reps);
  if (!range) return null;
  const [lo, hi] = range;
  const first = (): Target => o.start && !o.bw
    ? { kind: 'start', sets: Array.from({ length: nSets }, () => ({ kg: o.start!.kg, reps: lo })), note: `Suggested start, from ${o.start.fromLifts ? 'your other lifts' : 'your experience level'}. Go lighter if form slips, heavier if ${lo} reps feel easy` }
    : { kind: 'first', sets: Array.from({ length: nSets }, () => ({ kg: null, reps: lo })), note: o.bw ? `Aim for ${lo}–${hi} clean reps` : `Pick a weight you can lift ${lo}–${hi} times with 1–2 reps left` };
  if (!last || !last.sets.length) return first();
  const at = (j: number) => last.sets[Math.min(j, last.sets.length - 1)];

  if (o.bw) {
    return { kind: 'bw', sets: Array.from({ length: nSets }, (_, j) => ({ kg: null, reps: (at(j).reps ?? lo) + 1 })), note: 'Beat last time by one rep on each set' };
  }

  // Judge the working weight by the heaviest weight used last time.
  const kgs = last.sets.map(s => s.kg).filter((x): x is number => x != null);
  if (!kgs.length) return first();
  const top = Math.max(...kgs);
  const work = last.sets.filter(s => s.kg === top);
  const allTop = work.length >= Math.min(nSets, last.sets.length) && work.every(s => (s.reps ?? 0) >= hi);
  const struggled = work.filter(s => (s.reps ?? 0) < lo).length > work.length / 2;

  if (allTop) {
    const kg = top + increment(o.imperial, o.bigLift);
    return { kind: 'add-weight', sets: Array.from({ length: nSets }, () => ({ kg, reps: lo })), note: `You hit ${hi}+ reps on every set. Add weight and start at ${lo}` };
  }
  if (struggled) {
    return { kind: 'hold', sets: Array.from({ length: nSets }, (_, j) => ({ kg: top, reps: Math.max(lo, (at(j).reps ?? lo)) })), note: `Stay at this weight until you reach ${lo} reps on every set` };
  }
  return {
    kind: 'add-reps',
    sets: Array.from({ length: nSets }, (_, j) => ({ kg: top, reps: Math.min(hi, Math.max(lo, (at(j).reps ?? lo) + 1)) })),
    note: `Same weight, one more rep per set. Add weight once every set hits ${hi}`,
  };
}
