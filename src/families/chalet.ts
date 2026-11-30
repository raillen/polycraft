import type { AssemblyResult, FamilyContext } from '../core/asset-family';
import { assembleRectangular } from './rectangular';

// O chalé compõe a montagem retangular e adiciona recursos próprios
// (telhado A-frame, beirais, cumeeira e postes de varanda) via parâmetros.
export function assembleChalet(context: FamilyContext): AssemblyResult {
  return assembleRectangular(context);
}