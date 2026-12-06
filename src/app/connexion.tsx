import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { TextField } from '../components/Field';
import { CloudCheck } from '../components/icons';
import { Button, Card, Row, Screen, ScreenHeader, T } from '../components/ui';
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
        <CloudCheck size={36} weight="light" color={colors.verdict.compatible} />
        <ScreenHeader title="Connecté" sub={`${connectedEmail}. Ton garage se synchronise.`} />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScreenHeader
        title="Sauvegarde ton garage"
        sub="Ton profil et tes vélos, retrouvés sur tous tes appareils. Pas de mot de passe : on t'envoie un lien par e-mail."
      />

      <TextField label="Adresse e-mail" value={email} onChange={setEmail} placeholder="toi@exemple.fr"
        keyboardType="email-address" autoComplete="email"
        error={email.length > 3 && !email.includes('@') ? 'Il manque le « @ » dans cette adresse.' : null} />
      {step === 'email' ? (
        <Button label={busy ? 'Envoi en cours' : 'Recevoir le lien'} disabled={busy || !email.includes('@')}
          onPress={() => run(() => sendCode(email), () => setStep('sent'))} />
      ) : (
        <>
          <Card>
            <Row gap={2}><CloudCheck size={20} color={colors.verdict.compatible} /><T variant="heading">Lien envoyé</T></Row>
            <T variant="body">Ouvre l'e-mail sur ce téléphone et touche « Log In » : l'app s'ouvre et te connecte.</T>
            <T variant="muted">Pas reçu ? Regarde les indésirables, ou renvoie dans une minute.</T>
          </Card>
          <Button kind="secondary" label="Renvoyer ou changer d'adresse" onPress={() => setStep('email')} />
          {!showCode ? (
            <Button kind="ghost" label="J'ai reçu un code à la place" onPress={() => setShowCode(true)} />
          ) : (
            <>
              <TextField label="Code à 6 chiffres" value={code} onChange={setCode} placeholder="123456" keyboardType="number-pad" autoComplete="one-time-code" />
              <Button label={busy ? 'Vérification' : 'Se connecter'} disabled={busy || code.trim().length < 6}
                onPress={() => run(() => verifyCode(email, code), () => {})} />
            </>
          )}
        </>
      )}
      {error || linkError ? <T variant="body" accessibilityRole="alert" color={colors.verdict.incompatible}>{error ?? linkError}</T> : null}
    </Screen>
  );
}
