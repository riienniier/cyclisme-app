// Synchro du profil et du garage avec Supabase (tables rider_profile, bike, bike_interface_override).
// Stratégie V1, volontairement simple :
//  - à la connexion : si le compte a déjà des données, elles remplacent celles du téléphone ;
//    sinon, les données du téléphone sont envoyées sur le compte ;
//  - ensuite chaque modification locale est poussée (dernier écrit gagne).
// Pas de fusion fine entre plusieurs appareils modifiés hors ligne en même temps.
import type { SupabaseClient } from '@supabase/supabase-js';
import { BIKE_MODELS } from './catalog';
import type { GarageBike, RiderProfile } from '../state/AppState';

export interface SyncState { profile: RiderProfile; bikes: GarageBike[] }

let modelIds: Map<string, string> | null = null; // model_key -> bike_model.id

async function loadModelIds(sb: SupabaseClient) {
  if (modelIds) return modelIds;
  const { data, error } = await sb.from('bike_model').select('id, name, model_year, brand:brand_id(name)');
  if (error) throw error;
  const map = new Map<string, string>();
  for (const row of (data ?? []) as unknown as { id: string; name: string; model_year: number; brand: { name: string } | null }[]) {
    const m = BIKE_MODELS.find((x) => x.brand === row.brand?.name && x.name === row.name && x.model_year === row.model_year);
    if (m) map.set(m.key, row.id);
  }
  modelIds = map;
  return map;
}

const num = (v: unknown) => (v === null || v === undefined ? null : Number(v));

export async function pull(sb: SupabaseClient, userId: string): Promise<SyncState | null> {
  const ids = await loadModelIds(sb);
  const keyOf = (id: string | null) => [...ids.entries()].find(([, v]) => v === id)?.[0];
  const [{ data: prof, error: e1 }, { data: bikes, error: e2 }] = await Promise.all([
    sb.from('rider_profile').select('*').eq('user_id', userId).maybeSingle(),
    sb.from('bike').select('*, bike_interface_override(key, value)').eq('user_id', userId).order('created_at'),
  ]);
  if (e1) throw e1;
  if (e2) throw e2;
  if (!prof && !bikes?.length) return null;
  const profile: RiderProfile = {
    display_name: prof?.display_name ?? '',
    height_cm: num(prof?.height_cm), weight_kg: num(prof?.weight_kg), inseam_cm: num(prof?.inseam_cm),
    flexibility: prof?.flexibility ?? null, main_practice: prof?.main_practice ?? null, goal: prof?.goal ?? null,
    level: prof?.level ?? null, budget_upgrade_eur: num(prof?.budget_upgrade_eur), skin_code: prof?.skin_code ?? 'chalk_carbon',
  };
  const garage: GarageBike[] = [];
  for (const b of bikes ?? []) {
    const model_key = keyOf(b.bike_model_id);
    if (!model_key) continue; // vélos saisis à la main : pas encore gérés par l'app
    const overrides: Record<string, unknown> = {};
    for (const o of (b.bike_interface_override ?? []) as { key: string; value: unknown }[]) overrides[o.key] = o.value;
    garage.push({
      id: b.id, model_key, nickname: b.nickname ?? '', frame_size: b.frame_size, km_total: Number(b.km_total ?? 0),
      is_primary: !!b.is_primary, overrides, component_overrides: {},
    });
  }
  return { profile, bikes: garage };
}

export async function push(sb: SupabaseClient, userId: string, s: SyncState) {
  const ids = await loadModelIds(sb);
  const { profile: p } = s;
  const { error: e1 } = await sb.from('rider_profile').upsert({
    user_id: userId, display_name: p.display_name || null, height_cm: p.height_cm, weight_kg: p.weight_kg,
    inseam_cm: p.inseam_cm, flexibility: p.flexibility, main_practice: p.main_practice, goal: p.goal,
    level: p.level, budget_upgrade_eur: p.budget_upgrade_eur, skin_code: p.skin_code,
  });
  if (e1) throw e1;

  const bikes = s.bikes.filter((b) => ids.has(b.model_key));
  if (bikes.length) {
    const { error } = await sb.from('bike').upsert(bikes.map((b) => ({
      id: b.id, user_id: userId, bike_model_id: ids.get(b.model_key), nickname: b.nickname || null,
      frame_size: b.frame_size, km_total: b.km_total, is_primary: b.is_primary,
    })));
    if (error) throw error;
  }
  // Vélos retirés du garage sur le téléphone
  const keep = bikes.map((b) => b.id);
  let del = sb.from('bike').delete().eq('user_id', userId);
  if (keep.length) del = del.not('id', 'in', `(${keep.join(',')})`);
  const { error: e3 } = await del;
  if (e3) throw e3;

  // Surcharges : on remplace l'ensemble pour chaque vélo.
  if (keep.length) {
    const { error: e4 } = await sb.from('bike_interface_override').delete().in('bike_id', keep);
    if (e4) throw e4;
    const rows = bikes.flatMap((b) => Object.entries(b.overrides).map(([key, value]) => ({ bike_id: b.id, key, value, provenance: 'saisie' })));
    if (rows.length) {
      const { error: e5 } = await sb.from('bike_interface_override').insert(rows);
      if (e5) throw e5;
    }
  }
}
