import type { ArchitectureOptions } from './architecture';
import type { BuildingParameters } from './parameters';
import type { FacadeSide } from './window-layout';

export interface FacadeWindowOptions {
  shutters: ArchitectureOptions['shutters'];
  hasFlowerBoxes: boolean;
  windowGlow: boolean;
}

export type FacadeWindowOverrides = Readonly<Partial<Record<FacadeSide, Readonly<Partial<FacadeWindowOptions>>>>>;

export function getFacadeWindowOptions(parameters: BuildingParameters, side: FacadeSide, shutters: ArchitectureOptions['shutters']) {
  const overrides = parameters.facadeWindowOptions?.[side];
  return {
    shutters: overrides?.shutters ?? shutters,
    hasFlowerBoxes: overrides?.hasFlowerBoxes ?? (side === 'front' && parameters.hasFlowerBoxes),
    windowGlow: overrides?.windowGlow,
  };
}

export function setFacadeWindowOption<Key extends keyof FacadeWindowOptions>(
  parameters: BuildingParameters, side: FacadeSide, key: Key, value: FacadeWindowOptions[Key] | undefined,
): BuildingParameters {
  const { facadeWindowOptions, ...base } = parameters;
  if (facadeWindowOptions?.[side]?.[key] === value) return parameters;
  const updatedSide = { ...facadeWindowOptions?.[side] };
  const updatedOptions = { ...facadeWindowOptions };
  if (value === undefined) delete updatedSide[key];
  else updatedSide[key] = value;
  if (Object.keys(updatedSide).length === 0) delete updatedOptions[side];
  else updatedOptions[side] = updatedSide;
  return Object.keys(updatedOptions).length === 0 ? base : { ...base, facadeWindowOptions: updatedOptions };
}
