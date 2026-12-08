import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { symmetry } from '../../../engine/fit';
import { ArrowsLeftRight, Crosshair } from '../../components/icons';
import { Instrument } from '../../components/Instrument';
import { Button, Card, Row, Screen, ScreenHeader, Segmented, T } from '../../components/ui';
import { fmtDeg } from '../../lib/fit';
import { useTilt } from '../../lib/useTilt';
import { useSkin } from '../../theme/ThemeProvider';

type Mode = 'cintre' | 'cocottes';

export default function LevelScreen() {
  const [mode, setMode] = useState<Mode>('cocottes');
  const tilt = useTilt(mode === 'cintre' ? 'roll' : 'pitch');
  const { colors } = useSkin();
  const [left, setLeft] = useState<number | null>(null);
  const [right, setRight] = useState<number | null>(null);
  const sym = left != null && right != null ? symmetry(left, right) : null;

  return (
    <Screen>
      <ScreenHeader kicker="Outil / Capteurs" title="Niveau cintre et cocottes"
        sub={mode === 'cintre' ? 'Pose le téléphone en travers sur le haut du cintre, près de la potence.' : 'Pose le téléphone à plat sur le dessus de chaque cocotte, haut vers l’avant. L’app compare les deux côtés.'} />
      <Segmented options={[{ value: 'cocottes', label: 'Cocottes' }, { value: 'cintre', label: 'Cintre' }]} value={mode} onChange={(m) => { setMode(m); setLeft(null); setRight(null); }} />

      {tilt.available === false ? (
        <T variant="body">L’accéléromètre n’est pas disponible sur cet appareil : utilise l’app sur ton téléphone.</T>
      ) : (
        <>
          <Instrument value={tilt.value} target={mode === 'cintre' ? [-0.5, 0.5] : undefined} span={mode === 'cintre' ? 5 : 30} label={mode === 'cintre' ? 'Cintre · horizontalité' : 'Cocotte · angle'} />
          <Button kind="secondary" icon={Crosshair} label="Faire le zéro sur une surface plane" onPress={tilt.calibrate} />
          {mode === 'cocottes' ? (
            <>
              <Row gap={3}>
                <View style={{ flex: 1 }}><Button label={left == null ? 'Mesurer gauche' : `Gauche ${fmtDeg(left)}`} kind={left == null ? 'primary' : 'secondary'} disabled={!Number.isFinite(tilt.value)} onPress={() => setLeft(tilt.value)} /></View>
                <View style={{ flex: 1 }}><Button label={right == null ? 'Mesurer droite' : `Droite ${fmtDeg(right)}`} kind={right == null ? 'primary' : 'secondary'} disabled={!Number.isFinite(tilt.value)} onPress={() => setRight(tilt.value)} /></View>
              </Row>
              {sym ? (
                <Card>
                  <Row gap={3}>
                    <ArrowsLeftRight size={24} color={sym.status === 'ok' ? colors.verdict.compatible : colors.verdict.sous_conditions} />
                    <View style={{ flex: 1, gap: 2 }}>
                      <T variant="label">Écart gauche / droite</T>
                      <T variant="stat">{fmtDeg(sym.diff)}</T>
                    </View>
                  </Row>
                  <T variant="muted">{sym.status === 'ok' ? 'Cocottes symétriques (écart ≤ 0,5°).' : `La cocotte ${sym.higher} est plus relevée : aligne-la sur l’autre.`}</T>
                  {sym.status !== 'ok' ? <Button kind="ghost" label="Fiche : régler les cocottes" onPress={() => router.push('/reglage/cocottes')} /> : null}
                </Card>
              ) : null}
            </>
          ) : null}
        </>
      )}
    </Screen>
  );
}
