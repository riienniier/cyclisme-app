import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Bicycle, FunnelSimple } from '../../components/icons';
import { bestPrice, UpgradeCard } from '../../components/UpgradeCard';
import { Button, Chip, EmptyState, Row, Screen, ScreenHeader, Section, Segmented, T } from '../../components/ui';
import type { Verdict } from '../../../engine/compat';
import { VERDICT_LABEL } from '../../../engine/compat';
import { CATEGORY_LABEL, modelByKey, type CatalogueSource } from '../../lib/catalog';
import { useEvaluations } from '../../lib/useEvaluations';
import { useAppState } from '../../state/AppState';
import { useSkin } from '../../theme/ThemeProvider';

const RANK: Record<Verdict, number> = { compatible: 0, sous_conditions: 1, inconnu: 2, incompatible: 3 };
const VERDICTS: Verdict[] = ['compatible', 'sous_conditions', 'inconnu', 'incompatible'];

// Rangée défilante sur une seule ligne, qui déborde jusqu'aux bords de l'écran.
function ScrollRow({ children }: { children: React.ReactNode }) {
  const { surface } = useSkin();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -surface.space(5) }}
      contentContainerStyle={{ gap: surface.space(2), paddingHorizontal: surface.space(5) }}>
      {children}
    </ScrollView>
  );
}

export default function UpgradesScreen() {
  const params = useLocalSearchParams<{ bike?: string }>();
  const { bikes, primaryBike, profile } = useAppState();
  const { colors, surface } = useSkin();
  const [bikeId, setBikeId] = useState<string | undefined>(params.bike ?? primaryBike?.id);
  const [verdicts, setVerdicts] = useState<Verdict[]>(['compatible', 'sous_conditions']);
  const [category, setCategory] = useState<string | null>(null);
  const [source, setSource] = useState<CatalogueSource>('expert');
  const [withinBudget, setWithinBudget] = useState(false);

  useEffect(() => { if (params.bike) setBikeId(params.bike); }, [params.bike]);
  const evals = useEvaluations(bikeId);

  const bySource = useMemo(() => evals.filter((e) => e.product.source === source), [evals, source]);
  const categories = useMemo(() => [...new Set(bySource.map((e) => e.product.category))], [bySource]);
  const verdictCount = (v: Verdict) => bySource.filter((e) => e.result.verdict === v && (!category || e.product.category === category)).length;
  const list = useMemo(() => bySource
    .filter((e) => verdicts.includes(e.result.verdict))
    .filter((e) => !category || e.product.category === category)
    .filter((e) => {
      if (!withinBudget || profile.budget_upgrade_eur == null) return true;
      const p = bestPrice(e);
      return p != null && p.price <= profile.budget_upgrade_eur;
    })
    .sort((a, b) => RANK[a.result.verdict] - RANK[b.result.verdict]), [bySource, verdicts, category, withinBudget, profile.budget_upgrade_eur]);

  if (!bikeId) {
    return (
      <Screen topInset>
        <ScreenHeader title="Upgrades" />
        <EmptyState icon={Bicycle} title="Aucun vélo dans le garage" text="Les upgrades sont calculés pour un vélo précis. Ajoute le tien pour commencer."
          action={<Button label="Ajouter un vélo" onPress={() => router.push('/velo/ajouter')} />} />
      </Screen>
    );
  }
  const toggle = (v: Verdict) => setVerdicts((cur) => cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v]);
  const bike = bikes.find((x) => x.id === bikeId);
  const model = bike && modelByKey(bike.model_key);
  const reset = () => { setVerdicts(VERDICTS); setCategory(null); setWithinBudget(false); };

  return (
    <Screen topInset>
      <ScreenHeader
        kicker={model ? `Pour ${bike?.nickname || `${model.brand} ${model.name}`}` : undefined}
        title={`${list.length} pièce${list.length > 1 ? 's' : ''}`}
      />

      {bikes.length > 1 ? (
        <ScrollRow>
          {bikes.map((b) => <Chip key={b.id} label={b.nickname || modelByKey(b.model_key)?.name || b.id} active={b.id === bikeId} onPress={() => setBikeId(b.id)} />)}
        </ScrollRow>
      ) : null}

      <View style={{ gap: surface.space(3) }}>
        <Segmented
          value={source}
          onChange={(v) => { setSource(v); setCategory(null); }}
          options={[{ value: 'expert', label: 'Pièces réelles' }, { value: 'exemple', label: 'Exemples + promos' }]}
        />
        <ScrollRow>
          {VERDICTS.map((v) => (
            <Chip key={v} label={VERDICT_LABEL[v]} swatch={colors.verdict[v]} count={verdictCount(v)} active={verdicts.includes(v)} onPress={() => toggle(v)} />
          ))}
        </ScrollRow>
        <ScrollRow>
          <Chip label="Toutes" active={!category} onPress={() => setCategory(null)} />
          {categories.map((c) => <Chip key={c} label={CATEGORY_LABEL[c] ?? c} active={category === c} onPress={() => setCategory(c)} />)}
        </ScrollRow>
        {profile.budget_upgrade_eur != null ? (
          <Row><Chip label={`Dans mon budget : ${profile.budget_upgrade_eur} €`} active={withinBudget} onPress={() => setWithinBudget(!withinBudget)} /></Row>
        ) : null}
      </View>

      <Section title="Résultats" right={<T variant="label">Du plus simple au moins sûr</T>} />
      {list.map((e) => <UpgradeCard key={e.product.id} e={e} bikeId={bikeId} />)}
      {list.length === 0 ? (
        <EmptyState icon={FunnelSimple} title="Aucune pièce avec ces filtres" text="Élargis les verdicts ou la catégorie pour voir plus de pièces."
          action={<Button kind="ghost" label="Tout afficher" onPress={reset} />} />
      ) : null}
    </Screen>
  );
}
