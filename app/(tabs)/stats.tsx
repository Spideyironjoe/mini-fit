import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, Line, LinearGradient as SvgGrad, Path, Stop, Text as SvgText } from 'react-native-svg';
import { Btn, Card, Field, H1, H2, H3, Screen, T } from '@/components/app/ui';
import LiftProgress from '@/components/app/LiftProgress';
import StrengthRanks from '@/components/app/StrengthRanks';
import WeekSummary from '@/components/app/WeekSummary';
import { localISO, fmtH, fmtW, useStore } from '@/lib/store';
import { C, F } from '@/lib/theme';

const monday = (d: Date | string) => { const x = new Date(d); x.setHours(12, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return localISO(x); };

export default function Stats() {
  const { state, update, addWeight } = useStore();
  const p = state.profile, h = state.log.history, imp = p.units === 'imperial';
  // Celebrate records from a workout finished today.
  const lastH = h[h.length - 1], latestPR = lastH && lastH.date === localISO() && lastH.prs?.length ? lastH.prs : null;
  const [win, setWin] = useState('');
  const [chartW, setChartW] = useState(0);

  let bmi = '–', bmiL = 'BMI', kcal = '–', pro = '–';
  if (p.heightCm && p.weightKg) { const b = p.weightKg / ((p.heightCm / 100) ** 2); bmi = b.toFixed(1); bmiL = 'BMI · ' + (b < 18.5 ? 'under' : b < 25 ? 'healthy range' : b < 30 ? 'over' : 'well over') + ' (adult scale)'; }
  let maint = 0;
  if (p.heightCm && p.weightKg && p.age && p.sex) { const bmr = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + (p.sex === 'male' ? 5 : -161); maint = Math.round(bmr * Math.min(1.725, 1.2 + 0.075 * p.days) / 10) * 10; kcal = maint.toLocaleString(); }
  const proR: [number, number] = ({ muscle: [1.6, 2.2], strength: [1.6, 2.2], fatloss: [1.8, 2.2], athletic: [1.4, 2] } as any)[p.goal] || [1.2, 1.6];
  if (p.weightKg) pro = Math.round(p.weightKg * proR[0]) + '–' + Math.round(p.weightKg * proR[1]) + ' g';
  const macros = maint && p.weightKg ? macroTargets(maint, p.weightKg, p.goal, proR) : null;

  const weeks = useMemo(() => { const out: { m: string; n: number }[] = []; for (let i = 7; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i * 7); const m = monday(d); out.push({ m, n: h.filter(x => monday(x.date + 'T12:00') === m).length }); } return out; }, [h]);
  let streak = 0; for (let i = weeks.length - 1; i >= 0; i--) { if (weeks[i].n) streak++; else if (i === weeks.length - 1) continue; else break; }
  const mx = Math.max(p.days || 1, ...weeks.map(w => w.n));
  const d30 = new Date(); d30.setDate(d30.getDate() - 30);
  const cut = localISO(d30), mc: Record<string, number> = {};
  h.filter(x => x.date >= cut).forEach(x => (x.focus || []).forEach(f => { mc[f] = (mc[f] || 0) + 1; }));
  const ms = Object.entries(mc).sort((a, b) => b[1] - a[1]).slice(0, 8), mm = ms.length ? ms[0][1] : 1;

  const logW = () => {
    const v = parseFloat(win); if (!v) return;
    const kg = imp ? Math.round(v * 0.453592 * 10) / 10 : v;
    if (kg < 25 || kg > 320) return;
    addWeight(kg); update('profile', pr => ({ ...pr, weightKg: kg })); setWin('');
  };

  const kpis: [string, string][] = [[fmtW(p, p.weightKg), 'Current weight'], [fmtH(p, p.heightCm), 'Height'], [bmi, bmiL], [kcal, kcal === '–' ? 'Maintenance kcal (add age and sex)' : 'Est. maintenance kcal / day'], [pro, 'Protein / day for your goal']];
  return (
    <Screen>
      <H1>Your numbers</H1>
      {latestPR ? (
        <Animated.View entering={FadeInDown.springify()} style={st.pr} accessible accessibilityLabel={`New personal record${latestPR.length > 1 ? 's' : ''}: ${latestPR.join(', ')}`}>
          <Text style={st.prK}>★ NEW PERSONAL RECORD{latestPR.length > 1 ? 'S' : ''}</Text>
          <Text style={st.prV}>{latestPR.join(' · ')}</Text>
        </Animated.View>
      ) : null}
      <T mut style={{ marginTop: 8 }}>Body stats from your profile, plus everything you’ve logged.</T>
      <View style={st.kpis}>
        {kpis.map(([v, l], i) => (
          <Animated.View key={l} entering={FadeInDown.delay(i * 60)} style={[st.kpi, i === 0 && st.kpi0]}>
            <Text style={st.kpiV}>{v}</Text><Text style={[st.kpiL, i === 0 && { color: '#ffe0e3' }]}>{l}</Text>
          </Animated.View>
        ))}
      </View>

      <Card i={2}>
        <H2>Daily macros</H2>
        {macros ? <Macros m={macros} /> : <T mut>Add your age, sex, height and weight on the Account tab to see your daily calories, protein, carbs and fat.</T>}
      </Card>

      <Card i={3}>
        <H2>Bodyweight</H2>
        <View onLayout={e => setChartW(e.nativeEvent.layout.width)} style={{ height: 220 }}>
          {chartW > 0 && <WeightChart w={chartW} h={220} pts={state.log.weights.map(x => ({ d: x.date, v: imp ? x.kg * 2.20462 : x.kg }))} unit={imp ? ' lb' : ' kg'} />}
        </View>
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-end', marginTop: 12 }}>
          <Field label={`Log today's weight (${imp ? 'lb' : 'kg'})`} value={win} onChangeText={setWin} keyboardType="decimal-pad" style={{ flex: 1 }} />
          <Btn kind="red" title="Log" onPress={logW} style={{ marginBottom: 14 }} />
        </View>
        <T mut sm>BMI ignores muscle, and the calorie formula is built for adults, so treat both as rough estimates.</T>
      </Card>

      <StrengthRanks lifts={state.log.lifts || []} p={p} />
      <LiftProgress lifts={state.log.lifts || []} p={p} />
      <WeekSummary lifts={state.log.lifts || []} p={p} />

      <Card i={4}>
        <H2>Training</H2>
        <View style={st.mini}>
          {[[h.length, 'Workouts'], [weeks[weeks.length - 1].n + '/' + p.days, 'This week'], [h.reduce((a, x) => a + (x.sets || 0), 0), 'Total sets'], [streak, 'Week streak']].map(([v, l]) => (
            <View key={String(l)} style={st.miniB}><Text style={st.miniV}>{v}</Text><T mut sm>{l}</T></View>
          ))}
        </View>
        <H3 style={{ marginTop: 16, marginBottom: 6 }}>Workouts per week</H3>
        {weeks.map((w, i) => <Bar key={w.m} i={i} label={new Date(w.m + 'T12:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} n={w.n} pct={w.n / mx} />)}
        <H3 style={{ marginTop: 16, marginBottom: 6 }}>Muscles trained, last 30 days</H3>
        {ms.length ? ms.map(([k, v], i) => <Bar key={k} i={i} label={k} n={v} pct={v / mm} />) : <T mut sm>Finish a workout to see this fill in.</T>}
      </Card>
    </Screen>
  );
}

// Daily targets for the goal: calories adjusted from maintenance, protein from the goal's g/kg range,
// fat at ~27% of calories (never under 0.6 g/kg), and carbs fill the rest.
const KCAL_ADJ: Record<string, [number, string]> = {
  fatloss: [0.8, '20% under maintenance to lose fat'],
  muscle: [1.1, '10% over maintenance to build muscle'],
  strength: [1.05, '5% over maintenance to support strength work'],
};
type MacroT = { kcal: number; note: string; rows: { k: string; g: number; pct: number; color: string; hint: string }[] };
function macroTargets(maint: number, kg: number, goal: string, proR: [number, number]): MacroT {
  const [adj, note] = KCAL_ADJ[goal] || [1, 'At maintenance for your goal'];
  const kcal = Math.round(maint * adj / 10) * 10;
  const pro = Math.round(kg * (proR[0] + proR[1]) / 2);
  const fat = Math.max(Math.round(kg * 0.6), Math.round(kcal * 0.27 / 9));
  const carb = Math.max(0, Math.round((kcal - pro * 4 - fat * 9) / 4));
  const tot = pro * 4 + carb * 4 + fat * 9 || 1;
  return {
    kcal, note,
    rows: [
      { k: 'Protein', g: pro, pct: pro * 4 / tot, color: C.red, hint: `${(pro / kg).toFixed(1)} g per kg` },
      { k: 'Carbs', g: carb, pct: carb * 4 / tot, color: C.red2, hint: 'Fuel for training' },
      { k: 'Fat', g: fat, pct: fat * 9 / tot, color: C.mut, hint: 'Hormones and health' },
    ],
  };
}

function Macros({ m }: { m: MacroT }) {
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
        <Text style={st.kpiV}>{m.kcal.toLocaleString()}</Text><T mut>kcal / day</T>
      </View>
      <T mut sm>{m.note}</T>
      <View style={st.split}>
        {m.rows.map(r => <View key={r.k} style={{ flex: r.pct, backgroundColor: r.color }} />)}
      </View>
      <View style={st.mini}>
        {m.rows.map(r => (
          <View key={r.k} style={[st.miniB, { width: '30%' }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <View style={[st.dot, { backgroundColor: r.color }]} /><T sm b>{r.k}</T>
            </View>
            <Text style={st.miniV}>{r.g} g</Text>
            <T mut sm>{Math.round(r.pct * 100)}% · {r.hint}</T>
          </View>
        ))}
      </View>
      <T mut sm style={{ marginTop: 10 }}>Starting points, not prescriptions. Adjust by a few hundred calories if your weight trend isn’t moving the way you want after 2–3 weeks.</T>
    </View>
  );
}

function Bar({ label, n, pct, i }: { label: string; n: number; pct: number; i: number }) {
  const v = useSharedValue(0);
  useEffect(() => { v.set(withDelay(i * 50, withTiming(pct, { duration: 700 }))); }, [pct, i, v]);
  const a = useAnimatedStyle(() => ({ width: `${v.value * 100}%` }));
  return (
    <View style={st.bar}>
      <Text style={st.barL} numberOfLines={1}>{label}</Text>
      <View style={st.barT}><Animated.View style={[st.barI, a]} /></View>
      <Text style={st.barN}>{n}</Text>
    </View>
  );
}

function WeightChart({ w, h, pts, unit }: { w: number; h: number; pts: { d: string; v: number }[]; unit: string }) {
  if (pts.length < 2) return <View style={{ height: h, alignItems: 'center', justifyContent: 'center' }}><T mut>{pts.length ? 'Log one more weigh-in to see your trend' : 'Log your weight to start a trend line'}</T></View>;
  const lo = Math.min(...pts.map(p => p.v)), hi = Math.max(...pts.map(p => p.v)), pad = Math.max(1, (hi - lo) * 0.15), y0 = lo - pad, y1 = hi + pad;
  const t0 = new Date(pts[0].d).getTime(), t1 = new Date(pts[pts.length - 1].d).getTime() || t0 + 1;
  const L = 40, R = 12, T0 = 12, B = 24;
  const X = (d: string) => L + (new Date(d).getTime() - t0) / Math.max(1, t1 - t0) * (w - L - R), Y = (v: number) => T0 + (1 - (v - y0) / (y1 - y0)) * (h - T0 - B);
  const line = pts.map((p, i) => (i ? 'L' : 'M') + X(p.d).toFixed(1) + ' ' + Y(p.v).toFixed(1)).join(' ');
  const last = pts[pts.length - 1], fd = (d: string) => new Date(d + 'T12:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  const ticks = [y0 + (y1 - y0) * 0.15, (y0 + y1) / 2, y1 - (y1 - y0) * 0.15];
  return (
    <Animated.View entering={FadeInDown.duration(500)}>
      <Svg width={w} height={h} accessible accessibilityRole="image" accessibilityLabel={`Bodyweight trend: ${Math.round(pts[0].v * 10) / 10}${unit} on ${fd(pts[0].d)} to ${Math.round(last.v * 10) / 10}${unit} on ${fd(last.d)}, ${pts.length} weigh-ins`}>
        <Defs><SvgGrad id="wf" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={C.red} stopOpacity={0.3} /><Stop offset="1" stopColor={C.red} stopOpacity={0} /></SvgGrad></Defs>
        {ticks.map((t, i) => <React.Fragment key={i}><Line x1={L} x2={w - R} y1={Y(t)} y2={Y(t)} stroke={C.line} /><SvgText x={L - 8} y={Y(t) + 4} textAnchor="end" fill={C.mut} fontSize={11}>{Math.round(t)}</SvgText></React.Fragment>)}
        <Path d={`${line} L${X(last.d)} ${h - B} L${L} ${h - B} Z`} fill="url(#wf)" />
        <Path d={line} fill="none" stroke={C.red} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
        {pts.length <= 40 && pts.map((p, i) => <Circle key={i} cx={X(p.d)} cy={Y(p.v)} r={3.5} fill={C.bg} stroke={C.red} strokeWidth={2} />)}
        <SvgText x={L} y={h - 6} fill={C.mut} fontSize={11}>{fd(pts[0].d)}</SvgText>
        <SvgText x={w - R} y={h - 6} textAnchor="end" fill={C.mut} fontSize={11}>{fd(last.d) + ' · ' + Math.round(last.v * 10) / 10 + unit}</SvgText>
      </Svg>
    </Animated.View>
  );
}

const st = StyleSheet.create({
  pr: { marginTop: 14, backgroundColor: '#2a2208', borderColor: '#ffc861', borderWidth: 1, borderRadius: 12, padding: 14 },
  prK: { color: '#ffc861', fontFamily: F.headB, fontSize: 14, letterSpacing: 0.5 },
  prV: { color: C.ink, fontFamily: F.head, fontSize: 24, marginTop: 4 },
  kpis: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 16 },
  kpi: { width: '48%', flexGrow: 1, backgroundColor: C.s1, borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 14 },
  kpi0: { width: '100%', backgroundColor: C.red, borderColor: C.red },
  kpiV: { fontFamily: F.head, fontSize: 32, color: C.ink },
  kpiL: { fontFamily: F.body, fontSize: 13, color: C.mut, marginTop: 4 },
  mini: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  miniB: { width: '48%', flexGrow: 1, backgroundColor: C.bg, borderRadius: 10, padding: 10 },
  miniV: { fontFamily: F.head, fontSize: 26, color: C.ink },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 4 },
  barL: { width: 76, color: C.ink, fontFamily: F.body, fontSize: 13 },
  barT: { flex: 1, height: 16, backgroundColor: C.s3, borderRadius: 4, overflow: 'hidden' },
  barI: { height: '100%', backgroundColor: C.red },
  split: { flexDirection: 'row', height: 10, borderRadius: 5, overflow: 'hidden', marginTop: 12, marginBottom: 12, gap: 2 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  barN: { width: 26, textAlign: 'right', color: C.ink, fontFamily: F.bold },
});
