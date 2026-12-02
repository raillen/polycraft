import { ExtrudeGeometry, Path, Shape, Vector2 } from 'three';
import polygonClipping from 'polygon-clipping';
import type { MultiPolygon, Pair, Polygon } from 'polygon-clipping';
import { resolveHouseShape } from '../model/architecture';
import type { ArchitectureOptions, FoundationShape } from '../model/architecture';
import type { BuildingParameters } from '../model/parameters';
import type { OrthogonalRoofPoint } from './concave-roof';
import { createBeveledBox } from './geometry';
import { createPerimeterSlab, getRoomFootprint } from './floor-surfaces';

export interface AxisAlignedRect {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}

export interface HouseWing {
  readonly id: 'left' | 'right';
  readonly attachedSide: 'left' | 'right';
  readonly rect: AxisAlignedRect;
}

export interface FoundationPlan {
  readonly shape: FoundationShape;
  readonly coreRect: AxisAlignedRect;
  readonly wings: readonly HouseWing[];
  /** Exact wall-footprint rectangles: core volume plus any attached L, T, or U wings. */
  readonly houseRectangles: readonly AxisAlignedRect[];
  /** Foundation plinth rectangles expanded outward from the wall footprint by baseMargin. */
  readonly rectangles: readonly AxisAlignedRect[];
  readonly bounds: AxisAlignedRect;
  /** Extra forward projection beyond depth/2 directly in front of the entrance door. */
  readonly entranceFrontProjection: number;
  /** Checks whether a 2D point (x, z) lies inside or within `margin` meters of any foundation wing. */
  readonly overlapsPoint: (x: number, z: number, margin?: number) => boolean;
}

const baseMargin = 0.14;
const ledgeExtraMargin = 0.03;

/**
 * Computes the unified architectural footprint for rectangle, L, T, and U houses.
 * Foundation, exterior walls/wings, floor trims, and roof all derive from this single plan.
 */
export function getFoundationPlan(
  parameters: BuildingParameters,
  architecture: ArchitectureOptions,
): FoundationPlan {
  const { width, depth } = parameters;
  const shape: FoundationShape = architecture.foundationShape !== 'rectangle'
    ? architecture.foundationShape
    : resolveHouseShape(parameters);
  const halfW = width / 2;
  const halfD = depth / 2;
  const coreRect: AxisAlignedRect = { minX: -halfW, maxX: halfW, minZ: -halfD, maxZ: halfD };
  const wings = buildHouseWings(shape, width, depth);
  const houseRectangles: AxisAlignedRect[] = [coreRect, ...wings.map(wing => wing.rect)];
  const rectangles = houseRectangles.map(rect => expandRect(rect, baseMargin));

  const bounds = rectangles.reduce<AxisAlignedRect>(
    (acc, rect) => ({
      minX: Math.min(acc.minX, rect.minX),
      maxX: Math.max(acc.maxX, rect.maxX),
      minZ: Math.min(acc.minZ, rect.minZ),
      maxZ: Math.max(acc.maxZ, rect.maxZ),
    }),
    rectangles[0]!,
  );

  // Because L, T, and U wings attach laterally to the core, the core front entrance wall
  // always remains clear directly in front of the door.
  const entranceFrontProjection = 0;

  const overlapsPoint = (x: number, z: number, margin = 0) =>
    rectangles.some(
      rect =>
        x >= rect.minX - margin
        && x <= rect.maxX + margin
        && z >= rect.minZ - margin
        && z <= rect.maxZ + margin,
    );

  return {
    shape,
    coreRect,
    wings,
    houseRectangles,
    rectangles,
    bounds,
    entranceFrontProjection,
    overlapsPoint,
  };
}

function buildHouseWings(shape: FoundationShape, width: number, depth: number): HouseWing[] {
  if (shape === 'rectangle') return [];
  const halfW = width / 2;
  const halfD = depth / 2;
  const sideWingWidth = Math.max(2.4, Math.min(3.8, width * 0.46));
  const frontWingDepth = Math.max(2.4, Math.min(3.8, depth * 0.6));

  if (shape === 'lShape') {
    return [
      {
        id: 'left',
        attachedSide: 'left',
        rect: {
          minX: -halfW - sideWingWidth,
          maxX: -halfW,
          minZ: -halfD,
          maxZ: halfD + frontWingDepth,
        },
      },
    ];
  }

  if (shape === 'tShape') {
    const rearBarDepth = Math.max(2.2, Math.min(depth * 0.56, depth - 1.75));
    const wingFrontZ = -halfD + rearBarDepth;
    return [
      {
        id: 'left',
        attachedSide: 'left',
        rect: {
          minX: -halfW - sideWingWidth,
          maxX: -halfW,
          minZ: -halfD,
          maxZ: wingFrontZ,
        },
      },
      {
        id: 'right',
        attachedSide: 'right',
        rect: {
          minX: halfW,
          maxX: halfW + sideWingWidth,
          minZ: -halfD,
          maxZ: wingFrontZ,
        },
      },
    ];
  }

  // uShape: symmetric left and right wings framing an open front entrance courtyard.
  return [
    {
      id: 'left',
      attachedSide: 'left',
      rect: {
        minX: -halfW - sideWingWidth,
        maxX: -halfW,
        minZ: -halfD,
        maxZ: halfD + frontWingDepth,
      },
    },
    {
      id: 'right',
      attachedSide: 'right',
      rect: {
        minX: halfW,
        maxX: halfW + sideWingWidth,
        minZ: -halfD,
        maxZ: halfD + frontWingDepth,
      },
    },
  ];
}

/**
 * Returns the exact ordered orthogonal polygon (clockwise in X/Z) of the house plan
 * offset outward by `margin` meters (negative values inset the outline uniformly).
 */
export function getHousePlanOutline(plan: FoundationPlan, margin: number): OrthogonalRoofPoint[] {
  const { coreRect, wings, shape } = plan;
  if (shape === 'rectangle' || wings.length === 0) {
    const left = coreRect.minX - margin;
    const right = coreRect.maxX + margin;
    const rear = coreRect.minZ - margin;
    const front = coreRect.maxZ + margin;
    return [[left, rear], [right, rear], [right, front], [left, front]];
  }

  const leftWing = wings.find(wing => wing.id === 'left')!;
  const rightWing = wings.find(wing => wing.id === 'right');

  if (shape === 'lShape') {
    const left = leftWing.rect.minX - margin;
    const innerX = Math.min(coreRect.maxX - 0.35, coreRect.minX + margin);
    const right = coreRect.maxX + margin;
    const rear = coreRect.minZ - margin;
    const coreFront = coreRect.maxZ + margin;
    const wingFront = leftWing.rect.maxZ + margin;
    return [
      [left, rear],
      [right, rear],
      [right, coreFront],
      [innerX, coreFront],
      [innerX, wingFront],
      [left, wingFront],
    ];
  }

  if (shape === 'tShape' && rightWing) {
    const left = leftWing.rect.minX - margin;
    const right = rightWing.rect.maxX + margin;
    const rear = coreRect.minZ - margin;
    const front = coreRect.maxZ + margin;
    const shoulder = Math.min(front - 0.35, leftWing.rect.maxZ + margin);
    const stemLeft = coreRect.minX - margin;
    const stemRight = coreRect.maxX + margin;
    return [
      [left, rear],
      [right, rear],
      [right, shoulder],
      [stemRight, shoulder],
      [stemRight, front],
      [stemLeft, front],
      [stemLeft, shoulder],
      [left, shoulder],
    ];
  }

  // uShape
  const effectiveRight = rightWing ?? leftWing;
  const left = leftWing.rect.minX - margin;
  const right = effectiveRight.rect.maxX + margin;
  const rear = coreRect.minZ - margin;
  const front = leftWing.rect.maxZ + margin;
  const courtyardZ = coreRect.maxZ + margin;
  const maxInnerInset = (coreRect.maxX - coreRect.minX) * 0.42;
  const clampedMargin = Math.min(margin, maxInnerInset);
  const innerLeft = coreRect.minX + clampedMargin;
  const innerRight = coreRect.maxX - clampedMargin;
  return [
    [left, rear],
    [right, rear],
    [right, front],
    [innerRight, front],
    [innerRight, courtyardZ],
    [innerLeft, courtyardZ],
    [innerLeft, front],
    [left, front],
  ];
}

export function createFoundationBodyGeometry(plan: FoundationPlan, height: number): ExtrudeGeometry | ReturnType<typeof createBeveledBox> {
  if (plan.shape === 'rectangle') {
    const width = plan.bounds.maxX - plan.bounds.minX;
    const depth = plan.bounds.maxZ - plan.bounds.minZ;
    return createBeveledBox(width, height, depth, 0.03);
  }
  return createPlanSlabGeometry(plan, baseMargin, height, 0.03);
}

export function createFoundationLedgeGeometry(
  plan: FoundationPlan,
  parameters: BuildingParameters,
  hasInterior: boolean,
): ExtrudeGeometry | ReturnType<typeof createBeveledBox> {
  const ledgeHeight = 0.07;
  const bevel = 0.02;
  const room = hasInterior ? getRoomFootprint({ width: parameters.width, depth: parameters.depth }) : undefined;

  if (plan.shape === 'rectangle') {
    const width = plan.bounds.maxX - plan.bounds.minX + ledgeExtraMargin * 2;
    const depth = plan.bounds.maxZ - plan.bounds.minZ + ledgeExtraMargin * 2;
    return room
      ? createPerimeterSlab({ width, depth }, room, ledgeHeight, bevel)
      : createBeveledBox(width, ledgeHeight, depth, bevel);
  }

  return createPlanSlabGeometry(plan, baseMargin + ledgeExtraMargin, ledgeHeight, bevel, room);
}

/**
 * Extrudes a solid watertight slab following the exact L, T, or U house plan offset by `margin`.
 */
export function createPlanSlabGeometry(
  plan: FoundationPlan,
  margin: number,
  height: number,
  bevel: number,
  cutoutRoom?: { width: number; depth: number },
): ExtrudeGeometry {
  const inset = Math.min(bevel, height * 0.22);
  const outerOutline = getHousePlanOutline(plan, margin - inset);
  let merged: MultiPolygon = [outlineToPolygon(outerOutline)];
  if (cutoutRoom) {
    const halfW = cutoutRoom.width / 2;
    const halfD = cutoutRoom.depth / 2;
    const roomPoly = rectToPolygon({ minX: -halfW, maxX: halfW, minZ: -halfD, maxZ: halfD });
    merged = polygonClipping.difference(merged, roomPoly);
  }
  return extrudeMultiPolygon(merged, height, inset);
}

/**
 * Extrudes a hollow perimeter ring (e.g. flat-roof parapet or coping) following the exact L, T, or U house plan.
 */
export function createPlanRingGeometry(
  plan: FoundationPlan,
  outerMargin: number,
  ringThickness: number,
  height: number,
  bevel: number,
): ExtrudeGeometry {
  const inset = Math.min(bevel, height * 0.22, ringThickness * 0.22);
  const outerPoly = outlineToPolygon(getHousePlanOutline(plan, outerMargin - inset));
  const innerPoly = outlineToPolygon(getHousePlanOutline(plan, outerMargin - ringThickness + inset));
  const ring = polygonClipping.difference(outerPoly, innerPoly);
  return extrudeMultiPolygon(ring, height, inset);
}

function extrudeMultiPolygon(merged: MultiPolygon, height: number, inset: number): ExtrudeGeometry {
  const shapes = merged.flatMap(([outer, ...holes]) => {
    if (!outer) return [];
    const shape = new Shape(toShapePoints(outer));
    for (const hole of holes) shape.holes.push(new Path(toShapePoints(hole)));
    return shape;
  });

  const coreHeight = Math.max(0.02, height - inset * 2);
  const geometry = new ExtrudeGeometry(shapes, {
    depth: coreHeight,
    bevelEnabled: inset > 0,
    bevelSegments: 1,
    bevelThickness: inset,
    bevelSize: inset,
  });
  // Map 2D shape (x, -z) + extrusion along +Z into world (x, y, z) centered vertically at y=0.
  geometry.translate(0, 0, -coreHeight / 2);
  geometry.rotateX(-Math.PI / 2);
  geometry.computeVertexNormals();
  return geometry;
}

function expandRect(rect: AxisAlignedRect, margin: number): AxisAlignedRect {
  return {
    minX: rect.minX - margin,
    maxX: rect.maxX + margin,
    minZ: rect.minZ - margin,
    maxZ: rect.maxZ + margin,
  };
}

function outlineToPolygon(outline: readonly OrthogonalRoofPoint[]): Polygon {
  // Shape Y = -worldZ so that rotateX(-PI/2) maps worldZ = -shapeY accurately.
  const ring: Pair[] = outline.map(([x, z]) => [x, -z]);
  const first = ring[0];
  if (first) ring.push([first[0], first[1]]);
  return [ring];
}

function rectToPolygon(rect: AxisAlignedRect): Polygon {
  const yFront = -rect.maxZ;
  const yBack = -rect.minZ;
  return [[[rect.minX, yFront], [rect.maxX, yFront], [rect.maxX, yBack], [rect.minX, yBack], [rect.minX, yFront]]];
}

function toShapePoints(ring: Pair[]): Vector2[] {
  return ring.slice(0, -1).map(([x, y]) => new Vector2(x, y));
}
