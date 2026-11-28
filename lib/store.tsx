// App state saved on the phone with AsyncStorage.
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { Plan, Workout } from './engine';

export type Profile = {
  units: 'imperial' | 'metric'; name: string; age: number | null; sex: '' | 'male' | 'female';
  heightCm: number | null; weightKg: number | null; goal: string; level: string; days: number; minutes: number;
  injuries: string[]; injuryNotes: string; equipment: string[]; other: string;
};
export type HistoryEntry = { id: string; date: string; title: string; minutes: number; sets: number; focus: string[] };
export type Weigh = { date: string; kg: number };
export type State = { profile: Profile; work: { current: Workout | null; plan: Plan | null }; log: { history: HistoryEntry[]; weights: Weigh[] } };

export const DEFAULT: State = {
  profile: { units: 'imperial', name: '', age: null, sex: '', heightCm: null, weightKg: null, goal: 'muscle', level: 'beginner', days: 3, minutes: 45, injuries: [], injuryNotes: '', equipment: [], other: '' },
  work: { current: null, plan: null },
  log: { history: [], weights: [] },
};
const KEYS = ['profile', 'work', 'log'] as const;
type Key = (typeof KEYS)[number];

export const localISO = (d = new Date()) => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);

type Ctx = {
  ready: boolean; state: State;
  update: <K extends Key>(k: K, fn: (v: State[K]) => State[K]) => void;
  addWeight: (kg: number) => void;
  reset: () => void;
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

  const value = useMemo(() => ({ ready, state, update, addWeight, reset }), [ready, state, update, addWeight, reset]);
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
