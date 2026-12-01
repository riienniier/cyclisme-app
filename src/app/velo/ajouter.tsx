import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { TextField } from '../../components/Field';
import { Button, Card, Chip, Row, Screen, Section, T } from '../../components/ui';
import { BIKE_MODELS } from '../../lib/catalog';
import { useAppState } from '../../state/AppState';

export default function AddBikeScreen() {
  const { addBike } = useAppState();
  const [modelKey, setModelKey] = useState<string | null>(BIKE_MODELS[0]?.key ?? null);
  const [size, setSize] = useState<string | null>(null);
  const [nickname, setNickname] = useState('');
  const model = BIKE_MODELS.find((m) => m.key === modelKey);

  return (
    <Screen>
      <Section index="01" title="Modèle" />
      {BIKE_MODELS.map((m) => (
        <Card key={m.key} onPress={() => setModelKey(m.key)} style={{ opacity: modelKey === m.key ? 1 : 0.6 }}>
          <T variant="label">{m.brand} · {m.model_year} · {m.category}</T>
          <T variant="title">{m.name}</T>
          {modelKey === m.key ? <T variant="mono">✓ sélectionné</T> : null}
        </Card>
      ))}
      <T variant="muted">Le catalogue ne contient pour l'instant que les modèles ayant une fiche expert (Nicasio 2). Les autres modèles arriveront avec les prochaines fiches.</T>

      {model ? (
        <>
          <Section index="02" title="Taille" />
          <Row wrap gap={2}>
            {model.sizes.map((s) => <Chip key={s} label={s} active={size === s} onPress={() => setSize(s)} />)}
          </Row>
          <Section index="03" title="Surnom (facultatif)" />
          <TextField label="Surnom" value={nickname} onChange={setNickname} placeholder={model.name} />
          <View style={{ height: 8 }} />
          <Button label="Ajouter au garage" onPress={() => {
            const id = addBike({ model_key: model.key, nickname, frame_size: size, km_total: 0 });
            router.replace(`/velo/${id}`);
          }} />
        </>
      ) : null}
    </Screen>
  );
}
