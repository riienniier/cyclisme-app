import { useMemo } from 'react';
import { evaluate, type EvalResult, type Product } from '../../engine/compat';
import { PRODUCTS, ref, type CatalogueSource } from './catalog';
import { useAppState } from '../state/AppState';

export type Evaluated = { product: Product & { source: CatalogueSource }; result: EvalResult };

// Évalue tout le catalogue embarqué pour un vélo du garage (calcul local, instantané).
export function useEvaluations(bikeId: string | null | undefined): Evaluated[] {
  const { engineBike, bikes } = useAppState();
  return useMemo(() => {
    const bike = bikeId ? engineBike(bikeId) : null;
    if (!bike) return [];
    return PRODUCTS.map((product) => ({ product, result: evaluate(bike, product, ref) }));
    // bikes : recalcul quand une surcharge change
  }, [bikeId, engineBike, bikes]);
}
