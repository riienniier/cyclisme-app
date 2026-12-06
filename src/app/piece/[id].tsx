import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Linking, View } from 'react-native';
import { ArrowSquareOut, Check, Question, Warning, X } from '../../components/icons';
import { Button, Card, Row, Screen, ScreenHeader, Section, T, Tag, VerdictBadge, type IconCmp } from '../../components/ui';
import { alertMessage, evaluate, type RuleStatus } from '../../../engine/compat';
import { CATEGORY_LABEL, MERCHANTS, productById, ref } from '../../lib/catalog';
import { useAppState } from '../../state/AppState';
import { useSkin } from '../../theme/ThemeProvider';

const ICON: Record<RuleStatus, IconCmp> = { ok: Check, condition: Warning, inconnu: Question, ko: X };

export default function PieceScreen() {
  const { id, bike: bikeId } = useLocalSearchParams<{ id: string; bike: string }>();
  const { engineBike } = useAppState();
  const { colors, surface } = useSkin();
  const product = productById(id);
  const bike = bikeId ? engineBike(bikeId) : null;
  if (!product || !bike) {
    return (
      <Screen>
        <T variant="heading">Pièce ou vélo introuvable</T>
        <Button kind="secondary" label="Retour aux upgrades" onPress={() => router.replace('/upgrades')} />
      </Screen>
    );
  }
  const r = evaluate(bike, product, ref);
  const tone = (s: RuleStatus) => colors.verdict[s === 'ok' ? 'compatible' : s === 'condition' ? 'sous_conditions' : s === 'ko' ? 'incompatible' : 'inconnu'];
  const offers = product.offers ?? [];
  const brand = product.brand && product.brand !== 'Exemple' ? product.brand : 'Exemple fictif';
  const extraTotal = r.extraParts.reduce((t, x) => t + (x.cost_eur ?? 0), 0);

  return (
    <Screen>
      <Stack.Screen options={{ title: (CATEGORY_LABEL[product.category] ?? 'Pièce').toUpperCase() }} />
      <ScreenHeader kicker={`${brand}  /  sur ${bike.label}`} title={product.name} />
      <Row gap={4} style={{ marginTop: -surface.space(2) }}>
        <VerdictBadge verdict={r.verdict} size="lg" />
        {r.weightDeltaG != null ? (
          <View>
            <T variant="label">Poids vs origine</T>
            <T variant="monoBig" color={r.weightDeltaG < 0 ? colors.verdict.compatible : colors.text}>{r.weightDeltaG > 0 ? '+' : ''}{r.weightDeltaG} g</T>
          </View>
        ) : null}
      </Row>

      <Section title="Contrôles" right={<T variant="label">Moteur v{r.engineVersion}</T>} />
      <View style={{ gap: surface.space(3) }}>
        {r.checks.map((c, i) => {
          const Icon = ICON[c.status];
          return (
            <Row key={i} gap={3} style={{ alignItems: 'flex-start' }}>
              <View style={{ width: 24, height: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: tone(c.status), borderRadius: surface.radius }}>
                <Icon size={14} weight="bold" color={colors.onVerdict} />
              </View>
              <T variant="body" style={{ flex: 1 }}>{c.message}</T>
            </Row>
          );
        })}
      </View>

      {r.extraParts.length ? (
        <>
          <Section title="À prévoir" right={extraTotal ? <T variant="mono">≈ {extraTotal} €</T> : undefined} />
          <Card>
            {r.extraParts.map((x, i) => (
              <Row key={i} style={{ justifyContent: 'space-between', alignItems: 'flex-start' }} gap={3}>
                <T variant="body" style={{ flex: 1 }}>{x.part}</T>
                {x.cost_eur != null ? <T variant="mono">≈ {x.cost_eur} €</T> : null}
              </Row>
            ))}
          </Card>
        </>
      ) : null}

      {product.deduit?.length ? (
        <Row wrap gap={2}><Tag tone="warn">Données produit déduites</Tag><T variant="muted">{product.deduit.join(', ')}</T></Row>
      ) : null}

      <Section title="Offres" />
      {offers.length === 0 ? <T variant="muted">Pas encore d'offre : les flux marchands affiliés ne sont pas branchés.</T> : null}
      {offers.map((o, i) => {
        const discount = o.promo_price_eur ? Math.round((1 - o.promo_price_eur / o.price_eur) * 100) : 0;
        return (
          <Card key={i}>
            <Row style={{ justifyContent: 'space-between' }}>
              <T variant="label">{MERCHANTS.find((m) => m.id === o.merchant)?.name ?? o.merchant}</T>
              {discount ? <Tag tone="user">-{discount} %</Tag> : null}
            </Row>
            <Row gap={3} style={{ alignItems: 'flex-end' }}>
              <T variant="stat">{o.promo_price_eur ?? o.price_eur} €</T>
              {o.promo_price_eur ? <T variant="mono" color={colors.textMuted} style={{ textDecorationLine: 'line-through', marginBottom: 3 }}>{o.price_eur} €</T> : null}
            </Row>
            {r.verdict === 'compatible' || r.verdict === 'sous_conditions' ? (
              <T variant="muted">{alertMessage(bike, product, o, r, ref, discount)}</T>
            ) : null}
            {o.url && !o.url.includes('.invalid') ? <Button label="Voir l'offre" icon={ArrowSquareOut} onPress={() => Linking.openURL(o.url!)} /> : null}
          </Card>
        );
      })}
    </Screen>
  );
}
