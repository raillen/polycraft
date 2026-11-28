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

export function roofFootprint({ positionX, positionZ }: RoofPoint, width: number, depth: number): RoofFootprint {
  return { left: positionX - width / 2, right: positionX + width / 2,
    back: positionZ - depth / 2, front: positionZ + depth / 2 };
}

export function overlapsRoofFootprint(first: RoofFootprint, second: RoofFootprint): boolean {
  const clearance = 0.055;
  return first.left - clearance < second.right && first.right + clearance > second.left
    && first.back - clearance < second.front && first.front + clearance > second.back;
}
