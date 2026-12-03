import * as Three from 'three';
import { isAssetMesh } from '../building/parts';

export interface BoundsSnapshot {
  min: readonly [number, number, number];
  max: readonly [number, number, number];
  size: readonly [number, number, number];
}

export interface GeometryFingerprint {
  hash: string;
  meshes: number;
  triangles: number;
  vertices: number;
  bounds: BoundsSnapshot;
}

const QUANTIZATION_SCALE = 10_000;

function quantizeCoordinate(value: number): number {
  const scaled = Math.round(value * QUANTIZATION_SCALE);
  return Object.is(scaled, -0) ? 0 : scaled;
}

function roundMetric(value: number): number {
  const rounded = Number(value.toFixed(4));
  return Object.is(rounded, -0) ? 0 : rounded;
}

// Dual-lane 32-bit FNV-1a produces a 64-bit deterministic hex digest without
// depending on Node-only crypto APIs, keeping src/core browser-safe.
class DualFnvHasher {
  private laneA = 0x811c9dc5;
  private laneB = 0x9e3779b1;

  writeInt(value: number): void {
    const normalized = value | 0;
    this.laneA = Math.imul(this.laneA ^ (normalized & 0xff), 0x01000193) >>> 0;
    this.laneA = Math.imul(this.laneA ^ ((normalized >>> 8) & 0xff), 0x01000193) >>> 0;
    this.laneA = Math.imul(this.laneA ^ ((normalized >>> 16) & 0xff), 0x01000193) >>> 0;
    this.laneA = Math.imul(this.laneA ^ ((normalized >>> 24) & 0xff), 0x01000193) >>> 0;

    this.laneB = Math.imul(this.laneB ^ ((normalized >>> 16) & 0xffff), 0x85ebca6b) >>> 0;
    this.laneB = Math.imul(this.laneB ^ (normalized & 0xffff), 0xc2b2ae35) >>> 0;
  }

  writeString(text: string): void {
    this.writeInt(text.length);
    for (let index = 0; index < text.length; index++) {
      this.writeInt(text.charCodeAt(index));
    }
  }

  digestHex(): string {
    return `${this.laneA.toString(16).padStart(8, '0')}${this.laneB.toString(16).padStart(8, '0')}`;
  }
}

export function computeGroupGeometryFingerprint(root: Three.Group): GeometryFingerprint {
  root.updateMatrixWorld(true);

  const assetMeshes: Three.Mesh[] = [];
  root.traverse((object) => {
    if (isAssetMesh(object)) {
      assetMeshes.push(object);
    }
  });

  const sceneBounds = new Three.Box3();
  const vertex = new Three.Vector3();
  const hasher = new DualFnvHasher();
  let totalTriangles = 0;
  let totalVertices = 0;

  hasher.writeInt(assetMeshes.length);

  for (const mesh of assetMeshes) {
    hasher.writeString(mesh.name || 'UnnamedMesh');
    const geometry = mesh.geometry;
    const positions = geometry.getAttribute('position');
    if (!positions || positions.count === 0) {
      hasher.writeInt(0);
      continue;
    }

    const meshBounds = new Three.Box3().setFromObject(mesh);
    if (Number.isFinite(meshBounds.min.x) && Number.isFinite(meshBounds.max.x)) {
      sceneBounds.union(meshBounds);
    }

    const indexAttribute = geometry.index;
    const triangleCount = indexAttribute
      ? Math.floor(indexAttribute.count / 3)
      : Math.floor(positions.count / 3);

    totalVertices += positions.count;
    totalTriangles += triangleCount;

    hasher.writeInt(positions.count);
    hasher.writeInt(triangleCount);

    for (let vertexIndex = 0; vertexIndex < positions.count; vertexIndex++) {
      vertex.fromBufferAttribute(positions, vertexIndex).applyMatrix4(mesh.matrixWorld);
      hasher.writeInt(quantizeCoordinate(vertex.x));
      hasher.writeInt(quantizeCoordinate(vertex.y));
      hasher.writeInt(quantizeCoordinate(vertex.z));
    }

    if (indexAttribute) {
      hasher.writeInt(indexAttribute.count);
      for (let i = 0; i < indexAttribute.count; i++) {
        hasher.writeInt(indexAttribute.getX(i));
      }
    }
  }

  const size = sceneBounds.isEmpty() ? new Three.Vector3() : sceneBounds.getSize(new Three.Vector3());
  const min = sceneBounds.isEmpty() ? new Three.Vector3() : sceneBounds.min;
  const max = sceneBounds.isEmpty() ? new Three.Vector3() : sceneBounds.max;

  return {
    hash: hasher.digestHex(),
    meshes: assetMeshes.length,
    triangles: totalTriangles,
    vertices: totalVertices,
    bounds: {
      min: [roundMetric(min.x), roundMetric(min.y), roundMetric(min.z)],
      max: [roundMetric(max.x), roundMetric(max.y), roundMetric(max.z)],
      size: [roundMetric(size.x), roundMetric(size.y), roundMetric(size.z)],
    },
  };
}
