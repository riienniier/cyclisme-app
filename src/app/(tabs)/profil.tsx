import { Pressable, View } from 'react-native';
import { ChoiceField, NumberField, TextField } from '../../components/Field';
import { Card, Row, Screen, Section, T } from '../../components/ui';
import { useAppState } from '../../state/AppState';
import { SKINS } from '../../theme/skins';
import { useSkin } from '../../theme/ThemeProvider';

function SkinSwatch({ code }: { code: string }) {
  const s = SKINS[code];
  const active = useSkin();
  const { profile, updateProfile } = useAppState();
  const selected = profile.skin_code === code;
  return (
    <Pressable onPress={() => updateProfile({ skin_code: code })} style={{ flex: 1, minWidth: 140 }}>
      <View style={{
        backgroundColor: s.colors.background, borderWidth: selected ? 3 : active.surface.hairline,
        borderColor: selected ? active.colors.accent : active.colors.hairline, borderRadius: s.surface.radius, padding: 12, gap: 8,
      }}>
        <Row gap={1}>
          {[s.colors.text, s.colors.surfaceAlt, s.colors.accent].map((c) => <View key={c} style={{ width: 18, height: 18, backgroundColor: c, borderRadius: s.surface.radius }} />)}
        </Row>
        <T variant="heading" color={s.colors.text}>{s.name}</T>
        <T variant="label" color={s.colors.textMuted}>{selected ? 'Actif' : 'Gratuit'}</T>
      </View>
    </Pressable>
  );
}

export default function ProfileScreen() {
  const { profile: p, updateProfile } = useAppState();
  return (
    <Screen>
      <View style={{ gap: 4 }}>
        <T variant="label">Pilier A · Profil cycliste</T>
        <T variant="display">{p.display_name || 'Ton profil'}</T>
        <T variant="muted">Ces données servent aux conseils d'achat et, plus tard, à l'étude posturale. Elles restent sur ton téléphone pour l'instant.</T>
      </View>

      <Section index="01" title="Identité" />
      <TextField label="Prénom ou pseudo" value={p.display_name} onChange={(v) => updateProfile({ display_name: v })} />

      <Section index="02" title="Mensurations" />
      <Card>
        <Row wrap gap={4}>
          <NumberField label="Taille" unit="cm" value={p.height_cm} onChange={(v) => updateProfile({ height_cm: v })} />
          <NumberField label="Poids" unit="kg" value={p.weight_kg} onChange={(v) => updateProfile({ weight_kg: v })} />
        </Row>
        <Row wrap gap={4}>
          <NumberField label="Entrejambe" unit="cm" value={p.inseam_cm} onChange={(v) => updateProfile({ inseam_cm: v })} />
          <View style={{ flex: 1, minWidth: 140 }} />
        </Row>
        <ChoiceField label="Souplesse" value={p.flexibility} onChange={(v) => updateProfile({ flexibility: v })}
          options={[{ value: 'faible', label: 'Faible' }, { value: 'moyenne', label: 'Moyenne' }, { value: 'bonne', label: 'Bonne' }]} />
      </Card>

      <Section index="03" title="Pratique" />
      <Card>
        <ChoiceField label="Pratique principale" value={p.main_practice} onChange={(v) => updateProfile({ main_practice: v })}
          options={[{ value: 'route', label: 'Route' }, { value: 'gravel', label: 'Gravel' }, { value: 'vtt', label: 'VTT' }, { value: 'velotaf', label: 'Vélotaf' }]} />
        <ChoiceField label="Objectif" value={p.goal} onChange={(v) => updateProfile({ goal: v })}
          options={[{ value: 'confort', label: 'Confort' }, { value: 'endurance', label: 'Endurance' }, { value: 'performance', label: 'Performance' }]} />
        <ChoiceField label="Niveau" value={p.level} onChange={(v) => updateProfile({ level: v })}
          options={[{ value: 'debutant', label: 'Débutant' }, { value: 'intermediaire', label: 'Intermédiaire' }, { value: 'confirme', label: 'Confirmé' }, { value: 'expert', label: 'Expert' }]} />
        <NumberField label="Budget pour un upgrade" unit="€" value={p.budget_upgrade_eur} onChange={(v) => updateProfile({ budget_upgrade_eur: v })} />
      </Card>

      <Section index="04" title="Skin" />
      <Row wrap gap={3}>
        {Object.keys(SKINS).map((code) => <SkinSwatch key={code} code={code} />)}
      </Row>
      <T variant="muted">Classic Brevet, skins artistes et studio de création viendront ensuite : ajouter un skin = un fichier de tokens, sans toucher aux écrans.</T>
    </Screen>
  );
}
