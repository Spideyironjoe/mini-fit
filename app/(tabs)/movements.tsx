import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Field, H1, Seg, T, Tag, tap } from '@/components/app/ui';
import TileBg from '@/components/app/TileBg';
import MuscleMap from '@/components/app/MuscleMap';
import { GROUPS, INJ, LIB, SKILL, eqLabel, eqOK, lab } from '@/lib/data';
import { useStore } from '@/lib/store';
import { C, F } from '@/lib/theme';

export default function Movements() {
  const { state } = useStore();
  const p = state.profile;
  const ins = useSafeAreaInsets();
  const [q, setQ] = useState('');
  const [grp, setGrp] = useState('all');
  const [mine, setMine] = useState(false);
  const list = useMemo(() => LIB.filter(m => (grp === 'all' || m.group === grp)
    && (!q || m.name.toLowerCase().includes(q.toLowerCase()) || m.muscles.toLowerCase().includes(q.toLowerCase()))
    && (!mine || eqOK(m, p.equipment))), [q, grp, mine, p.equipment]);

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <FlatList
        data={list}
        keyExtractor={m => m.id}
        numColumns={2}
        columnWrapperStyle={{ gap: 12 }}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: ins.top + 12, paddingBottom: 32, gap: 12 }}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={{ marginBottom: 4 }}>
            <H1>Movement guide</H1>
            <T mut style={{ marginTop: 8, marginBottom: 14 }}>Tap a lift to watch it in 3D, see the muscles it hits, and get form cues, common mistakes and safer swaps.</T>
            <Field value={q} onChangeText={setQ} placeholder="Search by exercise or muscle" autoCorrect={false} />
            <Seg label="Muscle group" opts={GROUPS} value={grp} onChange={setGrp} />
            <View style={st.row}>
              <View style={{ flexDirection: 'row', gap: 14 }}>
                <View style={st.key}><View style={[st.sw, { backgroundColor: '#ff5a1f' }]} /><T sm mut>Main target</T></View>
                <View style={st.key}><View style={[st.sw, { backgroundColor: '#ffa27c' }]} /><T sm mut>Also works</T></View>
              </View>
              <View style={st.key}><T sm b>My gear</T><Switch accessibilityLabel="Only show exercises for my gear" value={mine} onValueChange={v => { tap(); setMine(v); }} trackColor={{ true: C.red, false: C.s3 }} thumbColor="#fff" /></View>
            </View>
          </View>
        }
        ListEmptyComponent={<T mut style={{ textAlign: 'center', marginTop: 30 }}>No matches. Try another search or turn off the gear filter.</T>}
        renderItem={({ item: m, index }) => {
          const hit = m.avoid.filter(a => p.injuries.includes(a));
          return (
            <Animated.View entering={FadeInDown.delay(Math.min(index, 8) * 50).duration(380)} style={{ flex: 1 }}>
              <Pressable onPress={() => { tap(); router.push({ pathname: '/movement/[id]', params: { id: m.id } }); }}
                accessibilityRole="button" accessibilityHint="Opens the 3D demo and form tips"
                accessibilityLabel={`${m.name}. ${m.muscles}. ${eqLabel(m.eq)}${eqOK(m, p.equipment) ? '' : ', not in your gear'}${hit.length ? `. Caution for your ${hit.map(h => lab(INJ, h).toLowerCase()).join(' and ')}` : ''}`}
                style={({ pressed }) => [st.card, pressed && { transform: [{ scale: .97 }], borderColor: '#3a3a42' }]}>
                <View style={st.tile}>
                  <TileBg />
                  <MuscleMap name={m.name} height={150} />
                  <View style={st.play}><Text style={st.playT}>▶ 3D</Text></View>
                </View>
                <View style={{ padding: 12, gap: 4 }}>
                  <Text style={st.name}>{m.name}</Text>
                  <Tag label={lab(GROUPS, m.group)} />
                  {SKILL[m.id] ? <Tag label={SKILL[m.id] === 'advanced' ? 'Advanced' : 'Intermediate+'} /> : null}
                  <T sm>{m.muscles}</T>
                  <T sm mut>{eqLabel(m.eq)}{eqOK(m, p.equipment) ? '' : ' · not in your gear'}</T>
                  {hit.length > 0 && <Text style={st.caut}>Caution for your {hit.map(h => lab(INJ, h).toLowerCase()).join(' and ')}</Text>}
                </View>
              </Pressable>
            </Animated.View>
          );
        }}
      />
    </View>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 14, flexWrap: 'wrap', gap: 10 },
  key: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  sw: { width: 12, height: 12, borderRadius: 3 },
  card: { backgroundColor: C.s1, borderWidth: 1, borderColor: C.line, borderRadius: 12, overflow: 'hidden', flex: 1 },
  tile: { height: 156, justifyContent: 'flex-end' },
  play: { position: 'absolute', top: 8, left: 8, backgroundColor: 'rgba(20,20,22,.8)', borderRadius: 99, paddingHorizontal: 8, paddingVertical: 4 },
  playT: { color: '#fff', fontSize: 12, fontFamily: F.semi },
  name: { fontFamily: F.headB, fontSize: 20, color: C.ink },
  caut: { color: C.red2, fontFamily: F.semi, fontSize: 13 },
});
