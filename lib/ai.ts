// Talks to the Mini Fit backend (server/api/minifit.ts), which holds the Anthropic API key.
// Set EXPO_PUBLIC_API_URL in .env, e.g. https://your-app.vercel.app/api/minifit
import { EQUIP, GOALS, INJ, LEVELS, LIB, eqOK, lab } from './data';
import { normPlan, normQuestions, normWorkout, Question } from './engine';
import type { Profile } from './store';

const API = process.env.EXPO_PUBLIC_API_URL || '';
const TOKEN = process.env.EXPO_PUBLIC_APP_TOKEN || '';
export const aiConfigured = () => !!API;

export function brief(p: Profile) {
  return {
    name: p.name || undefined, age: p.age || undefined, sex: p.sex || undefined, height_cm: p.heightCm, weight_kg: p.weightKg,
    goal: lab(GOALS, p.goal), experience: lab(LEVELS, p.level), training_days_per_week: p.days, usual_session_minutes: p.minutes,
    injuries: p.injuries.map(i => lab(INJ, i)), injury_details: p.injuryNotes || 'none',
    equipment: ['Bodyweight', ...p.equipment.map(e => lab(EQUIP, e))], other_notes: p.other || 'none',
  };
}

async function call(body: any, timeoutMs = 60000) {
  if (!API) throw new Error('not_configured');
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(TOKEN ? { 'x-app-token': TOKEN } : {}) }, body: JSON.stringify(body), signal: ctl.signal });
    if (!r.ok) throw new Error('http_' + r.status);
    return await r.json();
  } finally { clearTimeout(t); }
}

export async function aiQuestions(p: Profile, mode: 'session' | 'week', prompt: string): Promise<Question[] | null> {
  const v = await call({ kind: 'questions', mode, profile: brief(p), prompt }, 25000);
  return normQuestions(v);
}
// Library exercises that fit the user's gear and injuries; the coach is asked to prefer these names.
const library = (p: Profile) => LIB.filter(m => eqOK(m, p.equipment) && !m.avoid.some(a => p.injuries.includes(a)) && !(p.blocked || []).includes(m.id)).map(m => m.name);

export async function aiWorkout(p: Profile, prompt: string, answers: Record<string, string>, extra: string, minutes: number) {
  return normWorkout(await call({ kind: 'session', profile: brief(p), prompt, answers, extra, minutes, library: library(p) }), p);
}
export async function aiPlan(p: Profile, prompt: string, answers: Record<string, string>, extra: string, minutes: number) {
  return normPlan(await call({ kind: 'week', profile: brief(p), prompt, answers, extra, minutes, days: p.days, library: library(p) }), p);
}
