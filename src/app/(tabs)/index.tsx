import { router } from 'expo-router';
import { View } from 'react-native';
import { Button, Card, Row, Screen, Section, T, Tag } from '../../components/ui';
import { VerdictSummary } from '../../components/VerdictSummary';
import { bikeTagline } from '../../../engine/compat';
import { modelByKey, ref } from '../../lib/catalog';
import { useEvaluations } from '../../lib/useEvaluations';
import { useAppState, type GarageBike } from '../../state/AppState';
import { useSkin } from '../../theme/ThemeProvider';

function BikeCard({ bike }: { bike: GarageBike }) {
  const { colors, surface } = useSkin();
  const { engineBike } = useAppState();
  const model = modelByKey(bike.model_key);
  const eb = engineBike(bike.id);
  const evals = useEvaluations(bike.id);
  if (!model || !eb) return null;
  return (
    <Card onPress={() => router.push(`/velo/${bike.id}`)}>
      <Row style={{ justifyContent: 'space-between' }}>
        <T variant="label">{model.brand} · {model.model_year} · {model.category}</T>
        {bike.is_primary ? <Tag tone="user">Principal</Tag> : null}
      </Row>
      <T variant="title">{bike.nickname || model.name}</T>
      {bike.nickname ? <T variant="muted">{model.brand} {model.name}</T> : null}
      {/* Aplat de couleur à la place de la photo détourée (assets du skin, plus tard). */}
      <View style={{ height: 110, backgroundColor: colors.surfaceAlt, borderRadius: surface.radius, justifyContent: 'flex-end', padding: surface.space(3) }}>
        <T variant="mono" color={colors.textMuted}>{bikeTagline(eb, ref)}</T>
      </View>
      <Row gap={6} style={{ marginTop: surface.space(1) }}>
        <View><T variant="label">Taille</T><T variant="monoBig">{bike.frame_size ?? '—'}</T></View>
        <View><T variant="label">Km</T><T variant="monoBig">{bike.km_total.toLocaleString('fr-FR')}</T></View>
        <View><T variant="label">Pièces testées</T><T variant="monoBig">{evals.length}</T></View>
      </Row>
      <VerdictSummary evals={evals} />
    </Card>
  );
}

export default function GarageScreen() {
  const { bikes, profile } = useAppState();
  return (
    <Screen>
      <View style={{ gap: 4 }}>
        <T variant="label">Pilier A · Garage</T>
        <T variant="display">{profile.display_name ? `Le garage de ${profile.display_name}` : 'Mon garage'}</T>
      </View>
      <Section index="01" title={`${bikes.length} vélo${bikes.length > 1 ? 's' : ''}`} />
      {bikes.map((b) => <BikeCard key={b.id} bike={b} />)}
      {bikes.length === 0 ? <T variant="muted">Aucun vélo pour l'instant. Ajoute le tien pour voir les upgrades compatibles.</T> : null}
      <Button label="+ Ajouter un vélo" onPress={() => router.push('/velo/ajouter')} />
    </Screen>
  );
}
