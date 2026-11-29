import { Box3, Mesh } from 'three';

export interface GeometryValidationIssue {
  code: 'non-finite-position' | 'non-finite-normal' | 'non-finite-uv' | 'invalid-index' | 'empty-geometry' | 'non-finite-bounds';
  message: string;
  objectName: string;
}

export interface GeometryValidationReport {
  valid: boolean;
  meshes: number;
  triangles: number;
  issues: GeometryValidationIssue[];
}

export function validateGeometryGroup(root: Parameters<Box3['setFromObject']>[0]): GeometryValidationReport {
  const issues: GeometryValidationIssue[] = [];
  let meshes = 0;
  let triangles = 0;

  root.traverse(object => {
    if (!(object instanceof Mesh)) return;
    meshes++;
    const geometry = object.geometry;
    const positions = geometry.getAttribute('position');
    if (!positions || positions.count === 0) {
      issues.push({ code: 'empty-geometry', message: 'A malha não possui vértices.', objectName: object.name });
      return;
    }

    for (let index = 0; index < positions.array.length; index++) {
      if (!Number.isFinite(positions.array[index]!)) {
        issues.push({ code: 'non-finite-position', message: 'A posição contém um valor não finito.', objectName: object.name });
        break;
      }
    }

    const normals = geometry.getAttribute('normal');
    if (normals) {
      for (let index = 0; index < normals.array.length; index++) {
        if (!Number.isFinite(normals.array[index]!)) {
          issues.push({ code: 'non-finite-normal', message: 'A normal contém um valor não finito.', objectName: object.name });
          break;
        }
      }
    }

    const coordinates = geometry.getAttribute('uv');
    if (coordinates) {
      for (let index = 0; index < coordinates.array.length; index++) {
        if (!Number.isFinite(coordinates.array[index]!)) {
          issues.push({ code: 'non-finite-uv', message: 'A coordenada de textura contém um valor não finito.', objectName: object.name });
          break;
        }
      }
    }

    const indices = geometry.index;
    if (indices) {
      for (let index = 0; index < indices.count; index++) {
        const vertexIndex = indices.getX(index);
        if (vertexIndex < 0 || vertexIndex >= positions.count) {
          issues.push({ code: 'invalid-index', message: 'Um índice aponta para um vértice inexistente.', objectName: object.name });
          break;
        }
      }
      triangles += Math.floor(indices.count / 3);
    } else {
      triangles += Math.floor(positions.count / 3);
    }
  });

  if (meshes > 0) {
    const bounds = new Box3().setFromObject(root);
    if (![...bounds.min.toArray(), ...bounds.max.toArray()].every(Number.isFinite)) {
      issues.push({ code: 'non-finite-bounds', message: 'Os limites da cena contêm um valor não finito.', objectName: root.name });
    }
  }

  return { valid: issues.length === 0, meshes, triangles, issues };
}
