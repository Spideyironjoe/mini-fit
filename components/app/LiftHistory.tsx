// "Your lifts" card for an exercise page: best set, a trend line of estimated 1-rep max, and recent sessions.
import React, { useState } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { Card, H2, T } from '@/components/app/ui';
import { Lift, Profile, e1rm, fromKg, wUnit } from '@/lib/store';
import { C, F } from '@/lib/theme';

const fd = (d: string) => new Date(d + 'T12:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

export default function LiftHistory({ lifts, p, bw }: { lifts: Lift[]; p: Profile; bw: boolean }) {
  const [w, setW] = useState(0);
  if (!lifts.length) return null;
  const u = wUnit(p);
  // lifts arrive newest first. Score each session by its best set: est. 1RM for weighted moves, reps for bodyweight.
  const score = (l: Lift) => Math.max(0, ...l.sets.map(s => (bw || s.kg == null ? s.reps ?? 0 : e1rm(s.kg, s.reps ?? 1))));
  const best = lifts.flatMap(l => l.sets.map(s => ({ s, d: l.date }))).reduce((a, b) => {
    const sc = (x: typeof a) => (bw || x.s.kg == null ? x.s.reps ?? 0 : e1rm(x.s.kg, x.s.reps ?? 1));
    return sc(b) > sc(a) ? b : a;
  });
  const setTxt = (s: Lift['sets'][number]) => (!bw && s.kg != null ? `${fromKg(p, s.kg)} ${u} × ` : '') + (s.reps ?? '–') + (bw || s.kg == null ? ' reps' : '');
  const pts = lifts.slice(0, 12).reverse().map(score);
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
      {pts.length > 1 && (
        <View onLayout={e => setW(e.nativeEvent.layout.width)} style={{ height: 70, marginTop: 12 }}>
          {w > 0 && <Spark w={w} h={70} pts={pts} />}
        </View>
      )}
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

function Spark({ w, h, pts }: { w: number; h: number; pts: number[] }) {
  const lo = Math.min(...pts), hi = Math.max(...pts), pad = 8, rng = hi - lo || 1;
  const X = (i: number) => pad + (i / (pts.length - 1)) * (w - pad * 2), Y = (v: number) => pad + (1 - (v - lo) / rng) * (h - pad * 2);
  const d = pts.map((v, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1)).join(' ');
  return (
    <Svg width={w} height={h} accessible accessibilityRole="image" accessibilityLabel={`Trend over your last ${pts.length} sessions, ${pts[pts.length - 1] >= pts[0] ? 'up' : 'down'} overall`}>
      <Path d={d} fill="none" stroke={C.red} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
      {pts.map((v, i) => <Circle key={i} cx={X(i)} cy={Y(v)} r={3.5} fill={C.bg} stroke={C.red} strokeWidth={2} />)}
    </Svg>
  );
}
