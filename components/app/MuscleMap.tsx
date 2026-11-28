// Shaded muscle map: the worked muscles light up orange-red on a pale figure.
import React, { useId } from 'react';
import { View } from 'react-native';
import Svg, { ClipPath, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { musFor } from '@/lib/data';
import { BACK, DET_B_HALF, DET_B_MID, DET_F_HALF, DET_F_MID, FRONT, LOW, NECK, SIL_ELL, SIL_HALF, VB, VF } from '@/lib/musclePaths';

const MIRROR = 'translate(100 0) scale(-1 1)';
const Half = ({ children }: { children: React.ReactNode }) => <>{children}<G transform={MIRROR}>{children}</G></>;

function Figure({ front, P, S, id }: { front: boolean; P: string[]; S: string[]; id: string }) {
  const M = front ? FRONT : BACK;
  const keysOf = (k: string) => (k === 'delts' ? ['delts', front ? 'frontdelts' : 'reardelts'] : k === 'serratus' ? ['obliques'] : k === 'tib' ? [] : [k]);
  const hit = (k: string) => { const ks = keysOf(k); return ks.some(x => P.includes(x)) ? 'p' : ks.some(x => S.includes(x)) ? 's' : ''; };
  const parts = Object.entries(M).map(([k, d]) => ({ k, d, h: hit(k) }));
  const fill = (h: string) => `url(#${id}${h === 'p' ? 'P' : h === 's' ? 'S' : 'I'})`;
  const stroke = (h: string) => (h === 'p' ? '#86150a' : h === 's' ? '#a0442f' : '#7d7d86');
  return (
    <G>
      <Ellipse cx={50} cy={201} rx={24} ry={3.6} fill={`url(#${id}F)`} />
      <G fill={`url(#${id}K)`} stroke="#8d8d95" strokeWidth={0.45}>
        <Ellipse cx={50} cy={14.5} rx={8.5} ry={10.5} />
        {front && <><Ellipse cx={41.4} cy={15.5} rx={1.4} ry={2.6} /><Ellipse cx={58.6} cy={15.5} rx={1.4} ry={2.6} /></>}
        <Half>{SIL_HALF.map((d, i) => <Path key={i} d={d} />)}{SIL_ELL.map((e, i) => <Ellipse key={'e' + i} cx={e[0]} cy={e[1]} rx={e[2]} ry={e[3]} />)}</Half>
        <Path d={NECK} />
      </G>
      <Path d={front ? 'M41.6 12C41.4 5 45.8 2.6 50 2.6C54.2 2.6 58.6 5 58.4 12C56 8.2 53 7.2 50 7.2C47 7.2 44 8.2 41.6 12Z' : 'M41.6 14.5C41 6 45.5 2.6 50 2.6C54.5 2.6 59 6 58.4 14.5C56 18.5 44 18.5 41.6 14.5Z'} fill="#3a3a40" />
      {['', 's', 'p'].map(level => (
        <G key={level} strokeLinejoin="round" strokeWidth={0.5}>
          <Half>{parts.filter(x => x.h === level).map(x => <Path key={x.k} d={x.d} fill={fill(level)} stroke={stroke(level)} />)}</Half>
        </G>
      ))}
      <G fill="none" stroke="#5f5f68" strokeWidth={0.45} strokeLinecap="round" opacity={0.5}>
        <Half><Path d={front ? DET_F_HALF : DET_B_HALF} /></Half>
        <Path d={front ? DET_F_MID : DET_B_MID} />
      </G>
    </G>
  );
}

const SAY: Record<string, string> = { frontdelts: 'front shoulders', reardelts: 'rear shoulders', delts: 'shoulders', upperback: 'upper back', lowerback: 'lower back', abs: 'abs', lats: 'lats' };
const sayMuscle = (k: string) => SAY[k] || k;

export default function MuscleMap({ name, text, height = 220 }: { name: string; text?: string; height?: number }) {
  const id = 'm' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const { p, s } = musFor(name, text);
  const pf = p.some(x => VF.includes(x)), pb = p.some(x => VB.includes(x));
  const zone = p.length && p.every(x => LOW.includes(x)) ? 'low' : p.length && p.every(x => !LOW.includes(x)) ? 'up' : 'full';
  const [y, hh] = ({ low: [90, 116], up: [-3, 123], full: [-3, 207] } as any)[zone];
  const both = pf && pb && zone === 'low';
  const back = pf && pb ? VB.includes(p[0]) : (() => { const sc = (L: string[]) => p.filter(x => L.includes(x)).length * 2 + s.filter(x => L.includes(x)).length; return sc(VB) > sc(VF); })();
  const vb = both ? '27 93 90 112' : zone === 'full' ? `4 ${y} 92 ${hh}` : `-4 ${y} 108 ${hh}`;
  return (
    <View style={{ width: '100%', height }} accessible accessibilityRole="image"
      accessibilityLabel={`Muscle map. Main: ${p.map(sayMuscle).join(', ') || 'none'}${s.length ? `. Also works: ${s.map(sayMuscle).join(', ')}` : ''}`}>
    <Svg width="100%" height={height} viewBox={vb}>
      <Defs>
        <LinearGradient id={id + 'K'} x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#ffffff" /><Stop offset="0.5" stopColor="#dedee2" /><Stop offset="1" stopColor="#a7a7ae" /></LinearGradient>
        <RadialGradient id={id + 'I'} cx="0.33" cy="0.28" r="0.9"><Stop offset="0" stopColor="#ffffff" /><Stop offset="0.45" stopColor="#e2e2e6" /><Stop offset="1" stopColor="#a3a3aa" /></RadialGradient>
        <RadialGradient id={id + 'P'} cx="0.33" cy="0.28" r="0.9"><Stop offset="0" stopColor="#ffb394" /><Stop offset="0.42" stopColor="#f0532e" /><Stop offset="1" stopColor="#ad1a0c" /></RadialGradient>
        <RadialGradient id={id + 'S'} cx="0.33" cy="0.28" r="0.9"><Stop offset="0" stopColor="#ffd9cc" /><Stop offset="0.5" stopColor="#f09c86" /><Stop offset="1" stopColor="#c4604b" /></RadialGradient>
        <RadialGradient id={id + 'F'}><Stop offset="0" stopColor="#000" stopOpacity={0.28} /><Stop offset="1" stopColor="#000" stopOpacity={0} /></RadialGradient>
        <ClipPath id={id + 'C'}><Rect x={30.5} y={96} width={39} height={112} /></ClipPath>
      </Defs>
      {both ? (
        <>
          <G clipPath={`url(#${id}C)`}><Figure front P={p} S={s} id={id} /></G>
          <G transform="translate(44 0)"><G clipPath={`url(#${id}C)`}><Figure front={false} P={p} S={s} id={id} /></G></G>
        </>
      ) : <Figure front={!back} P={p} S={s} id={id} />}
    </Svg>
    </View>
  );
}
