import type { BuildingDiagnostics } from '../building/diagnostics';
import type { CreateMaterial } from '../building/materials';
import type { BuildingContext } from '../building/parts';
import type { BayWindowAdjustment } from '../building/wall-layout';
import type { BuildingParameters } from '../model/parameters';

// Contexto estável compartilhado por todas as famílias de arquétipo.
export interface FamilyContext extends BuildingContext {
  createMaterial: CreateMaterial;
  isNight: boolean;
}

export interface AssemblyResult {
  facadeAdjustments: BayWindowAdjustment[];
  diagnostics: BuildingDiagnostics;
}

// Contrato de uma família de arquétipo. O núcleo não conhece famílias concretas;
// cada família se registra e decide se reconhece os parâmetros.
export interface AssetFamily {
  id: string;
  name: string;
  matches(parameters: BuildingParameters): boolean;
  assemble(context: FamilyContext): AssemblyResult;
}

const families: AssetFamily[] = [];

export function registerAssetFamily(family: AssetFamily) {
  if (families.some(existing => existing.id === family.id)) {
    throw new Error(`Família já registrada: ${family.id}`);
  }
  families.push(family);
}

export function resolveAssetFamily(parameters: BuildingParameters): AssetFamily {
  const family = families.find(candidate => candidate.matches(parameters));
  if (!family) throw new Error('Nenhuma família de arquétipo reconhece os parâmetros.');
  return family;
}

export function getAssetFamilyById(familyId: string): AssetFamily | undefined {
  return families.find(candidate => candidate.id === familyId);
}

export function resolveAssetFamilyById(familyId: string): AssetFamily {
  const family = getAssetFamilyById(familyId);
  if (!family) {
    throw new Error(`Família de arquétipo desconhecida: ${familyId}`);
  }
  return family;
}

export function listAssetFamilies(): readonly AssetFamily[] {
  return [...families];
}