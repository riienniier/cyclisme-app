import type { Skin } from '../tokens';
import { chalkCarbon } from './chalkCarbon';
import { classicBrevet } from './classicBrevet';
import { nightRide } from './nightRide';

export const SKINS: Record<string, Skin> = {
  [chalkCarbon.code]: chalkCarbon,
  [nightRide.code]: nightRide,
  [classicBrevet.code]: classicBrevet,
};
export const DEFAULT_SKIN = chalkCarbon.code;
export const skinFor = (code?: string | null): Skin => SKINS[code ?? ''] ?? chalkCarbon;
