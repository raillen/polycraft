import * as Three from 'three';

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

export type SampleRoofSurface = (positionX: number, positionZ: number) => RoofSurfaceSample | undefined;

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

export const flatRoofParapetThickness = 0.24;
const footprintClearance = 0.055;

export function roofFootprint({ positionX, positionZ }: RoofPoint, width: number, depth: number): RoofFootprint {
  return { left: positionX - width / 2, right: positionX + width / 2,
    back: positionZ - depth / 2, front: positionZ + depth / 2 };
}

function overlapsRoofFootprint(first: RoofFootprint, second: RoofFootprint): boolean {
  return first.left - footprintClearance < second.right && first.right + footprintClearance > second.left
    && first.back - footprintClearance < second.front && first.front + footprintClearance > second.back;
}

export function isRoofFootprintAvailable(reserved: readonly RoofFootprint[], footprint: RoofFootprint) {
  return reserved.every(obstacle => !overlapsRoofFootprint(obstacle, footprint));
}

export function findFlatRoofPlacement(
  roof: RoofDimensions, preferred: RoofPoint, width: number, depth: number, reserved: readonly RoofFootprint[],
) {
  const inset = flatRoofParapetThickness + 0.025;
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
    if (isRoofFootprintAvailable(reserved, footprint)) return { point, footprint };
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
