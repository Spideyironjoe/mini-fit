import { Stack, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import Demo3D from '@/components/app/Demo3D';
import TileBg from '@/components/app/TileBg';
import MuscleMap from '@/components/app/MuscleMap';
import { Btn, Card, H1, H2, Seg, T, Tag } from '@/components/app/ui';
import { GROUPS, INJ, LEVELS, LIB, SKILL, eqLabel, eqOK, lab, levelRx, ytURL } from '@/lib/data';
import LiftHistory from '@/components/app/LiftHistory';
import { liftsFor, useStore } from '@/lib/store';
import { C, F } from '@/lib/theme';

export default function MovementDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state } = useStore();
  const p = state.profile;
  const m = LIB.find(x => x.id === id);
  const [view, setView] = useState('demo');
  if (!m) return <View style={{ flex: 1, backgroundColor: C.bg, padding: 16 }}><T>Exercise not found.</T></View>;
  const hit = m.avoid.filter(a => p.injuries.includes(a));
  const rx = levelRx(m);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <Stack.Screen options={{ title: m.name }} />
      <Animated.View entering={FadeIn.duration(400)}>
        {view === 'demo' ? <Demo3D id={m.id} height={380} /> : (
          <View style={st.tile}><TileBg /><MuscleMap name={m.name} height={360} /></View>
        )}
      </Animated.View>
      <View style={{ marginTop: 12 }}><Seg opts={[['demo', '3D demo'], ['mus', 'Muscles']]} value={view} onChange={setView} /></View>

      <Animated.View entering={FadeInDown.delay(80)} style={{ marginTop: 18, gap: 6 }}>
        <H1>{m.name}</H1>
        <Tag label={lab(GROUPS, m.group)} />
        {SKILL[m.id] ? <Tag label={SKILL[m.id] === 'advanced' ? 'Advanced skill' : 'Intermediate+'} /> : null}
        <T b>{m.muscles}</T>
        <T mut>{eqLabel(m.eq)}{eqOK(m, p.equipment) ? '' : ' · not in your gear'}</T>
        {hit.length > 0 && <Text style={st.caut}>Caution for your {hit.map(h => lab(INJ, h).toLowerCase()).join(' and ')}{m.swap ? '. Try: ' + m.swap : ''}</Text>}
      </Animated.View>

      <LiftHistory lifts={liftsFor(state.log.lifts || [], m.name)} p={p} bw={m.eq === ''} />
      {rx && (
        <Card i={2}>
          <H2>Sets × reps by level</H2>
          <View style={st.lv}>
            {rx.map(([k, v]) => {
              const me = k === p.level;
              return (
                <View key={k} style={[st.lvB, me && st.lvMe]}>
                  <Text style={[st.lvK, me && { color: '#ffe0e3' }]}>{lab(LEVELS, k)}</Text>
                  <Text style={st.lvV}>{v}</Text>
                  {me && <Text style={st.lvYou}>Your level</Text>}
                </View>
              );
            })}
          </View>
          <T mut sm style={{ marginTop: 8 }}>Rest about 2 minutes between sets on big lifts and 60–90 seconds on smaller ones. Stop each set with 1–2 good reps left.</T>
        </Card>
      )}
      <Card i={2}>
        <H2>Form cues</H2>
        {m.cues.map((c, i) => <View key={i} style={st.li}><Text style={st.num}>{i + 1}</Text><T style={{ flex: 1 }}>{c}</T></View>)}
      </Card>
      <Card i={3}>
        <H2>Common mistakes</H2>
        {m.mistakes.map((c, i) => <T key={i} style={{ marginBottom: 6 }}>• {c}</T>)}
        {m.swap ? <><H2 style={{ marginTop: 12 }}>Easier or safer swap</H2><T>{m.swap}</T></> : null}
      </Card>
      <Btn kind="red" link title="Watch a video demo ↗" style={{ marginTop: 16 }} onPress={() => Linking.openURL(ytURL(m.name))} />
    </ScrollView>
  );
}

const st = StyleSheet.create({
  tile: { height: 380, borderRadius: 12, overflow: 'hidden', justifyContent: 'center' },
  caut: { color: C.red2, fontFamily: F.semi, fontSize: 15 },
  li: { flexDirection: 'row', gap: 12, alignItems: 'flex-start', marginBottom: 10 },
  lv: { flexDirection: 'row', gap: 8 },
  lvB: { flex: 1, backgroundColor: C.bg, borderRadius: 10, padding: 10, borderWidth: 1, borderColor: C.line },
  lvMe: { backgroundColor: C.red, borderColor: C.red },
  lvK: { fontFamily: F.semi, fontSize: 13, color: C.mut },
  lvV: { fontFamily: F.head, fontSize: 20, color: C.ink, marginTop: 4 },
  lvYou: { fontFamily: F.body, fontSize: 12, color: '#ffe0e3', marginTop: 2 },
  num: { fontFamily: F.head, fontSize: 22, color: C.red2, width: 20 },
});
