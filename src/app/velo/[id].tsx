import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, View } from 'react-native';
import { NumberField, TextField } from '../../components/Field';
import { Button, Card, Chip, Row, Screen, Section, SpecRow, SpecTable, T, Tag } from '../../components/ui';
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
  if (!bike || !model || !eb) return <Screen><T>Vélo introuvable.</T></Screen>;

  const keys = SPEC_ORDER.filter((k) => k in eb.interfaces);

  return (
    <Screen>
      <View style={{ gap: 4 }}>
        <T variant="label">{model.brand} · {model.model_year} · {model.category} · taille {bike.frame_size ?? '—'}</T>
        <T variant="display">{model.name}</T>
        {bike.nickname ? <T variant="heading" color={colors.textMuted}>« {bike.nickname} »</T> : null}
        {model.frame_material ? <T variant="muted">{model.frame_material}</T> : null}
      </View>

      <Card>
        <T variant="label">Upgrades testés sur ce vélo</T>
        <VerdictSummary evals={evals} />
        <Button label="Voir les upgrades compatibles" onPress={() => router.push({ pathname: '/upgrades', params: { bike: bike.id } })} />
      </Card>

      <Section index="01" title="Interfaces" right={<T variant="label">Toucher pour corriger</T>} />
      <SpecTable>
        {keys.map((k, i) => {
          const f = bikeGet(eb, k);
          const isNum = typeof (model.interfaces[k]?.value ?? f.value) === 'number';
          const overridden = k in bike.overrides;
          if (editing === k) {
            return (
              <View key={k} style={{ padding: surface.space(3), gap: surface.space(3), backgroundColor: colors.surfaceAlt }}>
                <NumberField label={keyLabel(k)} value={draft} onChange={setDraft} />
                <Row gap={2}>
                  <View style={{ flex: 1 }}><Button label="Enregistrer" onPress={() => { if (draft != null) setOverride(bike.id, k, draft); setEditing(null); }} /></View>
                  <View style={{ flex: 1 }}><Button kind="ghost" label="Annuler" onPress={() => setEditing(null)} /></View>
                </Row>
                {overridden ? <Button kind="ghost" label="Revenir à la fiche" onPress={() => { setOverride(bike.id, k, undefined); setEditing(null); }} /> : null}
              </View>
            );
          }
          return (
            <SpecRow
              key={k}
              label={keyLabel(k)}
              value={formatValue(k, f.value)}
              tag={<ProvTag p={f.provenance} />}
              last={i === keys.length - 1}
              onPress={isNum ? () => { setDraft(typeof f.value === 'number' ? f.value : null); setEditing(k); } : undefined}
            />
          );
        })}
      </SpecTable>
      <T variant="muted">« Déduit · à vérifier » : valeur non publiée, déduite par nous. Une valeur inconnue ne donne jamais « Compatible ». Seules les valeurs chiffrées se corrigent pour l'instant.</T>

      <Section index="02" title="Montage d'origine" />
      <SpecTable>
        {eb.components.map((c, i) => (
          <SpecRow key={c.slot} label={SLOT_LABEL[c.slot] ?? c.slot} value={c.label ?? '—'}
            tag={c.weight_g ? <Tag>{`${c.weight_g} g`}</Tag> : undefined} last={i === eb.components.length - 1} />
        ))}
      </SpecTable>

      <Section index="03" title="Mon vélo" />
      <Card>
        <TextField label="Surnom" value={bike.nickname} onChange={(v) => updateBike(bike.id, { nickname: v })} placeholder={model.name} />
        <View style={{ gap: 6 }}>
          <T variant="label">Taille de cadre</T>
          <Row wrap gap={2}>
            {model.sizes.map((s) => <Chip key={s} label={s} active={bike.frame_size === s} onPress={() => updateBike(bike.id, { frame_size: s })} />)}
          </Row>
        </View>
        <NumberField label="Kilométrage total" unit="km" value={bike.km_total} onChange={(v) => updateBike(bike.id, { km_total: v ?? 0 })} />
        {!bike.is_primary ? <Button kind="ghost" label="Définir comme vélo principal" onPress={() => updateBike(bike.id, { is_primary: true })} /> : null}
        <Button kind="danger" label="Retirer du garage" onPress={() => { removeBike(bike.id); router.back(); }} />
      </Card>

      {model.source_url ? (
        <T variant="label" onPress={() => Linking.openURL(model.source_url!)}>Source : {model.source_url.replace('https://', '')} + fiche expert</T>
      ) : null}
    </Screen>
  );
}
