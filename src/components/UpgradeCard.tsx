import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import type { Evaluated } from '../lib/useEvaluations';
import { CATEGORY_LABEL } from '../lib/catalog';
import { useSkin } from '../theme/ThemeProvider';
import { Row, T, Tag, VerdictBadge } from './ui';

export function bestPrice(e: Evaluated) {
  const offers = e.product.offers ?? [];
  if (!offers.length) return null;
  const o = [...offers].sort((a, b) => (a.promo_price_eur ?? a.price_eur) - (b.promo_price_eur ?? b.price_eur))[0];
  return { price: o.promo_price_eur ?? o.price_eur, was: o.promo_price_eur ? o.price_eur : null };
}

const STATUS_TONE = { ko: 'incompatible', condition: 'sous_conditions', inconnu: 'inconnu', ok: 'compatible' } as const;

// Carte d'upgrade façon magazine : liseré de verdict, catégorie, nom et prix sur la même ligne,
// puis ce qu'il faut prévoir.
export function UpgradeCard({ e, bikeId }: { e: Evaluated; bikeId: string }) {
  const { colors, surface } = useSkin();
  const { product: p, result: r } = e;
  const conditions = r.checks.filter((c) => c.status !== 'ok');
  const price = bestPrice(e);
  const brand = p.brand && p.brand !== 'Exemple' ? p.brand : null;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({ pathname: '/piece/[id]', params: { id: p.id, bike: bikeId } })}
      style={({ pressed }) => [{
        flexDirection: 'row', backgroundColor: colors.surface, borderWidth: surface.hairline, borderColor: colors.hairline,
        borderRadius: surface.radius, overflow: 'hidden',
      }, pressed ? { transform: [{ scale: 0.985 }] } : null]}
    >
      <View style={{ width: 4, backgroundColor: colors.verdict[r.verdict] }} />
      <View style={{ flex: 1, padding: surface.space(4), gap: surface.space(2.5) }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <T variant="label" numberOfLines={1} style={{ flex: 1 }}>{CATEGORY_LABEL[p.category] ?? p.category}{brand ? `  /  ${brand}` : ''}</T>
          {p.source === 'exemple' ? <Tag>Exemple fictif</Tag> : null}
        </Row>
        <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }} gap={3}>
          <T variant="heading" style={{ flex: 1 }}>{p.name}</T>
          {price ? (
            <View style={{ alignItems: 'flex-end' }}>
              <T variant="monoBig">{price.price} €</T>
              {price.was ? <T variant="mono" color={colors.textMuted} style={{ textDecorationLine: 'line-through' }}>{price.was} €</T> : null}
            </View>
          ) : null}
        </Row>
        <Row gap={3}>
          <VerdictBadge verdict={r.verdict} size="sm" />
          {r.weightDeltaG != null ? (
            <T variant="mono" color={r.weightDeltaG < 0 ? colors.verdict.compatible : colors.textMuted}>
              {r.weightDeltaG > 0 ? '+' : ''}{r.weightDeltaG} g
            </T>
          ) : null}
        </Row>
        {conditions.length ? (
          <View style={{ gap: surface.space(1.5) }}>
            {conditions.slice(0, 2).map((c, i) => (
              <Row key={i} gap={2} style={{ alignItems: 'flex-start' }}>
                <View style={{ width: 6, height: 6, marginTop: 7, backgroundColor: colors.verdict[STATUS_TONE[c.status]] }} />
                <T variant="muted" style={{ flex: 1 }} numberOfLines={3}>{c.message}</T>
              </Row>
            ))}
            {conditions.length > 2 ? <T variant="label">+ {conditions.length - 2} autre{conditions.length - 2 > 1 ? 's' : ''} point{conditions.length - 2 > 1 ? 's' : ''} à lire</T> : null}
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}
