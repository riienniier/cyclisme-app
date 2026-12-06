import type { Skin } from '../tokens';

// « Chalk & Carbon » : skin par défaut. Blanc cassé craie, noir carbone mat,
// filets techniques fins, angles vifs, typographie suisse. Lisible en plein soleil.
export const chalkCarbon: Skin = {
  code: 'chalk_carbon',
  name: 'Chalk & Carbon',
  scheme: 'light',
  colors: {
    background: '#F1EFE9',
    surface: '#FAF9F5',
    surfaceAlt: '#E7E4DC',
    text: '#141414',
    textMuted: '#6A6862',
    border: '#141414',
    hairline: '#C9C5BB',
    accent: '#FF4A1C', // orange haute visibilité
    onAccent: '#141414',
    verdict: {
      compatible: '#1E7A4C',
      sous_conditions: '#B86E00',
      incompatible: '#C42A1E',
      inconnu: '#6A6862',
    },
    onVerdict: '#FAF9F5',
  },
  typography: {
    display: 'Geist-SemiBold',
    displayBold: 'Geist-Bold',
    text: 'Geist',
    textMedium: 'Geist-Medium',
    mono: 'Mono',
    monoBold: 'Mono-SemiBold',
    scale: { xs: 11, sm: 13, md: 15, lg: 18, xl: 24, xxl: 40, stat: 28 },
    tracking: { label: 1.1, title: -1.2 },
  },
  surface: {
    radius: 0,
    hairline: 1,
    borderStrong: 1.5,
    space: (n) => n * 4,
    texture: 'none',
  },
  assets: {},
};
