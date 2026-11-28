// Mini Fit backend: one serverless function that asks Claude for questions, workouts and weekly plans.
// Deploy this `server` folder to Vercel. Environment variables:
//   ANTHROPIC_API_KEY  (required)  your key from console.anthropic.com
//   APP_TOKEN          (optional)  shared secret; set the same value as EXPO_PUBLIC_APP_TOKEN in the app
//   ANTHROPIC_MODEL    (optional)  defaults to claude-sonnet-5-5

const MODEL = process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5';

const SCHEMA = `{"title":"short name","summary":"1-2 sentences on the plan and why it fits them","durationMin":45,"focus":["Glutes","Hamstrings"],"warmup":[{"name":"...","detail":"..."}],"blocks":[{"name":"Main lifts","note":"optional short note","exercises":[{"name":"Romanian deadlift","sets":3,"reps":"8-10","rest":"90s","load":"Hard: 2 reps left in the tank","muscles":"Hamstrings, glutes","cues":["...","..."],"why":"one short line, mention any injury swap"}]}],"cooldown":[{"name":"...","detail":"..."}],"safety":["..."]}`;

const rules = (min: number) => `Rules:
- Use ONLY bodyweight and the equipment listed in the profile.
- For every listed injury, avoid movements that load or aggravate it, choose safer alternatives, and say so in "why". If the details describe sharp, worsening or undiagnosed pain, add a safety line suggesting they get it checked by a doctor or physical therapist.
- Match exercise choice, sets, reps and rest to their goal and experience. Beginners get simpler movements and fewer sets.
- Fit about ${min} minutes total, including warm-up and cooldown.
- Use common exercise names (e.g. "Goblet squat", "One-arm dumbbell row").
- "load" is effort guidance, not a specific weight.`;

function buildPrompt(b: any): { prompt: string; maxTokens: number } {
  const profile = JSON.stringify(b.profile || {});
  const req = String(b.prompt || '').slice(0, 800);
  const answers = JSON.stringify(b.answers || {}).slice(0, 2000);
  const extra = String(b.extra || 'none').slice(0, 400);
  // Exercises the app has 3D demos and tracking for (already filtered to the user's gear and injuries).
  const lib = Array.isArray(b.library) ? b.library.map((x: any) => String(x).slice(0, 60)).slice(0, 80).join('; ') : '';
  const libLine = lib ? `
- Pick exercises from this list whenever one fits, spelled exactly as written, so the app can show its 3D demo and track progress: ${lib}` : '';
  const min = Math.max(10, Math.min(180, Number(b.minutes) || 45));
  if (b.kind === 'questions') {
    return {
      maxTokens: 700,
      prompt: `You are an experienced strength and conditioning coach inside a workout app.
User profile (JSON): ${profile}
They want: ${b.mode === 'week' ? 'a weekly training plan' : 'one workout session for today'}
Their request: """${req}"""

Write 3 or 4 short multiple-choice follow-up questions whose answers would most change how you program this for them. Good topics: time available, energy or sleep, current soreness, what to emphasize, intensity, or the current state of an injury they listed. Never ask something the profile or request already answers. Each question has 2 to 5 short options. Set "multi" to true only when several options can apply at once.
Reply with JSON only, no prose: {"questions":[{"q":"...","options":["..."],"multi":false}]}`,
    };
  }
  if (b.kind === 'week') {
    const days = Math.max(1, Math.min(7, Number(b.days) || 3));
    return {
      maxTokens: 3000,
      prompt: `You are an experienced strength and conditioning coach. Design a 7-day training week for this person.
Profile (JSON): ${profile}
Request: """${req}"""
Answers to follow-up questions (JSON): ${answers}
Extra notes: """${extra}"""
${rules(min)}${libLine}
- Exactly 7 days, Mon through Sun. Use ${days} training days unless the request clearly asks for a different number; other days are rest (rest:true, empty exercises).
- 4 to 7 exercises per training day.
Reply with JSON only, exactly this shape: {"title":"...","summary":"1-2 sentences","days":[{"day":"Mon","rest":false,"title":"Lower body strength","focus":["Quads","Glutes"],"minutes":45,"exercises":[{"name":"Goblet squat","sets":4,"reps":"6-8"}]}]}`,
    };
  }
  return {
    maxTokens: 3000,
    prompt: `You are an experienced strength and conditioning coach. Design ONE workout session for this person.
Profile (JSON): ${profile}
Request: """${req}"""
Answers to follow-up questions (JSON): ${answers}
Extra notes: """${extra}"""
${rules(min)}${libLine}
Reply with JSON only, exactly this shape: ${SCHEMA}`,
  };
}

function parseJSON(text: string) {
  const t = text.replace(/```(?:json)?/g, '').trim();
  const a = t.indexOf('{'), z = t.lastIndexOf('}');
  return JSON.parse(a >= 0 ? t.slice(a, z + 1) : t);
}

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-app-token');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(204).end();
  // Health check: open the URL in a browser to confirm the deploy and key.
  if (req.method === 'GET') return res.status(200).json({ ok: true, model: MODEL, keySet: !!process.env.ANTHROPIC_API_KEY, tokenRequired: !!process.env.APP_TOKEN });
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  if (process.env.APP_TOKEN && req.headers['x-app-token'] !== process.env.APP_TOKEN) return res.status(401).json({ error: 'unauthorized' });
  if (!process.env.ANTHROPIC_API_KEY) return res.status(500).json({ error: 'ANTHROPIC_API_KEY is not set' });

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
  if (!['questions', 'session', 'week'].includes(body.kind)) return res.status(400).json({ error: 'kind must be questions, session or week' });
  const { prompt, maxTokens } = buildPrompt(body);

  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: MODEL, max_tokens: maxTokens, messages: [{ role: 'user', content: prompt }] }),
    });
    if (!r.ok) return res.status(502).json({ error: 'upstream ' + r.status, detail: (await r.text()).slice(0, 300) });
    const data: any = await r.json();
    const text = (data.content || []).filter((c: any) => c.type === 'text').map((c: any) => c.text).join('');
    return res.status(200).json(parseJSON(text));
  } catch (e: any) {
    return res.status(500).json({ error: String(e?.message || e) });
  }
}
