import { buildBarnParts } from '../components/barn-parts';
import type { AssemblyResult, FamilyContext } from '../core/asset-family';
import { assembleRectangular } from './rectangular';

// Celeiro: volume amplo, cobertura gambrel, portão, porta do feno e silo.
export function assembleBarn(context: FamilyContext): AssemblyResult {
  const result = assembleRectangular(context);
  buildBarnParts(context);
  return result;
}