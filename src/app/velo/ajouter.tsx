import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { TextField } from '../../components/Field';
import { Check } from '../../components/icons';
import { Button, Chip, Row, Screen, ScreenHeader, Section, T } from '../../components/ui';
import { BIKE_MODELS } from '../../lib/catalog';
import { useAppState } from '../../state/AppState';
import { useSkin } from '../../theme/ThemeProvider';

export default function AddBikeScreen() {
  const { addBike } = useAppState();
  const { colors, surface } = useSkin();
  const [modelKey, setModelKey] = useState<string | null>(BIKE_MODELS[0]?.key ?? null);
  const [size, setSize] = useState<string | null>(null);
  const [nickname, setNickname] = useState('');
  const model = BIKE_MODELS.find((m) => m.key === modelKey);

  return (
    <Screen>
      <ScreenHeader title="Ajouter un vélo" sub="Choisis ton modèle et ta taille : on charge ses interfaces depuis la fiche." />

      <Section title="Modèle" />
      <View style={{ gap: surface.space(2) }}>
        {BIKE_MODELS.map((m) => {
          const on = modelKey === m.key;
          return (
            <Pressable key={m.key} accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={() => setModelKey(m.key)}
              style={({ pressed }) => [{
                flexDirection: 'row', alignItems: 'center', gap: surface.space(3), padding: surface.space(4),
                backgroundColor: colors.surface, borderRadius: surface.radius,
                borderWidth: on ? 2 : surface.hairline, borderColor: on ? colors.text : colors.hairline,
              }, pressed ? { transform: [{ scale: 0.99 }] } : null]}>
              <View style={{ flex: 1, gap: 4 }}>
                <T variant="label">{m.brand}  /  {m.model_year}  /  {m.category}</T>
                <T variant="title">{m.name}</T>
              </View>
              <View style={{ width: 26, height: 26, alignItems: 'center', justifyContent: 'center', borderRadius: surface.radius, borderWidth: surface.hairline, borderColor: colors.border, backgroundColor: on ? colors.text : 'transparent' }}>
                {on ? <Check size={14} weight="bold" color={colors.background} /> : null}
              </View>
            </Pressable>
          );
        })}
      </View>
      <T variant="muted">Seuls les modèles avec une fiche expert sont disponibles pour l'instant (Nicasio 2). D'autres arrivent avec les prochaines fiches.</T>

      {model ? (
        <>
          <Section title="Taille" />
          <Row wrap gap={2}>
            {model.sizes.map((s) => <Chip key={s} label={s} active={size === s} onPress={() => setSize(s)} />)}
          </Row>
          <TextField label="Surnom (facultatif)" value={nickname} onChange={setNickname} placeholder={model.name} />
          <Button label="Ajouter au garage" onPress={() => {
            const id = addBike({ model_key: model.key, nickname, frame_size: size, km_total: 0 });
            router.replace(`/velo/${id}`);
          }} />
        </>
      ) : null}
    </Screen>
  );
}
