import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { POINT_HINT, POINT_LABEL, POINTS_3H, POINTS_6H, type PointKey, type Pt } from '../../../engine/fit';
import { Check } from '../../components/icons';
import { PosePhoto } from '../../components/PosePhoto';
import { Button, Chip, Row, Screen, T } from '../../components/ui';
import { useAppState } from '../../state/AppState';
import { useSkin } from '../../theme/ThemeProvider';

// Pavé de précision : déplace le point actif de 0,3 % de la largeur de l'image.
function Nudge({ onMove }: { onMove: (dx: number, dy: number) => void }) {
  const { colors, surface, typography } = useSkin();
  const B = ({ label, dx, dy, a11y }: { label: string; dx: number; dy: number; a11y: string }) => (
    <Pressable accessibilityRole="button" accessibilityLabel={a11y} onPress={() => onMove(dx, dy)}
      style={({ pressed }) => ({ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderWidth: surface.hairline, borderColor: colors.border, borderRadius: surface.radius, backgroundColor: pressed ? colors.surfaceAlt : colors.surface })}>
      <T style={{ fontFamily: typography.monoBold }}>{label}</T>
    </Pressable>
  );
  return (
    <Row gap={2}>
      <B label="←" dx={-1} dy={0} a11y="Déplacer à gauche" />
      <B label="↑" dx={0} dy={-1} a11y="Déplacer vers le haut" />
      <B label="↓" dx={0} dy={1} a11y="Déplacer vers le bas" />
      <B label="→" dx={1} dy={0} a11y="Déplacer à droite" />
    </Row>
  );
}

export default function PlacePointsScreen() {
  const { id, photo: slotParam } = useLocalSearchParams<{ id: string; photo: string }>();
  const slot = slotParam === 'p3h' ? 'p3h' : 'p6h';
  const { fitSessions, saveFitSession } = useAppState();
  const { colors, surface } = useSkin();
  const s = fitSessions.find((f) => f.id === id);
  const photo = s?.[slot];
  const keys = slot === 'p6h' ? POINTS_6H : POINTS_3H;
  const [active, setActive] = useState<PointKey | null>(() => keys.find((k) => !photo?.points[k]) ?? keys[0]);
  if (!s || !photo) return <Screen><T variant="body">Photo introuvable.</T></Screen>;

  const setPoint = (k: PointKey, p: Pt) => {
    const points = { ...photo.points, [k]: p };
    saveFitSession({ ...s, [slot]: { ...photo, points } });
    // Point suivant à placer, dans l'ordre de la liste.
    const next = keys.find((x) => x !== k && !points[x]);
    setActive(next ?? k);
  };
  const move = (dx: number, dy: number) => {
    if (!active || !photo.points[active]) return;
    const step = Math.max(1, Math.round(photo.width * 0.003));
    const p = photo.points[active]!;
    saveFitSession({ ...s, [slot]: { ...photo, points: { ...photo.points, [active]: { x: p.x + dx * step, y: p.y + dy * step } } } });
  };
  const done = keys.every((k) => photo.points[k]);

  return (
    <Screen>
      <View style={{ backgroundColor: colors.text, borderRadius: surface.radius, padding: surface.space(4), gap: 4 }}>
        <T variant="label" color={colors.background} style={{ opacity: 0.7 }}>
          {slot === 'p6h' ? 'Manivelle à 6 h' : 'Manivelle à 3 h'}  /  {keys.filter((k) => photo.points[k]).length} sur {keys.length}
        </T>
        <T variant="title" color={colors.background}>{active ? POINT_LABEL[active] : 'Tous les points sont placés'}</T>
        {active ? <T variant="body" color={colors.background} style={{ opacity: 0.8 }}>{POINT_HINT[active]} Touche la photo pour le placer.</T> : null}
      </View>

      <PosePhoto photo={photo} active={active} onPlace={setPoint} plumb={slot === 'p3h'} maxHeight={560} />

      <Row style={{ justifyContent: 'space-between' }}>
        <T variant="label">Affiner le point actif</T>
        <Nudge onMove={move} />
      </Row>

      <Row wrap gap={2}>
        {keys.map((k) => (
          <Chip key={k} label={`${photo.points[k] ? '✓ ' : ''}${POINT_LABEL[k]}`} active={k === active} onPress={() => setActive(k)} />
        ))}
      </Row>

      <Button icon={done ? Check : undefined} label={done ? 'Voir les résultats' : 'Terminer plus tard'} onPress={() => router.back()} />
    </Screen>
  );
}
