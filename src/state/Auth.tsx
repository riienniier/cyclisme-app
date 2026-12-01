// Session Supabase : connexion par e-mail, sans mot de passe.
// L'e-mail par défaut de Supabase contient un LIEN (pas de code tant qu'on n'a pas de SMTP
// personnalisé pour modifier les modèles). Ce lien renvoie vers l'app (lien profond
// cyclisme://connexion, exp://…/--/connexion dans Expo Go, ou /connexion sur le web) avec
// les jetons de session dans l'URL : on les récupère ici. La saisie d'un code reste possible
// si un jour le modèle d'e-mail affiche {{ .Token }}.
import type { Session } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import { Platform } from 'react-native';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

interface AuthCtx {
  enabled: boolean;
  session: Session | null;
  userId: string | null;
  email: string | null;
  sendCode: (email: string) => Promise<string | null>;
  verifyCode: (email: string, code: string) => Promise<string | null>;
  signOut: () => Promise<void>;
  linkError: string | null;
}

const Ctx = createContext<AuthCtx | null>(null);

// Adresse de retour du lien magique. Doit figurer dans Authentication > URL Configuration >
// Redirect URLs du projet Supabase (sinon Supabase renvoie vers la Site URL).
// Sur le web, Linking.createURL renvoie le schéma de l'app (cyclisme://) : on prend l'origine
// de la page (http://localhost:8081 en dev), calculée au moment de l'envoi.
export function authRedirectUrl() {
  if (Platform.OS === 'web' && typeof window !== 'undefined') return `${window.location.origin}/connexion`;
  return Linking.createURL('connexion');
}

// Extrait les jetons d'un lien de connexion : #access_token=…&refresh_token=… (flux implicite)
// ou ?code=… (flux PKCE), ou une erreur.
export function parseAuthUrl(url: string) {
  const out: Record<string, string> = {};
  for (const part of [url.split('#')[1], url.split('?')[1]?.split('#')[0]]) {
    if (!part) continue;
    for (const [k, v] of new URLSearchParams(part)) out[k] = v;
  }
  return out;
}

async function handleAuthUrl(url: string | null): Promise<string | null> {
  if (!url || !supabase) return null;
  const p = parseAuthUrl(url);
  if (p.error_description || p.error) return frError(p.error_description ?? p.error);
  if (p.access_token && p.refresh_token) {
    const { error } = await supabase.auth.setSession({ access_token: p.access_token, refresh_token: p.refresh_token });
    return error ? frError(error.message) : null;
  }
  if (p.code) {
    const { error } = await supabase.auth.exchangeCodeForSession(p.code);
    return error ? frError(error.message) : null;
  }
  return null;
}

const frError = (msg: string) => {
  if (/rate limit/i.test(msg)) return 'Trop de demandes. Réessaie dans une minute.';
  if (/expired|invalid/i.test(msg)) return 'Lien ou code invalide ou expiré. Redemande un lien.';
  return msg;
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [linkError, setLinkError] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    // Lien magique : à l'ouverture de l'app par le lien, ou quand l'app tourne déjà.
    const onUrl = (url: string | null) => handleAuthUrl(url).then(setLinkError);
    Linking.getInitialURL().then(onUrl);
    const sub = Linking.addEventListener('url', ({ url }) => onUrl(url));
    return () => { data.subscription.unsubscribe(); sub.remove(); };
  }, []);

  const value = useMemo<AuthCtx>(() => ({
    enabled: isSupabaseConfigured,
    session,
    userId: session?.user.id ?? null,
    email: session?.user.email ?? null,
    async sendCode(email) {
      if (!supabase) return 'Supabase non configuré';
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: { shouldCreateUser: true, emailRedirectTo: authRedirectUrl() },
      });
      return error ? frError(error.message) : null;
    },
    async verifyCode(email, code) {
      if (!supabase) return 'Supabase non configuré';
      const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'email' });
      return error ? frError(error.message) : null;
    },
    async signOut() {
      await supabase?.auth.signOut();
    },
    linkError,
  }), [session, linkError]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useAuth hors de AuthProvider');
  return c;
}
