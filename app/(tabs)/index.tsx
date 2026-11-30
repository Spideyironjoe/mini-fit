import { Btn, Card, Field, H1, H2, Label, Pill, Screen, T, tap, s as u } from '@/components/app/ui';
import { aiConfigured, aiPlan, aiQuestions, aiWorkout } from '@/lib/ai';
import { EQUIP, GOALS, INJ, LEVELS, lab } from '@/lib/data';
import { FIXED, Question, pickMin, rememberSeen, rulePlan, ruleWorkout, uid } from '@/lib/engine';
import { fmtH, fmtW, localISO, profileDone, useStore } from '@/lib/store';
import { C, F } from '@/lib/theme';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

const EXAMPLES = {
  session: ['Leg day, 45 min, want bigger glutes', 'Upper body with just dumbbells', 'Quick 25 min fat-burning circuit at home', 'Push day, I want a stronger bench'],
  week: ['Build me a strength split around my schedule', 'Plan to lose fat while keeping muscle', 'Get faster and jump higher for basketball', 'Simple full-body plan for a beginner'],
};

export default function Build() {
  const { state, update } = useStore();
  const p = state.profile;
  const params = useLocalSearchParams<{ prompt?: string }>();
  const [mode, setMode] = useState<'session' | 'week'>('session');
  const [prompt, setPrompt] = useState('');
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [qs, setQs] = useState<Question[] | null>(null);
  const [ans, setAns] = useState<Record<number, string[]>>({});
  const [extra, setExtra] = useState('');
  const [note, setNote] = useState('');
  const [replaceWarn, setReplaceWarn] = useState(false);

  // A plan day's "Start this day" passes its prompt in; load it once per new prompt.
  const [seenPrompt, setSeenPrompt] = useState<string | undefined>(undefined);
  if (params.prompt && params.prompt !== seenPrompt) { setSeenPrompt(params.prompt); setMode('session'); setPrompt(String(params.prompt)); setStep(1); }

  const text = prompt.trim() || (mode === 'week' ? 'Build me a weekly plan for my goal' : 'Build me a good workout for my goal today');

  async function next() {
    setNote(''); setStep(2); setQs(null); setAns({});
    let q: Question[] | null = null;
    if (aiConfigured()) { try { q = await aiQuestions(p, mode, text); } catch { /* fall back */ } }
    setQs(q || FIXED[mode]);
  }

  // A new session replaces the current one, so warn first if it already has ticked or logged sets.
  const cur = state.work.current;
  const inProgress = !!cur && (Object.values(cur.done || {}).some(a => a.some(Boolean)) || Object.values(cur.entries || {}).some(a => a.some(x => x && (x.kg != null || x.reps != null))));
  function tryBuild() {
    if (mode === 'session' && inProgress && !replaceWarn) { setReplaceWarn(true); return; }
    setReplaceWarn(false);
    build();
  }

  async function build() {
    setStep(3);
    const answers: Record<string, string> = {};
    (qs || []).forEach((q, i) => { if (ans[i]?.length) answers[q.q] = ans[i].join(', '); });
    const min = pickMin(text, answers, p);
    let out: any = null, source: 'ai' | 'rules' = 'ai', msg = '';
    if (aiConfigured()) {
      try { out = mode === 'week' ? await aiPlan(p, text, answers, extra, min) : await aiWorkout(p, text, answers, extra, min); }
      catch { msg = 'The AI coach was not reachable, so this one used the built-in builder.'; }
    }
    // Built-in builder: learns from your logged lifts (rotation, what's under-trained, recovery).
    const ctx = { lifts: state.log.lifts || [], sessions: [...(state.log.history || []), ...(state.work.seen || [])], recent: cur ? cur.blocks.flatMap(b => b.exercises.map(e => e.name)) : [], today: localISO() };
    if (!out) { source = 'rules'; out = mode === 'week' ? rulePlan(p, text, answers, ctx) : ruleWorkout(p, text, answers, undefined, undefined, ctx); }
    const base = { id: uid(), source, prompt: text, created: Date.now() };
    if (mode === 'week') update('work', w => ({ ...w, plan: { ...out, ...base } }));
    else update('work', w => ({ ...w, seen: rememberSeen(w.seen, w.current, localISO()), current: { ...out, ...base, done: {} } }));
    setNote(msg); setStep(1); setPrompt(''); setExtra('');
    router.navigate('/workout');
  }

  if (!profileDone(p)) {
    return (
      <Screen>
        <Hero name={p.name} />
        <Card i={1} style={{ alignItems: 'center', paddingVertical: 36 }}>
          <H2 style={{ textAlign: 'center' }}>Set up your profile first</H2>
          <T mut style={{ textAlign: 'center', marginBottom: 18 }}>Your height, weight, goal, injuries and equipment decide every workout. Takes about a minute.</T>
          <Btn kind="red" title="Set up profile" onPress={() => router.navigate('/account')} />
        </Card>
      </Screen>
    );
  }

  return (
    <Screen>
      <Hero name={p.name} />
      <Card i={1} glow>
        <View style={st.mode}>
          {(['session', 'week'] as const).map(m => (
            <Pressable key={m} onPress={() => { tap(); setMode(m); setStep(1); }} accessibilityRole="tab" accessibilityLabel={m === 'session' ? "Today's session" : 'Weekly plan'} aria-selected={mode === m} style={[st.modeB, mode === m && { backgroundColor: C.red }]}>
              <Text style={[st.modeT, mode === m && { color: '#fff' }]}>{m === 'session' ? "TODAY'S SESSION" : 'WEEKLY PLAN'}</Text>
            </Pressable>
          ))}
        </View>

        {step === 1 && (
          <Animated.View entering={FadeIn}>
            <Field label="Tell your coach" value={prompt} onChangeText={setPrompt} multiline style={{ fontSize: 17 }}
              placeholder={mode === 'week' ? 'e.g. 4 days a week, want to get stronger and keep my conditioning' : 'e.g. Leg day, about 45 minutes, I want stronger glutes and my knee is a little cranky'} />
            <T mut sm style={{ marginBottom: 8 }}>Try one:</T>
            <View style={u.wrap}>
              {EXAMPLES[mode].map(x => (
                <Pressable key={x} onPress={() => { tap(); setPrompt(x); }} accessibilityRole="button" accessibilityLabel={x} accessibilityHint="Fills in this example request" style={({ pressed }) => [st.ex, pressed && { borderColor: C.mut }]}><Text style={st.exT}>{x}</Text></Pressable>
              ))}
            </View>
            <Btn kind="red" title="Next: a few questions" onPress={next} style={{ marginTop: 18 }} />
          </Animated.View>
        )}

        {step === 2 && (
          <Animated.View entering={FadeIn}>
            <T mut sm>Your request</T>
            <T b style={{ marginBottom: 16 }}>{text}</T>
            {!qs ? (
              <View style={st.loading}><ActivityIndicator color={C.red} /><T>Your coach is picking a few questions…</T></View>
            ) : qs.map((q, i) => (
              <Animated.View key={i} entering={FadeInDown.delay(i * 80)} style={{ marginBottom: 16 }}>
                <Label>{q.q}{q.multi ? '  (pick any)' : ''}</Label>
                <View style={u.wrap}>
                  {q.options.map(o => {
                    const on = (ans[i] || []).includes(o);
                    return <Pill key={o} role={q.multi ? 'checkbox' : 'radio'} label={o} on={on} onPress={() => setAns(a => ({ ...a, [i]: q.multi ? (on ? (a[i] || []).filter(x => x !== o) : [...(a[i] || []), o]) : [o] }))} />;
                  })}
                </View>
              </Animated.View>
            ))}
            <Field label="Anything else? (optional)" value={extra} onChangeText={setExtra} placeholder="e.g. no jumping, I train at 6am" />
            {replaceWarn ? <View style={u.note}><T sm>You have a workout in progress with sets already logged. Building a new one replaces it. Tap Replace it to continue, or finish that one first on the Workout tab.</T></View> : null}
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Btn kind="ghost" title="Back" onPress={() => { setStep(1); setReplaceWarn(false); }} />
              <Btn kind="red" title={replaceWarn ? 'Replace it' : 'Build it'} onPress={tryBuild} disabled={!qs} style={{ flex: 1 }} />
            </View>
          </Animated.View>
        )}

        {step === 3 && (
          <View style={st.loading}><ActivityIndicator color={C.red} size="large" />
            <View style={{ flex: 1 }}><T b>Programming around {p.injuries.length ? 'your ' + p.injuries.map(i => lab(INJ, i).toLowerCase()).join(' and ') + ', ' : ''}{p.equipment.length ? p.equipment.length + ' pieces of gear' : 'bodyweight only'}…</T>{aiConfigured() ? <T mut sm>Usually 10 to 30 seconds.</T> : null}</View>
          </View>
        )}
        {note ? <View style={u.note}><T sm>{note}</T></View> : null}
      </Card>

      <Card i={2}>
        <H2>Built for you</H2>
        <View style={{ flexDirection: 'row', gap: 10, marginBottom: 14 }}>
          <Big v={fmtH(p, p.heightCm)} l="Height" /><Big v={fmtW(p, p.weightKg)} l="Weight" />
        </View>
        {[['Goal', lab(GOALS, p.goal)], ['Level', lab(LEVELS, p.level)], ['Schedule', `${p.days} days · ${p.minutes} min`], ['Injuries', p.injuries.length ? p.injuries.map(i => lab(INJ, i)).join(', ') : 'None'], ['Gear', ['Bodyweight', ...p.equipment.map(e => lab(EQUIP, e))].join(', ')]].map(([k, v]) => (
          <View key={k} style={{ flexDirection: 'row', gap: 12, marginBottom: 8 }}><T mut sm style={{ width: 78 }}>{k}</T><T b style={{ flex: 1 }}>{v}</T></View>
        ))}
      </Card>
    </Screen>
  );
}

function Hero({ name }: { name: string }) {
  return (
    <Animated.View entering={FadeInDown.duration(500)} style={{ marginBottom: 6 }}>
      <LinearGradient colors={[C.red, '#8f0b18']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={st.slash} />
      <View style={st.brand}><View style={st.logo}><Text style={{ color: C.bg, fontFamily: F.head, fontSize: 18 }}>M</Text></View><Text style={st.brandT}>MINI FIT</Text></View>
      <H1>What are we training?</H1>
      <T style={{ marginTop: 8 }}>{name ? name + ', tell' : 'Tell'} your coach what you want. It asks a few questions, then builds around your body, goal, injuries and gear.</T>
    </Animated.View>
  );
}
const Big = ({ v, l }: { v: string; l: string }) => (
  <View style={st.big}><Text style={st.bigV}>{v}</Text><T mut sm>{l}</T></View>
);

const st = StyleSheet.create({
  slash: { position: 'absolute', left: -16, top: -60, width: 150, height: 230, transform: [{ skewY: '-20deg' }], opacity: 0.95 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 18 },
  logo: { width: 30, height: 30, borderRadius: 8, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center' },
  brandT: { fontFamily: F.head, fontSize: 24, color: C.ink },
  mode: { flexDirection: 'row', backgroundColor: C.bg, borderRadius: 12, padding: 4, borderWidth: 1, borderColor: C.line, alignSelf: 'flex-start', marginBottom: 16 },
  modeB: { borderRadius: 9, paddingHorizontal: 14, paddingVertical: 10 },
  modeT: { fontFamily: F.headB, fontSize: 16, color: C.mut },
  ex: { borderWidth: 1, borderColor: C.line, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 9 },
  exT: { color: C.mut, fontFamily: F.med, fontSize: 14 },
  loading: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 20 },
  big: { flex: 1, backgroundColor: C.bg, borderRadius: 10, padding: 12 },
  bigV: { fontFamily: F.head, fontSize: 30, color: C.ink },
});
