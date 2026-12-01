import type { Skin } from '../tokens';
import { chalkCarbon } from './chalkCarbon';
import { nightRide } from './nightRide';

export const SKINS: Record<string, Skin> = {
  [chalkCarbon.code]: chalkCarbon,
  [nightRide.code]: nightRide,
};
export const DEFAULT_SKIN = chalkCarbon.code;
export const skinFor = (code?: string | null): Skin => SKINS[code ?? ''] ?? chalkCarbon;
