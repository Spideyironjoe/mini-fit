import { Link, Stack } from 'expo-router';
import { View } from 'react-native';
import { H2, T } from '@/components/app/ui';
import { C } from '@/lib/theme';

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Oops!' }} />
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20, backgroundColor: C.bg }}>
        <H2>This screen doesn&apos;t exist.</H2>
        <Link href="/"><T style={{ color: C.red2 }}>Go to Build</T></Link>
      </View>
    </>
  );
}
