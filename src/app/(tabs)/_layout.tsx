import { Tabs } from 'expo-router/js-tabs';
import type { ColorValue } from 'react-native';
import { ArrowsDownUp, Garage, PersonSimpleBike, UserCircle } from '../../components/icons';
import type { IconCmp } from '../../components/ui';
import { useSkin } from '../../theme/ThemeProvider';

const icon = (I: IconCmp) => ({ color, focused }: { color: ColorValue; focused: boolean }) => (
  <I size={22} color={String(color)} weight={focused ? 'fill' : 'regular'} />
);

// Les écrans d'onglet portent leur propre grand titre : pas d'en-tête de navigation.
export default function TabsLayout() {
  const { colors, typography, surface } = useSkin();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: { backgroundColor: colors.background, borderTopColor: colors.hairline, borderTopWidth: surface.hairline, height: 64, paddingTop: 6 },
        tabBarActiveTintColor: colors.text,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: { fontFamily: typography.mono, fontSize: 10, letterSpacing: 0.8, textTransform: 'uppercase' },
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Garage', tabBarIcon: icon(Garage) }} />
      <Tabs.Screen name="upgrades" options={{ title: 'Upgrades', tabBarIcon: icon(ArrowsDownUp) }} />
      <Tabs.Screen name="posture" options={{ title: 'Posture', tabBarIcon: icon(PersonSimpleBike) }} />
      <Tabs.Screen name="profil" options={{ title: 'Profil', tabBarIcon: icon(UserCircle) }} />
    </Tabs>
  );
}
