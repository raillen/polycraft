import * as Three from 'three';
import { resolveAssetFamily } from '../core/asset-family';
import type { FamilyContext } from '../core/asset-family';
import type { BuildingDiagnostics } from './diagnostics';
import type { BayWindowAdjustment } from './wall-layout';
import type { BuildingParameters } from '../model/parameters';
import { createBuildingMaterials } from './materials';
import type { CreateMaterial } from './materials';
import { createPartWriter, isAssetMesh } from './parts';
import type { SmokePuff } from './parts';
import '../families';

export interface GeneratedBuilding {
  buildingGroup: Three.Group;
  smokeGroup: Three.Group;
  smokePuffs: SmokePuff[];
  facadeAdjustments: BayWindowAdjustment[];
  diagnostics: BuildingDiagnostics;
}


export function generateBuilding(
  parameters: BuildingParameters,
  isNight: boolean,
  createMaterial: CreateMaterial,
  outlineMaterial: Three.ShaderMaterial | null = null,
): GeneratedBuilding {
  const buildingGroup = new Three.Group();
  const smokeGroup = new Three.Group();
  const smokePuffs: SmokePuff[] = [];
  buildingGroup.name = 'PolyCraft_Asset';

  const materials = createBuildingMaterials(parameters, isNight, createMaterial);
  const context: FamilyContext = {
    parameters, materials, buildingGroup, smokeGroup, smokePuffs,
    addPart: createPartWriter(outlineMaterial), createMaterial, isNight,
  };
  try {
    const family = resolveAssetFamily(parameters);
    const { facadeAdjustments, diagnostics } = family.assemble(context);
    return { buildingGroup, smokeGroup, smokePuffs, facadeAdjustments, diagnostics };
  } catch (error) {
    disposeBuildingGeometry(buildingGroup, smokeGroup);
    throw error;
  }
}

export function getBuildingStatistics(group: Three.Group) {
  let triangles = 0;
  let parts = 0;
  group.traverse(object => {
    if (!isAssetMesh(object)) return;
    parts++;
    const vertexCount = object.geometry.index?.count ?? object.geometry.getAttribute('position')?.count ?? 0;
    triangles += vertexCount / 3;
  });
  return { triangles: Math.round(triangles), parts };
}

function getArrayByteLength(array: ArrayLike<number>) {
  return ArrayBuffer.isView(array) ? array.byteLength : 0;
}

// Aproxima o tamanho do GLB pela soma dos buffers de geometria exportados.
// Texturas e metadados do contêiner ficam fora para manter a medição barata.
export function estimateModelMegabytes(group: Three.Group) {
  const geometries = new Set<Three.BufferGeometry>();
  const interleavedBuffers = new Set<Three.InterleavedBuffer>();
  group.traverse(object => {
    if (isAssetMesh(object)) geometries.add(object.geometry);
  });
  let bytes = 0;
  for (const geometry of geometries) {
    for (const attribute of Object.values(geometry.attributes)) {
      if (attribute instanceof Three.InterleavedBufferAttribute) {
        interleavedBuffers.add(attribute.data);
        continue;
      }
      bytes += getArrayByteLength(attribute.array);
    }
    if (geometry.index) bytes += getArrayByteLength(geometry.index.array);
  }
  for (const buffer of interleavedBuffers) bytes += getArrayByteLength(buffer.array);
  return bytes / 1_000_000;
}

export function disposeBuildingGeometry(...groups: Three.Group[]) {
  const geometries = new Set<Three.BufferGeometry>();
  for (const group of groups) {
    group.traverse(object => {
      if (object instanceof Three.Mesh) geometries.add(object.geometry);
    });
  }
  for (const geometry of geometries) geometry.dispose();
}
