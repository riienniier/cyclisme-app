// Photo de profil avec grille d'alignement, points anatomiques, segments et angles.
// En mode édition (onPlace), un toucher place le point actif.
import { useState } from 'react';
import { Image, Pressable, View, type GestureResponderEvent } from 'react-native';
import Svg, { Circle, G, Line, Rect, Text as SvgText } from 'react-native-svg';
import { angleAt } from '../../engine/fit';
import type { PointKey, Points, Pt } from '../../engine/fit';
import type { FitPhoto } from '../state/AppState';
import { useSkin } from '../theme/ThemeProvider';

const SEGMENTS: [PointKey, PointKey][] = [
  ['hanche', 'genou'], ['genou', 'cheville'], ['hanche', 'epaule'], ['epaule', 'coude'], ['coude', 'poignet'], ['axe_pedalier', 'axe_pedale'],
];
const ANGLES: [PointKey, PointKey, PointKey][] = [
  ['hanche', 'genou', 'cheville'], ['hanche', 'epaule', 'poignet'], ['epaule', 'coude', 'poignet'],
];

export function PosePhoto({ photo, active, onPlace, grid = true, plumb = false, maxHeight = 520 }: {
  photo: FitPhoto; active?: PointKey | null; onPlace?: (k: PointKey, p: Pt) => void; grid?: boolean; plumb?: boolean; maxHeight?: number;
}) {
  const { colors, typography, surface } = useSkin();
  const [boxW, setBoxW] = useState(0);
  let w = boxW;
  let h = photo.width ? (w * photo.height) / photo.width : w;
  if (h > maxHeight) { w = (w * maxHeight) / h; h = maxHeight; }
  const k = photo.width ? w / photo.width : 1; // px affichés par px d'image
  const pts = photo.points as Points;
  const P = (key: PointKey) => { const p = pts[key]; return p ? { x: p.x * k, y: p.y * k } : null; };
  const r = Math.max(5, w / 70);

  const onPress = (e: GestureResponderEvent) => {
    if (!onPlace || !active || !k) return;
    const { locationX, locationY } = e.nativeEvent;
    onPlace(active, { x: Math.round(locationX / k), y: Math.round(locationY / k) });
  };

  const fs = Math.max(10, w / 34);
  return (
    <View onLayout={(e) => setBoxW(e.nativeEvent.layout.width)} style={{ width: '100%', alignItems: 'center' }}>
      {w > 0 ? (
        <Pressable onPress={onPress} disabled={!onPlace} accessibilityLabel={active ? `Toucher la photo pour placer : ${active}` : 'Photo de l’étude'}
          style={{ width: w, height: h, backgroundColor: colors.surfaceAlt, borderRadius: surface.radius, overflow: 'hidden' }}>
          <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}>
            {photo.uri ? <Image source={{ uri: photo.uri }} style={{ width: w, height: h }} resizeMode="cover" accessibilityIgnoresInvertColors /> : null}
            <Svg width={w} height={h} style={{ position: 'absolute', left: 0, top: 0 }}>
              {grid ? (
                <G opacity={0.35}>
                  {Array.from({ length: 9 }, (_, i) => (
                    <G key={i}>
                      <Line x1={((i + 1) * w) / 10} y1={0} x2={((i + 1) * w) / 10} y2={h} stroke={colors.background} strokeWidth={1} />
                      <Line x1={0} y1={((i + 1) * h) / 10} x2={w} y2={((i + 1) * h) / 10} stroke={colors.background} strokeWidth={1} />
                    </G>
                  ))}
                </G>
              ) : null}
              {SEGMENTS.map(([a, b]) => {
                const A = P(a), B = P(b);
                return A && B ? <Line key={a + b} x1={A.x} y1={A.y} x2={B.x} y2={B.y} stroke={colors.accent} strokeWidth={2.5} strokeLinecap="round" /> : null;
              })}
              {plumb && P('genou') ? (
                <Line x1={P('genou')!.x} y1={P('genou')!.y} x2={P('genou')!.x} y2={h} stroke={colors.accent} strokeWidth={1.5} strokeDasharray="6 5" />
              ) : null}
              {ANGLES.map(([a, b, c]) => {
                const A = pts[a], B = pts[b], C = pts[c];
                if (!A || !B || !C) return null;
                const deg = Math.round(angleAt(A, B, C));
                const x = B.x * k + r * 1.6, y = B.y * k - r * 1.6;
                return (
                  <G key={b}>
                    <Rect x={x - 3} y={y - fs} width={fs * 2.6} height={fs * 1.3} fill={colors.text} />
                    <SvgText x={x} y={y} fill={colors.background} fontSize={fs} fontFamily={typography.monoBold}>{`${deg}°`}</SvgText>
                  </G>
                );
              })}
              {(Object.keys(pts) as PointKey[]).map((key) => {
                const p = P(key);
                if (!p) return null;
                const on = key === active;
                return (
                  <G key={key}>
                    <Circle cx={p.x} cy={p.y} r={on ? r * 1.6 : r} fill={on ? colors.accent : colors.background} stroke={colors.accent} strokeWidth={2} />
                    <Circle cx={p.x} cy={p.y} r={1.5} fill={colors.text} />
                  </G>
                );
              })}
            </Svg>
          </View>
        </Pressable>
      ) : null}
    </View>
  );
}
