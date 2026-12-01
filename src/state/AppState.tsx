// État local de l'app (profil + garage), persisté sur l'appareil.
// HYPOTHÈSE V1 : local d'abord, sans compte. La synchro Supabase (tables rider_profile,
// bike, bike_interface_override) se branchera ici sans changer les écrans.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { DEFAULT_SKIN } from '../theme/skins';
import { buildEngineBike, modelByKey, type Overrides } from '../lib/catalog';
import type { EngineBike } from '../../engine/compat';

export type Practice = 'route' | 'gravel' | 'vtt' | 'velotaf';
export type Goal = 'confort' | 'endurance' | 'performance';
export type Level = 'debutant' | 'intermediaire' | 'confirme' | 'expert';
export type Flexibility = 'faible' | 'moyenne' | 'bonne';

// Miroir de la table rider_profile (supabase/migrations/0001_pilier_a.sql).
export interface RiderProfile {
  display_name: string;
  height_cm: number | null;
  weight_kg: number | null;
  inseam_cm: number | null;
  flexibility: Flexibility | null;
  main_practice: Practice | null;
  goal: Goal | null;
  level: Level | null;
  budget_upgrade_eur: number | null;
  skin_code: string;
}

// Miroir de la table bike (+ surcharges).
export interface GarageBike {
  id: string;
  model_key: string;
  nickname: string;
  frame_size: string | null;
  km_total: number;
  is_primary: boolean;
  overrides: Overrides;
  component_overrides: Record<string, Overrides>;
}

interface State { profile: RiderProfile; bikes: GarageBike[] }

const EMPTY_PROFILE: RiderProfile = {
  display_name: '', height_cm: null, weight_kg: null, inseam_cm: null, flexibility: null,
  main_practice: null, goal: null, level: null, budget_upgrade_eur: null, skin_code: DEFAULT_SKIN,
};

// Vélo de démonstration présent au premier lancement : le Nicasio 2 de la fiche expert.
const DEMO_BIKE: GarageBike = {
  id: 'demo-nicasio', model_key: 'marin-nicasio-2-2025', nickname: 'Le Nicasio', frame_size: '56',
  km_total: 0, is_primary: true, overrides: {}, component_overrides: {},
};

const STORAGE_KEY = 'cyclisme-app/state/v1';

interface Ctx extends State {
  ready: boolean;
  updateProfile: (patch: Partial<RiderProfile>) => void;
  addBike: (b: Omit<GarageBike, 'id' | 'is_primary' | 'overrides' | 'component_overrides'>) => string;
  updateBike: (id: string, patch: Partial<GarageBike>) => void;
  removeBike: (id: string) => void;
  setOverride: (id: string, key: string, value: unknown | undefined) => void;
  engineBike: (id: string) => EngineBike | null;
  primaryBike: GarageBike | null;
}

const AppStateContext = createContext<Ctx | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>({ profile: EMPTY_PROFILE, bikes: [DEMO_BIKE] });
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (raw) {
          const saved = JSON.parse(raw) as State;
          setState({ profile: { ...EMPTY_PROFILE, ...saved.profile }, bikes: saved.bikes ?? [] });
        }
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (ready) AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {});
  }, [state, ready]);

  const updateProfile = useCallback((patch: Partial<RiderProfile>) =>
    setState((s) => ({ ...s, profile: { ...s.profile, ...patch } })), []);

  const addBike: Ctx['addBike'] = useCallback((b) => {
    const id = `bike-${Date.now().toString(36)}`;
    setState((s) => ({
      ...s,
      bikes: [...s.bikes, { ...b, id, is_primary: s.bikes.length === 0, overrides: {}, component_overrides: {} }],
    }));
    return id;
  }, []);

  const updateBike = useCallback((id: string, patch: Partial<GarageBike>) =>
    setState((s) => ({
      ...s,
      bikes: s.bikes.map((b) => {
        if (b.id === id) return { ...b, ...patch };
        return patch.is_primary ? { ...b, is_primary: false } : b;
      }),
    })), []);

  const removeBike = useCallback((id: string) =>
    setState((s) => {
      const bikes = s.bikes.filter((b) => b.id !== id);
      if (bikes.length && !bikes.some((b) => b.is_primary)) bikes[0] = { ...bikes[0], is_primary: true };
      return { ...s, bikes };
    }), []);

  const setOverride = useCallback((id: string, key: string, value: unknown | undefined) =>
    setState((s) => ({
      ...s,
      bikes: s.bikes.map((b) => {
        if (b.id !== id) return b;
        const overrides = { ...b.overrides };
        if (value === undefined) delete overrides[key]; else overrides[key] = value;
        return { ...b, overrides };
      }),
    })), []);

  const value = useMemo<Ctx>(() => {
    const engineBike = (id: string) => {
      const b = state.bikes.find((x) => x.id === id);
      const m = b && modelByKey(b.model_key);
      return b && m ? buildEngineBike(m, b.overrides, b.component_overrides) : null;
    };
    const primaryBike = state.bikes.find((b) => b.is_primary) ?? state.bikes[0] ?? null;
    return { ...state, ready, updateProfile, addBike, updateBike, removeBike, setOverride, engineBike, primaryBike };
  }, [state, ready, updateProfile, addBike, updateBike, removeBike, setOverride]);

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState() {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error('useAppState hors de AppStateProvider');
  return ctx;
}
