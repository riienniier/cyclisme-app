import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Image, View } from 'react-native';
import { analyze, POINTS_3H, POINTS_6H, saddleTiltRange, tiltStatus, type AngleKey } from '../../../engine/fit';
import { Camera, CaretRight, Crosshair, Gauge, Images, Trash, Warning } from '../../components/icons';
import { PosePhoto } from '../../components/PosePhoto';
import { RangeGauge } from '../../components/RangeGauge';
import { Button, Card, Chip, Row, Screen, ScreenHeader, Section, T, Tag } from '../../components/ui';
import { modelByKey } from '../../lib/catalog';
import { ACTION_LABEL, ANGLE_LABEL, CRANK_LENGTHS, dropPhoto, ficheByCode, fmtDeg, fmtMm, keepPhoto, pickPhoto } from '../../lib/fit';
import { useAppState, type FitPhoto, type FitSession } from '../../state/AppState';
import { useSkin } from '../../theme/ThemeProvider';

const GAUGE_SPAN: Record<AngleKey, [number, number]> = { genou: [125, 175], dos: [15, 80], epaule: [60, 115], coude: [120, 180] };

function PhotoBlock({ s, slot }: { s: FitSession; slot: 'p6h' | 'p3h' }) {
  const { saveFitSession } = useAppState();
  const { colors } = useSkin();
  const [error, setError] = useState<string | null>(null);
  const photo = s[slot];
  const keys = slot === 'p6h' ? POINTS_6H : POINTS_3H;
  const placed = photo ? keys.filter((k) => photo.points[k]).length : 0;

  const choose = async (source: 'camera' | 'library') => {
    setError(null);
    try {
      const p = await pickPhoto(source);
      if (!p) return;
      dropPhoto(photo?.uri);
      const uri = keepPhoto(p.uri, `${s.id}-${slot}-${Date.now()}`);
      const next: FitPhoto = { uri, width: p.width, height: p.height, points: {} };
      saveFitSession({ ...s, [slot]: next });
      router.push({ pathname: '/posture/placer', params: { id: s.id, photo: slot } });
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <View style={{ gap: 12 }}>
      {photo ? (
        <>
          <PosePhoto photo={photo} plumb={slot === 'p3h'} maxHeight={420} />
          {!photo.uri ? <T variant="muted">Photo restée sur l’autre appareil : seuls les points sont affichés.</T> : null}
          <Row style={{ justifyContent: 'space-between' }}>
            <T variant="mono" color={placed === keys.length ? colors.verdict.compatible : colors.textMuted}>{placed}/{keys.length} points placés</T>
            <Button kind="ghost" label="Changer la photo" onPress={() => choose('library')} />
          </Row>
          <Button kind={placed === keys.length ? 'secondary' : 'primary'} icon={Crosshair} label={placed === keys.length ? 'Ajuster les points' : 'Placer les points'}
            onPress={() => router.push({ pathname: '/posture/placer', params: { id: s.id, photo: slot } })} />
        </>
      ) : (
        <>
          <T variant="muted">
            {slot === 'p6h'
              ? 'Vélo sur home-trainer, de niveau. Photo prise de côté, à hauteur de hanche, à 3 m environ. Manivelle côté appareil photo à 6 h, pied à plat, mains sur les cocottes.'
              : 'Même cadrage, manivelle côté appareil photo à 3 h (horizontale, vers l’avant).'}
          </T>
          <Row gap={3}>
            <View style={{ flex: 1 }}><Button icon={Camera} label="Prendre" onPress={() => choose('camera')} /></View>
            <View style={{ flex: 1 }}><Button kind="secondary" icon={Images} label="Choisir" onPress={() => choose('library')} /></View>
          </Row>
        </>
      )}
      {error ? <T variant="muted" color={colors.verdict.incompatible}>{error}</T> : null}
    </View>
  );
}

export default function FitSessionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { fitSessions, bikes, profile, saveFitSession, removeFitSession } = useAppState();
  const { colors, surface } = useSkin();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const s = fitSessions.find((f) => f.id === id);
  if (!s) {
    return <Screen><T variant="body">Étude introuvable.</T><Button kind="ghost" label="Retour" onPress={() => router.back()} /></Screen>;
  }
  const bike = bikes.find((b) => b.id === s.bike_id);
  const model = bike && modelByKey(bike.model_key);
  const a = analyze({ photos: { p6h: s.p6h ?? undefined, p3h: s.p3h ?? undefined }, crankMm: s.crank_mm, rider: profile });
  const tiltRange = saddleTiltRange(profile.main_practice);
  const update = (patch: Partial<FitSession>) => saveFitSession({ ...s, ...patch });

  const addAfter = async () => {
    const p = await pickPhoto('library').catch(() => null);
    if (!p) return;
    dropPhoto(s.after_uri);
    update({ after_uri: keepPhoto(p.uri, `${s.id}-apres-${Date.now()}`) });
  };

  return (
    <Screen>
      <ScreenHeader
        kicker={`${new Date(s.created_at).toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' })}  /  ${s.status === 'termine' ? 'Terminée' : 'En cours'}`}
        title={bike?.nickname || model?.name || 'Étude posturale'}
        sub={model ? `${model.brand} ${model.name} ${model.model_year}` : undefined}
      />

      <Section title="Vélo et manivelle" />
      {bikes.length > 1 ? (
        <Row wrap gap={2}>
          {bikes.map((b) => <Chip key={b.id} label={b.nickname || modelByKey(b.model_key)?.name || 'Vélo'} active={b.id === s.bike_id} onPress={() => update({ bike_id: b.id })} />)}
        </Row>
      ) : null}
      <View style={{ gap: 8 }}>
        <T variant="label">Longueur de manivelle (gravée à l’intérieur) : sert d’étalon pour les mm</T>
        <Row wrap gap={2}>
          {CRANK_LENGTHS.map((c) => <Chip key={c} label={`${String(c).replace('.', ',')} mm`} active={s.crank_mm === c} onPress={() => update({ crank_mm: c })} />)}
        </Row>
      </View>

      <Section title="Photo 1 · Manivelle à 6 h" />
      <PhotoBlock s={s} slot="p6h" />

      <Section title="Photo 2 · Manivelle à 3 h" right={<Tag>Facultatif</Tag>} />
      <PhotoBlock s={s} slot="p3h" />

      {a.angles.genou ? (
        <>
          <Section title="Angles mesurés" />
          <View style={{ gap: surface.space(5) }}>
            {(Object.keys(ANGLE_LABEL) as AngleKey[]).map((k) => {
              const r = a.angles[k]!;
              return (
                <View key={k} style={{ gap: 6 }}>
                  <Row style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
                    <T variant="label" color={colors.text}>{ANGLE_LABEL[k]}</T>
                    <T variant="monoBig" color={r.status === 'ok' ? colors.text : colors.verdict.sous_conditions}>{fmtDeg(r.value)}</T>
                  </Row>
                  <RangeGauge value={r.value} range={r.range} min={GAUGE_SPAN[k][0]} max={GAUGE_SPAN[k][1]} />
                </View>
              );
            })}
            {a.kops ? (
              <View style={{ gap: 6 }}>
                <Row style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
                  <T variant="label" color={colors.text}>Genou / axe de pédale à 3 h</T>
                  <T variant="monoBig" color={a.kops.status === 'ok' ? colors.text : colors.verdict.sous_conditions}>{fmtMm(a.kops.offsetMm)}</T>
                </Row>
                <RangeGauge value={a.kops.offsetMm} range={a.kops.range} min={-50} max={50} format={(v) => `${v} mm`} />
              </View>
            ) : null}
          </View>

          <Section title="Réglages conseillés" />
          <View style={{ gap: surface.space(3) }}>
            {a.recommendations.map((r) => {
              const fiche = ficheByCode(r.code);
              const todo = r.action !== 'ok';
              return (
                <Card key={r.code} onPress={fiche ? () => router.push(`/reglage/${r.code}`) : undefined}>
                  <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <View style={{ flex: 1, gap: 4 }}>
                      <T variant="label">{r.label}</T>
                      <T variant="stat" color={todo && r.action !== 'a_verifier' ? colors.text : colors.textMuted}>
                        {r.deltaMm ? fmtMm(r.deltaMm) : ACTION_LABEL[r.action]}
                      </T>
                    </View>
                    {r.deltaMm ? <Tag tone="warn">{ACTION_LABEL[r.action]}</Tag> : r.action === 'ok' ? <Tag>OK</Tag> : <Tag>À vérifier</Tag>}
                  </Row>
                  <T variant="muted">{r.why}</T>
                  {r.note ? <T variant="muted">{r.note}</T> : null}
                  {r.compensation ? <T variant="mono">Inclut {fmtMm(r.compensation)} pour compenser le recul.</T> : null}
                  {fiche ? (
                    <Row style={{ justifyContent: 'space-between' }}>
                      <T variant="mono">Fiche : {fiche.outils.length} outils, {fiche.couples[0].nm_min}-{fiche.couples[0].nm_max} Nm</T>
                      <CaretRight size={16} color={colors.text} />
                    </Row>
                  ) : null}
                </Card>
              );
            })}
          </View>
        </>
      ) : null}

      {a.warnings.length && s.p6h ? (
        <View style={{ gap: 8 }}>
          {a.warnings.map((w) => (
            <Row key={w} gap={2} style={{ alignItems: 'flex-start' }}>
              <Warning size={16} color={colors.verdict.sous_conditions} />
              <T variant="muted" style={{ flex: 1 }}>{w}</T>
            </Row>
          ))}
        </View>
      ) : null}

      <Section title="Inclinaison de selle" />
      <Card onPress={() => router.push({ pathname: '/outils/inclinometre', params: { session: s.id } })}>
        <Row style={{ justifyContent: 'space-between' }}>
          <View style={{ gap: 4 }}>
            <T variant="label">Mesurée · cible {fmtDeg(tiltRange[0])} à {fmtDeg(tiltRange[1])}</T>
            <T variant="stat" color={s.saddle_tilt_deg == null ? colors.textMuted : tiltStatus(s.saddle_tilt_deg, tiltRange) === 'ok' ? colors.text : colors.verdict.sous_conditions}>
              {s.saddle_tilt_deg == null ? '—' : fmtDeg(s.saddle_tilt_deg)}
            </T>
          </View>
          <Gauge size={28} color={colors.text} weight="light" />
        </Row>
        <T variant="mono">{s.saddle_tilt_deg == null ? 'Mesurer avec l’inclinomètre' : 'Mesurer de nouveau'}</T>
      </Card>

      <Section title="Avant / après" />
      {s.p6h?.uri || s.after_uri ? (
        <Row gap={2} style={{ alignItems: 'flex-start' }}>
          {[{ label: 'Avant', uri: s.p6h?.uri }, { label: 'Après', uri: s.after_uri }].map((x) => (
            <View key={x.label} style={{ flex: 1, gap: 6 }}>
              <T variant="label">{x.label}</T>
              <View style={{ aspectRatio: s.p6h ? s.p6h.width / s.p6h.height : 4 / 3, backgroundColor: colors.surfaceAlt, borderRadius: surface.radius, overflow: 'hidden', justifyContent: 'center', alignItems: 'center' }}>
                {x.uri ? <Image source={{ uri: x.uri }} style={{ width: '100%', height: '100%' }} resizeMode="cover" accessibilityIgnoresInvertColors /> : <T variant="label">À prendre</T>}
              </View>
            </View>
          ))}
        </Row>
      ) : null}
      <Button kind="secondary" icon={Images} label={s.after_uri ? 'Changer la photo après' : 'Ajouter la photo après réglage'} onPress={addAfter} />

      <Section title="Étude" />
      {s.status === 'brouillon'
        ? <Button label="Marquer comme terminée" onPress={() => update({ status: 'termine' })} disabled={!a.angles.genou} />
        : <Button kind="secondary" label="Rouvrir l’étude" onPress={() => update({ status: 'brouillon' })} />}
      <Button kind="danger" icon={Trash} label={confirmDelete ? 'Confirmer : supprimer l’étude et ses photos' : 'Supprimer l’étude'} onPress={() => {
        if (!confirmDelete) { setConfirmDelete(true); return; }
        dropPhoto(s.p6h?.uri); dropPhoto(s.p3h?.uri); dropPhoto(s.after_uri);
        removeFitSession(s.id);
        router.back();
      }} />
      <T variant="muted">Repères d’étude statique (méthode Holmes, KOPS) : un point de départ fiable, pas un remplacement d’une étude en atelier si tu as des douleurs.</T>
    </Screen>
  );
}
