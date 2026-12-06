import { router } from 'expo-router';
import { Image, Pressable, View } from 'react-native';
import { Bicycle, CaretRight, Plus } from '../../components/icons';
import { Button, EmptyState, Row, Screen, ScreenHeader, T } from '../../components/ui';
import { Texture } from '../../components/Texture';
import { VerdictSummary } from '../../components/VerdictSummary';
import { bikeTagline } from '../../../engine/compat';
import { modelByKey, ref } from '../../lib/catalog';
import { useEvaluations } from '../../lib/useEvaluations';
import { useAppState, type GarageBike } from '../../state/AppState';
import { useSkin } from '../../theme/ThemeProvider';

function Stat({ label, value, first, grow = 1 }: { label: string; value: string; first?: boolean; grow?: number }) {
  const { colors, surface } = useSkin();
  return (
    <View style={{ flex: grow, gap: 2, paddingHorizontal: surface.space(4), paddingVertical: surface.space(3), borderLeftWidth: first ? 0 : surface.hairline, borderLeftColor: colors.hairline }}>
      <T variant="label">{label}</T>
      <T variant="stat">{value}</T>
    </View>
  );
}

// Fiche vélo du garage : étiquette tissée inversée (couleur du texte en fond), puis chiffres et verdicts.
function BikeCard({ bike }: { bike: GarageBike }) {
  const { colors, surface, assets } = useSkin();
  const { engineBike } = useAppState();
  const model = modelByKey(bike.model_key);
  const eb = engineBike(bike.id);
  const evals = useEvaluations(bike.id);
  if (!model || !eb) return null;
  // Étiquette : couleur du texte en fond (défaut) ou accent du skin.
  const plateBg = surface.plate === 'accent' ? colors.accent : colors.text;
  const plateFg = surface.plate === 'accent' ? colors.onAccent : colors.background;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Ouvrir la fiche de ${bike.nickname || model.name}`}
      onPress={() => router.push(`/velo/${bike.id}`)}
      style={({ pressed }) => [{ backgroundColor: colors.surface, borderWidth: surface.hairline, borderColor: colors.hairline, borderRadius: surface.radius, overflow: 'hidden' }, pressed ? { transform: [{ scale: 0.99 }] } : null]}
    >
      <View style={{ backgroundColor: plateBg, padding: surface.space(5), gap: surface.space(4), minHeight: 188, overflow: 'hidden' }}>
        <Texture kind={surface.texture} color={plateFg} />
        <Row style={{ justifyContent: 'space-between' }}>
          <T variant="label" color={plateFg} style={{ opacity: 0.7 }}>{model.brand}  /  {model.model_year}  /  {model.category}</T>
          {bike.is_primary ? (
            <View style={{ backgroundColor: plateFg, paddingHorizontal: 6, paddingVertical: 2, borderRadius: surface.radius }}>
              <T variant="label" color={plateBg}>Principal</T>
            </View>
          ) : null}
        </Row>
        {/* Brassard (skins qui l'activent) : bande d'accent d'un bord à l'autre de l'étiquette. */}
        {surface.band ? <View style={{ height: 10, marginHorizontal: -surface.space(5), backgroundColor: colors.accent }} /> : null}
        {/* Emplacement de la photo détourée ou de l'illustration du skin (assets), absente en V1. */}
        {assets.heroIllustration ? <Image source={assets.heroIllustration} style={{ height: 120, width: '100%' }} resizeMode="contain" accessibilityIgnoresInvertColors /> : null}
        <View style={{ flex: 1, justifyContent: 'flex-end', gap: 4 }}>
          <T variant="display" color={plateFg}>{bike.nickname || model.name}</T>
          {bike.nickname ? <T variant="body" color={plateFg} style={{ opacity: 0.75 }}>{model.brand} {model.name}</T> : null}
        </View>
        <T variant="mono" color={plateFg} style={{ opacity: 0.6 }}>{bikeTagline(eb, ref)}</T>
      </View>
      <View style={{ flexDirection: 'row', borderBottomWidth: surface.hairline, borderBottomColor: colors.hairline }}>
        <Stat first grow={0.8} label="Taille" value={bike.frame_size ?? '-'} />
        <Stat label="Km" value={bike.km_total.toLocaleString('fr-FR')} />
        <Stat grow={1.5} label="Pièces testées" value={String(evals.length)} />
      </View>
      <View style={{ padding: surface.space(4), gap: surface.space(4) }}>
        <VerdictSummary evals={evals} />
        <Row style={{ justifyContent: 'space-between' }}>
          <T variant="mono">Ouvrir la fiche</T>
          <CaretRight size={16} color={colors.text} />
        </Row>
      </View>
    </Pressable>
  );
}

export default function GarageScreen() {
  const { bikes, profile } = useAppState();
  return (
    <Screen topInset>
      <ScreenHeader
        kicker={`${bikes.length} vélo${bikes.length > 1 ? 's' : ''}`}
        title={profile.display_name ? `Le garage de ${profile.display_name}` : 'Mon garage'}
      />
      {bikes.map((b) => <BikeCard key={b.id} bike={b} />)}
      {bikes.length === 0 ? (
        <EmptyState
          icon={Bicycle}
          title="Ton garage est vide"
          text="Ajoute ton vélo : on vérifie ses interfaces et on te montre les pièces qui s'y montent."
          action={<Button label="Ajouter un vélo" icon={Plus} onPress={() => router.push('/velo/ajouter')} />}
        />
      ) : (
        <Button kind="secondary" icon={Plus} label="Ajouter un vélo" onPress={() => router.push('/velo/ajouter')} />
      )}
    </Screen>
  );
}
