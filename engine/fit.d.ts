// Types du moteur d'étude posturale (fit.js reste en JS pur, comme compat.js).
export type PointKey = 'epaule' | 'coude' | 'poignet' | 'hanche' | 'genou' | 'cheville' | 'axe_pedalier' | 'axe_pedale';
export interface Pt { x: number; y: number }
export type Points = Partial<Record<PointKey, Pt>>;
export type AngleKey = 'genou' | 'dos' | 'epaule' | 'coude';
export type RangeStatus = 'ok' | 'bas' | 'haut';
export interface AngleResult { value: number; range: [number, number]; status: RangeStatus }
export type RecoCode = 'hauteur_selle' | 'recul_selle' | 'hauteur_cintre' | 'potence' | 'cales';
export interface Recommendation {
  code: RecoCode;
  label: string;
  deltaMm: number | null;
  action: 'ok' | 'monter' | 'descendre' | 'reculer' | 'avancer' | 'allonger' | 'raccourcir' | 'a_verifier';
  why: string;
  note?: string;
  compensation?: number;
}
export interface Rider { goal?: string | null; main_practice?: string | null; flexibility?: string | null; inseam_cm?: number | null }
export interface Targets { genou: [number, number]; dos: [number, number]; epaule: [number, number]; coude: [number, number]; kops_mm: [number, number] }
export interface FitAnalysis {
  angles: Partial<Record<AngleKey, AngleResult>>;
  kops: { offsetMm: number; range: [number, number]; status: RangeStatus } | null;
  recommendations: Recommendation[];
  warnings: string[];
  scaleMmPerPx: number | null;
  targets: Targets;
}

export const FIT_ENGINE_VERSION: string;
export const POINTS_6H: PointKey[];
export const POINTS_3H: PointKey[];
export const POINT_LABEL: Record<PointKey, string>;
export const POINT_HINT: Record<PointKey, string>;
export const SETBACK_TO_HEIGHT: number;
export const COCKPIT_MAX_MM: number;
export function angleAt(a: Pt, b: Pt, c: Pt): number;
export function inclination(a: Pt, b: Pt): number;
export function targets(rider?: Rider): Targets;
export function saddleHeightFromInseam(inseamCm: number | null | undefined, crankMm?: number): { lemond_mm: number; hamley_mm: number; min_mm: number; max_mm: number } | null;
export function saddleTiltRange(practice?: string | null): [number, number];
export function tiltStatus(deg: number, range: [number, number]): RangeStatus | 'inconnu';
export function tiltFromGravity(g: { x: number; y: number; z: number }, axis?: 'pitch' | 'roll'): number;
export function smooth(prev: number, next: number, alpha?: number): number;
export function symmetry(left: number, right: number, tolerance?: number): { diff: number; status: 'ok' | 'ecart'; higher: 'gauche' | 'droite' | null } | null;
export function analyze(input: { photos: { p6h?: { points: Points }; p3h?: { points: Points } }; crankMm?: number; rider?: Rider }): FitAnalysis;
