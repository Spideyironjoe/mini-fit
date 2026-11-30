import './compile.mjs'; // compiles lib/ first
// Runs server/api/minifit.ts locally with a stubbed Anthropic API to check every path.
import fs from 'fs'; import path from 'path'; import { pathToFileURL } from 'url'; import { createRequire } from 'module';
const root = process.cwd(), require = createRequire(path.join(root, 'package.json')), ts = require('typescript');
const out = path.join(root, 'node_modules/.cache/minifit-test'); fs.mkdirSync(out, { recursive: true });
const js = ts.transpileModule(fs.readFileSync(path.join(root, 'server/api/minifit.ts'), 'utf8'), { compilerOptions: { module: ts.ModuleKind.ES2020, target: ts.ScriptTarget.ES2020 } }).outputText;
fs.writeFileSync(path.join(out, 'server.mjs'), js);
const handler = (await import(pathToFileURL(path.join(out, 'server.mjs')).href)).default;

let lastBody = null, reply = '{}', status = 200;
globalThis.fetch = async (url, init) => { lastBody = JSON.parse(init.body); return { ok: status === 200, status, json: async () => ({ content: [{ type: 'text', text: reply }] }), text: async () => 'upstream error' }; };
const call = async (method, body, headers = {}) => { let code = 0, data = null; const res = { setHeader() {}, status(c) { code = c; return this; }, json(d) { data = d; return this; }, end() { return this; } }; await handler({ method, body, headers }, res); return { code, data }; };

let fails = 0; const check = (name, ok, extra = '') => { if (!ok) fails++; console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : '  ' + extra)); };
process.env.ANTHROPIC_API_KEY = 'test-key';

const h = await call('GET');
check('GET health check', h.code === 200 && h.data.ok && h.data.keySet === true, JSON.stringify(h));

reply = '```json\n{"title":"Legs","blocks":[{"name":"Main","exercises":[{"name":"Goblet squat","sets":3,"reps":"8-10"}]}]}\n```';
const s = await call('POST', { kind: 'session', profile: { goal: 'muscle' }, prompt: 'legs', minutes: 45, library: ['Goblet squat', 'Box squat'] });
check('session returns parsed JSON (fenced)', s.code === 200 && s.data.title === 'Legs', JSON.stringify(s));
check('prompt includes exercise library', /Goblet squat; Box squat/.test(lastBody.messages[0].content));
check('uses configured model', lastBody.model === 'claude-sonnet-5-5');

reply = '{"questions":[{"q":"Time?","options":["30","45"],"multi":false}]}';
const q = await call('POST', { kind: 'questions', profile: {}, prompt: 'x' });
check('questions', q.code === 200 && q.data.questions.length === 1);

reply = '{"title":"Week","days":[{"day":"Mon","rest":false,"exercises":[{"name":"Deadlift"}]}]}';
const w = await call('POST', JSON.stringify({ kind: 'week', profile: {}, prompt: 'x', days: 3 }));
check('week (string body)', w.code === 200 && w.data.title === 'Week');

check('bad kind -> 400', (await call('POST', { kind: 'nope' })).code === 400);
check('PUT -> 405', (await call('PUT', {})).code === 405);

process.env.APP_TOKEN = 'secret';
check('missing app token -> 401', (await call('POST', { kind: 'session' })).code === 401);
check('right app token passes', (await call('POST', { kind: 'session', profile: {}, prompt: 'x' }, { 'x-app-token': 'secret' })).code === 200);
delete process.env.APP_TOKEN;

status = 529;
check('upstream error -> 502', (await call('POST', { kind: 'session', profile: {}, prompt: 'x' })).code === 502);
status = 200; reply = 'Sorry, I cannot help';
check('non-JSON reply -> 500 (app falls back)', (await call('POST', { kind: 'session', profile: {}, prompt: 'x' })).code === 500);

delete process.env.ANTHROPIC_API_KEY;
check('missing key -> 500 with message', (await call('POST', { kind: 'session' })).data?.error === 'ANTHROPIC_API_KEY is not set');
console.log(fails ? `${fails} FAILED` : 'all passed');
if (fails) process.exitCode = 1;
