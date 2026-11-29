import * as Three from 'three';
import type { MushroomHouseParameters } from '../model/mushroom-house';

export function deformOrganicPoint(point: Three.Vector3, parameters: MushroomHouseParameters, fixedGround: boolean) {
  const progress = fixedGround ? 0 : Three.MathUtils.clamp((point.y - 0.22) / parameters.stemHeight, 0, 1);
  const weight = progress * progress * (3 - 2 * progress);
  const theta = (parameters.twist ?? 0) * Math.PI / 180 * weight;
  const x = point.x * (parameters.widthScale ?? 1), z = point.z * (parameters.depthScale ?? 1);
  point.x = x * Math.cos(theta) + z * Math.sin(theta) + (parameters.bendX ?? 0) * weight;
  point.z = z * Math.cos(theta) - x * Math.sin(theta) + (parameters.bendZ ?? 0) * weight;
  return point;
}

export function deformMushroomAssembly(group: Three.Group, parameters: MushroomHouseParameters, groundParts: number) {
  const point = new Three.Vector3();
  for (const [index, child] of group.children.entries()) {
    if (!(child instanceof Three.Mesh)) continue;
    child.updateMatrix();
    const matrix = child.matrix.clone(), inverse = matrix.clone().invert();
    const meshes = [child, ...child.children.filter((object): object is Three.Mesh => object instanceof Three.Mesh)];
    for (const mesh of meshes) {
      const geometry = mesh.geometry;
      const positions = geometry.getAttribute('position');
      for (let vertex = 0; vertex < positions.count; vertex++) {
        point.fromBufferAttribute(positions, vertex).applyMatrix4(matrix);
        deformOrganicPoint(point, parameters, index < groundParts).applyMatrix4(inverse);
        positions.setXYZ(vertex, point.x, point.y, point.z);
      }
      positions.needsUpdate = true;
      geometry.computeVertexNormals(); geometry.computeBoundingBox(); geometry.computeBoundingSphere();
    }
  }
}
