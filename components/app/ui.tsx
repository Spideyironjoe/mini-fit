import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, TextInputProps, TextStyle, View, ViewStyle } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { C, F } from '@/lib/theme';

export const tap = () => { Haptics.selectionAsync().catch(() => {}); };

export function Screen({ children, scroll = true, pad = true, scrollRef }: { children: React.ReactNode; scroll?: boolean; pad?: boolean; scrollRef?: React.Ref<React.ComponentRef<typeof ScrollView>> }) {
  const ins = useSafeAreaInsets();
  const inner = <View style={[pad && { paddingHorizontal: 16 }, { paddingTop: ins.top + 12, paddingBottom: 32 }]}>{children}</View>;
  return <View style={{ flex: 1, backgroundColor: C.bg }}>{scroll ? <ScrollView ref={scrollRef} keyboardShouldPersistTaps="handled">{inner}</ScrollView> : inner}</View>;
}

export const H1 = ({ children, style }: { children: React.ReactNode; style?: TextStyle }) => <Text accessibilityRole="header" style={[s.h1, style]}>{children}</Text>;
export const H2 = ({ children, style }: { children: React.ReactNode; style?: TextStyle }) => <Text accessibilityRole="header" style={[s.h2, style]}>{children}</Text>;
export const H3 = ({ children, style }: { children: React.ReactNode; style?: TextStyle }) => <Text style={[s.h3, style]}>{children}</Text>;
export const T = ({ children, style, mut, sm, b }: { children: React.ReactNode; style?: TextStyle | TextStyle[]; mut?: boolean; sm?: boolean; b?: boolean }) =>
  <Text style={[s.t, mut && { color: C.mut }, sm && { fontSize: 14 }, b && { fontFamily: F.semi }, style as any]}>{children}</Text>;

export function Card({ children, style, i = 0, glow }: { children: React.ReactNode; style?: ViewStyle; i?: number; glow?: boolean }) {
  return <Animated.View entering={FadeInDown.delay(i * 70).duration(420)} style={[s.card, glow && s.glow, style]}>{children}</Animated.View>;
}

// `title` is shown in capitals but read to screen readers as written; `label`/`hint` override or add detail.
export function Btn({ title, onPress, kind = 'default', small, disabled, style, label, hint, link }: { title: string; onPress?: () => void; kind?: 'red' | 'default' | 'ghost'; small?: boolean; disabled?: boolean; style?: ViewStyle; label?: string; hint?: string; link?: boolean }) {
  return (
    <Pressable disabled={disabled} onPress={() => { tap(); onPress?.(); }}
      accessibilityRole={link ? 'link' : 'button'} accessibilityLabel={label || title.replace(/\s*↗$/, '')} accessibilityHint={hint || (link ? 'Opens in your browser' : undefined)} aria-disabled={!!disabled}
      style={({ pressed }) => [s.btn, kind === 'red' && s.btnRed, kind === 'ghost' && s.btnGhost, small && s.btnSm, disabled && { opacity: .5 }, pressed && { transform: [{ scale: .97 }], opacity: .9 }, style]}>
      <Text style={[s.btnT, small && { fontSize: 16 }]}>{title.toUpperCase()}</Text>
    </Pressable>
  );
}

// role: 'radio' inside a Seg (pick one), 'checkbox' inside Chips (pick any), otherwise a toggle button.
export function Pill({ label, on, onPress, big, role = 'button', a11y }: { label: string; on: boolean; onPress: () => void; big?: boolean; role?: 'radio' | 'checkbox' | 'button'; a11y?: string }) {
  return (
    <Pressable onPress={() => { tap(); onPress(); }} accessibilityRole={role} accessibilityLabel={a11y || label}
      aria-selected={role === 'button' ? on : undefined} aria-checked={role === 'button' ? undefined : on} style={({ pressed }) => [s.pill, big && s.pillBig, on && s.pillOn, pressed && { transform: [{ scale: .96 }] }]}>
      <Text style={[s.pillT, big && s.pillBigT, on && { color: '#fff' }]}>{big ? label.toUpperCase() : label}</Text>
    </Pressable>
  );
}

// Each option is [value, shown text, optional screen-reader text].
export function Seg({ opts, value, onChange, big, label }: { opts: ([string, string] | [string, string, string])[]; value: string | null; onChange: (v: string) => void; big?: boolean; label?: string }) {
  return <View style={s.wrap} accessibilityRole="radiogroup" accessibilityLabel={label}>{opts.map(([v, l, a]) => <Pill key={v} role="radio" label={l} a11y={a} big={big} on={value === v} onPress={() => onChange(v)} />)}</View>;
}
export function Chips({ opts, value, onChange, label }: { opts: [string, string][]; value: string[]; onChange: (v: string[]) => void; label?: string }) {
  return <View style={s.wrap} accessibilityLabel={label}>{opts.map(([v, l]) => <Pill key={v} role="checkbox" label={l} on={value.includes(v)} onPress={() => onChange(value.includes(v) ? value.filter(x => x !== v) : [...value, v])} />)}</View>;
}

export const Tag = ({ label, red }: { label: string; red?: boolean }) => <View style={[s.tag, red && { backgroundColor: C.redd }]}><Text style={[s.tagT, red && { color: C.red2 }]}>{label}</Text></View>;

export function Field({ label, style, ...p }: TextInputProps & { label?: string }) {
  return (
    <View style={{ marginBottom: 14, flex: (style as any)?.flex }}>
      {label ? <Text style={s.label}>{label}</Text> : null}
      <TextInput placeholderTextColor="#6c6c74" accessibilityLabel={label || p.placeholder} {...p} style={[s.input, p.multiline && { minHeight: 90, textAlignVertical: 'top' }, style]} />
    </View>
  );
}
export const Label = ({ children }: { children: React.ReactNode }) => <Text style={s.label}>{children}</Text>;

export const s = StyleSheet.create({
  h1: { fontFamily: F.head, fontSize: 40, lineHeight: 40, color: C.ink, textTransform: 'uppercase' },
  h2: { fontFamily: F.headB, fontSize: 24, color: C.ink, textTransform: 'uppercase', marginBottom: 10 },
  h3: { fontFamily: F.headB, fontSize: 21, color: C.ink },
  t: { fontFamily: F.body, fontSize: 16, lineHeight: 23, color: C.ink },
  card: { backgroundColor: C.s1, borderColor: C.line, borderWidth: 1, borderRadius: 14, padding: 18, marginTop: 14 },
  glow: { shadowColor: C.red, shadowOpacity: .45, shadowRadius: 30, shadowOffset: { width: 0, height: 14 }, elevation: 10 },
  btn: { minHeight: 48, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 10, borderWidth: 1, borderColor: C.line, backgroundColor: C.s2, alignItems: 'center', justifyContent: 'center' },
  btnRed: { backgroundColor: C.red, borderColor: C.red },
  btnGhost: { backgroundColor: 'transparent' },
  btnSm: { minHeight: 40, paddingHorizontal: 14, paddingVertical: 8 },
  btnT: { fontFamily: F.headB, fontSize: 18, color: C.ink },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: { minHeight: 44, paddingHorizontal: 14, justifyContent: 'center', borderRadius: 999, borderWidth: 1, borderColor: C.line, backgroundColor: C.s2 },
  pillBig: { borderRadius: 10, minWidth: '30%', flexGrow: 1, alignItems: 'center', paddingVertical: 12 },
  pillOn: { backgroundColor: C.red, borderColor: C.red },
  pillT: { fontFamily: F.semi, fontSize: 15, color: C.ink },
  pillBigT: { fontFamily: F.headB, fontSize: 17 },
  tag: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: C.s3, alignSelf: 'flex-start' },
  tagT: { fontFamily: F.semi, fontSize: 13, color: C.ink },
  label: { fontFamily: F.semi, fontSize: 15, color: C.ink, marginBottom: 6 },
  input: { backgroundColor: C.bg, borderWidth: 1, borderColor: C.line, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 11, fontSize: 16, color: C.ink, fontFamily: F.body, minHeight: 48 },
  note: { borderLeftWidth: 3, borderLeftColor: C.red, backgroundColor: C.redd, padding: 10, borderRadius: 6, marginTop: 12 },
});
