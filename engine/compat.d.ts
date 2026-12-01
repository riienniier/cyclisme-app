// Types du moteur de compatibilité (compat.js reste en JS pur pour tourner partout :
// app Expo, Node, Edge Function Supabase).
export type Provenance = 'constructeur' | 'expert' | 'deduit' | 'saisie' | 'mesure' | 'atelier' | 'communaute' | 'inconnu';
export type Field<T = unknown> = { value: T | null; provenance: Provenance; note?: string };
export type Verdict = 'compatible' | 'sous_conditions' | 'incompatible' | 'inconnu';
export type RuleStatus = 'ok' | 'condition' | 'ko' | 'inconnu';

export interface BikeComponent {
  slot: string;
  label?: string;
  weight_g?: number | null;
  removed?: boolean;
  interfaces: Record<string, Field>;
}
export interface EngineBike {
  label: string;
  interfaces: Record<string, Field>;
  components: BikeComponent[];
}
export interface Offer { merchant: string; price_eur: number; promo_price_eur?: number; url?: string }
export interface Product {
  id: string;
  category: string;
  brand?: string;
  name: string;
  weight_g?: number | null;
  interfaces: Record<string, unknown>;
  offers?: Offer[];
  deduit?: string[];
  gains?: Record<string, string>;
}
export interface ExtraPart { part: string; cost_eur?: number }
export interface Check { rule: string; status: RuleStatus; message: string; extraPart?: ExtraPart }
export interface EvalResult {
  verdict: Verdict;
  checks: Check[];
  extraParts: ExtraPart[];
  weightDeltaG: number | null;
  engineVersion?: string;
}
export interface Recommendation {
  product: Product; offer: Offer; result: EvalResult; price: number;
  extraCostEur: number; discountPct: number; message: string;
}
export type Referentiel = {
  families: Record<string, string>;
  standards: { code: string; family: string; label_fr: string }[];
  adaptations: unknown[];
  [k: string]: unknown;
};

export const ENGINE_VERSION: string;
export const VERDICT_LABEL: Record<Verdict, string>;
export function evaluate(bike: EngineBike, product: Product, ref: Referentiel): EvalResult;
export function recommend(bike: EngineBike, products: Product[], ref: Referentiel, opts?: { budgetEur?: number }): Recommendation[];
export function bikeGet(bike: EngineBike, key: string): Field;
export function componentGet(bike: EngineBike, slot: string, key: string): Field;
export function bikeTagline(bike: EngineBike, ref: Referentiel): string;
export function alertMessage(bike: EngineBike, product: Product, offer: Offer, result: EvalResult, ref: Referentiel, discountPct: number): string;
