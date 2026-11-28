import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { Btn, Card, Chips, Field, H1, H2, Label, Screen, Seg, T } from '@/components/app/ui';
import { EQUIP, GOALS, INJ, LEVELS } from '@/lib/data';
import { profileDone, useStore } from '@/lib/store';
import { C } from '@/lib/theme';

const PRESETS: Record<string, string[]> = { none: [], home: ['dumbbells', 'bench', 'bands'], gym: ['dumbbells', 'barbell', 'rack', 'bench', 'pullup', 'kettlebell', 'cable', 'machines', 'cardio'] };

export default function Account() {
  const { state, update, addWeight, reset } = useStore();
  const p = state.profile;
  const [f, setF] = useState(() => toForm(p));
  const [msg, setMsg] = useState('');
  useEffect(() => { setF(toForm(p)); }, [p]);
  const set = (k: string, v: any) => setF(x => ({ ...x, [k]: v }));

  const switchUnits = (u: string) => {
    const b = readBody(f);
    setF(x => ({ ...x, ...bodyFields(b.cm, b.kg, u as any), units: u }));
  };

  const save = () => {
    const b = readBody(f);
    if (!b.cm || !b.kg) { setMsg('Add your height and weight so the coach can program for you.'); return; }
    const first = !profileDone(p), prevKg = p.weightKg;
    update('profile', () => ({
      units: f.units as any, name: f.name.trim().slice(0, 40), age: f.age ? Math.max(10, Math.min(100, +f.age)) : null, sex: f.sex as any,
      heightCm: b.cm, weightKg: b.kg, goal: f.goal, level: f.level, days: +f.days, minutes: +f.minutes,
      injuries: f.injuries, injuryNotes: f.injuryNotes.trim().slice(0, 400), equipment: f.equipment, other: f.other.trim().slice(0, 400),
    }));
    if (prevKg !== b.kg) addWeight(b.kg);
    setMsg('Saved.');
    if (first) setTimeout(() => router.navigate('/'), 400);
  };

  return (
    <Screen>
      <H1>Your profile</H1>
      <T mut style={{ marginTop: 8 }}>Everything here shapes every workout the coach builds. Saved on this phone.</T>

      <Card i={1}>
        <H2>Basics</H2>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Field label="Name" value={f.name} onChangeText={v => set('name', v)} style={{ flex: 1 }} />
          <Field label="Age" value={f.age} onChangeText={v => set('age', v)} keyboardType="number-pad" style={{ flex: 1 }} />
        </View>
        <Label>Sex <Text style={{ color: C.mut }}>(only used for the calorie estimate)</Text></Label>
        <Seg label="Sex" opts={[['male', 'Male'], ['female', 'Female'], ['', 'Skip']]} value={f.sex} onChange={v => set('sex', v)} />
        <View style={{ height: 16 }} />
        <Label>Units</Label>
        <Seg label="Units" opts={[['imperial', 'lb · ft/in', 'Pounds, feet and inches'], ['metric', 'kg · cm', 'Kilograms and centimetres']]} value={f.units} onChange={switchUnits} />
        <View style={{ height: 16 }} />
        {f.units === 'imperial' ? (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Field label="Height (ft)" value={f.ft} onChangeText={v => set('ft', v)} keyboardType="number-pad" style={{ flex: 1 }} />
            <Field label="(in)" accessibilityLabel="Height, inches" value={f.inch} onChangeText={v => set('inch', v)} keyboardType="number-pad" style={{ flex: 1 }} />
            <Field label="Weight (lb)" value={f.lb} onChangeText={v => set('lb', v)} keyboardType="decimal-pad" style={{ flex: 1.3 }} />
          </View>
        ) : (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Field label="Height (cm)" value={f.cm} onChangeText={v => set('cm', v)} keyboardType="number-pad" style={{ flex: 1 }} />
            <Field label="Weight (kg)" value={f.kg} onChangeText={v => set('kg', v)} keyboardType="decimal-pad" style={{ flex: 1 }} />
          </View>
        )}
      </Card>

      <Card i={2}>
        <H2>Goal</H2>
        <Seg big label="Goal" opts={GOALS} value={f.goal} onChange={v => set('goal', v)} />
        <View style={{ height: 16 }} />
        <Label>Experience</Label>
        <Seg label="Experience" opts={LEVELS} value={f.level} onChange={v => set('level', v)} />
        <View style={{ height: 16 }} />
        <Label>Days per week</Label>
        <Seg label="Training days per week" opts={[1, 2, 3, 4, 5, 6, 7].map(d => [String(d), String(d)])} value={String(f.days)} onChange={v => set('days', v)} />
        <View style={{ height: 16 }} />
        <Label>Usual session</Label>
        <Seg label="Usual session length" opts={[20, 30, 45, 60, 75, 90].map(m => [String(m), m + ' min'])} value={String(f.minutes)} onChange={v => set('minutes', v)} />
      </Card>

      <Card i={3}>
        <H2>Injuries and limits</H2>
        <T mut sm style={{ marginBottom: 12 }}>Pick anything that hurts or limits you. The coach avoids loading it and gives safer swaps.</T>
        <Chips label="Injuries" opts={INJ} value={f.injuries} onChange={v => set('injuries', v)} />
        <View style={{ height: 14 }} />
        <Field label="Details" value={f.injuryNotes} onChangeText={v => set('injuryNotes', v)} multiline placeholder="e.g. left knee hurts on deep squats, fine on bike" />
      </Card>

      <Card i={4}>
        <H2>Equipment</H2>
        <T mut sm style={{ marginBottom: 10 }}>Bodyweight is always included. Quick picks:</T>
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
          <Btn small title="Nothing" onPress={() => set('equipment', PRESETS.none)} />
          <Btn small title="Home dumbbells" onPress={() => set('equipment', PRESETS.home)} />
          <Btn small title="Full gym" onPress={() => set('equipment', PRESETS.gym)} />
        </View>
        <Chips label="Equipment you have" opts={EQUIP} value={f.equipment} onChange={v => set('equipment', v)} />
        <View style={{ height: 14 }} />
        <Field label="Other notes for your coach" value={f.other} onChangeText={v => set('other', v)} multiline placeholder="e.g. play basketball, want to jump higher" />
      </Card>

      <Btn kind="red" title="Save profile" onPress={save} style={{ marginTop: 18 }} />
      {msg ? <T style={{ marginTop: 10, color: msg === 'Saved.' ? C.ink : C.red2 }}>{msg}</T> : null}

      <Card i={5} style={{ borderColor: '#4a1218', marginTop: 28 }}>
        <H2>Reset</H2>
        <T mut sm style={{ marginBottom: 12 }}>Erase your profile, workouts, plan and logs from this phone.</T>
        <Btn small title="Erase all data" hint="Deletes your profile, workouts and logs from this phone" onPress={() => Alert.alert('Erase everything?', "This can't be undone.", [{ text: 'Cancel', style: 'cancel' }, { text: 'Erase', style: 'destructive', onPress: reset }])} />
      </Card>
    </Screen>
  );
}

type Form = ReturnType<typeof toForm>;
function bodyFields(cm: number | null, kg: number | null, units: 'imperial' | 'metric') {
  const t = cm ? Math.round(cm / 2.54) : null;
  return units === 'imperial'
    ? { ft: t ? String(Math.floor(t / 12)) : '', inch: t != null ? String(t % 12) : '', lb: kg ? String(Math.round(kg * 2.20462)) : '' }
    : { cm: cm ? String(Math.round(cm)) : '', kg: kg ? String(Math.round(kg * 10) / 10) : '' };
}
function toForm(p: any) {
  return {
    name: p.name || '', age: p.age ? String(p.age) : '', sex: p.sex || '', units: p.units as string,
    ft: '', inch: '', lb: '', cm: '', kg: '', ...bodyFields(p.heightCm, p.weightKg, p.units),
    goal: p.goal, level: p.level, days: String(p.days), minutes: String(p.minutes),
    injuries: p.injuries as string[], injuryNotes: p.injuryNotes || '', equipment: p.equipment as string[], other: p.other || '',
  };
}
function readBody(f: Form) {
  if (f.units === 'imperial') {
    const ft = +f.ft || 0, inch = +f.inch || 0, lb = +f.lb || 0;
    return { cm: ft || inch ? Math.round((ft * 12 + inch) * 2.54 * 10) / 10 : null, kg: lb ? Math.round(lb * 0.453592 * 10) / 10 : null };
  }
  return { cm: +f.cm || null, kg: +f.kg || null };
}
