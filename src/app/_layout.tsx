import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { FONTS } from '../theme/fonts';
import { SkinProvider, useSkin } from '../theme/ThemeProvider';
import { AppStateProvider, useAppState } from '../state/AppState';
import { AuthProvider } from '../state/Auth';

function SkinFromProfile({ children }: { children: ReactNode }) {
  const { profile } = useAppState();
  return <SkinProvider code={profile.skin_code}>{children}</SkinProvider>;
}

function RootStack() {
  const { colors, typography, scheme } = useSkin();
  const { ready } = useAppState();
  if (!ready) return <View style={{ flex: 1, backgroundColor: colors.background }} />;
  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.text,
          headerShadowVisible: false,
          headerTitleStyle: { fontFamily: typography.mono, fontSize: 12 },
          contentStyle: { backgroundColor: colors.background },
          headerBackButtonDisplayMode: 'minimal',
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="velo/[id]" options={{ title: 'FICHE VÉLO' }} />
        <Stack.Screen name="velo/ajouter" options={{ title: 'AJOUTER UN VÉLO', presentation: 'modal' }} />
        <Stack.Screen name="piece/[id]" options={{ title: 'COMPATIBILITÉ' }} />
        <Stack.Screen name="posture/[id]" options={{ title: 'ÉTUDE POSTURALE' }} />
        <Stack.Screen name="posture/placer" options={{ title: 'PLACER LES POINTS' }} />
        <Stack.Screen name="outils/inclinometre" options={{ title: 'INCLINOMÈTRE' }} />
        <Stack.Screen name="outils/niveau" options={{ title: 'NIVEAU' }} />
        <Stack.Screen name="reglage/[code]" options={{ title: 'FICHE DE RÉGLAGE' }} />
        <Stack.Screen name="connexion" options={{ title: 'CONNEXION', presentation: 'modal' }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const [loaded] = useFonts(FONTS);
  if (!loaded) return null;
  return (
    <AuthProvider>
      <AppStateProvider>
        <SkinFromProfile>
          <RootStack />
        </SkinFromProfile>
      </AppStateProvider>
    </AuthProvider>
  );
}
