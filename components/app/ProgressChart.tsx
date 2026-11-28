// Weight progression for one movement: heaviest set (solid) and estimated 1-rep max (dashed) per session.
// Bodyweight movements chart best-set reps instead.
import React, { useState } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg';
import { T } from '@/components/app/ui';
import { Profile, fromKg, wUnit } from '@/lib/store';
import { C, F } from '@/lib/theme';

export type Pt = { date: string; top: number; e1rm: number; reps: number };
const fd = (d: string) => new Date(d + 'T12:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

export default function ProgressChart({ pts, p, bw, height = 190 }: { pts: Pt[]; p: Profile; bw: boolean; height?: number }) {
  const [w, setW] = useState(0);
  const u = wUnit(p);
  const series = bw
    ? [{ key: 'reps', label: 'Best set (reps)', color: C.red, dash: undefined as string | undefined, v: pts.map(x => x.reps) }]
    : [
        { key: 'e1rm', label: 'Est. 1-rep max', color: '#ffa27c', dash: '5 4', v: pts.map(x => fromKg(p, x.e1rm)) },
        { key: 'top', label: 'Heaviest set', color: C.red, dash: undefined, v: pts.map(x => fromKg(p, x.top)) },
      ];
  const all = series.flatMap(s => s.v).filter(v => v > 0);
  if (pts.length < 2 || !all.length) {
    return <T mut sm>{pts.length ? 'Log this movement one more time to see your progress chart.' : 'Log weights or reps to see your progress chart.'}</T>;
  }
  const first = series[series.length - 1].v.find(v => v > 0) || 0, last = series[series.length - 1].v[pts.length - 1];
  const change = first ? Math.round((last / first - 1) * 100) : 0;
  const a11y = bw
    ? `Progress chart: best set went from ${first} to ${last} reps over ${pts.length} sessions`
    : `Progress chart: heaviest set went from ${first} to ${last} ${u} over ${pts.length} sessions, ${change >= 0 ? 'up' : 'down'} ${Math.abs(change)} percent`;

  return (
    <View>
      <View style={{ flexDirection: 'row', gap: 14, marginBottom: 6, flexWrap: 'wrap' }}>
        {series.map(s => (
          <View key={s.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View style={{ width: 16, height: 3, borderRadius: 2, backgroundColor: s.color, opacity: s.dash ? 0.85 : 1 }} />
            <Text style={{ color: C.mut, fontFamily: F.body, fontSize: 12 }}>{s.label}</Text>
          </View>
        ))}
        <Text style={{ color: change >= 0 ? '#3ddc84' : C.red2, fontFamily: F.bold, fontSize: 12, marginLeft: 'auto' }}>{change >= 0 ? '▲' : '▼'} {Math.abs(change)}%</Text>
      </View>
      <View onLayout={e => setW(e.nativeEvent.layout.width)} style={{ height }} accessible accessibilityRole="image" accessibilityLabel={a11y}>
        {w > 0 && <Plot w={w} h={height} pts={pts} series={series} unit={bw ? '' : ' ' + u} lo={Math.min(...all)} hi={Math.max(...all)} />}
      </View>
    </View>
  );
}

function Plot({ w, h, pts, series, unit, lo, hi }: { w: number; h: number; pts: Pt[]; series: { key: string; color: string; dash?: string; v: number[] }[]; unit: string; lo: number; hi: number }) {
  const pad = Math.max(1, (hi - lo) * 0.15), y0 = Math.max(0, lo - pad), y1 = hi + pad;
  const L = 44, R = 10, T0 = 8, B = 22;
  const t = pts.map(x => new Date(x.date + 'T12:00').getTime()), t0 = t[0], t1 = t[t.length - 1] === t0 ? t0 + 1 : t[t.length - 1];
  const X = (i: number) => L + ((t[i] - t0) / (t1 - t0)) * (w - L - R);
  const Y = (v: number) => T0 + (1 - (v - y0) / (y1 - y0)) * (h - T0 - B);
  const ticks = [0, 0.5, 1].map(f => y0 + (y1 - y0) * (0.1 + f * 0.8));
  const mid = Math.floor((pts.length - 1) / 2);
  return (
    <Svg width={w} height={h}>
      {ticks.map((v, i) => (
        <React.Fragment key={i}>
          <Line x1={L} x2={w - R} y1={Y(v)} y2={Y(v)} stroke={C.line} />
          <SvgText x={L - 6} y={Y(v) + 4} textAnchor="end" fill={C.mut} fontSize={10}>{Math.round(v)}{i === 2 ? unit : ''}</SvgText>
        </React.Fragment>
      ))}
      {series.map(s => {
        const idx = s.v.map((v, i) => [v, i] as const).filter(([v]) => v > 0);
        const d = idx.map(([v, i], k) => (k ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1)).join(' ');
        return (
          <React.Fragment key={s.key}>
            <Path d={d} fill="none" stroke={s.color} strokeWidth={s.dash ? 2 : 3} strokeDasharray={s.dash} strokeLinejoin="round" strokeLinecap="round" opacity={s.dash ? 0.85 : 1} />
            {!s.dash && pts.length <= 30 && idx.map(([v, i]) => <Circle key={i} cx={X(i)} cy={Y(v)} r={3.5} fill={C.bg} stroke={s.color} strokeWidth={2} />)}
          </React.Fragment>
        );
      })}
      <SvgText x={L} y={h - 6} fill={C.mut} fontSize={10}>{fd(pts[0].date)}</SvgText>
      {pts.length > 3 && <SvgText x={X(mid)} y={h - 6} textAnchor="middle" fill={C.mut} fontSize={10}>{fd(pts[mid].date)}</SvgText>}
      <SvgText x={w - R} y={h - 6} textAnchor="end" fill={C.mut} fontSize={10}>{fd(pts[pts.length - 1].date)}</SvgText>
    </Svg>
  );
}
