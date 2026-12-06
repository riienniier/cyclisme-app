// Données embarquées (V1 hors ligne). Plus tard : mêmes formes lues depuis Supabase
// (tables bike_model, bike_model_interface, bike_model_component, product, upgrade_offer).
import refJson from '../../engine/data/referentiel.json';
import nicasioJson from '../../engine/data/marin-nicasio-2-2025.json';
import exempleJson from '../../engine/data/catalogue-pieces-exemple.json';
import expertJson from '../../engine/data/catalogue-nicasio-fiche-expert.json';
import type { EngineBike, Field, Product, Referentiel } from '../../engine/compat';

export const ref = refJson as unknown as Referentiel;

export interface BikeModel {
  key: string;
  brand: string;
  name: string;
  model_year: number;
  category: string;
  frame_material?: string;
  msrp_usd?: number;
  source_url?: string;
  sizes: string[];
  interfaces: Record<string, Field>;
  components: { slot: string; label: string; weight_g?: number | null; interfaces: Record<string, Field> }[];
}

export const BIKE_MODELS: BikeModel[] = [
  { key: 'marin-nicasio-2-2025', ...(nicasioJson as unknown as Omit<BikeModel, 'key'>) },
];
export const modelByKey = (k: string) => BIKE_MODELS.find((m) => m.key === k);

export type CatalogueSource = 'expert' | 'exemple';
export const PRODUCTS: (Product & { source: CatalogueSource })[] = [
  ...(expertJson as unknown as { products: Product[] }).products.map((p) => ({ ...p, source: 'expert' as const })),
  ...(exempleJson as unknown as { products: Product[] }).products.map((p) => ({ ...p, source: 'exemple' as const })),
];
export const productById = (id: string) => PRODUCTS.find((p) => p.id === id);
export const MERCHANTS = (exempleJson as unknown as { merchants: { id: string; name: string }[] }).merchants;

export type Overrides = Record<string, unknown>;

// Équivalent app de engine/load.js#loadNicasio : applique les saisies de l'utilisateur
// (provenance « saisie ») par-dessus la fiche catalogue.
export function buildEngineBike(model: BikeModel, overrides: Overrides = {}, componentOverrides: Record<string, Overrides> = {}): EngineBike {
  const interfaces: Record<string, Field> = { ...model.interfaces };
  for (const [k, v] of Object.entries(overrides)) interfaces[k] = { value: v, provenance: 'saisie' };
  const components = model.components.map((c) => {
    const ifs = { ...c.interfaces };
    for (const [k, v] of Object.entries(componentOverrides[c.slot] ?? {})) ifs[k] = { value: v, provenance: 'saisie' };
    return { ...c, interfaces: ifs };
  });
  return { label: `${model.brand} ${model.name}`, interfaces, components };
}

// ---- Libellés -------------------------------------------------------------
type IKey = { key: string; label_fr: string; unit?: string; value_type: string };
const IKEYS = (refJson as unknown as { interface_keys: IKey[] }).interface_keys;

export const keyLabel = (k: string) => IKEYS.find((x) => x.key === k)?.label_fr ?? k;
export const standardLabel = (code: string) => ref.standards.find((s) => s.code === code)?.label_fr ?? code;

export function formatValue(key: string, value: unknown): string {
  if (value === null || value === undefined) return 'n.c.';
  if (Array.isArray(value)) return value.map((v) => formatValue(key, v)).join(' · ');
  if (typeof value === 'boolean') return value ? 'Oui' : 'Non';
  if (typeof value === 'number') {
    const unit = IKEYS.find((x) => x.key === key)?.unit;
    return unit ? `${value} ${unit}` : String(value);
  }
  return standardLabel(String(value));
}

export const PROVENANCE_LABEL: Record<string, string> = {
  constructeur: 'Constructeur',
  expert: 'Fiche expert',
  deduit: 'Déduit · à vérifier',
  saisie: 'Votre saisie',
  mesure: 'Mesuré',
  atelier: 'Atelier',
  communaute: 'Communauté',
  inconnu: 'Inconnu',
};

export const CATEGORY_LABEL: Record<string, string> = {
  wheelset: 'Roues',
  tire: 'Pneus',
  cassette: 'Cassettes',
  chain: 'Chaînes',
  rotor: 'Disques',
  brake_pads: 'Plaquettes',
  brake_caliper: 'Étriers',
  bottom_bracket: 'Boîtiers de pédalier',
  groupset: 'Groupes',
  seatpost: 'Tiges de selle',
  handlebar: 'Cintres',
  stem: 'Potences',
  saddle: 'Selles',
};

export const SLOT_LABEL: Record<string, string> = {
  wheelset: 'Roues', tire_front: 'Pneu avant', tire_rear: 'Pneu arrière', cassette: 'Cassette', chain: 'Chaîne',
  rotors: 'Disques', bottom_bracket: 'Boîtier de pédalier', seatpost: 'Tige de selle', handlebar: 'Cintre',
  stem: 'Potence', saddle: 'Selle',
};

// Interfaces mises en avant sur la fiche vélo, dans l'ordre d'atelier.
export const SPEC_ORDER = [
  'front_axle', 'rear_axle', 'wheel_bsd', 'max_tire_mm_622', 'max_tire_mm_622_tolerance', 'max_tire_mm_584',
  'brake_type', 'caliper_mount_front', 'caliper_mount_rear', 'brake_pad', 'max_rotor_front_mm', 'max_rotor_rear_mm',
  'rear_speeds', 'rd_max_cog', 'rd_max_cog_tolerance', 'bb_shell', 'crank_spindle_mm', 'seatpost_mm',
  'handlebar_clamp_mm', 'steerer_mm', 'udh',
];
