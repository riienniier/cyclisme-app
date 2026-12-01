import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { bestPrice, UpgradeCard } from '../../components/UpgradeCard';
import { Chip, Row, Screen, Section, T } from '../../components/ui';
import type { Verdict } from '../../../engine/compat';
import { VERDICT_LABEL } from '../../../engine/compat';
import { CATEGORY_LABEL, modelByKey, type CatalogueSource } from '../../lib/catalog';
import { useEvaluations } from '../../lib/useEvaluations';
import { useAppState } from '../../state/AppState';
import { useSkin } from '../../theme/ThemeProvider';

const RANK: Record<Verdict, number> = { compatible: 0, sous_conditions: 1, inconnu: 2, incompatible: 3 };
const VERDICTS: Verdict[] = ['compatible', 'sous_conditions', 'inconnu', 'incompatible'];

export default function UpgradesScreen() {
  const params = useLocalSearchParams<{ bike?: string }>();
  const { bikes, primaryBike, profile } = useAppState();
  const { colors } = useSkin();
  const [bikeId, setBikeId] = useState<string | undefined>(params.bike ?? primaryBike?.id);
  const [verdicts, setVerdicts] = useState<Verdict[]>(['compatible', 'sous_conditions']);
  const [category, setCategory] = useState<string | null>(null);
  const [source, setSource] = useState<CatalogueSource>('expert');
  const [withinBudget, setWithinBudget] = useState(false);

  useEffect(() => { if (params.bike) setBikeId(params.bike); }, [params.bike]);
  const evals = useEvaluations(bikeId);

  const categories = useMemo(() => [...new Set(evals.filter((e) => e.product.source === source).map((e) => e.product.category))], [evals, source]);
  const list = useMemo(() => evals
    .filter((e) => e.product.source === source)
    .filter((e) => verdicts.includes(e.result.verdict))
    .filter((e) => !category || e.product.category === category)
    .filter((e) => {
      if (!withinBudget || profile.budget_upgrade_eur == null) return true;
      const p = bestPrice(e);
      return p != null && p.price <= profile.budget_upgrade_eur;
    })
    .sort((a, b) => RANK[a.result.verdict] - RANK[b.result.verdict]), [evals, source, verdicts, category, withinBudget, profile.budget_upgrade_eur]);

  if (!bikeId) return <Screen><T variant="title">Ajoute d'abord un vélo dans ton garage.</T></Screen>;
  const toggle = (v: Verdict) => setVerdicts((cur) => cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v]);

  return (
    <Screen>
      {bikes.length > 1 ? (
        <Row wrap gap={2}>
          {bikes.map((b) => <Chip key={b.id} label={b.nickname || modelByKey(b.model_key)?.name || b.id} active={b.id === bikeId} onPress={() => setBikeId(b.id)} />)}
        </Row>
      ) : null}
      <View style={{ gap: 4 }}>
        <T variant="label">Pour {(() => { const b = bikes.find((x) => x.id === bikeId); const m = b && modelByKey(b.model_key); return m ? `${m.brand} ${m.name}` : ''; })()}</T>
        <T variant="display">{list.length} pièce{list.length > 1 ? 's' : ''}</T>
      </View>

      <Row wrap gap={2}>
        <Chip label="Pièces réelles (fiche expert)" active={source === 'expert'} onPress={() => { setSource('expert'); setCategory(null); }} />
        <Chip label="Catalogue d'exemple + promos" active={source === 'exemple'} onPress={() => { setSource('exemple'); setCategory(null); }} />
      </Row>
      <Row wrap gap={2}>
        {VERDICTS.map((v) => <Chip key={v} label={VERDICT_LABEL[v]} active={verdicts.includes(v)} color={colors.verdict[v]} onPress={() => toggle(v)} />)}
      </Row>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        <Chip label="Toutes" active={!category} onPress={() => setCategory(null)} />
        {categories.map((c) => <Chip key={c} label={CATEGORY_LABEL[c] ?? c} active={category === c} onPress={() => setCategory(c)} />)}
      </ScrollView>
      {profile.budget_upgrade_eur != null ? (
        <Chip label={`Dans mon budget (${profile.budget_upgrade_eur} €)`} active={withinBudget} onPress={() => setWithinBudget(!withinBudget)} />
      ) : null}

      <Section title="Résultats" />
      {list.map((e) => <UpgradeCard key={e.product.id} e={e} bikeId={bikeId} />)}
      {list.length === 0 ? <T variant="muted">Aucune pièce avec ces filtres.</T> : null}
    </Screen>
  );
}
