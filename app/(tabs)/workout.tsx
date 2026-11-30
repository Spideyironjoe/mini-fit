import { router } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { FadeInDown, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Btn, Card, H1, H2, H3, Screen, T, Tag, s as ux, tap } from '@/components/app/ui';
import TileBg from '@/components/app/TileBg';
import MuscleMap from '@/components/app/MuscleMap';
import { Move, findMove, skillOK, ytURL } from '@/lib/data';
import { Exercise, PlanDay, SetEntry, parseRest, rememberSeen, setsDone, uid, workoutFromPlanDay, workoutStarted } from '@/lib/engine';
import { nextTarget, repRange } from '@/lib/progress';
import { startWeight, unlockedMoves } from '@/lib/ranks';
import { findPRs, platesPerSide, swapOptions } from '@/lib/training';
import { Lift, Profile, fromKg, liftsFor, localISO, toKg, useStore, wUnit } from '@/lib/store';
import { C, F } from '@/lib/theme';

export default function WorkoutScreen() {
  const { state, update } = useStore();
  const w = state.work.current, plan = state.work.plan, hist = state.log.history;
  const [rest, setRest] = useState<number | null>(null);
  const [sure, setSure] = useState('');
  const scroller = useRef<React.ComponentRef<typeof ScrollView>>(null);
  // Swap suggestions follow the same rules as the builder: skill level (or unlocked by rank) and no blocked exercises.
  const unlocked = unlockedMoves(state.log.lifts || [], state.profile.weightKg, state.profile.sex, localISO());
  const blocked = new Set(state.profile.blocked || []);
  const allow = (m: Move) => !blocked.has(m.id) && (skillOK(m, state.profile.level) || unlocked.has(m.id));
  // Start a plan day with exactly the exercises the plan lists. Asks first if it would replace a workout in progress.
  const startDay = (d: PlanDay, i: number) => {
    if (workoutStarted(w) && sure !== 'day' + i) { setSure('day' + i); return; }
    setSure(''); setRest(null);
    update('work', wk => ({ ...wk, seen: rememberSeen(wk.seen, wk.current, localISO()), current: { ...workoutFromPlanDay(state.profile, d), id: uid(), source: plan?.source || 'rules', prompt: `${d.day}: ${d.title}`, created: Date.now(), done: {} } }));
    scroller.current?.scrollTo({ y: 0, animated: true });
  };

  // Ticking a set on also fills in any blank weight/reps with the suggested values (`fill`).
  const toggle = (k: string, i: number, ex: Exercise, fill?: SetEntry) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const nowOn = !(w?.done[k] || [])[i];
    setSure(s => (s === 'empty' ? '' : s));
    update('work', wk => {
      if (!wk.current) return wk;
      const dn = [...(wk.current.done[k] || [])]; dn[i] = !dn[i];
      const ent = [...(wk.current.entries?.[k] || [])], cur = ent[i] || { kg: null, reps: null };
      if (dn[i] && fill) ent[i] = { kg: cur.kg ?? fill.kg, reps: cur.reps ?? fill.reps };
      return { ...wk, current: { ...wk.current, done: { ...wk.current.done, [k]: dn }, entries: { ...wk.current.entries, [k]: ent } } };
    });
    if (nowOn && ex.rest && ex.rest !== '—') setRest(parseRest(ex.rest));
  };

  // Replace exercise k with another library move, keeping the sets/reps/rest prescription.
  const swap = (k: string, name: string) => update('work', wk => {
    if (!wk.current) return wk;
    const [bi, ei] = k.split('-').map(Number), m = findMove(name);
    if (!m) return wk;
    const blocks = wk.current.blocks.map((b, i) => i !== bi ? b : { ...b, exercises: b.exercises.map((x, j) => j !== ei ? x : { ...x, name: m.name, muscles: m.muscles, cues: m.cues, why: `Swapped in for ${x.name}.` }) });
    const done = { ...wk.current.done }, entries = { ...wk.current.entries };
    delete done[k]; delete entries[k];
    return { ...wk, current: { ...wk.current, blocks, done, entries } };
  });

  const setEntry = (k: string, i: number, v: Partial<SetEntry>) => update('work', wk => {
    if (!wk.current) return wk;
    const ent = [...(wk.current.entries?.[k] || [])];
    ent[i] = { ...{ kg: null, reps: null }, ...ent[i], ...v };
    return { ...wk, current: { ...wk.current, entries: { ...wk.current.entries, [k]: ent } } };
  });

  const finish = () => {
    if (!w) return;
    const { d } = setsDone(w), date = localISO();
    // Nothing ticked: ask once before logging, so a stray tap doesn't record an empty workout.
    if (d === 0 && sure !== 'empty') { setSure('empty'); return; }
    setSure('');
    // Save each exercise's completed sets that have a weight or reps, for "last time" hints and progress.
    const lifts: Lift[] = [];
    w.blocks.forEach((b, bi) => b.exercises.forEach((e, ei) => {
      const k = bi + '-' + ei, dn = w.done[k] || [], ent = w.entries?.[k] || [];
      const sets = ent.filter((x, j) => dn[j] && x && (x.kg != null || x.reps != null));
      if (sets.length) lifts.push({ date, name: e.name, sets });
    }));
    // Every exercise in the finished workout (skipped ones too), so the builder rotates timed core and
    // cardio moves, and something you skipped doesn't keep coming straight back.
    const doneEx = w.blocks.flatMap(b => b.exercises.map(e => e.name));
    // Personal records: today's best set beats every earlier session of that exercise.
    const prs = findPRs(lifts, state.log.lifts || []).map(x => x.name);
    update('log', l => ({ ...l, history: [...l.history, { id: uid(), date, title: w.title, minutes: w.durationMin, sets: d, focus: w.focus, ex: doneEx, ...(prs.length ? { prs } : {}) }].slice(-300), lifts: [...(l.lifts || []), ...lifts].slice(-3000) }));
    update('work', wk => ({ ...wk, current: null }));
    setRest(null);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    router.navigate('/stats');
  };

  const prog = w ? setsDone(w) : { d: 0, t: 0 };
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Screen scrollRef={scroller}>
        {!w ? (
          <Card style={{ alignItems: 'center', paddingVertical: 36 }}>
            <H1 style={{ textAlign: 'center' }}>No workout yet</H1>
            <T mut style={{ textAlign: 'center', marginVertical: 12 }}>Tell your coach what you want to train and it will write today’s session here.</T>
            <Btn kind="red" title="Build a workout" onPress={() => router.navigate('/')} />
          </Card>
        ) : (
          <Card glow>
            <T mut sm>{new Date(w.created).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}</T>
            <H1 style={{ marginTop: 4 }}>{w.title}</H1>
            <View style={[ux.wrap, { marginVertical: 12 }]}>
              <Tag red label={w.durationMin + ' min'} />{w.focus.map(f => <Tag key={f} label={f} />)}<Tag label={w.source === 'ai' ? 'Built by AI coach' : 'Built-in program'} />
            </View>
            {w.summary ? <T>{w.summary}</T> : null}
            <Progress d={prog.d} t={prog.t} />

            {w.warmup.length > 0 && <Section title="Warm-up" items={w.warmup} />}
            {w.blocks.map((b, bi) => (
              <View key={bi} style={{ marginTop: 22 }}>
                <H2 style={{ marginBottom: 2 }}>{b.name}</H2>
                {b.note ? <T mut sm>{b.note}</T> : null}
                {b.exercises.map((e, ei) => <ExerciseCard key={ei + e.name} i={ei} e={e} k={bi + '-' + ei} p={state.profile} others={w.blocks.flatMap(x => x.exercises.map(y => y.name))} onSwap={swap} last={liftsFor(state.log.lifts || [], e.name)[0]} lifts={state.log.lifts || []} allow={allow} done={w.done[bi + '-' + ei] || []} entries={w.entries?.[bi + '-' + ei] || []} onToggle={toggle} onEntry={setEntry} onRest={sec => setRest(sec)} />)}
              </View>
            ))}
            {w.cooldown.length > 0 && <Section title="Cooldown" items={w.cooldown} />}
            {w.safety.map((s, i) => <View key={i} style={ux.note}><T sm>{s}</T></View>)}
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 22 }}>
              <Btn kind="red" title={sure === 'empty' ? 'Log anyway' : 'Finish and log'} onPress={finish} style={{ flex: 1 }} />
              <Btn kind="ghost" small title={sure === 'discard' ? 'Tap again' : 'Discard'} onPress={() => { if (sure === 'discard') { update('work', wk => ({ ...wk, seen: rememberSeen(wk.seen, wk.current, localISO()), current: null })); setSure(''); setRest(null); } else setSure('discard'); }} />
            </View>
            {sure === 'empty' ? <T sm style={{ marginTop: 8, color: C.red2 }}>No sets are ticked yet. Tap the set numbers as you go, or tap Log anyway to save this workout with 0 sets.</T> : null}
            {/* Room to scroll the buttons above the floating rest timer. */}
            {rest != null ? <View style={{ height: 96 }} /> : null}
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
                    <Btn kind="red" small title={sure === 'day' + i ? 'Replace current workout' : 'Start this day'} onPress={() => startDay(d, i)} />
                    {sure === 'day' + i ? <T sm style={{ marginTop: 6, color: C.red2 }}>You have sets logged in today&apos;s workout. Tap again to replace it.</T> : null}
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
                <View style={{ flex: 1 }}><T b>{x.title}</T><T mut sm>{x.sets} sets · {x.minutes} min{x.focus?.length ? ' · ' + x.focus.join(', ') : ''}</T>{x.prs?.length ? <Text style={st.prT}>★ {x.prs.length === 1 ? 'New record' : `${x.prs.length} new records`}: {x.prs.join(', ')}</Text> : null}</View>
                <Pressable hitSlop={10} accessibilityRole="button" accessibilityLabel={`Delete ${x.title} on ${new Date(x.date + 'T12:00').toLocaleDateString(undefined, { month: 'long', day: 'numeric' })} from history`} onPress={() => { tap(); update('log', l => ({ ...l, history: l.history.filter(h => h.id !== x.id) })); }}><Text style={{ color: C.mut, fontSize: 22 }}>×</Text></Pressable>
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
  useEffect(() => { pct.set(withTiming(t ? d / t : 0, { duration: 450 })); }, [d, t, pct]);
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

function SetBox({ n, on, onPress, name }: { n: number; on: boolean; onPress: () => void; name?: string }) {
  const sc = useSharedValue(1);
  const a = useAnimatedStyle(() => ({ transform: [{ scale: sc.value }] }));
  return (
    <Pressable accessibilityRole="checkbox" accessibilityLabel={`${name ? name + ', ' : ''}set ${n} done`} aria-checked={on} hitSlop={4} onPress={() => { sc.set(withSequence(withTiming(0.82, { duration: 70 }), withSpring(1, { damping: 6, stiffness: 260 }))); onPress(); }}>
      <Animated.View style={[st.set, on && st.setOn, a]}><Text style={st.setT}>{n}</Text></Animated.View>
    </Pressable>
  );
}

// Number field that keeps what you type (e.g. "62.") while editing and reports a parsed number.
function NumIn({ value, placeholder, onChange, decimal, label, ok }: { value: number | null; placeholder: string; onChange: (v: number | null) => void; decimal?: boolean; label: string; ok?: boolean }) {
  const [txt, setTxt] = useState('');
  const [focus, setFocus] = useState(false);
  const shown = focus ? txt : value == null ? '' : String(value);
  return (
    <TextInput value={shown} placeholder={placeholder} placeholderTextColor="#5d5d66" keyboardType={decimal ? 'decimal-pad' : 'number-pad'} selectTextOnFocus
      accessibilityLabel={label} onFocus={() => { setTxt(value == null ? '' : String(value)); setFocus(true); }} onBlur={() => setFocus(false)} style={[st.num, ok && st.numOk]}
      onChangeText={t => { const c = t.replace(',', '.').replace(decimal ? /[^0-9.]/g : /[^0-9]/g, ''); setTxt(c); const n = parseFloat(c); onChange(isNaN(n) ? null : n); }} />
  );
}

const firstNum = (s: string) => { const n = parseInt(String(s).match(/\d+/)?.[0] || '', 10); return isNaN(n) ? null : n; };

function ExerciseCard({ e, k, p, last, lifts, done, entries, onToggle, onEntry, onRest, i, others, onSwap, allow }: {
  e: Exercise; k: string; p: Profile; last?: Lift; lifts: Lift[]; done: boolean[]; entries: SetEntry[]; i: number; allow: (m: Move) => boolean;
  others: string[]; onSwap: (k: string, name: string) => void;
  onToggle: (k: string, i: number, e: Exercise, fill?: SetEntry) => void; onEntry: (k: string, i: number, v: Partial<SetEntry>) => void; onRest: (s: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const m = findMove(e.name), all = done.filter(Boolean).length >= e.sets;
  // Timed / conditioning moves just get tick boxes; bodyweight moves log reps only.
  const timed = !!m && ['core', 'carry', 'cond'].includes(m.pat), bw = !!m && m.eq === '';
  const u = wUnit(p), shown = (kg: number | null) => (kg == null ? null : fromKg(p, kg));
  // This session's progressive-overload target, from last time and the prescribed rep range.
  const bigLift = !!m && ['squat', 'hinge'].includes(m.pat) && m.eq.includes('barbell');
  const [swapOpen, setSwapOpen] = useState(false);
  const alts = swapOpen ? swapOptions(e.name, p.equipment, p.injuries, others, 4, allow) : [];
  // A lift with no logged weight yet gets a suggested starting weight from your other lifts.
  const noWeight = !last || !last.sets.some(x => x.kg != null);
  const start = timed || bw || !noWeight ? null : startWeight(e.name, lifts, p.weightKg, p.sex, p.level, repRange(e.reps)?.[0] ?? 8, p.units === 'imperial', localISO(), p.equipment);
  const tgt = timed ? null : nextTarget(last, e.reps, e.sets, { bw, imperial: p.units === 'imperial', bigLift, start });
  // Suggested values for set j: the weight you typed on the previous set, else the target, else last time.
  const suggest = (j: number): SetEntry => {
    const prev = entries[j - 1], ls = last?.sets[j] || last?.sets[last.sets.length - 1], t = tgt?.sets[j];
    return { kg: bw ? null : prev?.kg ?? t?.kg ?? ls?.kg ?? null, reps: t?.reps ?? ls?.reps ?? prev?.reps ?? firstNum(e.reps) };
  };
  const fmtSet = (x: SetEntry) => (x.kg != null && !bw ? shown(x.kg) + '×' : '') + (x.reps ?? '–');
  const barbell = !!m && m.eq.split(/[,|]/).includes('barbell') && !(m.eq.includes('|') && !p.equipment.includes('barbell'));
  const lastTxt = last && last.sets.length ? last.sets.map(fmtSet).join(' · ') : '';
  const tgtTxt = tgt && tgt.kind !== 'first'
    ? tgt.sets.every(x => x.kg === tgt.sets[0].kg && x.reps === tgt.sets[0].reps)
      ? (bw ? '' : `${shown(tgt.sets[0].kg)} ${u} × `) + `${tgt.sets[0].reps}${bw ? ' reps' : ''} on all ${tgt.sets.length} sets`
      : tgt.sets.map(fmtSet).join(' · ')
    : '';
  // Each set you tick at or above its target gets a "hit" mark.
  const hit = (j: number) => {
    const t = tgt?.sets[j], en = entries[j];
    return !!(done[j] && t && en && tgt!.kind !== 'first' && tgt!.kind !== 'start' && (en.reps ?? 0) >= (t.reps ?? 0) && (bw || (en.kg ?? 0) >= (t.kg ?? 0) - 0.01));
  };
  return (
    <Animated.View entering={FadeInDown.delay(i * 60)} style={[st.ex, all && { borderColor: C.red }]}>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Pressable onPress={() => { if (m) { tap(); router.push({ pathname: '/movement/[id]', params: { id: m.id } }); } }} style={st.thumb}
          accessibilityRole={m ? 'button' : 'image'} accessibilityLabel={m ? `Open the 3D demo for ${e.name}` : `Muscles worked: ${e.muscles}`}>
          <TileBg />
          <MuscleMap name={e.name} text={e.muscles} height={118} />
          {m && <View style={st.play}><Text style={st.playT}>▶ 3D</Text></View>}
        </Pressable>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
            <View style={{ flex: 1 }}><H3>{e.name}</H3></View>
            <Pressable onPress={() => { tap(); setSwapOpen(o => !o); }} hitSlop={8} style={st.swapB} accessibilityRole="button" accessibilityLabel={`Swap ${e.name} for another exercise`} aria-expanded={swapOpen}><Text style={st.swapT}>⇄ Swap</Text></Pressable>
          </View>
          {e.muscles ? <T mut sm>{e.muscles}</T> : null}
          <Text style={st.rx}>{e.sets} × {e.reps}</Text>
          <T mut sm>Rest {e.rest}</T>
        </View>
      </View>
      {swapOpen ? (
        <View style={st.swapBox}>
          <T sm mut>{alts.length ? 'Swap for one of these (same sets and reps):' : 'No other exercise fits your gear and injuries for this slot.'}</T>
          {alts.map(a => (
            <Pressable key={a.id} onPress={() => { tap(); setSwapOpen(false); onSwap(k, a.name); }} style={st.swapRow} accessibilityRole="button" accessibilityLabel={`Swap to ${a.name}, ${a.muscles}`}>
              <View style={{ flex: 1 }}><T b>{a.name}</T><T sm mut>{a.muscles}</T></View>
              <Text style={st.swapArrow}>›</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      {e.load ? <T sm style={{ marginTop: 8 }}>{e.load}</T> : null}
      {timed ? (
        <View style={[ux.wrap, { marginTop: 12, alignItems: 'center' }]}>
          {Array.from({ length: e.sets }, (_, j) => <SetBox key={j} name={e.name} n={j + 1} on={!!done[j]} onPress={() => onToggle(k, j, e)} />)}
          {e.rest && e.rest !== '—' ? <Btn small title="Start rest" onPress={() => onRest(parseRest(e.rest))} /> : null}
        </View>
      ) : (
        <View style={{ marginTop: 12 }}>
          {lastTxt ? <T mut sm style={{ marginBottom: 6 }}>Last time{bw ? '' : ` (${u})`}: <Text style={{ color: C.ink, fontFamily: F.semi }}>{lastTxt}</Text></T> : null}
          {tgt ? (
            <View style={[st.tgt, tgt.kind === 'add-weight' && st.tgtUp]}>
              {tgtTxt ? <Text style={st.tgtT}>{tgt.kind === 'add-weight' ? '▲ ' : '◎ '}{tgt.kind === 'start' ? 'Try' : 'Target'}: {tgtTxt}</Text> : null}
              <Text style={st.tgtN}>{tgt.note}</Text>
            </View>
          ) : null}
          <View style={st.setHead}>
            <Text style={[st.setHeadT, { width: 46 }]}>Set</Text>
            {!bw && <Text style={[st.setHeadT, { flex: 1 }]}>{u}</Text>}
            <Text style={[st.setHeadT, { flex: 1 }]}>Reps</Text>
          </View>
          {Array.from({ length: e.sets }, (_, j) => {
            const sg = suggest(j), en = entries[j] || { kg: null, reps: null };
            return (
              <View key={j} style={st.setRow}>
                <SetBox name={e.name} n={j + 1} on={!!done[j]} onPress={() => onToggle(k, j, e, sg)} />
                {!bw && <NumIn decimal label={`${e.name}, set ${j + 1} weight in ${u}`} value={shown(en.kg)} placeholder={sg.kg != null ? String(shown(sg.kg)) : '–'}
                  onChange={v => onEntry(k, j, { kg: v == null ? null : toKg(p, v) })} />}
                <NumIn ok={hit(j)} label={`${e.name}, set ${j + 1} reps${hit(j) ? ', target hit' : ''}`} value={en.reps} placeholder={sg.reps != null ? String(sg.reps) : '–'} onChange={v => onEntry(k, j, { reps: v })} />
              </View>
            );
          })}
          {barbell ? <Plates p={p} kg={entries.find(x => x?.kg != null)?.kg ?? suggest(0).kg} /> : null}
          {e.rest && e.rest !== '—' ? <Btn small title="Start rest" style={{ alignSelf: 'flex-start', marginTop: 6 }} onPress={() => onRest(parseRest(e.rest))} /> : null}
        </View>
      )}
      <Pressable onPress={() => { tap(); setOpen(o => !o); }} style={{ paddingVertical: 10 }} accessibilityRole="button" accessibilityLabel={`Form cues${e.why ? ' and why' : ''} for ${e.name}`} aria-expanded={open}><T b mut>{open ? '▾' : '▸'} Form cues{e.why ? ' and why' : ''}</T></Pressable>
      {open && (
        <Animated.View entering={FadeInDown.duration(200)}>
          {e.cues.map((c, j) => <T key={j} sm>• {c}</T>)}
          {e.why ? <T mut sm style={{ marginTop: 6 }}>{e.why}</T> : null}
          <View style={{ flexDirection: 'row', gap: 16, marginTop: 8 }}>
            {m && <Pressable accessibilityRole="link" onPress={() => router.push({ pathname: '/movement/[id]', params: { id: m.id } })}><Text style={st.link}>See the 3D demo</Text></Pressable>}
            <Pressable accessibilityRole="link" accessibilityLabel={`Watch a video of ${e.name}`} accessibilityHint="Opens in your browser" onPress={() => Linking.openURL(ytURL(e.name))}><Text style={st.link}>Watch a video ↗</Text></Pressable>
          </View>
        </Animated.View>
      )}
    </Animated.View>
  );
}

// Plates to load on each side of the bar for the weight you're about to lift.
function Plates({ p, kg }: { p: Profile; kg: number | null }) {
  if (kg == null) return null;
  const unit = wUnit(p), total = fromKg(p, kg), r = platesPerSide(total, unit);
  const txt = total <= r.bar ? `Empty bar is ${r.bar} ${unit}` : `${r.plates.join(' + ')} ${unit} each side${r.exact ? '' : ` (makes ${r.made})`}`;
  return (
    <View style={st.plates} accessible accessibilityLabel={`Plates for ${total} ${unit}: ${txt}, on a ${r.bar} ${unit} bar`}>
      <Text style={st.platesK}>PLATES · {total} {unit}</Text>
      <Text style={st.platesV}>{txt}</Text>
    </View>
  );
}

function RestTimer({ seconds, onDone }: { seconds: number; onDone: () => void }) {
  const [left, setLeft] = useState(seconds);
  const [from, setFrom] = useState(seconds);
  if (from !== seconds) { setFrom(seconds); setLeft(seconds); }
  const ref = useRef<ReturnType<typeof setInterval>>(undefined);
  const done = useRef(onDone);
  useEffect(() => { done.current = onDone; });
  useEffect(() => {
    clearInterval(ref.current);
    ref.current = setInterval(() => setLeft(l => {
      if (l <= 1) { clearInterval(ref.current); Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}); setTimeout(() => done.current(), 2500); return 0; }
      return l - 1;
    }), 1000);
    return () => clearInterval(ref.current);
  }, [seconds]);
  return (
    <Animated.View entering={FadeInDown.springify()} style={st.timer}>
      <View><Text style={{ color: '#ffe0e3', fontSize: 12, fontFamily: F.semi }}>REST</Text><Text style={st.timerT}>{left > 0 ? Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0') : 'GO'}</Text></View>
      <Pressable style={st.timerB} accessibilityRole="button" accessibilityLabel="Add 15 seconds of rest" onPress={() => { tap(); setLeft(l => l + 15); }}><Text style={st.timerBT}>+15s</Text></Pressable>
      <Pressable style={st.timerB} accessibilityRole="button" accessibilityLabel="Done resting" onPress={() => { tap(); onDone(); }}><Text style={st.timerBT}>Done</Text></Pressable>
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
  setHead: { flexDirection: 'row', gap: 8, marginBottom: 4 },
  setHeadT: { color: C.mut, fontFamily: F.semi, fontSize: 12, textAlign: 'center', textTransform: 'uppercase' },
  setRow: { flexDirection: 'row', gap: 8, alignItems: 'center', marginBottom: 8 },
  num: { flex: 1, flexBasis: 0, minWidth: 0, height: 46, borderRadius: 10, borderWidth: 1, borderColor: C.line, backgroundColor: C.bg, color: C.ink, fontFamily: F.head, fontSize: 20, textAlign: 'center' },
  numOk: { borderColor: '#3ddc84', borderWidth: 2 },
  tgt: { backgroundColor: C.s3, borderRadius: 10, paddingVertical: 8, paddingHorizontal: 10, marginBottom: 10, borderLeftWidth: 3, borderLeftColor: C.red2 },
  tgtUp: { borderLeftColor: '#3ddc84' },
  tgtT: { color: C.ink, fontFamily: F.bold, fontSize: 15 },
  tgtN: { color: C.mut, fontFamily: F.body, fontSize: 13, marginTop: 2 },
  prT: { color: '#ffc861', fontFamily: F.semi, fontSize: 13, marginTop: 2 },
  swapB: { borderWidth: 1, borderColor: C.line, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  swapT: { color: C.mut, fontFamily: F.semi, fontSize: 12 },
  swapBox: { marginTop: 10, backgroundColor: C.s3, borderRadius: 10, padding: 10, gap: 4 },
  swapRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderTopWidth: 1, borderTopColor: C.line },
  swapArrow: { color: C.mut, fontSize: 24, paddingLeft: 8 },
  plates: { backgroundColor: C.bg, borderRadius: 10, borderWidth: 1, borderColor: C.line, paddingVertical: 8, paddingHorizontal: 10, marginTop: 2, marginBottom: 6 },
  platesK: { color: C.mut, fontFamily: F.semi, fontSize: 11, letterSpacing: 0.5 },
  platesV: { color: C.ink, fontFamily: F.bold, fontSize: 15, marginTop: 2 },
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
