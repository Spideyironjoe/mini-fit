import { router } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Platform, Share, Switch, Text, View } from 'react-native';
import { Btn, Card, Chips, Field, H1, H2, Label, Pill, Screen, Seg, T } from '@/components/app/ui';
import { EQUIP, GOALS, INJ, LEVELS, LIB, eqOK } from '@/lib/data';
import { cancelReminders, remindersSupported, scheduleReminders } from '@/lib/reminders';
import { makeBackup, parseBackup, profileDone, useStore } from '@/lib/store';
import { C } from '@/lib/theme';

const PRESETS: Record<string, string[]> = { none: [], home: ['dumbbells', 'bench', 'bands'], gym: ['dumbbells', 'barbell', 'rack', 'bench', 'pullup', 'kettlebell', 'cable', 'machines', 'cardio'] };

export default function Account() {
  const { state, update, addWeight, reset, restore } = useStore();
  const p = state.profile;
  const [f, setF] = useState(() => toForm(p));
  const [msg, setMsg] = useState('');
  const [paste, setPaste] = useState('');
  const [bmsg, setBmsg] = useState('');
  const [sureRestore, setSureRestore] = useState(false);
  const [rmsg, setRmsg] = useState('');
  const rem = p.remind || { on: false, hour: 18, minute: 0 };
  const setRemind = async (next: { on: boolean; hour: number; minute: number }) => {
    if (!next.on) { await cancelReminders(); update('profile', pr => ({ ...pr, remind: next })); setRmsg('Reminders are off.'); return; }
    const r = await scheduleReminders(p.days, next.hour, next.minute);
    if (r.ok) { update('profile', pr => ({ ...pr, remind: next })); setRmsg(`Reminders set for ${r.days.join(', ')} at ${fmtTime(next.hour, next.minute)}.`); }
    else { update('profile', pr => ({ ...pr, remind: { ...next, on: false } })); setRmsg(r.reason === 'denied' ? 'Notifications are turned off for Mini Fit. Turn them on in iPhone Settings → Notifications → Expo Go (or Mini Fit), then try again.' : 'Could not set reminders on this device.'); }
  };
  // Reload the form when the saved profile changes (e.g. weight logged on Stats).
  const [seen, setSeen] = useState(p);
  if (seen !== p) { setSeen(p); setF(toForm(p)); }
  const set = (k: string, v: any) => setF(x => ({ ...x, [k]: v }));

  const switchUnits = (u: string) => {
    const b = readBody(f);
    setF(x => ({ ...x, ...bodyFields(b.cm, b.kg, u as any), units: u }));
  };

  const save = () => {
    const b = readBody(f);
    if (!b.cm || !b.kg) { setMsg('Add your height and weight so the coach can program for you.'); return; }
    if (b.cm < 100 || b.cm > 250 || b.kg < 25 || b.kg > 320) { setMsg('That height or weight looks off. Check the numbers and units.'); return; }
    const first = !profileDone(p), prevKg = p.weightKg;
    // Keep fields this form doesn't edit (reminders, favourite and blocked exercises).
    update('profile', pr => ({
      ...pr,
      units: f.units as any, name: f.name.trim().slice(0, 40), age: +f.age > 0 ? Math.max(10, Math.min(100, Math.round(+f.age))) : null, sex: f.sex as any,
      heightCm: b.cm, weightKg: b.kg, goal: f.goal, level: f.level, days: +f.days, minutes: +f.minutes,
      injuries: f.injuries, injuryNotes: f.injuryNotes.trim().slice(0, 400), equipment: f.equipment, other: f.other.trim().slice(0, 400),
    }));
    if (prevKg !== b.kg) addWeight(b.kg);
    if (p.remind?.on && +f.days !== p.days) scheduleReminders(+f.days, p.remind.hour, p.remind.minute).catch(() => {});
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
        {!f.equipment.includes('bands') ? (() => {
          const more = LIB.filter(m => !eqOK(m, f.equipment) && eqOK(m, [...f.equipment, 'bands'])).length;
          return more ? <T mut sm style={{ marginTop: 10 }}>Tip: a resistance band set (about $15) adds {more} exercises, including band pulldowns, curls, chest flyes and face pulls, which cover the lats and biceps that bodyweight alone can&apos;t.</T> : null;
        })() : null}
        <View style={{ height: 14 }} />
        <Field label="Other notes for your coach" value={f.other} onChangeText={v => set('other', v)} multiline placeholder="e.g. play basketball, want to jump higher" />
      </Card>

      <Btn kind="red" title="Save profile" onPress={save} style={{ marginTop: 18 }} />
      {msg ? <T style={{ marginTop: 10, color: msg === 'Saved.' ? C.ink : C.red2 }}>{msg}</T> : null}

      <Card i={5} style={{ marginTop: 28 }}>
        <H2>Exercise preferences</H2>
        <T mut sm style={{ marginBottom: 10 }}>Mark exercises as favourites or Never suggest from any exercise page in the Movements tab.</T>
        {(['favs', 'blocked'] as const).map(k => {
          const ids = p[k] || [];
          return (
            <View key={k} style={{ marginBottom: 10 }}>
              <Label>{k === 'favs' ? 'Favourites (picked more often)' : 'Never suggested'}</Label>
              {ids.length ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {ids.map(id => <Pill key={id} label={`${LIB.find(m => m.id === id)?.name || id} ✕`} a11y={`Remove ${LIB.find(m => m.id === id)?.name || id}`} on={false} onPress={() => update('profile', pr => ({ ...pr, [k]: (pr[k] || []).filter(x => x !== id) }))} />)}
                </View>
              ) : <T mut sm>None yet.</T>}
            </View>
          );
        })}
      </Card>

      <Card i={5} style={{ marginTop: 18 }}>
        <H2>Reminders</H2>
        {!remindersSupported ? <T mut sm>Reminders work in the phone app, not in the browser.</T> : (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <T style={{ flex: 1 }}>Remind me on my training days</T>
              <Switch accessibilityLabel="Remind me on my training days" value={rem.on} onValueChange={v => setRemind({ ...rem, on: v })} trackColor={{ true: C.red, false: C.s3 }} thumbColor="#fff" />
            </View>
            <View style={{ height: 12 }} />
            <Seg label="Reminder time" opts={TIMES.map(([h, m]) => [`${h}:${m}`, fmtTime(h, m)])} value={`${rem.hour}:${rem.minute}`}
              onChange={v => { const [h, m] = v.split(':').map(Number); if (rem.on) setRemind({ on: true, hour: h, minute: m }); else update('profile', pr => ({ ...pr, remind: { on: false, hour: h, minute: m } })); }} />
            <T mut sm style={{ marginTop: 8 }}>Uses your {p.days}-day schedule. Change days in Goal above and save.</T>
          </>
        )}
        {rmsg ? <T sm style={{ marginTop: 10 }}>{rmsg}</T> : null}
      </Card>

      <Card i={5} style={{ marginTop: 14 }}>
        <H2>Backup</H2>
        <T mut sm style={{ marginBottom: 12 }}>Your data only lives on this phone. Export a backup to Notes, Files or a message to yourself, and paste it back here on a new phone.</T>
        <Btn small title="Export backup" hint="Opens the share sheet with your data as text" onPress={async () => {
          const text = makeBackup(state);
          try {
            if (Platform.OS === 'web' && navigator.clipboard) { await navigator.clipboard.writeText(text); setBmsg('Backup copied to the clipboard.'); }
            else { await Share.share({ message: text, title: 'Mini Fit backup' }); setBmsg(''); }
          } catch { setBmsg('Could not open sharing. Try again.'); }
        }} />
        <View style={{ height: 14 }} />
        <Field label="Restore from a backup" value={paste} onChangeText={v => { setPaste(v); setSureRestore(false); setBmsg(''); }} multiline placeholder="Paste the backup text here" />
        <Btn small title={sureRestore ? 'Tap again to replace everything' : 'Restore'} disabled={!paste.trim()} onPress={() => {
          const b = parseBackup(paste);
          if (!b) { setBmsg('That doesn’t look like a Mini Fit backup.'); setSureRestore(false); return; }
          if (!sureRestore) { setSureRestore(true); setBmsg(`Found ${b.log.history.length} workout${b.log.history.length === 1 ? '' : 's'} and ${b.log.lifts.length} logged lift${b.log.lifts.length === 1 ? '' : 's'}. This replaces what’s on this phone.`); return; }
          restore(b); setPaste(''); setSureRestore(false); setBmsg('Restored.');
        }} />
        {bmsg ? <T sm style={{ marginTop: 10, color: bmsg === 'Restored.' || bmsg.startsWith('Backup copied') ? C.ink : C.red2 }}>{bmsg}</T> : null}
      </Card>

      <Card i={6} style={{ borderColor: '#4a1218', marginTop: 14 }}>
        <H2>Reset</H2>
        <T mut sm style={{ marginBottom: 12 }}>Erase your profile, workouts, plan and logs from this phone.</T>
        <Btn small title="Erase all data" hint="Deletes your profile, workouts and logs from this phone" onPress={() => {
          // Alert buttons don't work in web browsers, so use the browser's own confirm there.
          if (Platform.OS === 'web') { if (window.confirm("Erase everything? This can't be undone.")) reset(); return; }
          Alert.alert('Erase everything?', "This can't be undone.", [{ text: 'Cancel', style: 'cancel' }, { text: 'Erase', style: 'destructive', onPress: reset }]);
        }} />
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

const TIMES: [number, number][] = [[6, 0], [7, 0], [12, 0], [17, 0], [18, 0], [19, 0]];
function fmtTime(h: number, m: number) {
  const ap = h < 12 ? 'am' : 'pm', hh = h % 12 || 12;
  return m ? `${hh}:${String(m).padStart(2, '0')} ${ap}` : `${hh} ${ap}`;
}
