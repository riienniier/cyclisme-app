import { Geist_400Regular, Geist_500Medium, Geist_600SemiBold, Geist_700Bold } from '@expo-google-fonts/geist';
import { PlayfairDisplay_700Bold } from '@expo-google-fonts/playfair-display';
import { GeistMono_400Regular, GeistMono_500Medium, GeistMono_600SemiBold } from '@expo-google-fonts/geist-mono';

// Clés = noms utilisés dans les skins (typography.display, .mono...).
// Geist (grotesque suisse contemporaine) + Geist Mono (données télémétriques, chiffres tabulaires).
export const FONTS = {
  Geist: Geist_400Regular,
  'Geist-Medium': Geist_500Medium,
  'Geist-SemiBold': Geist_600SemiBold,
  'Geist-Bold': Geist_700Bold,
  Mono: GeistMono_400Regular,
  'Mono-Medium': GeistMono_500Medium,
  'Mono-SemiBold': GeistMono_600SemiBold,
  // Serif éditoriale des grands titres du skin Classic Brevet.
  'Serif-Bold': PlayfairDisplay_700Bold,
};
