// Jauge horizontale : plage cible en aplat, valeur mesurée en repère vertical.
import { View } from 'react-native';
import { useSkin } from '../theme/ThemeProvider';
import { Row, T } from './ui';

export function RangeGauge({ value, range, min, max, unit = '°', format }: {
  value: number; range: [number, number]; min: number; max: number; unit?: string; format?: (v: number) => string;
}) {
  const { colors, surface } = useSkin();
  const pct = (v: number) => `${Math.min(100, Math.max(0, ((v - min) / (max - min)) * 100))}%` as const;
  const ok = value >= range[0] && value <= range[1];
  const f = format ?? ((v: number) => `${v}${unit}`);
  return (
    <View style={{ gap: 6 }}>
      <View style={{ height: 14, justifyContent: 'center' }}>
        <View style={{ height: 2, backgroundColor: colors.hairline }} />
        <View style={{ position: 'absolute', left: pct(range[0]), width: `${((range[1] - range[0]) / (max - min)) * 100}%`, height: 8, backgroundColor: colors.verdict.compatible, opacity: 0.35, borderRadius: surface.radius }} />
        <View style={{ position: 'absolute', left: pct(value), marginLeft: -1.5, width: 3, height: 14, backgroundColor: ok ? colors.verdict.compatible : colors.verdict.sous_conditions }} />
      </View>
      <Row style={{ justifyContent: 'space-between' }}>
        <T variant="label">{f(min)}</T>
        <T variant="label" color={colors.text}>Cible {f(range[0])} à {f(range[1])}</T>
        <T variant="label">{f(max)}</T>
      </Row>
    </View>
  );
}
