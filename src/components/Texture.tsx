import { useId } from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Defs, Path, Pattern, Rect } from 'react-native-svg';
import type { SkinSurface } from '../theme/tokens';

// Texture de fond d'un skin (surface.texture), posée en calque non interactif.
// « nid_abeille » : trame hexagonale discrète, comme le tissu alvéolé d'un maillot.
export function Texture({ kind, color, opacity = 0.12 }: { kind: SkinSurface['texture']; color: string; opacity?: number }) {
  const id = `hex${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  if (kind !== 'nid_abeille') return null;
  return (
    <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <Pattern id={id} width={24} height={41.6} patternUnits="userSpaceOnUse">
          <Path d="M12 0 L24 6.93 L24 20.8 L12 27.73 L0 20.8 L0 6.93 Z M12 27.73 L12 41.6 M0 41.6 L0 34.67 M24 41.6 L24 34.67"
            fill="none" stroke={color} strokeWidth={1} opacity={opacity} />
        </Pattern>
      </Defs>
      <Rect width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}
