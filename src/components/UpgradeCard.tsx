import { router } from 'expo-router';
import { View } from 'react-native';
import type { Evaluated } from '../lib/useEvaluations';
import { CATEGORY_LABEL } from '../lib/catalog';
import { useSkin } from '../theme/ThemeProvider';
import { Card, Row, T, Tag, VerdictBadge } from './ui';

export function bestPrice(e: Evaluated) {
  const offers = e.product.offers ?? [];
  if (!offers.length) return null;
  const o = [...offers].sort((a, b) => (a.promo_price_eur ?? a.price_eur) - (b.promo_price_eur ?? b.price_eur))[0];
  return { price: o.promo_price_eur ?? o.price_eur, was: o.promo_price_eur ? o.price_eur : null };
}

// Carte d'upgrade mise en page « magazine » : catégorie, nom, verdict, ce qu'il faut prévoir.
export function UpgradeCard({ e, bikeId }: { e: Evaluated; bikeId: string }) {
  const { colors, surface } = useSkin();
  const { product: p, result: r } = e;
  const conditions = r.checks.filter((c) => c.status !== 'ok');
  const price = bestPrice(e);
  return (
    <Card onPress={() => router.push({ pathname: '/piece/[id]', params: { id: p.id, bike: bikeId } })}>
      <Row style={{ justifyContent: 'space-between' }}>
        <T variant="label">{CATEGORY_LABEL[p.category] ?? p.category}{p.brand && p.brand !== 'Exemple' ? ` · ${p.brand}` : ''}</T>
        {e.product.source === 'exemple' ? <Tag>Exemple fictif</Tag> : null}
      </Row>
      <T variant="heading">{p.name}</T>
      <VerdictBadge verdict={r.verdict} size="sm" />
      {conditions.slice(0, 2).map((c, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: 6 }}>
          <View style={{ width: 2, backgroundColor: colors.verdict[c.status === 'ko' ? 'incompatible' : c.status === 'condition' ? 'sous_conditions' : 'inconnu'] }} />
          <T variant="muted" style={{ flex: 1 }} numberOfLines={3}>{c.message}</T>
        </View>
      ))}
      {conditions.length > 2 ? <T variant="label">+ {conditions.length - 2} autre(s) point(s)</T> : null}
      <Row gap={4} style={{ marginTop: surface.space(1) }}>
        {r.weightDeltaG != null ? (
          <T variant="mono" color={r.weightDeltaG < 0 ? colors.verdict.compatible : colors.textMuted}>
            {r.weightDeltaG > 0 ? '+' : ''}{r.weightDeltaG} g
          </T>
        ) : null}
        {price ? (
          <Row gap={2}>
            <T variant="mono" style={{ fontWeight: '700' }}>{price.price} €</T>
            {price.was ? <T variant="mono" color={colors.textMuted} style={{ textDecorationLine: 'line-through' }}>{price.was} €</T> : null}
          </Row>
        ) : <T variant="label">Prix : flux marchands à brancher</T>}
      </Row>
    </Card>
  );
}
