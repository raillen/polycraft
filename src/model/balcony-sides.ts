import type { BuildingParameters } from './parameters';
import { facadeSides } from './window-layout';
import type { FacadeSide } from './window-layout';

const legacySides: Record<BuildingParameters['balconyType'], readonly FacadeSide[]> = {
  none: [],
  front: ['front'],
  side: ['right'],
  wrap: ['front', 'right'],
};

export function setBalconySidesEnabled(parameters: BuildingParameters, enabled: boolean): BuildingParameters {
  const { balconySides, ...legacy } = parameters;
  if (enabled) return balconySides ? parameters : { ...legacy, balconySides: [...legacySides[legacy.balconyType]] };
  return balconySides ? legacy : parameters;
}

export function setBalconySide(parameters: BuildingParameters, side: FacadeSide, enabled: boolean): BuildingParameters {
  if (!parameters.balconySides || parameters.balconySides.includes(side) === enabled) return parameters;
  const balconySides = facadeSides.filter(candidate => candidate === side ? enabled : parameters.balconySides?.includes(candidate));
  return { ...parameters, balconySides };
}

export function hasBalconySelection(parameters: BuildingParameters) {
  return parameters.balconySides ? parameters.balconySides.length > 0 : parameters.balconyType !== 'none';
}

export function hasGroundBalcony(parameters: BuildingParameters) {
  return parameters.balconySides ? parameters.balconySides.includes('front') : parameters.balconyType !== 'none';
}
