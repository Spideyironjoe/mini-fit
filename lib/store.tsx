// App state saved on the phone with AsyncStorage.
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { Plan, SetEntry, Workout } from './engine';

export type Profile = {
  units: 'imperial' | 'metric'; name: string; age: number | null; sex: '' | 'male' | 'female';
  heightCm: number | null; weightKg: number | null; goal: string; level: string; days: number; minutes: number;
  injuries: string[]; injuryNotes: string; equipment: string[]; other: string;
  remind?: { on: boolean; hour: number; minute: number };
  blocked?: string[]; // exercise ids the builder never suggests
  favs?: string[];    // exercise ids the builder picks more often
};
export type HistoryEntry = { id: string; date: string; title: string; minutes: number; sets: number; focus: string[]; prs?: string[]; ex?: string[] };
export type Weigh = { date: string; kg: number };
// One exercise from a finished workout: the sets you completed with weight and reps.
export type Lift = { date: string; name: string; sets: SetEntry[] };
export type State = { profile: Profile; work: { current: Workout | null; plan: Plan | null; seen?: { date: string; ex: string[]; title?: string }[] }; log: { history: HistoryEntry[]; weights: Weigh[]; lifts: Lift[] } };

export const DEFAULT: State = {
  profile: { units: 'imperial', name: '', age: null, sex: '', heightCm: null, weightKg: null, goal: 'muscle', level: 'beginner', days: 3, minutes: 45, injuries: [], injuryNotes: '', equipment: [], other: '' },
  work: { current: null, plan: null },
  log: { history: [], weights: [], lifts: [] },
};
const KEYS = ['profile', 'work', 'log'] as const;
type Key = (typeof KEYS)[number];

export const localISO = (d = new Date()) => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);

type Ctx = {
  ready: boolean; state: State;
  update: <K extends Key>(k: K, fn: (v: State[K]) => State[K]) => void;
  addWeight: (kg: number) => void;
  reset: () => void;
  restore: (s: State) => void;
};
const StoreCtx = createContext<Ctx | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<State>(DEFAULT);
  const [ready, setReady] = useState(false);
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  useEffect(() => {
    (async () => {
      try {
        const pairs = await AsyncStorage.multiGet(KEYS.map(k => 'minifit:' + k));
        const next: any = JSON.parse(JSON.stringify(DEFAULT));
        pairs.forEach(([k, v], i) => { if (v) next[KEYS[i]] = { ...next[KEYS[i]], ...JSON.parse(v) }; });
        setState(next);
      } catch {}
      setReady(true);
    })();
  }, []);

  const persist = useCallback((k: Key, v: any) => {
    clearTimeout(timers.current[k]);
    timers.current[k] = setTimeout(() => { AsyncStorage.setItem('minifit:' + k, JSON.stringify(v)).catch(() => {}); }, 300);
  }, []);

  const update: Ctx['update'] = useCallback((k, fn) => {
    setState(s => { const v = fn(s[k]); persist(k, v); return { ...s, [k]: v }; });
  }, [persist]);

  const addWeight = useCallback((kg: number) => {
    const d = localISO();
    update('log', l => ({ ...l, weights: [...l.weights.filter(w => w.date !== d), { date: d, kg }].sort((a, b) => (a.date < b.date ? -1 : 1)).slice(-400) }));
  }, [update]);

  const reset = useCallback(() => {
    setState(DEFAULT);
    KEYS.forEach(k => AsyncStorage.removeItem('minifit:' + k).catch(() => {}));
  }, []);

  // Replace everything with a backup (already validated by parseBackup) and save it.
  const restore = useCallback((s: State) => {
    const next: State = { profile: { ...DEFAULT.profile, ...s.profile }, work: { ...DEFAULT.work, ...s.work }, log: { ...DEFAULT.log, ...s.log } };
    setState(next);
    KEYS.forEach(k => AsyncStorage.setItem('minifit:' + k, JSON.stringify(next[k])).catch(() => {}));
  }, []);

  const value = useMemo(() => ({ ready, state, update, addWeight, reset, restore }), [ready, state, update, addWeight, reset, restore]);
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export function useStore() {
  const c = useContext(StoreCtx);
  if (!c) throw new Error('useStore must be inside StoreProvider');
  return c;
}

export const profileDone = (p: Profile) => !!(p.heightCm && p.weightKg);
export const fmtW = (p: Profile, kg: number | null) => (kg == null ? '–' : p.units === 'imperial' ? Math.round(kg * 2.20462) + ' lb' : Math.round(kg * 10) / 10 + ' kg');
export const fmtH = (p: Profile, cm: number | null) => {
  if (!cm) return '–';
  if (p.units !== 'imperial') return Math.round(cm) + ' cm';
  const t = Math.round(cm / 2.54); return Math.floor(t / 12) + '′' + (t % 12) + '″';
};

// Weight input/output in the user's units. Stored values are always kg.
export const toKg = (p: Profile, v: number) => (p.units === 'imperial' ? v / 2.20462 : v);
export const fromKg = (p: Profile, kg: number) => (p.units === 'imperial' ? Math.round(kg * 2.20462) : Math.round(kg * 10) / 10);
export const wUnit = (p: Profile) => (p.units === 'imperial' ? 'lb' : 'kg');
// Name key that ignores case, spacing, hyphens and plurals, so "Goblet squats", "goblet squat"
// and "Lat pull-down" / "Lat pulldown" share one history.
export const liftKey = (name: string) => String(name).toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).map(w => (w.length >= 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w)).join('');
// Past sessions for an exercise, newest first.
export const liftsFor = (lifts: Lift[], name: string) => { const k = liftKey(name); return lifts.filter(l => liftKey(l.name) === k).reverse(); };
// Estimated one-rep max (Epley).
export const e1rm = (kg: number, reps: number) => (reps <= 1 ? kg : kg * (1 + reps / 30));

// Backups are plain JSON the user can share and paste back in.
export const makeBackup = (s: State) => JSON.stringify({ app: 'minifit', version: 1, exported: new Date().toISOString(), ...s });
export function parseBackup(text: string): State | null {
  try {
    const o = JSON.parse(text.trim());
    if (!o || o.app !== 'minifit' || typeof o.profile !== 'object' || typeof o.log !== 'object') return null;
    const arr = (v: any) => (Array.isArray(v) ? v : []);
    return { profile: o.profile, work: o.work && typeof o.work === 'object' ? o.work : DEFAULT.work, log: { history: arr(o.log.history), weights: arr(o.log.weights), lifts: arr(o.log.lifts) } };
  } catch { return null; }
}
