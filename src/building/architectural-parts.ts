import * as Three from 'three';
import { createBeveledBox } from './geometry';
import type { Coordinates } from './geometry';
import type { BuildingContext } from './parts';

export function createPlacedGroup(context: BuildingContext, position: Coordinates, rotationY = 0): BuildingContext {
  const buildingGroup = new Three.Group();
  buildingGroup.position.set(...position);
  buildingGroup.rotation.y = rotationY;
  context.buildingGroup.add(buildingGroup);
  return { ...context, buildingGroup };
}

export function placeBox(
  context: BuildingContext,
  name: string,
  material: Three.Material,
  dimensions: Coordinates,
  position: Coordinates,
  rotation?: Coordinates,
) {
  return context.addPart(context.buildingGroup, createBeveledBox(...dimensions, 0.012), material, position, rotation, name);
}

export function placeBeam(
  context: BuildingContext,
  name: string,
  material: Three.Material,
  start: Coordinates,
  end: Coordinates,
  thickness: number,
) {
  const startPoint = new Three.Vector3(...start);
  const endPoint = new Three.Vector3(...end);
  const direction = endPoint.clone().sub(startPoint);
  const midpoint = startPoint.addScaledVector(direction, 0.5);
  const beam = placeBox(context, name, material, [thickness, direction.length(), thickness], midpoint.toArray());
  beam.quaternion.setFromUnitVectors(new Three.Vector3(0, 1, 0), direction.normalize());
}
