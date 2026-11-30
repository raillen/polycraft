import * as Three from 'three';

// Caixa orientada (OBB): o AABB de peças rotacionadas (águas de telhado,
// toldos inclinados) inclui vazio e gera falsos positivos de interseção.
// A mesma regra serve à introspecção do code agent e ao gerador.
export interface OrientedBox {
  center: Three.Vector3;
  half: Three.Vector3;
  axes: readonly [Three.Vector3, Three.Vector3, Three.Vector3];
}

export function createAxisAlignedOrientedBox(min: Three.Vector3, max: Three.Vector3): OrientedBox {
  return {
    center: min.clone().add(max).multiplyScalar(0.5),
    half: max.clone().sub(min).multiplyScalar(0.5),
    axes: [new Three.Vector3(1, 0, 0), new Three.Vector3(0, 1, 0), new Three.Vector3(0, 0, 1)],
  };
}

export function createMeshOrientedBox(mesh: Three.Mesh): OrientedBox | undefined {
  mesh.geometry.computeBoundingBox();
  const local = mesh.geometry.boundingBox;
  if (!local) return undefined;
  mesh.updateWorldMatrix(true, false);
  const matrix = mesh.matrixWorld;
  const axes: [Three.Vector3, Three.Vector3, Three.Vector3] = [new Three.Vector3(), new Three.Vector3(), new Three.Vector3()];
  const half = new Three.Vector3();
  const size = local.getSize(new Three.Vector3());
  for (const [index, axis] of axes.entries()) {
    axis.setFromMatrixColumn(matrix, index);
    const scale = axis.length();
    axis.normalize();
    half.setComponent(index, (size.getComponent(index) / 2) * scale);
  }
  return { center: local.getCenter(new Three.Vector3()).applyMatrix4(matrix), half, axes };
}

function projectedRadius(box: OrientedBox, axis: Three.Vector3): number {
  return box.half.x * Math.abs(box.axes[0].dot(axis))
    + box.half.y * Math.abs(box.axes[1].dot(axis))
    + box.half.z * Math.abs(box.axes[2].dot(axis));
}

// Teorema da separação de eixos (SAT): 15 eixos candidatos, normalizados.
// A folga de 1e-6 trata contato face a face como interseção, de forma
// conservadora: encaixe justo ainda é reportado para revisão.
export function orientedBoxesIntersect(first: OrientedBox, second: OrientedBox): boolean {
  const delta = second.center.clone().sub(first.center);
  const candidateAxes: Three.Vector3[] = [...first.axes, ...second.axes];
  for (const firstAxis of first.axes) {
    for (const secondAxis of second.axes) {
      const cross = firstAxis.clone().cross(secondAxis);
      if (cross.lengthSq() > 1e-12) candidateAxes.push(cross.normalize());
    }
  }
  for (const axis of candidateAxes) {
    const distance = Math.abs(delta.dot(axis));
    const reach = projectedRadius(first, axis) + projectedRadius(second, axis);
    if (distance > reach + 1e-6) return false;
  }
  return true;
}
