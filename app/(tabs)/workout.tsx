import { router } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { Btn, Card, H1, H2, H3, Screen, T, Tag, s as u, tap } from '@/components/app/ui';
import MuscleMap from '@/components/app/MuscleMap';
import { findMove, ytURL } from '@/lib/data';
import { Exercise, parseRest, setsDone, uid } from '@/lib/engine';
import { localISO, useStore } from '@/lib/store';
import { C, F } from '@/lib/theme';

export default function WorkoutScreen() {
  const { state, update } = useStore();
  const w = state.work.current, plan = state.work.plan, hist = state.log.history;
  const [rest, setRest] = useState<number | null>(null);
  const [sure, setSure] = useState('');

  const toggle = (k: string, i: number, ex: Exercise) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const nowOn = !(w?.done[k] || [])[i];
    update('work', wk => {
      if (!wk.current) return wk;
      const dn = [...(wk.current.done[k] || [])]; dn[i] = !dn[i];
      return { ...wk, current: { ...wk.current, done: { ...wk.current.done, [k]: dn } } };
    });
    if (nowOn && ex.rest && ex.rest !== '—') setRest(parseRest(ex.rest));
  };

  const finish = () => {
    if (!w) return;
    const { d, t } = setsDone(w);
    update('log', l => ({ ...l, history: [...l.history, { id: uid(), date: localISO(), title: w.title, minutes: w.durationMin, sets: d || t, focus: w.focus }].slice(-300) }));
    update('work', wk => ({ ...wk, current: null }));
    setRest(null);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    router.navigate('/stats');
  };

  const prog = w ? setsDone(w) : { d: 0, t: 0 };
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Screen>
        {!w ? (
          <Card style={{ alignItems: 'center', paddingVertical: 36 }}>
            <H1 style={{ textAlign: 'center' }}>No workout yet</H1>
            <T mut style={{ textAlign: 'center', marginVertical: 12 }}>Tell your coach what you want to train and it will write today's session here.</T>
            <Btn kind="red" title="Build a workout" onPress={() => router.navigate('/')} />
          </Card>
        ) : (
          <Card glow>
            <T mut sm>{new Date(w.created).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}</T>
            <H1 style={{ marginTop: 4 }}>{w.title}</H1>
            <View style={[u.wrap, { marginVertical: 12 }]}>
              <Tag red label={w.durationMin + ' min'} />{w.focus.map(f => <Tag key={f} label={f} />)}<Tag label={w.source === 'ai' ? 'Built by AI coach' : 'Built-in program'} />
            </View>
            {w.summary ? <T>{w.summary}</T> : null}
            <Progress d={prog.d} t={prog.t} />

            {w.warmup.length > 0 && <Section title="Warm-up" items={w.warmup} />}
            {w.blocks.map((b, bi) => (
              <View key={bi} style={{ marginTop: 22 }}>
                <H2 style={{ marginBottom: 2 }}>{b.name}</H2>
                {b.note ? <T mut sm>{b.note}</T> : null}
                {b.exercises.map((e, ei) => <ExerciseCard key={ei} i={ei} e={e} k={bi + '-' + ei} done={w.done[bi + '-' + ei] || []} onToggle={toggle} onRest={sec => setRest(sec)} />)}
              </View>
            ))}
            {w.cooldown.length > 0 && <Section title="Cooldown" items={w.cooldown} />}
            {w.safety.map((s, i) => <View key={i} style={u.note}><T sm>{s}</T></View>)}
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 22 }}>
              <Btn kind="red" title="Finish and log" onPress={finish} style={{ flex: 1 }} />
              <Btn kind="ghost" small title={sure === 'discard' ? 'Tap again' : 'Discard'} onPress={() => { if (sure === 'discard') { update('work', wk => ({ ...wk, current: null })); setSure(''); setRest(null); } else setSure('discard'); }} />
            </View>
          </Card>
        )}

        {plan && (
          <Card i={1}>
            <H2 style={{ marginBottom: 4 }}>{plan.title}</H2>
            <T mut sm>{plan.summary}</T>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 14, marginHorizontal: -4 }}>
              {plan.days.map((d, i) => (
                <Animated.View key={i} entering={FadeInDown.delay(i * 60)} style={[st.day, d.rest && st.dayRest]}>
                  <Text style={st.dayD}>{d.day}</Text>
                  {d.rest ? <T mut>Rest and recover</T> : <>
                    <H3>{d.title}</H3>
                    <T mut sm>{d.minutes} min{d.focus.length ? ' · ' + d.focus.join(', ') : ''}</T>
                    <View style={{ marginVertical: 8, gap: 2 }}>{d.exercises.map((e, j) => <T key={j} sm>• {e.name} <Text style={{ color: C.mut }}>{e.sets}×{e.reps}</Text></T>)}</View>
                    <Btn kind="red" small title="Start this day" onPress={() => router.navigate({ pathname: '/', params: { prompt: `${d.day}: ${d.title}, about ${d.minutes} min. Planned: ${d.exercises.map(e => e.name + ' ' + e.sets + 'x' + e.reps).join('; ')}` } })} />
                  </>}
                </Animated.View>
              ))}
            </ScrollView>
            <Btn kind="ghost" small title={sure === 'plan' ? 'Tap again to clear' : 'Clear plan'} style={{ marginTop: 12, alignSelf: 'flex-start' }}
              onPress={() => { if (sure === 'plan') { update('work', wk => ({ ...wk, plan: null })); setSure(''); } else setSure('plan'); }} />
          </Card>
        )}

        {hist.length > 0 && (
          <Card i={2}>
            <H2>History</H2>
            {hist.slice().reverse().slice(0, 12).map(x => (
              <View key={x.id} style={st.hist}>
                <Text style={st.histD}>{new Date(x.date + 'T12:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</Text>
                <View style={{ flex: 1 }}><T b>{x.title}</T><T mut sm>{x.sets} sets · {x.minutes} min{x.focus?.length ? ' · ' + x.focus.join(', ') : ''}</T></View>
                <Pressable hitSlop={10} onPress={() => { tap(); update('log', l => ({ ...l, history: l.history.filter(h => h.id !== x.id) })); }}><Text style={{ color: C.mut, fontSize: 22 }}>×</Text></Pressable>
              </View>
            ))}
          </Card>
        )}
      </Screen>
      {rest != null && <RestTimer seconds={rest} onDone={() => setRest(null)} />}
    </View>
  );
}

function Progress({ d, t }: { d: number; t: number }) {
  const pct = useSharedValue(0);
  useEffect(() => { pct.value = withTiming(t ? d / t : 0, { duration: 450 }); }, [d, t]);
  const bar = useAnimatedStyle(() => ({ width: `${pct.value * 100}%` }));
  return (
    <View style={{ marginTop: 14 }}>
      <View style={st.prog}><Animated.View style={[st.progI, bar]} /></View>
      <T mut sm style={{ marginTop: 6 }}>{d} of {t} sets done</T>
    </View>
  );
}

function Section({ title, items }: { title: string; items: { name: string; detail: string }[] }) {
  return (
    <View style={{ marginTop: 22 }}>
      <H2>{title}</H2>
      {items.map((x, i) => <View key={i} style={st.li}><T><Text style={{ fontFamily: F.semi }}>{x.name}</Text>{x.detail ? <Text style={{ color: C.mut }}> · {x.detail}</Text> : null}</T></View>)}
    </View>
  );
}

function SetBox({ n, on, onPress }: { n: number; on: boolean; onPress: () => void }) {
  const sc = useSharedValue(1);
  const a = useAnimatedStyle(() => ({ transform: [{ scale: sc.value }] }));
  return (
    <Pressable onPress={() => { sc.value = withSequence(withTiming(0.82, { duration: 70 }), withSpring(1, { damping: 6, stiffness: 260 })); onPress(); }}>
      <Animated.View style={[st.set, on && st.setOn, a]}><Text style={st.setT}>{n}</Text></Animated.View>
    </Pressable>
  );
}

function ExerciseCard({ e, k, done, onToggle, onRest, i }: { e: Exercise; k: string; done: boolean[]; onToggle: (k: string, i: number, e: Exercise) => void; onRest: (s: number) => void; i: number }) {
  const [open, setOpen] = useState(false);
  const m = findMove(e.name), all = done.filter(Boolean).length >= e.sets;
  return (
    <Animated.View entering={FadeInDown.delay(i * 60)} style={[st.ex, all && { borderColor: C.red }]}>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Pressable onPress={() => { if (m) { tap(); router.push({ pathname: '/movement/[id]', params: { id: m.id } }); } }} style={st.thumb}>
          <LinearGradient colors={[C.tile1, C.tile2]} style={StyleSheet.absoluteFill} />
          <MuscleMap name={e.name} text={e.muscles} height={118} />
          {m && <View style={st.play}><Text style={st.playT}>▶ 3D</Text></View>}
        </Pressable>
        <View style={{ flex: 1 }}>
          <H3>{e.name}</H3>
          {e.muscles ? <T mut sm>{e.muscles}</T> : null}
          <Text style={st.rx}>{e.sets} × {e.reps}</Text>
          <T mut sm>Rest {e.rest}</T>
        </View>
      </View>
      {e.load ? <T sm style={{ marginTop: 8 }}>{e.load}</T> : null}
      <View style={[u.wrap, { marginTop: 12, alignItems: 'center' }]}>
        {Array.from({ length: e.sets }, (_, j) => <SetBox key={j} n={j + 1} on={!!done[j]} onPress={() => onToggle(k, j, e)} />)}
        {e.rest && e.rest !== '—' ? <Btn small title="Start rest" onPress={() => onRest(parseRest(e.rest))} /> : null}
      </View>
      <Pressable onPress={() => { tap(); setOpen(o => !o); }} style={{ paddingVertical: 10 }}><T b mut>{open ? '▾' : '▸'} Form cues{e.why ? ' and why' : ''}</T></Pressable>
      {open && (
        <Animated.View entering={FadeInDown.duration(200)}>
          {e.cues.map((c, j) => <T key={j} sm>• {c}</T>)}
          {e.why ? <T mut sm style={{ marginTop: 6 }}>{e.why}</T> : null}
          <View style={{ flexDirection: 'row', gap: 16, marginTop: 8 }}>
            {m && <Pressable onPress={() => router.push({ pathname: '/movement/[id]', params: { id: m.id } })}><Text style={st.link}>See the 3D demo</Text></Pressable>}
            <Pressable onPress={() => Linking.openURL(ytURL(e.name))}><Text style={st.link}>Watch a video ↗</Text></Pressable>
          </View>
        </Animated.View>
      )}
    </Animated.View>
  );
}

function RestTimer({ seconds, onDone }: { seconds: number; onDone: () => void }) {
  const [left, setLeft] = useState(seconds);
  const ref = useRef<ReturnType<typeof setInterval>>(undefined);
  useEffect(() => { setLeft(seconds); }, [seconds]);
  useEffect(() => {
    clearInterval(ref.current);
    ref.current = setInterval(() => setLeft(l => {
      if (l <= 1) { clearInterval(ref.current); Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}); setTimeout(onDone, 2500); return 0; }
      return l - 1;
    }), 1000);
    return () => clearInterval(ref.current);
  }, [seconds]);
  return (
    <Animated.View entering={FadeInDown.springify()} style={st.timer}>
      <View><Text style={{ color: '#ffe0e3', fontSize: 12, fontFamily: F.semi }}>REST</Text><Text style={st.timerT}>{left > 0 ? Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0') : 'GO'}</Text></View>
      <Pressable style={st.timerB} onPress={() => { tap(); setLeft(l => l + 15); }}><Text style={st.timerBT}>+15s</Text></Pressable>
      <Pressable style={st.timerB} onPress={() => { tap(); onDone(); }}><Text style={st.timerBT}>Done</Text></Pressable>
    </Animated.View>
  );
}

const st = StyleSheet.create({
  prog: { height: 10, backgroundColor: C.s3, borderRadius: 99, overflow: 'hidden' },
  progI: { height: '100%', backgroundColor: C.red },
  li: { paddingVertical: 10, borderTopWidth: 1, borderTopColor: C.line },
  ex: { backgroundColor: C.s2, borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 14, marginTop: 10 },
  thumb: { width: 96, height: 124, borderRadius: 10, overflow: 'hidden', justifyContent: 'flex-end' },
  play: { position: 'absolute', top: 6, left: 6, backgroundColor: 'rgba(20,20,22,.8)', borderRadius: 99, paddingHorizontal: 7, paddingVertical: 3 },
  playT: { color: '#fff', fontSize: 11, fontFamily: F.semi },
  rx: { fontFamily: F.head, fontSize: 26, color: C.ink, marginTop: 6 },
  set: { width: 46, height: 46, borderRadius: 10, borderWidth: 2, borderColor: C.line, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' },
  setOn: { backgroundColor: C.red, borderColor: C.red },
  setT: { fontFamily: F.head, fontSize: 18, color: C.ink },
  link: { color: C.red2, fontFamily: F.semi, fontSize: 15 },
  day: { width: 220, backgroundColor: C.s2, borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 14, marginHorizontal: 4, gap: 4 },
  dayRest: { backgroundColor: 'transparent', borderStyle: 'dashed' },
  dayD: { fontFamily: F.head, fontSize: 30, color: C.red2 },
  hist: { flexDirection: 'row', gap: 12, alignItems: 'center', paddingVertical: 12, borderTopWidth: 1, borderTopColor: C.line },
  histD: { fontFamily: F.head, fontSize: 18, color: C.red2, width: 62 },
  timer: { position: 'absolute', right: 16, bottom: 16, backgroundColor: C.red, borderRadius: 14, paddingVertical: 12, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12, shadowColor: '#000', shadowOpacity: .6, shadowRadius: 20, elevation: 12 },
  timerT: { fontFamily: F.head, fontSize: 34, color: '#fff', minWidth: 70 },
  timerB: { backgroundColor: 'rgba(0,0,0,.25)', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 9 },
  timerBT: { color: '#fff', fontFamily: F.bold },
});
