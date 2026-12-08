import { router } from 'expo-router';
import { randomUUID } from 'expo-crypto';
import { View } from 'react-native';
import { analyze, saddleHeightFromInseam } from '../../../engine/fit';
import { ArrowsLeftRight, CaretRight, Gauge, PersonSimpleBike, Plus, Wrench } from '../../components/icons';
import { Button, Card, EmptyState, Row, Screen, ScreenHeader, Section, T, type IconCmp } from '../../components/ui';
import { modelByKey } from '../../lib/catalog';
import { FICHES } from '../../lib/fit';
import { useAppState, type FitSession } from '../../state/AppState';
import { useSkin } from '../../theme/ThemeProvider';

function Tool({ icon: Icon, title, text, onPress }: { icon: IconCmp; title: string; text: string; onPress: () => void }) {
  const { colors } = useSkin();
  return (
    <Card onPress={onPress} style={{ flex: 1, minWidth: 150 }}>
      <Icon size={26} color={colors.text} weight="light" />
      <T variant="heading">{title}</T>
      <T variant="muted">{text}</T>
    </Card>
  );
}

function SessionRow({ s, last }: { s: FitSession; last: boolean }) {
  const { colors, surface } = useSkin();
  const { bikes, profile } = useAppState();
  const bike = bikes.find((b) => b.id === s.bike_id);
  const model = bike && modelByKey(bike.model_key);
  const a = analyze({ photos: { p6h: s.p6h ?? undefined, p3h: s.p3h ?? undefined }, crankMm: s.crank_mm, rider: profile });
  const todo = a.recommendations.filter((r) => r.action !== 'ok' && r.action !== 'a_verifier').length;
  const status = !s.p6h ? 'Photo à prendre' : !a.angles.genou ? 'Points à placer' : todo ? `${todo} réglage${todo > 1 ? 's' : ''} conseillé${todo > 1 ? 's' : ''}` : 'Position dans les plages';
  return (
    <Card tone="outline" onPress={() => router.push(`/posture/${s.id}`)} style={{ borderWidth: 0, borderBottomWidth: last ? 0 : surface.hairline, borderRadius: 0, paddingHorizontal: 0 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <View style={{ flex: 1, gap: 2 }}>
          <T variant="label">{new Date(s.created_at).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })}  /  {bike?.nickname || model?.name || 'Vélo'}</T>
          <T variant="heading">{status}</T>
        </View>
        <CaretRight size={16} color={colors.text} />
      </Row>
    </Card>
  );
}

export default function PostureScreen() {
  const { profile, primaryBike, fitSessions, saveFitSession, bikes } = useAppState();
  const { colors, surface } = useSkin();
  const start = saddleHeightFromInseam(profile.inseam_cm, 170);

  const newStudy = () => {
    const bike = primaryBike ?? bikes[0];
    if (!bike) return;
    const id = randomUUID();
    saveFitSession({ id, bike_id: bike.id, created_at: new Date().toISOString(), status: 'brouillon', crank_mm: 170, p6h: null, p3h: null, after_uri: null, saddle_tilt_deg: null });
    router.push(`/posture/${id}`);
  };

  return (
    <Screen topInset>
      <ScreenHeader kicker="Pilier B / Posture" title="Étude posturale" sub="Une photo de profil, quelques points à placer : l’app calcule tes angles et les réglages en millimètres." />

      {/* Point de départ sans photo : formules LeMond et Hamley à partir de l'entrejambe. */}
      <View style={{ backgroundColor: colors.text, borderRadius: surface.radius, padding: surface.space(5), gap: surface.space(2) }}>
        <T variant="label" color={colors.background} style={{ opacity: 0.7 }}>Hauteur de selle de départ</T>
        {start ? (
          <>
            <T variant="stat" color={colors.background}>{start.min_mm}-{start.max_mm} mm</T>
            <T variant="mono" color={colors.background} style={{ opacity: 0.7 }}>Axe du pédalier → dessus de selle · entrejambe {profile.inseam_cm} cm · LeMond {start.lemond_mm} / Hamley {start.hamley_mm}</T>
          </>
        ) : (
          <>
            <T variant="heading" color={colors.background}>Renseigne ton entrejambe dans le profil pour l’obtenir.</T>
            <View style={{ alignSelf: 'flex-start' }}>
              <Button kind="ghost" label="Ouvrir le profil" onPress={() => router.push('/profil')} />
            </View>
          </>
        )}
      </View>

      <Section title="Études" right={fitSessions.length ? <T variant="label">{fitSessions.length}</T> : undefined} />
      {fitSessions.length ? (
        <View>
          {fitSessions.map((s, i) => <SessionRow key={s.id} s={s} last={i === fitSessions.length - 1} />)}
        </View>
      ) : (
        <EmptyState icon={PersonSimpleBike} title="Aucune étude pour l’instant" text="Installe le vélo sur un home-trainer, demande à quelqu’un de te photographier de profil, manivelle à 6 h puis à 3 h." />
      )}
      <Button label="Nouvelle étude" icon={Plus} onPress={newStudy} disabled={!bikes.length} />

      <Section title="Outils embarqués" />
      <Row wrap gap={3} style={{ alignItems: 'stretch' }}>
        <Tool icon={Gauge} title="Inclinomètre de selle" text="Téléphone posé sur la selle, angle au dixième de degré." onPress={() => router.push('/outils/inclinometre')} />
        <Tool icon={ArrowsLeftRight} title="Niveau cintre et cocottes" text="Compare la gauche et la droite." onPress={() => router.push('/outils/niveau')} />
      </Row>

      <Section title="Fiches de réglage" />
      <View>
        {FICHES.map((f, i) => (
          <Card key={f.code} tone="outline" onPress={() => router.push(`/reglage/${f.code}`)} style={{ borderWidth: 0, borderBottomWidth: i === FICHES.length - 1 ? 0 : surface.hairline, borderRadius: 0, paddingHorizontal: 0 }}>
            <Row gap={3}>
              <Wrench size={20} color={colors.text} />
              <View style={{ flex: 1, gap: 2 }}>
                <T variant="heading">{f.titre}</T>
                <T variant="mono" color={colors.textMuted}>{f.outils.length} outils · {f.couples.map((c) => `${c.nm_min}-${c.nm_max} Nm`).join(' / ')} · {f.duree_min} min</T>
              </View>
              <CaretRight size={16} color={colors.text} />
            </Row>
          </Card>
        ))}
      </View>
    </Screen>
  );
}
