import { useFonts } from 'expo-font';
import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import 'react-native-reanimated';
import { initReminders } from '@/lib/reminders';
import { StoreProvider, useStore } from '@/lib/store';
import { C, F } from '@/lib/theme';

export { ErrorBoundary } from 'expo-router';
export const unstable_settings = { anchor: '(tabs)' };

SplashScreen.preventAutoHideAsync();

const theme = { ...DarkTheme, colors: { ...DarkTheme.colors, background: C.bg, card: C.bg, primary: C.red, text: C.ink, border: C.line } };

// With reminders on, load notifications at launch so a reminder that fires while the app is open shows a banner.
// With reminders off, the module stays unloaded (it logs push-token warnings on web and in Expo Go).
function ReminderBanners() {
  const { ready, state } = useStore();
  const on = ready && !!state.profile.remind?.on;
  useEffect(() => { if (on) initReminders(); }, [on]);
  return null;
}

export default function RootLayout() {
  const [loaded, error] = useFonts({
    BarlowCondensed_800ExtraBold: require('@expo-google-fonts/barlow-condensed/800ExtraBold/BarlowCondensed_800ExtraBold.ttf'),
    BarlowCondensed_700Bold: require('@expo-google-fonts/barlow-condensed/700Bold/BarlowCondensed_700Bold.ttf'),
    Barlow_400Regular: require('@expo-google-fonts/barlow/400Regular/Barlow_400Regular.ttf'),
    Barlow_500Medium: require('@expo-google-fonts/barlow/500Medium/Barlow_500Medium.ttf'),
    Barlow_600SemiBold: require('@expo-google-fonts/barlow/600SemiBold/Barlow_600SemiBold.ttf'),
    Barlow_700Bold: require('@expo-google-fonts/barlow/700Bold/Barlow_700Bold.ttf'),
  });
  useEffect(() => { if (error) throw error; }, [error]);
  useEffect(() => { if (loaded) SplashScreen.hideAsync(); }, [loaded]);
  if (!loaded) return null;

  return (
    <StoreProvider>
      <ReminderBanners />
      <ThemeProvider value={theme}>
        <StatusBar style="light" />
        <Stack screenOptions={{ contentStyle: { backgroundColor: C.bg } }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="movement/[id]" options={{ title: '', headerBackTitle: 'Back', headerTransparent: false, headerStyle: { backgroundColor: C.bg }, headerTintColor: C.ink, headerTitleStyle: { fontFamily: F.headB } }} />
        </Stack>
      </ThemeProvider>
    </StoreProvider>
  );
}
