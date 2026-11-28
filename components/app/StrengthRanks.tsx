// Stats card: a front-and-back body model with every muscle group coloured by its strength rank,
// plus an overall rank and a per-muscle list (tier, progress to the next tier, and the lift it's based on).
import React, { useId } from 'react';
import { Text, View } from 'react-native';
import Svg, { Defs, Ellipse, G, LinearGradient, Path, Stop, Text as SvgText } from 'react-native-svg';
import TileBg from '@/components/app/TileBg';
import { Card, H2, H3, T } from '@/components/app/ui';
import { BACK, FRONT, NECK, SIL_ELL, SIL_HALF } from '@/lib/musclePaths';
import { REGION_GROUP, TIERS, computeRanks, tierOf } from '@/lib/ranks';
import { Lift, Profile, fromKg, localISO, wUnit } from '@/lib/store';
import { C, F } from '@/lib/theme';

const MIRROR = 'translate(100 0) scale(-1 1)';
const Half = ({ children }: { children: React.ReactNode }) => <>{children}<G transform={MIRROR}>{children}</G></>;

function Body({ front, color, gid }: { front: boolean; color: (region: string) => string | null; gid: string }) {
  const M = front ? FRONT : BACK;
  return (
    <G>
      <Ellipse cx={50} cy={201} rx={27} ry={4.2} fill="#1d1e25" stroke="#ff5a2a" strokeOpacity={0.6} strokeWidth={0.7} />
      <G fill={`url(#${gid})`} stroke="#9c9ba6" strokeWidth={0.45}>
        <Ellipse cx={50} cy={14.5} rx={8.5} ry={10.5} />
        <Half>{SIL_HALF.map((d, i) => <Path key={i} d={d} />)}{SIL_ELL.map((e, i) => <Ellipse key={'e' + i} cx={e[0]} cy={e[1]} rx={e[2]} ry={e[3]} />)}</Half>
        <Path d={NECK} />
      </G>
      <Path d={front ? 'M41.6 12C41.4 5 45.8 2.6 50 2.6C54.2 2.6 58.6 5 58.4 12C56 8.2 53 7.2 50 7.2C47 7.2 44 8.2 41.6 12Z' : 'M41.6 14.5C41 6 45.5 2.6 50 2.6C54.5 2.6 59 6 58.4 14.5C56 18.5 44 18.5 41.6 14.5Z'} fill="#2b2c33" />
      <G strokeLinejoin="round" strokeWidth={0.5}>
        <Half>{Object.entries(M).map(([k, d]) => { const c = color(k); return c ? <Path key={k} d={d} fill={c} stroke="#0c0c10" strokeOpacity={0.55} /> : null; })}</Half>
      </G>
    </G>
  );
}

export default function StrengthRanks({ lifts, p }: { lifts: Lift[]; p: Profile }) {
  const gid = 'rk' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const r = computeRanks(lifts, p.weightKg, p.sex, localISO());
  const byKey = Object.fromEntries(r.groups.map(g => [g.key, g]));
  const color = (region: string) => {
    const g = byKey[REGION_GROUP[region]];
    return g && g.level != null ? tierOf(g.level).color : null;
  };
  const u = wUnit(p);
  const overall = r.overall != null ? tierOf(r.overall) : null;
  const ranked = r.groups.filter(g => g.level != null).sort((a, b) => (b.level ?? 0) - (a.level ?? 0));
  const unranked = r.groups.filter(g => g.level == null);
  const basis = (g: typeof r.groups[number]) => {
    const f = g.from!; const s = f.best;
    return f.kind === 'reps' ? `${f.name} · ${s.reps} reps` : `${f.name} · ${fromKg(p, s.kg!)} ${u} × ${s.reps} (${f.value.toFixed(2)}× bodyweight)`;
  };

  return (
    <Card i={3}>
      <H2>Strength ranks</H2>
      <T mut sm style={{ marginBottom: 10 }}>
        Each muscle is ranked by your best lift for it in the last 90 days, using common strength standards: estimated 1-rep max divided by bodyweight{p.sex === 'female' ? ' (women’s standards)' : p.sex === 'male' ? ' (men’s standards)' : ' (men’s standards; add your sex in Account for women’s)'}. Bodyweight moves use reps.
      </T>

      <View style={{ height: 300, borderRadius: 12, overflow: 'hidden' }} accessible accessibilityRole="image"
        accessibilityLabel={`Body model. ${ranked.map(g => `${g.name}: ${tierOf(g.level!).name}`).join('. ') || 'No muscles ranked yet'}.`}>
        <TileBg id={gid} />
        <View style={{ flex: 1 }}>
        <Svg width="100%" height="100%" viewBox="-4 -12 208 222">
          <Defs>
            <LinearGradient id={gid} x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#ffffff" /><Stop offset="0.5" stopColor="#e9e7e4" /><Stop offset="1" stopColor="#a9a8b2" /></LinearGradient>
          </Defs>
          <Body front color={color} gid={gid} />
          <G transform="translate(104 0)"><Body front={false} color={color} gid={gid} /></G>
          <SvgText x={50} y={-4} textAnchor="middle" fill="rgba(255,255,255,0.45)" fontSize={6} fontWeight="700">FRONT</SvgText>
          <SvgText x={154} y={-4} textAnchor="middle" fill="rgba(255,255,255,0.45)" fontSize={6} fontWeight="700">BACK</SvgText>
        </Svg>
        </View>
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 10 }}>
        {TIERS.map(t => (
          <View key={t.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: t.color }} />
            <Text style={{ color: C.mut, fontFamily: F.body, fontSize: 12 }}>{t.name}</Text>
          </View>
        ))}
      </View>

      {r.needsBodyweight ? <T sm style={{ marginTop: 12, color: C.red2 }}>Add your weight in Account so weighted lifts can be ranked.</T> : null}

      {overall ? (
        <View style={{ marginTop: 14, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: overall.color, backgroundColor: C.bg }}>
          <T mut sm>Overall rank</T>
          <Text style={{ fontFamily: F.head, fontSize: 28, color: overall.color }}>{overall.name}</Text>
          <T mut sm>Average across your {ranked.length} ranked muscle group{ranked.length === 1 ? '' : 's'}</T>
        </View>
      ) : (
        <T mut style={{ marginTop: 12 }}>Log weights and reps on your workouts and each muscle gets a rank here.</T>
      )}

      {ranked.length ? <H3 style={{ marginTop: 16, marginBottom: 4 }}>By muscle</H3> : null}
      {ranked.map(g => {
        const lv = g.level!, t = tierOf(lv), next = lv >= 5 ? null : TIERS[Math.floor(lv) + 1];
        return (
          <View key={g.key} style={{ paddingVertical: 8, borderTopWidth: 1, borderTopColor: C.line }} accessible
            accessibilityLabel={`${g.name}: ${t.name}${next ? `, ${Math.round((lv % 1) * 100)} percent of the way to ${next.name}` : ''}. Based on ${basis(g)}`}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={{ flex: 1, color: C.ink, fontFamily: F.semi, fontSize: 15 }}>{g.name}</Text>
              <View style={{ paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, backgroundColor: t.color }}>
                <Text style={{ color: '#111', fontFamily: F.bold, fontSize: 12 }}>{t.name}</Text>
              </View>
            </View>
            <View style={{ height: 6, backgroundColor: C.s3, borderRadius: 3, overflow: 'hidden', marginTop: 6 }}>
              <View style={{ width: `${next ? (lv % 1) * 100 : 100}%`, height: '100%', backgroundColor: t.color }} />
            </View>
            <Text style={{ color: C.mut, fontFamily: F.body, fontSize: 12, marginTop: 4 }}>{basis(g)}{next ? ` · ${Math.round((lv % 1) * 100)}% to ${next.name}` : ''}</Text>
          </View>
        );
      })}
      {unranked.length && ranked.length ? (
        <T mut sm style={{ marginTop: 8 }}>
          Not ranked yet: {unranked.map(g => g.name).join(', ')}.{unranked.some(g => g.key === 'abs') ? ' Core moves are timed rather than weighed, so abs aren’t ranked.' : ''}
        </T>
      ) : null}
    </Card>
  );
}

