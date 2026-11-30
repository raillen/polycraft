import { buildHiveHouse } from '../building/hive-house';
import type { AssemblyResult, FamilyContext } from '../core/asset-family';

export function assembleHive(context: FamilyContext): AssemblyResult {
  const hive = context.parameters.hive;
  if (!hive) throw new Error('Família casa-colmeia sem parâmetros.');
  buildHiveHouse(context, hive, context.createMaterial);
  return {
    facadeAdjustments: [],
    diagnostics: { floors: [], roof: { footprints: [], adjustments: [], sample: () => undefined, baseY: 0, offsetZ: 0 } },
  };
}
