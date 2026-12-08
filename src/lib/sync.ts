// Synchro du profil et du garage avec Supabase (tables rider_profile, bike, bike_interface_override).
// Stratégie V1, volontairement simple :
//  - à la connexion : si le compte a déjà des données, elles remplacent celles du téléphone ;
//    sinon, les données du téléphone sont envoyées sur le compte ;
//  - ensuite chaque modification locale est poussée (dernier écrit gagne).
// Pas de fusion fine entre plusieurs appareils modifiés hors ligne en même temps.
import type { SupabaseClient } from '@supabase/supabase-js';
import { BIKE_MODELS } from './catalog';
import type { FitPhoto, FitSession, GarageBike, RiderProfile } from '../state/AppState';
import type { Points } from '../../engine/fit';
import { analyze, FIT_ENGINE_VERSION } from '../../engine/fit';

export interface SyncState { profile: RiderProfile; bikes: GarageBike[]; fitSessions: FitSession[] }

// Table absente (migration 0004 pas encore appliquée) : on ne bloque pas la synchro du garage.
const missingTable = (e: { code?: string } | null) => !!e && (e.code === '42P01' || e.code === 'PGRST205');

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
  const { data: fits, error: e3 } = await sb.from('bike_fit_session').select('*').eq('user_id', userId).order('created_at', { ascending: false });
  if (e3 && !missingTable(e3)) throw e3;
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
  const onGarage = new Set(garage.map((b) => b.id));
  type StoredPhoto = { w: number; h: number; points: Points } | undefined;
  const photo = (x: StoredPhoto): FitPhoto | null => (x ? { uri: null, width: x.w, height: x.h, points: x.points ?? {} } : null);
  const fitSessions: FitSession[] = (fits ?? []).filter((f) => onGarage.has(f.bike_id)).map((f) => {
    const pj = (f.points_json ?? {}) as { p6h?: StoredPhoto; p3h?: StoredPhoto };
    return {
      id: f.id, bike_id: f.bike_id, created_at: f.created_at, status: f.statut, crank_mm: Number(f.crank_mm),
      p6h: photo(pj.p6h), p3h: photo(pj.p3h), after_uri: null, saddle_tilt_deg: num(f.inclinaison_selle_deg),
    };
  });
  return { profile, bikes: garage, fitSessions };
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

  // Études posturales : on envoie les points et les résultats, pas les photos.
  const fits = s.fitSessions.filter((f) => keep.includes(f.bike_id));
  const rows = fits.map((f) => {
    const a = analyze({ photos: { p6h: f.p6h ?? undefined, p3h: f.p3h ?? undefined }, crankMm: f.crank_mm, rider: s.profile });
    const pj = (x: FitSession['p6h']) => (x ? { w: x.width, h: x.height, points: x.points } : undefined);
    return {
      id: f.id, user_id: userId, bike_id: f.bike_id, statut: f.status, crank_mm: f.crank_mm, created_at: f.created_at,
      points_json: { p6h: pj(f.p6h), p3h: pj(f.p3h) }, angles_detectes_json: { angles: a.angles, kops: a.kops },
      recommandations_mm_json: a.recommendations, inclinaison_selle_deg: f.saddle_tilt_deg,
      engine_version: FIT_ENGINE_VERSION, updated_at: new Date().toISOString(),
    };
  });
  if (rows.length) {
    const { error } = await sb.from('bike_fit_session').upsert(rows);
    if (error && !missingTable(error)) throw error;
    if (missingTable(error)) return;
  }
  let delFit = sb.from('bike_fit_session').delete().eq('user_id', userId);
  if (rows.length) delFit = delFit.not('id', 'in', `(${rows.map((r) => r.id).join(',')})`);
  const { error: e6 } = await delFit;
  if (e6 && !missingTable(e6)) throw e6;
}
