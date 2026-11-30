// Stats card: pick any logged movement and see its weight progression chart.
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, ScrollView, Text } from 'react-native';
import ProgressChart from '@/components/app/ProgressChart';
import { Card, H2, Pill, T } from '@/components/app/ui';
import { findMove } from '@/lib/data';
import { Lift, Profile, liftKey } from '@/lib/store';
import { C, F } from '@/lib/theme';
import { progressSeries } from '@/lib/training';

export default function LiftProgress({ lifts, p }: { lifts: Lift[]; p: Profile }) {
  // Movements by most recent session (one chip per movement, name variants merged).
  const moves: string[] = [];
  const seen = new Set<string>();
  for (const l of [...lifts].reverse()) { const k = liftKey(l.name); if (!seen.has(k)) { seen.add(k); moves.push(findMove(l.name)?.name || l.name); } }
  const [sel, setSel] = useState<string | null>(null);
  // Movements with a trend (2+ sessions) come first; the newest of those is selected by default.
  const hasTrend = (n: string) => progressSeries(lifts, n).length >= 2;
  moves.sort((a, b) => Number(hasTrend(b)) - Number(hasTrend(a)));
  const charted = moves.find(hasTrend);
  const cur = sel && moves.includes(sel) ? sel : charted || moves[0];
  const m = cur ? findMove(cur) : undefined;
  const bw = !!m && m.eq === '';

  return (
    <Card i={3}>
      <H2>Lift progress</H2>
      {!moves.length ? <T mut>Log weights or reps on a workout and each movement gets a progress chart here.</T> : (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -4, marginBottom: 12 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 4 }}>
            {moves.slice(0, 12).map(n => <Pill key={n} role="radio" label={n} on={n === cur} onPress={() => setSel(n)} />)}
          </ScrollView>
          <ProgressChart pts={progressSeries(lifts, cur!)} p={p} bw={bw} />
          {m ? (
            <Pressable onPress={() => router.push({ pathname: '/movement/[id]', params: { id: m.id } })} accessibilityRole="link" style={{ marginTop: 10, alignSelf: 'flex-start' }}>
              <Text style={{ color: C.red2, fontFamily: F.semi, fontSize: 14 }}>Open {m.name} ›</Text>
            </Pressable>
          ) : null}
        </>
      )}
    </Card>
  );
}
