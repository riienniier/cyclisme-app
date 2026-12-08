import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Check, Gauge, Warning, Wrench } from '../../components/icons';
import { Button, Row, Screen, ScreenHeader, Section, SpecCell, SpecGrid, T } from '../../components/ui';
import { ficheByCode, FICHES_NOTE } from '../../lib/fit';
import { useSkin } from '../../theme/ThemeProvider';

export default function FicheScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const f = ficheByCode(code);
  const { colors, surface } = useSkin();
  const [done, setDone] = useState<Set<number>>(new Set());
  if (!f) return <Screen><T variant="body">Fiche introuvable.</T></Screen>;
  const toggle = (i: number) => setDone((d) => { const n = new Set(d); if (n.has(i)) n.delete(i); else n.add(i); return n; });
  const sensor = f.code === 'inclinaison_selle' ? '/outils/inclinometre' : f.code === 'cocottes' ? '/outils/niveau' : null;

  return (
    <Screen>
      <ScreenHeader kicker={`Fiche de réglage  /  ${f.duree_min} min`} title={f.titre} />

      <Section title="Couples de serrage" />
      <SpecGrid>
        {f.couples.map((c) => (
          <SpecCell key={c.piece} full={f.couples.length === 1} label={c.piece} value={`${c.nm_min}-${c.nm_max} Nm`} tag={c.note ? <T variant="muted" style={{ fontSize: 12 }}>{c.note}</T> : undefined} />
        ))}
      </SpecGrid>
      <T variant="muted">{FICHES_NOTE}</T>

      <Section title="Outils" right={<T variant="label">{f.outils.length}</T>} />
      <View>
        {f.outils.map((o, i) => (
          <Row key={o.nom} gap={3} style={{ paddingVertical: surface.space(3), borderBottomWidth: i === f.outils.length - 1 ? 0 : surface.hairline, borderBottomColor: colors.hairline }}>
            <Wrench size={18} color={colors.text} />
            <View style={{ flex: 1 }}>
              <T variant="body">{o.nom}</T>
              {o.detail ? <T variant="muted">{o.detail}</T> : null}
            </View>
          </Row>
        ))}
      </View>

      <Section title="Étapes" right={<T variant="label">{done.size}/{f.etapes.length}</T>} />
      <View style={{ gap: surface.space(2) }}>
        {f.etapes.map((e, i) => {
          const on = done.has(i);
          return (
            <Pressable key={i} accessibilityRole="checkbox" accessibilityState={{ checked: on }} onPress={() => toggle(i)}
              style={{ flexDirection: 'row', gap: surface.space(3), alignItems: 'flex-start', padding: surface.space(3), backgroundColor: on ? colors.surfaceAlt : colors.surface, borderWidth: surface.hairline, borderColor: colors.hairline, borderRadius: surface.radius }}>
              <View style={{ width: 26, height: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? colors.accent : 'transparent', borderWidth: surface.hairline, borderColor: on ? colors.accent : colors.border, borderRadius: surface.radius }}>
                {on ? <Check size={14} color={colors.onAccent} weight="bold" /> : <T variant="mono">{i + 1}</T>}
              </View>
              <T variant="body" style={{ flex: 1, opacity: on ? 0.6 : 1 }}>{e}</T>
            </Pressable>
          );
        })}
      </View>

      <Section title="Sécurité" />
      <View style={{ gap: 8 }}>
        {f.securite.map((t) => (
          <Row key={t} gap={2} style={{ alignItems: 'flex-start' }}>
            <Warning size={16} color={colors.verdict.sous_conditions} />
            <T variant="body" style={{ flex: 1 }}>{t}</T>
          </Row>
        ))}
      </View>

      <Section title="Contrôle" />
      <T variant="body">{f.verification}</T>
      {sensor ? <Button icon={Gauge} label="Ouvrir l’outil de mesure" onPress={() => router.push(sensor)} /> : null}
    </Screen>
  );
}
