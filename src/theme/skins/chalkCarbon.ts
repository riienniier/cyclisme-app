import type { Skin } from '../tokens';

// « Chalk & Carbon » : skin par défaut, inspiré de l'esthétique technique de MAAP.
// Blanc minéral froid, noir carbone, gris neutres, angles vifs, grotesque + mono.
// Monochrome : l'action principale est noire, la couleur est réservée aux verdicts.
export const chalkCarbon: Skin = {
  code: 'chalk_carbon',
  name: 'Chalk & Carbon',
  scheme: 'light',
  colors: {
    background: '#F4F4F2',
    surface: '#FBFBFA',
    surfaceAlt: '#E9E9E6',
    text: '#111112',
    textMuted: '#65656A',
    border: '#111112',
    hairline: '#D3D3CF',
    accent: '#111112',
    onAccent: '#F4F4F2',
    verdict: {
      compatible: '#1D7550',
      sous_conditions: '#B26A00',
      incompatible: '#C22B20',
      inconnu: '#65656A',
    },
    onVerdict: '#FBFBFA',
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
