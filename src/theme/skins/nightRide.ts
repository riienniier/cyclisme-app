import type { Skin } from '../tokens';
import { chalkCarbon } from './chalkCarbon';

// « Night Ride / Peloton » — mode sombre intégral, accent néon haute visibilité.
// Sert surtout à prouver que le changement de skin ne touche aucun écran.
export const nightRide: Skin = {
  ...chalkCarbon,
  code: 'night_ride',
  name: 'Night Ride',
  scheme: 'dark',
  colors: {
    background: '#0C0C0D',
    surface: '#161618',
    surfaceAlt: '#1F1F22',
    text: '#F3F3EF',
    textMuted: '#9A9A94',
    border: '#F3F3EF',
    hairline: '#34343A',
    accent: '#C8FF1A',
    onAccent: '#0C0C0D',
    verdict: {
      compatible: '#3BD68A',
      sous_conditions: '#FFB020',
      incompatible: '#FF5546',
      inconnu: '#9A9A94',
    },
    onVerdict: '#0C0C0D',
  },
  surface: { ...chalkCarbon.surface, radius: 2 },
};
