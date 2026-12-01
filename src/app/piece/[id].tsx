import { Stack, useLocalSearchParams } from 'expo-router';
import { Linking, View } from 'react-native';
import { Button, Card, Row, Screen, Section, T, Tag, VerdictBadge } from '../../components/ui';
import { alertMessage, evaluate, type RuleStatus } from '../../../engine/compat';
import { CATEGORY_LABEL, MERCHANTS, productById, ref } from '../../lib/catalog';
import { useAppState } from '../../state/AppState';
import { useSkin } from '../../theme/ThemeProvider';

const ICON: Record<RuleStatus, string> = { ok: '✓', condition: '~', inconnu: '?', ko: '✗' };

export default function PieceScreen() {
  const { id, bike: bikeId } = useLocalSearchParams<{ id: string; bike: string }>();
  const { engineBike } = useAppState();
  const { colors, surface } = useSkin();
  const product = productById(id);
  const bike = bikeId ? engineBike(bikeId) : null;
  if (!product || !bike) return <Screen><T>Pièce ou vélo introuvable.</T></Screen>;
  const r = evaluate(bike, product, ref);
  const tone = (s: RuleStatus) => colors.verdict[s === 'ok' ? 'compatible' : s === 'condition' ? 'sous_conditions' : s === 'ko' ? 'incompatible' : 'inconnu'];
  const offers = product.offers ?? [];

  return (
    <Screen>
      <Stack.Screen options={{ title: (CATEGORY_LABEL[product.category] ?? 'Pièce').toUpperCase() }} />
      <View style={{ gap: 6 }}>
        <T variant="label">{product.brand && product.brand !== 'Exemple' ? product.brand : 'Exemple fictif'} · sur {bike.label}</T>
        <T variant="title">{product.name}</T>
        <VerdictBadge verdict={r.verdict} />
      </View>

      <Section index="01" title="Contrôles du moteur" right={<T variant="label">v{r.engineVersion}</T>} />
      <View style={{ borderWidth: surface.borderStrong, borderColor: colors.border, borderRadius: surface.radius, backgroundColor: colors.surface }}>
        {r.checks.map((c, i) => (
          <View key={i} style={{ flexDirection: 'row', gap: surface.space(3), padding: surface.space(3), borderBottomWidth: i === r.checks.length - 1 ? 0 : surface.hairline, borderBottomColor: colors.hairline }}>
            <View style={{ width: 22, height: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: tone(c.status), borderRadius: surface.radius }}>
              <T variant="mono" color={colors.onVerdict} style={{ fontWeight: '700' }}>{ICON[c.status]}</T>
            </View>
            <T variant="body" style={{ flex: 1 }}>{c.message}</T>
          </View>
        ))}
      </View>

      {r.extraParts.length ? (
        <>
          <Section index="02" title="À prévoir" />
          <Card>
            {r.extraParts.map((x, i) => (
              <Row key={i} style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <T variant="body" style={{ flex: 1 }}>{x.part}</T>
                {x.cost_eur != null ? <T variant="mono">≈ {x.cost_eur} €</T> : null}
              </Row>
            ))}
          </Card>
        </>
      ) : null}

      {r.weightDeltaG != null ? (
        <Card>
          <T variant="label">Écart de poids vs pièce d'origine</T>
          <T variant="monoBig" color={r.weightDeltaG < 0 ? colors.verdict.compatible : colors.text}>{r.weightDeltaG > 0 ? '+' : ''}{r.weightDeltaG} g</T>
        </Card>
      ) : null}

      {product.deduit?.length ? (
        <Row wrap gap={2}><Tag tone="warn">Données produit déduites</Tag><T variant="muted">{product.deduit.join(', ')}</T></Row>
      ) : null}

      <Section index="03" title="Offres" />
      {offers.length === 0 ? <T variant="muted">Pas encore d'offre : les flux marchands affiliés ne sont pas branchés.</T> : null}
      {offers.map((o, i) => {
        const discount = o.promo_price_eur ? Math.round((1 - o.promo_price_eur / o.price_eur) * 100) : 0;
        return (
          <Card key={i}>
            <T variant="label">{MERCHANTS.find((m) => m.id === o.merchant)?.name ?? o.merchant}</T>
            <Row gap={3}>
              <T variant="monoBig">{o.promo_price_eur ?? o.price_eur} €</T>
              {discount ? <Tag tone="user">-{discount} %</Tag> : null}
            </Row>
            {r.verdict === 'compatible' || r.verdict === 'sous_conditions' ? (
              <T variant="muted">{alertMessage(bike, product, o, r, ref, discount)}</T>
            ) : null}
            {o.url && !o.url.includes('.invalid') ? <Button label="Voir l'offre" onPress={() => Linking.openURL(o.url!)} /> : null}
          </Card>
        );
      })}
    </Screen>
  );
}
