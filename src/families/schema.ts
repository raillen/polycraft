import type { BuildingParameters } from '../model/parameters';

// Controles declarados por família. A UI é renderizada a partir destes schemas,
// não de markup fixo. O mesmo schema alimenta o registro de comandos da P0.
export interface NumberControl {
  kind: 'number';
  id: string;
  label: string;
  group?: string;
  min: number;
  max: number;
  step: number;
  read(parameters: BuildingParameters): number;
  write(parameters: BuildingParameters, value: number): BuildingParameters;
}

export interface SelectControl {
  kind: 'select';
  id: string;
  label: string;
  group?: string;
  options: readonly { value: string; label: string }[];
  read(parameters: BuildingParameters): string;
  write(parameters: BuildingParameters, value: string): BuildingParameters;
}

export interface ToggleControl {
  kind: 'toggle';
  id: string;
  label: string;
  group?: string;
  read(parameters: BuildingParameters): boolean;
  write(parameters: BuildingParameters, value: boolean): BuildingParameters;
}

export type FamilyControl = NumberControl | SelectControl | ToggleControl;

export interface FamilySchema {
  id: string;
  controls: readonly FamilyControl[];
}