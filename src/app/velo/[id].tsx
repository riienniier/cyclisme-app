import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, View } from 'react-native';
import { NumberField, TextField } from '../../components/Field';
import { ArrowSquareOut, PencilSimple } from '../../components/icons';
import { Button, Card, Chip, ListRow, Row, Screen, ScreenHeader, Section, SpecCell, SpecGrid, T, Tag } from '../../components/ui';
import { VerdictSummary } from '../../components/VerdictSummary';
import { bikeGet } from '../../../engine/compat';
import { formatValue, keyLabel, modelByKey, PROVENANCE_LABEL, SLOT_LABEL, SPEC_ORDER } from '../../lib/catalog';
import { useEvaluations } from '../../lib/useEvaluations';
import { useAppState } from '../../state/AppState';
import { useSkin } from '../../theme/ThemeProvider';

function ProvTag({ p }: { p: string }) {
  const tone = p === 'deduit' || p === 'inconnu' ? 'warn' : p === 'saisie' ? 'user' : 'muted';
  return <Tag tone={tone}>{PROVENANCE_LABEL[p] ?? p}</Tag>;
}

export default function BikeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { bikes, engineBike, updateBike, removeBike, setOverride } = useAppState();
  const { colors, surface } = useSkin();
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState<number | null>(null);
  const bike = bikes.find((b) => b.id === id);
  const model = bike && modelByKey(bike.model_key);
  const eb = bike && engineBike(bike.id);
  const evals = useEvaluations(bike?.id);
  if (!bike || !model || !eb) {
    return (
      <Screen>
        <T variant="heading">Vélo introuvable</T>
        <T variant="muted">Il a peut-être été retiré du garage.</T>
        <Button kind="secondary" label="Retour au garage" onPress={() => router.replace('/')} />
      </Screen>
    );
  }

  const keys = SPEC_ORDER.filter((k) => k in eb.interfaces);

  return (
    <Screen>
      <ScreenHeader
        kicker={`${model.brand}  /  ${model.model_year}  /  ${model.category}  /  taille ${bike.frame_size ?? 'n.c.'}`}
        title={model.name}
        sub={[bike.nickname ? `« ${bike.nickname} »` : null, model.frame_material].filter(Boolean).join('. ')}
      />

      <Card>
        <T variant="label">Upgrades testés sur ce vélo</T>
        <VerdictSummary evals={evals} />
        <Button label="Voir les upgrades" onPress={() => router.push({ pathname: '/upgrades', params: { bike: bike.id } })} />
      </Card>

      <Section title="Interfaces" right={<Row gap={1}><PencilSimple size={12} color={colors.textMuted} /><T variant="label">Toucher pour corriger</T></Row>} />
      <SpecGrid>
        {keys.map((k, i) => {
          const f = bikeGet(eb, k);
          const isNum = typeof (model.interfaces[k]?.value ?? f.value) === 'number';
          const overridden = k in bike.overrides;
          if (editing === k) {
            return (
              <View key={k} style={{ width: '100%', padding: surface.space(4), gap: surface.space(3), backgroundColor: colors.surfaceAlt, borderRightWidth: surface.hairline, borderBottomWidth: surface.hairline, borderColor: colors.hairline }}>
                <NumberField label={keyLabel(k)} value={draft} onChange={setDraft} />
                <Row gap={2}>
                  <View style={{ flex: 1 }}><Button label="Enregistrer" onPress={() => { if (draft != null) setOverride(bike.id, k, draft); setEditing(null); }} /></View>
                  <View style={{ flex: 1 }}><Button kind="secondary" label="Annuler" onPress={() => setEditing(null)} /></View>
                </Row>
                {overridden ? <Button kind="ghost" label="Revenir à la valeur de la fiche" onPress={() => { setOverride(bike.id, k, undefined); setEditing(null); }} /> : null}
              </View>
            );
          }
          return (
            <SpecCell
              key={k}
              label={keyLabel(k)}
              value={formatValue(k, f.value)}
              tag={<ProvTag p={f.provenance} />}
              highlight={overridden}
              full={keys.length % 2 === 1 && i === keys.length - 1}
              onPress={isNum ? () => { setDraft(typeof f.value === 'number' ? f.value : null); setEditing(k); } : undefined}
            />
          );
        })}
      </SpecGrid>
      <T variant="muted">« Déduit, à vérifier » : valeur non publiée par la marque, déduite par nous. Une valeur inconnue ne donne jamais « Compatible ». Seules les valeurs chiffrées se corrigent pour l'instant.</T>

      <Section title="Montage d'origine" />
      <View>
        {eb.components.map((c, i) => (
          <ListRow key={c.slot} label={SLOT_LABEL[c.slot] ?? c.slot} value={c.label ?? 'n.c.'}
            aside={c.weight_g ? <T variant="mono" color={colors.textMuted}>{c.weight_g} g</T> : undefined} last={i === eb.components.length - 1} />
        ))}
      </View>

      <Section title="Mon vélo" />
      <View style={{ gap: surface.space(5) }}>
        <TextField label="Surnom" value={bike.nickname} onChange={(v) => updateBike(bike.id, { nickname: v })} placeholder={model.name} />
        <View style={{ gap: 8 }}>
          <T variant="label">Taille de cadre</T>
          <Row wrap gap={2}>
            {model.sizes.map((s) => <Chip key={s} label={s} active={bike.frame_size === s} onPress={() => updateBike(bike.id, { frame_size: s })} />)}
          </Row>
        </View>
        <View style={{ maxWidth: 220 }}>
          <NumberField label="Kilométrage total" unit="km" value={bike.km_total} onChange={(v) => updateBike(bike.id, { km_total: v ?? 0 })} />
        </View>
        <View style={{ gap: surface.space(1) }}>
          {!bike.is_primary ? <Button kind="ghost" label="Définir comme vélo principal" onPress={() => updateBike(bike.id, { is_primary: true })} /> : null}
          <Button kind="danger" label="Retirer du garage" onPress={() => { removeBike(bike.id); router.back(); }} />
        </View>
      </View>

      {model.source_url ? (
        <Row gap={2}>
          <ArrowSquareOut size={14} color={colors.textMuted} />
          <T variant="label" style={{ flex: 1 }} onPress={() => Linking.openURL(model.source_url!)}>Source : {model.source_url.replace('https://', '')} + fiche expert</T>
        </Row>
      ) : null}
    </Screen>
  );
}
