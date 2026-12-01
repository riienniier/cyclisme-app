import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { TextField } from '../components/Field';
import { Button, Card, Screen, Section, T } from '../components/ui';
import { useAuth } from '../state/Auth';
import { useSkin } from '../theme/ThemeProvider';

export default function SignInScreen() {
  const { sendCode, verifyCode, userId, email: connectedEmail, linkError } = useAuth();
  const { colors } = useSkin();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'email' | 'sent'>('email');
  const [showCode, setShowCode] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Connecté via le lien magique : on revient au profil.
  useEffect(() => {
    if (userId) {
      const t = setTimeout(() => (router.canGoBack() ? router.back() : router.replace('/profil')), 1200);
      return () => clearTimeout(t);
    }
  }, [userId]);

  const run = async (fn: () => Promise<string | null>, next: () => void) => {
    setBusy(true); setError(null);
    const err = await fn();
    setBusy(false);
    if (err) setError(err); else next();
  };

  if (userId) {
    return (
      <Screen>
        <T variant="label">Compte</T>
        <T variant="title">Connecté</T>
        <T variant="muted">{connectedEmail}. Ton garage se synchronise.</T>
      </Screen>
    );
  }

  return (
    <Screen>
      <View style={{ gap: 4 }}>
        <T variant="label">Compte</T>
        <T variant="title">Sauvegarde ton garage</T>
        <T variant="muted">Avec un compte, ton profil et tes vélos sont sauvegardés et retrouvés sur tous tes appareils. Pas de mot de passe : on t'envoie un lien de connexion par e-mail.</T>
      </View>

      <Section index="01" title="E-mail" />
      <TextField label="Adresse e-mail" value={email} onChange={setEmail} placeholder="toi@exemple.fr" />
      {step === 'email' ? (
        <Button label={busy ? 'Envoi…' : 'Recevoir le lien'} disabled={busy || !email.includes('@')}
          onPress={() => run(() => sendCode(email), () => setStep('sent'))} />
      ) : (
        <>
          <Card>
            <T variant="heading">Lien envoyé</T>
            <T variant="body">Ouvre l'e-mail sur ce téléphone et touche « Log In » : l'app s'ouvre et te connecte.</T>
            <T variant="muted">Pas reçu ? Regarde les indésirables, ou renvoie dans une minute.</T>
          </Card>
          <Button kind="ghost" label="Renvoyer / changer d'adresse" onPress={() => setStep('email')} />
          {!showCode ? (
            <Button kind="ghost" label="J'ai reçu un code à la place" onPress={() => setShowCode(true)} />
          ) : (
            <>
              <Section index="02" title="Code reçu" />
              <TextField label="Code à 6 chiffres" value={code} onChange={setCode} placeholder="123456" />
              <Button label={busy ? 'Vérification…' : 'Se connecter'} disabled={busy || code.trim().length < 6}
                onPress={() => run(() => verifyCode(email, code), () => {})} />
            </>
          )}
        </>
      )}
      {error || linkError ? <T variant="body" color={colors.verdict.incompatible}>{error ?? linkError}</T> : null}
    </Screen>
  );
}
