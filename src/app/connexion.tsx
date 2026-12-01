import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { TextField } from '../components/Field';
import { Button, Screen, Section, T } from '../components/ui';
import { useAuth } from '../state/Auth';
import { useSkin } from '../theme/ThemeProvider';

export default function SignInScreen() {
  const { sendCode, verifyCode } = useAuth();
  const { colors } = useSkin();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (fn: () => Promise<string | null>, next: () => void) => {
    setBusy(true); setError(null);
    const err = await fn();
    setBusy(false);
    if (err) setError(err); else next();
  };

  return (
    <Screen>
      <View style={{ gap: 4 }}>
        <T variant="label">Compte</T>
        <T variant="title">Sauvegarde ton garage</T>
        <T variant="muted">Avec un compte, ton profil et tes vélos sont sauvegardés et retrouvés sur tous tes appareils. Pas de mot de passe : on t'envoie un code par e-mail.</T>
      </View>

      <Section index="01" title="E-mail" />
      <TextField label="Adresse e-mail" value={email} onChange={setEmail} placeholder="toi@exemple.fr" />
      {step === 'email' ? (
        <Button label={busy ? 'Envoi…' : 'Recevoir un code'} disabled={busy || !email.includes('@')}
          onPress={() => run(() => sendCode(email), () => setStep('code'))} />
      ) : (
        <>
          <Section index="02" title="Code reçu" />
          <TextField label="Code à 6 chiffres" value={code} onChange={setCode} placeholder="123456" />
          <Button label={busy ? 'Vérification…' : 'Se connecter'} disabled={busy || code.trim().length < 6}
            onPress={() => run(() => verifyCode(email, code), () => router.back())} />
          <Button kind="ghost" label="Changer d'adresse" onPress={() => { setStep('email'); setCode(''); }} />
        </>
      )}
      {error ? <T variant="body" color={colors.verdict.incompatible}>{error}</T> : null}
    </Screen>
  );
}
