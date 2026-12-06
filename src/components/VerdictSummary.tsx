import { View } from 'react-native';
import type { Verdict } from '../../engine/compat';
import type { Evaluated } from '../lib/useEvaluations';
import { useSkin } from '../theme/ThemeProvider';
import { T } from './ui';

const ORDER: Verdict[] = ['compatible', 'sous_conditions', 'inconnu', 'incompatible'];
const SHORT: Record<Verdict, string> = { compatible: 'OK', sous_conditions: 'Modifs', inconnu: 'À vérifier', incompatible: 'Non' };

// Jauge segmentée + 4 compteurs alignés : répartition des verdicts sur le catalogue.
export function VerdictSummary({ evals }: { evals: Evaluated[] }) {
  const { colors, surface } = useSkin();
  const counts = ORDER.map((v) => ({ v, n: evals.filter((e) => e.result.verdict === v).length }));
  const total = evals.length || 1;
  return (
    <View style={{ gap: surface.space(3) }}>
      <View style={{ flexDirection: 'row', height: 6, gap: 2 }}>
        {counts.map(({ v, n }) => n ? <View key={v} style={{ flex: n / total, backgroundColor: colors.verdict[v], borderRadius: surface.radius }} /> : null)}
      </View>
      <View style={{ flexDirection: 'row' }}>
        {counts.map(({ v, n }, i) => (
          <View key={v} style={{ flex: 1, gap: 2, paddingLeft: i ? surface.space(2) : 0, borderLeftWidth: i ? surface.hairline : 0, borderLeftColor: colors.hairline }}>
            <T variant="stat" style={{ fontSize: 22 }} color={n ? colors.text : colors.textMuted}>{n}</T>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <View style={{ width: 7, height: 7, backgroundColor: colors.verdict[v] }} />
              <T variant="label" numberOfLines={2} style={{ letterSpacing: 0.4, flexShrink: 1 }}>{SHORT[v]}</T>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}
