import { View } from 'react-native';
import type { Verdict } from '../../engine/compat';
import type { Evaluated } from '../lib/useEvaluations';
import { useSkin } from '../theme/ThemeProvider';
import { Row, T } from './ui';

const ORDER: Verdict[] = ['compatible', 'sous_conditions', 'inconnu', 'incompatible'];
const SHORT: Record<Verdict, string> = { compatible: 'OK', sous_conditions: 'Modifs', inconnu: 'À vérifier', incompatible: 'Non' };

// Jauge empilée + compteurs : répartition des verdicts sur le catalogue.
export function VerdictSummary({ evals }: { evals: Evaluated[] }) {
  const { colors, surface } = useSkin();
  const counts = ORDER.map((v) => ({ v, n: evals.filter((e) => e.result.verdict === v).length }));
  const total = evals.length || 1;
  return (
    <View style={{ gap: surface.space(2) }}>
      <View style={{ flexDirection: 'row', height: 8, borderRadius: surface.radius, overflow: 'hidden', backgroundColor: colors.surfaceAlt }}>
        {counts.map(({ v, n }) => n ? <View key={v} style={{ flex: n / total, backgroundColor: colors.verdict[v] }} /> : null)}
      </View>
      <Row wrap gap={4}>
        {counts.map(({ v, n }) => (
          <Row key={v} gap={1}>
            <View style={{ width: 8, height: 8, backgroundColor: colors.verdict[v] }} />
            <T variant="mono">{n} {SHORT[v]}</T>
          </Row>
        ))}
      </Row>
    </View>
  );
}
