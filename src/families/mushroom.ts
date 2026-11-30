import { buildMushroomHouse } from '../building/mushroom-house';
import type { AssemblyResult, FamilyContext } from '../core/asset-family';

export function assembleMushroom(context: FamilyContext): AssemblyResult {
  const mushroom = context.parameters.mushroom;
  if (!mushroom) throw new Error('Família orgânica sem parâmetros.');
  buildMushroomHouse(context, mushroom, context.createMaterial, context.isNight);
  return {
    facadeAdjustments: [],
    diagnostics: { floors: [], roof: { footprints: [], adjustments: [], sample: () => undefined, baseY: 0, offsetZ: 0 } },
  };
}