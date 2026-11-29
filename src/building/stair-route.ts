import type { StairPlan } from './stair-layout';
import type { ArchitectureOptions } from '../model/architecture';

export type StairLayout = ArchitectureOptions['stairLayout'];
type Point = readonly [x: number, z: number];

interface StairTread {
  center: Point;
  elevation: number;
  rotation: number;
  wedge?: { center: Point; start: number; end: number; inner: number; outer: number };
}

interface StairPlatform {
  center: Point;
  elevation: number;
  width: number;
  depth: number;
}

export interface StairRoute {
  treads: StairTread[];
  platforms: StairPlatform[];
  rails: [x: number, y: number, z: number][][];
  support?: Point;
}

export function getRouteTreadFootprint(tread: StairTread, width: number, depth: number) {
  const { center: [x, z], rotation, wedge } = tread;
  if (!wedge) {
    const horizontal = Math.abs(Math.sin(rotation)) > 0.5;
    const halfWidth = (horizontal ? depth + 0.022 : width) / 2;
    const halfDepth = (horizontal ? width : depth + 0.022) / 2;
    return { left: x - halfWidth, right: x + halfWidth, back: z - halfDepth, front: z + halfDepth };
  }
  const points = [wedge.start, wedge.end, (wedge.start + wedge.end) / 2].flatMap(angle =>
    [wedge.inner, wedge.outer].map(radius => [wedge.center[0] + Math.cos(angle) * radius,
      wedge.center[1] + Math.sin(angle) * radius] as const));
  return { left: Math.min(...points.map(point => point[0])), right: Math.max(...points.map(point => point[0])),
    back: Math.min(...points.map(point => point[1])), front: Math.max(...points.map(point => point[1])) };
}

export function createStairRoute(plan: StairPlan, width: number): StairRoute | undefined {
  if (plan.layout === 'spiral') return createSpiralRoute(plan, width);
  if (plan.layout !== 'corner' && plan.layout !== 'switchback') return undefined;
  const { centerX, rise, upperZ, direction, side, riserCount, treadDepth } = plan;
  const sign = side === 'right' ? 1 : -1;
  const frontCount = Math.floor((riserCount - 1) / 2);
  const rearCount = riserCount - 1 - frontCount;
  const riser = rise / riserCount;
  const midZ = upperZ + direction * (frontCount * treadDepth + width / 2);
  const midY = rise - frontCount * riser;
  const first = makeFlight([centerX, upperZ], [0, direction], frontCount, rise, riser, treadDepth, width);
  const isCorner = plan.layout === 'corner';
  const secondX = isCorner ? centerX + sign * width / 2 : centerX + sign * (width + 0.08);
  const secondStart: Point = [secondX, isCorner ? midZ : midZ - direction * width / 2];
  const secondDirection: Point = isCorner ? [sign, 0] : [0, -direction];
  const second = makeFlight(secondStart, secondDirection, rearCount, midY, riser, treadDepth, width);
  const endX = secondStart[0] + secondDirection[0] * (rearCount * treadDepth + width / 2);
  const endZ = secondStart[1] + secondDirection[1] * (rearCount * treadDepth + width / 2);
  const guards: StairRoute['rails'] = [];
  const innerEdge = centerX - sign * width / 2;
  const outerEdge = (isCorner ? centerX : secondX) + sign * width / 2;
  const nearEdge = midZ - direction * width / 2;
  const farEdge = midZ + direction * width / 2;
  const railY = midY + 0.88;
  guards.push([[innerEdge, railY, nearEdge], [innerEdge, railY, farEdge]],
    [[innerEdge, railY, farEdge], [outerEdge, railY, farEdge]]);
  if (!isCorner) guards.push([[outerEdge, railY, farEdge], [outerEdge, railY, nearEdge]]);
  return {
    treads: [...first.treads, ...second.treads],
    platforms: [
      { center: [isCorner ? centerX : (centerX + secondX) / 2, midZ], elevation: midY, width: isCorner ? width : width * 2 + 0.08, depth: width },
      { center: [endX, endZ], elevation: 0, width, depth: width },
    ],
    rails: [...first.rails, ...second.rails, ...guards],
  };
}

function makeFlight(origin: Point, forward: Point, count: number, rise: number, riser: number, depth: number, width: number) {
  const [x, z] = origin;
  const [forwardX, forwardZ] = forward;
  const treads: StairTread[] = Array.from({ length: count }, (_, index) => ({
    center: [x + forwardX * (index + 0.5) * depth, z + forwardZ * (index + 0.5) * depth],
    elevation: rise - (index + 1) * riser,
    rotation: Math.atan2(forwardX, forwardZ),
  }));
  const rails: StairRoute['rails'] = [-1, 1].map(side => {
    const edgeX = x + side * forwardZ * width / 2;
    const edgeZ = z - side * forwardX * width / 2;
    return [[edgeX, rise + 0.88, edgeZ], [edgeX + forwardX * count * depth, rise - count * riser + 0.88, edgeZ + forwardZ * count * depth]];
  });
  return { treads, rails };
}

function createSpiralRoute({ centerX, direction, side, upperZ, rise, riserCount }: StairPlan, width: number): StairRoute {
  const sign = side === 'right' ? 1 : -1;
  const radius = 0.76;
  const center: Point = [centerX + sign * radius, upperZ];
  const initial = side === 'right' ? Math.PI : 0;
  const step = -sign * direction * 0.44;
  const inner = 0.19;
  const outer = radius + width / 2;
  const elevationAt = (index: number) => rise * (1 - index / riserCount);
  const pointAt = (angle: number, distance: number): Point =>
    [center[0] + Math.cos(angle) * distance, center[1] + Math.sin(angle) * distance];
  const treads = Array.from({ length: riserCount - 1 }, (_, index): StairTread => {
    const start = initial + step * index;
    const end = start + step;
    return { center: pointAt((start + end) / 2, radius), elevation: elevationAt(index + 1), rotation: 0,
      wedge: { center, start, end, inner, outer } };
  });
  const rails: StairRoute['rails'] = [outer - 0.045].map(distance => Array.from({ length: riserCount }, (_, index) => {
    const [x, z] = pointAt(initial + step * index, distance);
    return [x, elevationAt(index) + 0.88, z];
  }));
  const lastAngle = initial + step * (riserCount - 1);
  const last = pointAt(lastAngle, radius);
  const platform: Point = [last[0] - Math.sin(lastAngle) * Math.sign(step) * 0.42, last[1] + Math.cos(lastAngle) * Math.sign(step) * 0.42];
  return { treads, platforms: [{ center: platform, elevation: 0, width, depth: width }], rails, support: center };
}
