import * as Three from 'three';
import { intervalsOverlap } from './spatial-reservations';

export interface RoofDimensions {
  width: number;
  depth: number;
  roofBaseY: number;
  height: number;
  overhang: number;
}

export interface RoofSurfaceSample {
  height: number;
  normal: Three.Vector3;
}

export interface SampleRoofSurface {
  (positionX: number, positionZ: number): RoofSurfaceSample | undefined;
  coversFootprint?: (footprint: RoofFootprint) => boolean;
}

export function createRoofSurface(roofGroup: Three.Group, faces: Three.Mesh[], rayStartHeight: number): SampleRoofSurface {
  roofGroup.updateWorldMatrix(true, false);
  for (const face of faces) face.updateWorldMatrix(false, false);

  const inverse = roofGroup.matrixWorld.clone().invert();
  const origin = new Three.Vector3();
  const direction = new Three.Vector3(0, -1, 0).transformDirection(roofGroup.matrixWorld);
  const raycaster = new Three.Raycaster();
  const normalMatrix = new Three.Matrix3();

  return (positionX, positionZ) => {
    origin.set(positionX, rayStartHeight, positionZ).applyMatrix4(roofGroup.matrixWorld);
    raycaster.set(origin, direction);
    const hit = raycaster.intersectObjects(faces, false)[0];
    if (!hit?.face) return undefined;

    normalMatrix.getNormalMatrix(hit.object.matrixWorld);
    const normal = hit.face.normal.clone().applyNormalMatrix(normalMatrix).transformDirection(inverse);
    return { height: hit.point.applyMatrix4(inverse).y, normal };
  };
}

export interface RoofPoint {
  positionX: number;
  positionZ: number;
}

export interface RoofFootprint {
  left: number;
  right: number;
  back: number;
  front: number;
}

export type RoofReservationSource = 'chimney' | 'ventilation' | 'skylight' | 'garden' | 'pergola' | 'dormer'
  | 'elevator' | 'water-tank' | 'antenna' | 'solar-panel' | 'sign';

export interface RoofReservation extends RoofFootprint {
  source: RoofReservationSource;
}

export interface RoofAdjustment {
  source: RoofReservationSource;
  preferred: RoofFootprint;
  change: 'relocated' | 'reduced' | 'omitted';
  blockers: readonly RoofReservationSource[];
}

export function recordRoofAdjustment(
  adjustments: RoofAdjustment[], preferred: RoofFootprint, source: RoofReservationSource,
  reserved: readonly RoofReservation[], installed?: RoofFootprint, wasReduced = false,
) {
  const same = (first: number, second: number) => Math.abs(first - second) < 0.000001;
  if (installed && same(preferred.left, installed.left) && same(preferred.right, installed.right)
    && same(preferred.back, installed.back) && same(preferred.front, installed.front)) return;
  const blockers = reserved.filter(reservation => overlapsRoofFootprint(preferred, reservation)).map(reservation => reservation.source);
  adjustments.push({ source, preferred, change: !installed ? 'omitted' : wasReduced ? 'reduced' : 'relocated', blockers: [...new Set(blockers)] });
}

export const flatRoofParapetThickness = 0.24;
const footprintClearance = 0.055;

export function roofFootprint({ positionX, positionZ }: RoofPoint, width: number, depth: number): RoofFootprint {
  return { left: positionX - width / 2, right: positionX + width / 2,
    back: positionZ - depth / 2, front: positionZ + depth / 2 };
}

function overlapsRoofFootprint(first: RoofFootprint, second: RoofFootprint): boolean {
  return intervalsOverlap({ minimum: first.left, maximum: first.right }, { minimum: second.left, maximum: second.right }, footprintClearance)
    && intervalsOverlap({ minimum: first.back, maximum: first.front }, { minimum: second.back, maximum: second.front }, footprintClearance);
}

export function isRoofFootprintAvailable(reserved: readonly RoofFootprint[], footprint: RoofFootprint) {
  return reserved.every(obstacle => !overlapsRoofFootprint(obstacle, footprint));
}

export function findFlatRoofPlacement(
  roof: RoofDimensions, preferred: RoofPoint, width: number, depth: number, reserved: readonly RoofFootprint[],
) {
  return findRoofPlacement(roof, preferred, width, depth, reserved, flatRoofParapetThickness + 0.025);
}

export function findPitchedRoofPlacement(
  roof: RoofDimensions, preferred: RoofPoint, width: number, depth: number, reserved: readonly RoofFootprint[],
  sample: SampleRoofSurface,
) {
  return findRoofPlacement(roof, preferred, width, depth, reserved, 0.06, (point, footprint) =>
    sample.coversFootprint?.(footprint) ?? (Boolean(sample(point.positionX, point.positionZ))
    && [footprint.left, footprint.right].every(x => [footprint.back, footprint.front].every(z => Boolean(sample(x, z))))));
}

function findRoofPlacement(
  roof: RoofDimensions, preferred: RoofPoint, width: number, depth: number, reserved: readonly RoofFootprint[], inset: number,
  acceptsPlacement?: (point: RoofPoint, footprint: RoofFootprint) => boolean,
) {
  const maximumCenterX = roof.width / 2 + roof.overhang - inset - width / 2;
  const maximumCenterZ = roof.depth / 2 + roof.overhang - inset - depth / 2;
  if (maximumCenterX < 0 || maximumCenterZ < 0) return undefined;

  const columns = getRoofCandidateCoordinates(preferred.positionX, maximumCenterX, width / 2,
    reserved.map(({ left, right }) => [left, right]));
  const rows = getRoofCandidateCoordinates(preferred.positionZ, maximumCenterZ, depth / 2,
    reserved.map(({ back, front }) => [back, front]));
  const candidates = columns.flatMap(positionX => rows.map(positionZ => ({
    point: { positionX, positionZ },
    distanceSquared: (positionX - preferred.positionX) ** 2 + (positionZ - preferred.positionZ) ** 2,
  })));

  for (const { point } of candidates.sort((first, second) => first.distanceSquared - second.distanceSquared)) {
    const footprint = roofFootprint(point, width, depth);
    if (!isRoofFootprintAvailable(reserved, footprint) || (acceptsPlacement && !acceptsPlacement(point, footprint))) continue;
    return { point, footprint };
  }
  return undefined;
}

function getRoofCandidateCoordinates(
  preferred: number, limit: number, halfSpan: number, obstacleEdges: readonly (readonly [number, number])[],
) {
  // Uma posição livre mais próxima encosta no limite, na folga de um obstáculo ou no eixo desejado.
  const anchorClearance = halfSpan + footprintClearance + 0.005;
  const coordinates = obstacleEdges.flatMap(([start, end]) => [start - anchorClearance, end + anchorClearance]);
  return [...new Set([-limit, limit, preferred, ...coordinates].map(value => Three.MathUtils.clamp(value, -limit, limit)))];
}
