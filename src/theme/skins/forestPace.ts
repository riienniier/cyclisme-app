import type { Skin } from '../tokens';
import { chalkCarbon } from './chalkCarbon';

// « Forest Pace » : inspiré d'Outpace Two System. Noir doux, vert forêt, grands titres en capitales,
// angles légèrement arrondis (« rouler sans pression »), trame alvéolée sur l'étiquette vélo.
export const forestPace: Skin = {
  ...chalkCarbon,
  code: 'forest_pace',
  name: 'Forest Pace',
  scheme: 'dark',
  colors: {
    background: '#181818',
    surface: '#202120',
    surfaceAlt: '#2A2C2A',
    text: '#F1EFE8',
    textMuted: '#A4A39C',
    border: '#F1EFE8',
    hairline: '#343634',
    accent: '#2F6B4C',
    onAccent: '#F1EFE8',
    verdict: {
      compatible: '#5CC98F',
      sous_conditions: '#F2B13A',
      incompatible: '#F2604F',
      inconnu: '#A4A39C',
    },
    onVerdict: '#181818',
  },
  typography: {
    ...chalkCarbon.typography,
    displayCase: 'uppercase',
    scale: { ...chalkCarbon.typography.scale, xxl: 36 },
    tracking: { label: 1.1, title: -0.6 },
  },
  surface: { ...chalkCarbon.surface, radius: 6, texture: 'nid_abeille', plate: 'accent' },
};
