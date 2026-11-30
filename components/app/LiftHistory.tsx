// "Your lifts" card for an exercise page: best set, a progression chart, and recent sessions.
import React from 'react';
import { Text, View } from 'react-native';
import ProgressChart from '@/components/app/ProgressChart';
import { Card, H2, T } from '@/components/app/ui';
import { Lift, Profile, e1rm, fromKg, wUnit } from '@/lib/store';
import { C, F } from '@/lib/theme';
import { progressSeries } from '@/lib/training';

const fd = (d: string) => new Date(d + 'T12:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

export default function LiftHistory({ lifts, p, bw }: { lifts: Lift[]; p: Profile; bw: boolean }) {
  if (!lifts.length) return null;
  const u = wUnit(p);
  // lifts arrive newest first. Score each session by its best set: est. 1RM for weighted moves, reps for bodyweight.
  const score = (l: Lift) => Math.max(0, ...l.sets.map(s => (bw || s.kg == null ? s.reps ?? 0 : e1rm(s.kg, s.reps ?? 1))));
  const best = lifts.flatMap(l => l.sets.map(s => ({ s, d: l.date }))).reduce((a, b) => {
    const sc = (x: typeof a) => (bw || x.s.kg == null ? x.s.reps ?? 0 : e1rm(x.s.kg, x.s.reps ?? 1));
    return sc(b) > sc(a) ? b : a;
  });
  const setTxt = (s: Lift['sets'][number]) => (!bw && s.kg != null ? `${fromKg(p, s.kg)} ${u} × ` : '') + (s.reps ?? '–') + (bw || s.kg == null ? ' reps' : '');
  const diff = lifts.length > 1 ? score(lifts[0]) - score(lifts[1]) : 0;

  return (
    <Card i={2}>
      <H2>Your lifts</H2>
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
        <View style={{ flex: 1 }}>
          <T mut sm>Best set</T>
          <Text style={{ fontFamily: F.head, fontSize: 24, color: C.ink }}>{setTxt(best.s)}</Text>
          <T mut sm>{fd(best.d)}{!bw && best.s.kg != null ? ` · est. 1RM ${fromKg(p, e1rm(best.s.kg, best.s.reps ?? 1))} ${u}` : ''}</T>
        </View>
        {lifts.length > 1 && (
          <View style={{ alignItems: 'flex-end' }}>
            <T mut sm>vs last session</T>
            <Text style={{ fontFamily: F.head, fontSize: 24, color: diff > 0 ? '#3ddc84' : diff < 0 ? C.red2 : C.mut }}>
              {diff > 0 ? '▲' : diff < 0 ? '▼' : '='} {bw ? Math.abs(Math.round(diff)) + ' reps' : Math.abs(fromKg(p, diff)) + ' ' + u}
            </Text>
            <T mut sm>{bw ? 'best set' : 'est. 1RM'}</T>
          </View>
        )}
      </View>
      <View style={{ marginTop: 14 }}>
        <ProgressChart pts={progressSeries(lifts, lifts[0].name)} p={p} bw={bw} height={180} />
      </View>
      <View style={{ marginTop: 10 }}>
        {lifts.slice(0, 5).map((l, i) => (
          <View key={i} style={{ flexDirection: 'row', gap: 12, paddingVertical: 8, borderTopWidth: 1, borderTopColor: C.line }}>
            <Text style={{ fontFamily: F.head, fontSize: 16, color: C.red2, width: 56 }}>{fd(l.date)}</Text>
            <T sm style={{ flex: 1 }}>{l.sets.map(s => (!bw && s.kg != null ? fromKg(p, s.kg) + '×' : '') + (s.reps ?? '–')).join('  ·  ')}</T>
          </View>
        ))}
      </View>
    </Card>
  );
}
