// Session Supabase : connexion par e-mail avec un code à usage unique (pas de mot de passe,
// pas de lien profond à configurer). HYPOTHÈSE : le modèle d'e-mail « Magic Link » du projet
// affiche {{ .Token }} (voir README).
import type { Session } from '@supabase/supabase-js';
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
}

const Ctx = createContext<AuthCtx | null>(null);

const frError = (msg: string) => {
  if (/rate limit/i.test(msg)) return 'Trop de demandes. Réessaie dans une minute.';
  if (/expired|invalid/i.test(msg)) return 'Code invalide ou expiré.';
  return msg;
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  const value = useMemo<AuthCtx>(() => ({
    enabled: isSupabaseConfigured,
    session,
    userId: session?.user.id ?? null,
    email: session?.user.email ?? null,
    async sendCode(email) {
      if (!supabase) return 'Supabase non configuré';
      const { error } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: true } });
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
  }), [session]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useAuth hors de AuthProvider');
  return c;
}
