import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { ChoiceField, NumberField, TextField } from '../../components/Field';
import { Check, CloudCheck, EnvelopeSimple } from '../../components/icons';
import { Button, Card, Row, Screen, ScreenHeader, Section, T } from '../../components/ui';
import { useAuth } from '../../state/Auth';
import { useAppState } from '../../state/AppState';
import { SKINS } from '../../theme/skins';
import { useSkin } from '../../theme/ThemeProvider';
import { Texture } from '../../components/Texture';

// Aperçu de skin : un mini-écran peint avec les tokens du skin lui-même.
function SkinSwatch({ code }: { code: string }) {
  const s = SKINS[code];
  const active = useSkin();
  const { profile, updateProfile } = useAppState();
  const selected = (profile.skin_code ?? 'chalk_carbon') === code;
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={`Skin ${s.name}`}
      onPress={() => updateProfile({ skin_code: code })}
      style={({ pressed }) => [{ flex: 1, minWidth: 150 }, pressed ? { transform: [{ scale: 0.98 }] } : null]}
    >
      <View style={{
        backgroundColor: s.colors.background, borderWidth: selected ? 2 : active.surface.hairline,
        borderColor: selected ? active.colors.text : active.colors.hairline, borderRadius: s.surface.radius, overflow: 'hidden',
      }}>
        <View style={{ backgroundColor: s.surface.plate === 'accent' ? s.colors.accent : s.colors.text, height: 64, padding: 10, justifyContent: 'flex-end', gap: 8, overflow: 'hidden' }}>
          <Texture kind={s.surface.texture} color={s.surface.plate === 'accent' ? s.colors.onAccent : s.colors.background} />
          {s.surface.band ? <View style={{ height: 6, marginHorizontal: -10, backgroundColor: s.colors.accent }} /> : null}
          <T variant="heading" color={s.surface.plate === 'accent' ? s.colors.onAccent : s.colors.background} style={{ fontFamily: s.typography.displayBold, textTransform: s.typography.displayCase ?? 'none' }}>{s.name}</T>
        </View>
        <View style={{ padding: 10, gap: 8 }}>
          <Row gap={1}>
            {[s.colors.verdict.compatible, s.colors.verdict.sous_conditions, s.colors.verdict.incompatible].map((c) => <View key={c} style={{ flex: 1, height: 4, backgroundColor: c }} />)}
          </Row>
          <Row style={{ justifyContent: 'space-between' }}>
            <View style={{ backgroundColor: s.colors.accent, paddingHorizontal: 8, paddingVertical: 4, borderRadius: s.surface.radius }}>
              <T variant="label" color={s.colors.onAccent}>Action</T>
            </View>
            {selected ? <Check size={16} weight="bold" color={s.colors.text} /> : <T variant="label" color={s.colors.textMuted}>Gratuit</T>}
          </Row>
        </View>
      </View>
    </Pressable>
  );
}

const SYNC_LABEL = { local: 'Sur ce téléphone uniquement', syncing: 'Synchronisation en cours', synced: 'Synchronisé', error: 'Échec de la synchronisation' };

function AccountCard() {
  const auth = useAuth();
  const { sync } = useAppState();
  const { colors } = useSkin();
  if (!auth.enabled) {
    return <T variant="muted">Comptes désactivés dans cette version (Supabase non configuré). Tes données restent sur ce téléphone.</T>;
  }
  if (!auth.userId) {
    return (
      <Card>
        <Row gap={3} style={{ alignItems: 'flex-start' }}>
          <EnvelopeSimple size={22} color={colors.text} />
          <T variant="body" style={{ flex: 1 }}>Tes données sont seulement sur ce téléphone. Connecte-toi pour les sauvegarder et les retrouver ailleurs.</T>
        </Row>
        <Button label="Se connecter" onPress={() => router.push('/connexion')} />
      </Card>
    );
  }
  const tone = sync.status === 'error' ? colors.verdict.incompatible : sync.status === 'synced' ? colors.verdict.compatible : colors.textMuted;
  return (
    <Card>
      <Row gap={3}>
        <CloudCheck size={22} color={tone} />
        <View style={{ flex: 1, gap: 2 }}>
          <T variant="heading" numberOfLines={1}>{auth.email}</T>
          <T variant="mono" color={tone}>
            {SYNC_LABEL[sync.status]}{sync.at ? ` à ${sync.at.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}` : ''}
          </T>
        </View>
      </Row>
      {sync.error ? <T variant="muted" color={colors.verdict.incompatible}>{sync.error}</T> : null}
      <Button kind="ghost" label="Se déconnecter" onPress={auth.signOut} />
    </Card>
  );
}

export default function ProfileScreen() {
  const { profile: p, updateProfile } = useAppState();
  const { surface } = useSkin();
  return (
    <Screen topInset>
      <ScreenHeader
        kicker="Profil cycliste"
        title={p.display_name || 'Ton profil'}
        sub="Sert aux conseils d'achat et à l'étude posturale (entrejambe, souplesse, objectif)."
      />

      <AccountCard />

      <Section title="Identité" />
      <TextField label="Prénom ou pseudo" value={p.display_name} onChange={(v) => updateProfile({ display_name: v })} placeholder="Ex. Camille" />

      <Section title="Mensurations" />
      <Row gap={4} style={{ alignItems: 'flex-start' }}>
        <NumberField label="Taille" unit="cm" value={p.height_cm} onChange={(v) => updateProfile({ height_cm: v })} />
        <NumberField label="Poids" unit="kg" value={p.weight_kg} onChange={(v) => updateProfile({ weight_kg: v })} />
        <NumberField label="Entrejambe" unit="cm" value={p.inseam_cm} onChange={(v) => updateProfile({ inseam_cm: v })} />
      </Row>
      <ChoiceField label="Souplesse" value={p.flexibility} onChange={(v) => updateProfile({ flexibility: v })}
        options={[{ value: 'faible', label: 'Faible' }, { value: 'moyenne', label: 'Moyenne' }, { value: 'bonne', label: 'Bonne' }]} />

      <Section title="Pratique" />
      <View style={{ gap: surface.space(5) }}>
        <ChoiceField label="Pratique principale" value={p.main_practice} onChange={(v) => updateProfile({ main_practice: v })}
          options={[{ value: 'route', label: 'Route' }, { value: 'gravel', label: 'Gravel' }, { value: 'vtt', label: 'VTT' }, { value: 'velotaf', label: 'Vélotaf' }]} />
        <ChoiceField label="Objectif" value={p.goal} onChange={(v) => updateProfile({ goal: v })}
          options={[{ value: 'confort', label: 'Confort' }, { value: 'endurance', label: 'Endurance' }, { value: 'performance', label: 'Performance' }]} />
        <ChoiceField label="Niveau" value={p.level} onChange={(v) => updateProfile({ level: v })}
          options={[{ value: 'debutant', label: 'Débutant' }, { value: 'intermediaire', label: 'Intermédiaire' }, { value: 'confirme', label: 'Confirmé' }, { value: 'expert', label: 'Expert' }]} />
        <View style={{ maxWidth: 220 }}>
          <NumberField label="Budget pour un upgrade" unit="€" value={p.budget_upgrade_eur} onChange={(v) => updateProfile({ budget_upgrade_eur: v })} />
        </View>
      </View>

      <Section title="Skin" />
      <Row wrap gap={3}>
        {Object.keys(SKINS).map((code) => <SkinSwatch key={code} code={code} />)}
      </Row>
      <T variant="muted">Chalk & Carbon et Night Ride s'inspirent de MAAP, Classic Brevet de Rapha, Forest Pace d'Outpace Two System. Skins artistes et studio de création arrivent ensuite.</T>
    </Screen>
  );
}
