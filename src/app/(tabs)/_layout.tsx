import { Tabs } from 'expo-router/js-tabs';
import { Text, type ColorValue } from 'react-native';
import { useSkin } from '../../theme/ThemeProvider';

// Icônes typographiques en attendant le pack d'icônes du skin (assets).
const glyph = (g: string) => ({ color }: { color: ColorValue }) => <Text style={{ color, fontSize: 16 }}>{g}</Text>;

export default function TabsLayout() {
  const { colors, typography, surface } = useSkin();
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.text,
        headerShadowVisible: false,
        headerTitleStyle: { fontFamily: typography.monoBold, fontSize: 13 },
        tabBarStyle: { backgroundColor: colors.background, borderTopColor: colors.border, borderTopWidth: surface.hairline },
        tabBarActiveTintColor: colors.text,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: { fontFamily: typography.mono, fontSize: 10, letterSpacing: 0.8, textTransform: 'uppercase' },
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'GARAGE', tabBarLabel: 'Garage', tabBarIcon: glyph('◧') }} />
      <Tabs.Screen name="upgrades" options={{ title: 'UPGRADES COMPATIBLES', tabBarLabel: 'Upgrades', tabBarIcon: glyph('⇅') }} />
      <Tabs.Screen name="profil" options={{ title: 'PROFIL', tabBarLabel: 'Profil', tabBarIcon: glyph('◎') }} />
    </Tabs>
  );
}
