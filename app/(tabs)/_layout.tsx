import { SymbolView } from 'expo-symbols';
import { Tabs } from 'expo-router';
import { Platform } from 'react-native';
import { C, F } from '@/lib/theme';

const icon = (ios: string, android: string) => {
  const TabIcon = ({ color }: { color: any }) => <SymbolView name={{ ios, android, web: android } as any} tintColor={color} size={24} />;
  return TabIcon;
};

export default function TabLayout() {
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: C.red2,
      tabBarInactiveTintColor: C.mut,
      tabBarStyle: { backgroundColor: C.bg, borderTopColor: C.line, ...(Platform.OS === 'web' ? { height: 66 } : {}) },
      tabBarLabelStyle: { fontFamily: F.headB, fontSize: 12, lineHeight: 15, textTransform: 'uppercase' },
    }}>
      <Tabs.Screen name="index" options={{ title: 'Build', tabBarIcon: icon('sparkles', 'auto_awesome') }} />
      <Tabs.Screen name="workout" options={{ title: 'Workout', tabBarIcon: icon('dumbbell.fill', 'fitness_center') }} />
      <Tabs.Screen name="movements" options={{ title: 'Movements', tabBarIcon: icon('figure.strengthtraining.traditional', 'sports_gymnastics') }} />
      <Tabs.Screen name="stats" options={{ title: 'Stats', tabBarIcon: icon('chart.bar.fill', 'bar_chart') }} />
      <Tabs.Screen name="account" options={{ title: 'Account', tabBarIcon: icon('person.crop.circle', 'account_circle') }} />
    </Tabs>
  );
}
