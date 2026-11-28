// "This week" card on Stats: training volume vs last week, hard sets per muscle against a
// 10–20 sets/week guideline, and the lifts that set a new best this week.
import React from 'react';
import { Text, View } from 'react-native';
import { Card, H2, H3, T } from '@/components/app/ui';
import { Lift, Profile, localISO, wUnit } from '@/lib/store';
import { weekSummary } from '@/lib/training';
import { C, F } from '@/lib/theme';

const NAMES: Record<string, string> = { quads: 'Quads', glutes: 'Glutes', hamstrings: 'Hamstrings', calves: 'Calves', adductors: 'Adductors', chest: 'Chest', delts: 'Shoulders', frontdelts: 'Front delts', reardelts: 'Rear delts', triceps: 'Triceps', biceps: 'Biceps', lats: 'Lats', upperback: 'Upper back', traps: 'Traps', lowerback: 'Lower back', abs: 'Abs', obliques: 'Obliques', forearms: 'Forearms' };
const LO = 10, HI = 20; // common weekly hard-set range for growth

export default function WeekSummary({ lifts, p }: { lifts: Lift[]; p: Profile }) {
  const w = weekSummary(lifts, localISO());
  const u = wUnit(p), conv = (kg: number) => Math.round(p.units === 'imperial' ? kg * 2.20462 : kg);
  const change = w.lastVolume ? Math.round((w.volume / w.lastVolume - 1) * 100) : null;
  const muscles = Object.entries(w.sets).sort((a, b) => b[1] - a[1]).slice(0, 8);

  return (
    <Card i={3}>
      <H2>This week</H2>
      {!w.sessions ? <T mut>Log weights or reps on a workout and your weekly volume, sets per muscle and new bests show up here.</T> : (
        <>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Stat v={conv(w.volume).toLocaleString()} l={`${u} lifted (weight × reps)`} />
            <Stat v={change == null ? '–' : (change > 0 ? '+' : '') + change + '%'} l="vs last week" color={change == null ? C.ink : change >= 0 ? '#3ddc84' : C.red2} />
            <Stat v={String(w.sessions)} l={w.sessions === 1 ? 'session' : 'sessions'} />
          </View>

          <H3 style={{ marginTop: 16, marginBottom: 2 }}>Sets per muscle</H3>
          <T mut sm style={{ marginBottom: 8 }}>{LO}–{HI} hard sets a week is a good target for growth. The band shows that range.</T>
          {muscles.map(([k, n]) => {
            const max = Math.max(HI + 4, ...muscles.map(x => x[1]));
            return (
              <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 3 }} accessible accessibilityLabel={`${NAMES[k] || k}: ${n} sets, ${n < LO ? 'below' : n > HI ? 'above' : 'within'} the ${LO} to ${HI} range`}>
                <Text style={{ width: 86, color: C.ink, fontFamily: F.body, fontSize: 13 }} numberOfLines={1}>{NAMES[k] || k}</Text>
                <View style={{ flex: 1, height: 14, backgroundColor: C.s3, borderRadius: 4, overflow: 'hidden' }}>
                  <View style={{ position: 'absolute', left: `${(LO / max) * 100}%`, width: `${((HI - LO) / max) * 100}%`, top: 0, bottom: 0, backgroundColor: 'rgba(61,220,132,0.18)' }} />
                  <View style={{ width: `${Math.min(1, n / max) * 100}%`, height: '100%', backgroundColor: n >= LO && n <= HI ? '#3ddc84' : C.red, opacity: 0.9 }} />
                </View>
                <Text style={{ width: 24, textAlign: 'right', color: C.ink, fontFamily: F.bold }}>{n}</Text>
              </View>
            );
          })}

          {w.ups.length ? (
            <>
              <H3 style={{ marginTop: 16, marginBottom: 6 }}>New bests this week</H3>
              {w.ups.map(x => (
                <T key={x.name} sm>★ <Text style={{ fontFamily: F.semi }}>{x.name}</Text>{x.kind === 'kg' ? ` · est. 1RM ${conv(x.before)} → ${conv(x.now)} ${u}` : ` · ${Math.round(x.before)} → ${Math.round(x.now)} reps`}</T>
              ))}
            </>
          ) : null}
        </>
      )}
    </Card>
  );
}

function Stat({ v, l, color = C.ink }: { v: string; l: string; color?: string }) {
  return (
    <View style={{ flex: 1, backgroundColor: C.bg, borderRadius: 10, padding: 10 }}>
      <Text style={{ fontFamily: F.head, fontSize: 24, color }}>{v}</Text>
      <T mut sm>{l}</T>
    </View>
  );
}
