import type { Skin } from '../tokens';
import { chalkCarbon } from './chalkCarbon';

// « Classic Brevet » : inspiré de Rapha. Noir, blanc et rose, grands titres en serif éditoriale,
// brassard rose en travers de l'étiquette vélo. Le rose ne sert qu'aux actions et au brassard.
export const classicBrevet: Skin = {
  ...chalkCarbon,
  code: 'classic_brevet',
  name: 'Classic Brevet',
  scheme: 'light',
  colors: {
    background: '#F7F2F2',
    surface: '#FFFCFC',
    surfaceAlt: '#F0E4E6',
    text: '#141213',
    textMuted: '#6B6366',
    border: '#141213',
    hairline: '#DDD1D3',
    accent: '#F29BB4',
    onAccent: '#141213',
    verdict: {
      compatible: '#1D7550',
      sous_conditions: '#B26A00',
      incompatible: '#B3263C',
      inconnu: '#6B6366',
    },
    onVerdict: '#FFFCFC',
  },
  typography: {
    ...chalkCarbon.typography,
    displayBold: 'Serif-Bold',
    tracking: { label: 1.1, title: -0.6 },
  },
  surface: { ...chalkCarbon.surface, band: true },
};
