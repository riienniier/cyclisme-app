import { router, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import { saddleTiltRange } from '../../../engine/fit';
import { NumberField } from '../../components/Field';
import { ArrowCounterClockwise, ArrowsDownUp, Check, Crosshair } from '../../components/icons';
import { Instrument } from '../../components/Instrument';
import { Button, Row, Screen, ScreenHeader, Section, T } from '../../components/ui';
import { fmtDeg } from '../../lib/fit';
import { useTilt } from '../../lib/useTilt';
import { useAppState } from '../../state/AppState';
import { useSkin } from '../../theme/ThemeProvider';

export default function InclinometerScreen() {
  const { session } = useLocalSearchParams<{ session?: string }>();
  const { profile, fitSessions, saveFitSession } = useAppState();
  const { colors } = useSkin();
  const tilt = useTilt('pitch');
  const target = saddleTiltRange(profile.main_practice);
  const s = session ? fitSessions.find((f) => f.id === session) : undefined;
  const [manual, setManual] = useState<number | null>(null);

  // Retour haptique net à l'entrée dans la cible (DA : instrument de précision).
  const inside = Number.isFinite(tilt.value) && tilt.value >= target[0] && tilt.value <= target[1];
  const was = useRef(false);
  useEffect(() => {
    if (inside && !was.current && Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    was.current = inside;
  }, [inside]);

  const save = (v: number) => {
    if (!s) return;
    saveFitSession({ ...s, saddle_tilt_deg: Math.round(v * 10) / 10 });
    router.back();
  };

  return (
    <Screen>
      <ScreenHeader kicker="Outil / Capteurs" title="Inclinomètre de selle" sub="Pose le téléphone à plat sur la selle, dans l’axe du vélo, le haut vers le bec. Négatif = bec vers le bas." />

      {tilt.available === false ? (
        <View style={{ gap: 12 }}>
          <T variant="body">L’accéléromètre n’est pas disponible sur cet appareil. Utilise l’app sur ton téléphone, ou saisis une mesure faite avec un autre inclinomètre.</T>
          {s ? (
            <>
              <View style={{ maxWidth: 220 }}><NumberField label="Angle mesuré" unit="°" value={manual} onChange={setManual} /></View>
              <Button label="Enregistrer dans l’étude" disabled={manual == null} onPress={() => manual != null && save(manual)} />
            </>
          ) : null}
        </View>
      ) : (
        <>
          <Instrument value={tilt.value} target={target} label={`Selle · ${profile.main_practice ?? 'gravel par défaut'}`} />
          <Row gap={3}>
            <View style={{ flex: 1 }}><Button kind="secondary" icon={Crosshair} label="Faire le zéro" onPress={tilt.calibrate} /></View>
            <View style={{ flex: 1 }}><Button kind="secondary" icon={ArrowsDownUp} label="Inverser" onPress={tilt.toggleInvert} /></View>
          </Row>
          {tilt.zeroed ? <Button kind="ghost" icon={ArrowCounterClockwise} label="Annuler le zéro" onPress={tilt.resetZero} /> : null}
          {s ? <Button icon={Check} label={`Enregistrer ${Number.isFinite(tilt.value) ? fmtDeg(tilt.value) : ''} dans l’étude`} disabled={!Number.isFinite(tilt.value)} onPress={() => save(tilt.value)} /> : null}
        </>
      )}

      <Section title="Mode d’emploi" />
      <View style={{ gap: 8 }}>
        {[
          'Vélo sur sol plat ou home-trainer calé de niveau.',
          'Fais le zéro téléphone posé sur le sol (ou un tube que tu sais horizontal), dans le même sens que sur la selle.',
          'Pose le téléphone sur la partie plate de la selle, du milieu vers le bec.',
          'Si l’angle monte quand tu baisses le bec, appuie sur « Inverser ».',
          `Cible pour ta pratique : ${fmtDeg(target[0])} à ${fmtDeg(target[1])}.`,
        ].map((t, i) => (
          <Row key={i} gap={3} style={{ alignItems: 'flex-start' }}>
            <T variant="mono" color={colors.textMuted}>{String(i + 1).padStart(2, '0')}</T>
            <T variant="body" style={{ flex: 1 }}>{t}</T>
          </Row>
        ))}
      </View>
      <Button kind="ghost" label="Fiche : régler l’inclinaison de selle" onPress={() => router.push('/reglage/inclinaison_selle')} />
    </Screen>
  );
}
