import { createContext, useContext, useMemo, type ReactNode } from 'react';
import type { Skin } from './tokens';
import { skinFor } from './skins';

const SkinContext = createContext<Skin>(skinFor());

export function SkinProvider({ code, children }: { code?: string | null; children: ReactNode }) {
  const skin = useMemo(() => skinFor(code), [code]);
  return <SkinContext.Provider value={skin}>{children}</SkinContext.Provider>;
}

export const useSkin = () => useContext(SkinContext);
