import { ExtrudeGeometry, Path, Shape, ShapeUtils, Vector2 } from 'three';
import type { Group } from 'three';
import type { BuildingContext } from './parts';
import { railingCaps } from './railing-layout';

type RailPoint = readonly [x: number, z: number];

export function buildMiteredRailingCap(context: BuildingContext, group: Group, path: readonly RailPoint[], top: number, closed = false) {
  const { railingType } = context.parameters;
  const cap = railingCaps[railingType];
  const geometry = createMiteredRailGeometry(path, cap.depth, cap.height, closed);
  if (!geometry) return;
  const material = railingType === 'solid' ? context.materials.accent : context.materials.frame;
  context.addPart(group, geometry, material, [0, top + cap.elevation, 0], undefined,
    railingType === 'solid' ? 'RailingCap' : 'Handrail', false);
}

export function createMiteredRailGeometry(path: readonly RailPoint[], width: number, height: number, closed = false) {
  if (path.length < 2) return undefined;
  const points = path.map(([x, z]) => new Vector2(x, -z))
    .filter((point, index, all) => index === 0 || !point.equals(all[index - 1]!));
  if (points.length < (closed ? 3 : 2)) return undefined;
  const destinations = closed ? [...points.slice(1), points[0]!] : points.slice(1);
  const directions = destinations.map((point, index) => point.clone().sub(points[index]!).normalize());
  const normals = directions.map(direction => new Vector2(-direction.y, direction.x));
  const offsets = points.map((_point, index) => {
    const previous = normals[index - 1] ?? (closed ? normals.at(-1)! : normals[index]!);
    const next = normals[index] ?? previous;
    const bisector = previous.clone().add(next).normalize();
    return bisector.multiplyScalar(width / 2 / Math.max(0.4, bisector.dot(next)));
  });
  const left = points.map((point, index) => point.clone().add(offsets[index]!));
  const right = points.map((point, index) => point.clone().sub(offsets[index]!)).reverse();
  const outerIsLeft = Math.abs(ShapeUtils.area(left)) > Math.abs(ShapeUtils.area(right));
  const shape = new Shape(closed ? (outerIsLeft ? left : right) : [...left, ...right]);
  if (closed) shape.holes.push(new Path(outerIsLeft ? right : left));
  return new ExtrudeGeometry(shape, { depth: height, bevelEnabled: false }).translate(0, 0, -height / 2).rotateX(-Math.PI / 2);
}
