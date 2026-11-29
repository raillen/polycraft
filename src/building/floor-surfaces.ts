import { ExtrudeGeometry, Path, Shape, Vector2 } from 'three';
import type { Material } from 'three';
import polygonClipping from 'polygon-clipping';
import type { Pair, Polygon } from 'polygon-clipping';
import { createBeveledBox } from './geometry';
import type { BuildingContext, FloorPlacement } from './parts';

interface Footprint {
  width: number;
  depth: number;
  offsetZ?: number;
}

export function getRoomFootprint({ width, depth, offsetZ }: Footprint) {
  const wallInset = 0.12;
  return { width: width - wallInset * 2, depth: depth - wallInset * 2, offsetZ };
}

export function buildInteriorSurfaces(context: BuildingContext, floor: FloorPlacement, ceiling: Material) {
  const { addPart, buildingGroup, materials, parameters: { floorHeight } } = context;
  const { width, depth, baseY } = floor;
  // The finish covers the structural joint while its edges stay inside the wall.
  const finishInset = 0.04;
  addPart(buildingGroup, createBeveledBox(width - finishInset * 2, 0.08, depth - finishInset * 2, 0.012),
    materials.woodAccent, [0, baseY - 0.032, 0], undefined, 'InteriorFloor');
  addPart(buildingGroup, createBeveledBox(width - finishInset * 2, 0.09, depth - finishInset * 2, 0.012),
    ceiling, [0, baseY + floorHeight - 0.045, 0], undefined, 'InteriorCeiling');
}

export function createPerimeterSlab(outside: Footprint, room: Footprint, height: number, bevel: number) {
  const inset = Math.min(bevel, height * 0.2);
  const outerCore = { width: outside.width - inset * 2, depth: outside.depth - inset * 2 };
  const contours = polygonClipping.difference(rectangle(outerCore), rectangle(room));
  const shapes = contours.flatMap(([outer, ...holes]) => {
    if (!outer) return [];
    const shape = new Shape(toShapePoints(outer));
    for (const hole of holes) shape.holes.push(new Path(toShapePoints(hole)));
    return shape;
  });
  const coreHeight = height - inset * 2;
  return new ExtrudeGeometry(shapes, {
    depth: coreHeight, bevelEnabled: inset > 0, bevelSegments: 1, bevelThickness: inset, bevelSize: inset,
  }).translate(0, 0, -coreHeight / 2).rotateX(-Math.PI / 2);
}

function rectangle({ width, depth, offsetZ = 0 }: Footprint): Polygon {
  const halfWidth = width / 2;
  const front = -offsetZ - depth / 2;
  const back = -offsetZ + depth / 2;
  return [[[-halfWidth, front], [halfWidth, front], [halfWidth, back], [-halfWidth, back]]];
}

function toShapePoints(ring: Pair[]) {
  return ring.slice(0, -1).map(([horizontal, longitudinal]) => new Vector2(horizontal, longitudinal));
}
