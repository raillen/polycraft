import * as Three from 'three';
import { collectArticulations } from '../building/articulation';
import type { ArticulationSummary } from '../building/articulation';
import { isAssetMesh } from '../building/parts';
import { serializeWavefrontObject } from '../export/serialize';
import { isPresetName } from '../model/presets';
import type { PresetName } from '../model/presets';
import { validateGeometryGroup } from './validation';

export type DiagnosticSeverity = 'error' | 'warning' | 'info';

export interface ModelDiagnosticFinding {
  severity: DiagnosticSeverity;
  code: string;
  title: string;
  detail: string;
  parts?: string[];
}

export interface ModelDiagnosticBounds {
  width: number;
  depth: number;
  height: number;
  minY: number;
}

export interface ModelDiagnosticMetrics {
  meshes: number;
  triangles: number;
  vertices: number;
  uniqueMaterials: number;
  drawCalls: number;
  bounds: ModelDiagnosticBounds;
  objBytes: number;
  glbBytes: number;
  glbEstimated: boolean;
  articulationCount: number;
}

export interface ModelDiagnosticReport {
  status: 'ok' | 'warning' | 'error';
  metrics: ModelDiagnosticMetrics;
  findings: ModelDiagnosticFinding[];
  articulations: ArticulationSummary[];
}

export interface DiagnoseModelOptions {
  presetName?: string;
  objSource?: string;
  includeObjMetrics?: boolean;
  glbByteLength?: number;
}

interface MeshSnapshot {
  mesh: Three.Mesh;
  name: string;
  box: Three.Box3;
}

const DEGENERATE_AREA_SQ_THRESHOLD = 1e-13;
const OPEN_EDGE_EXEMPT_NAME =
  /Glass|Pane(?!l)|Curtain|Blind|Smoke|Leaf|Foliage|Lantern|Sign|Awning|Canopy|Cable|Wire/i;
const DISCONNECTED_TOLERANCE = 0.14;

function quantizeVertexKey(x: number, y: number, z: number): string {
  return `${Math.round(x * 2000)},${Math.round(y * 2000)},${Math.round(z * 2000)}`;
}

function makeEdgeKey(a: string, b: string): string {
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}

function inspectMeshTopology(mesh: Three.Mesh): {
  triangles: number;
  vertices: number;
  degenerateTriangles: number;
  missingUvs: boolean;
  zeroNormals: boolean;
  openEdges: number;
  nonManifoldEdges: number;
} {
  const geometry = mesh.geometry;
  const positions = geometry.getAttribute('position');
  if (!positions || positions.count === 0) {
    return {
      triangles: 0,
      vertices: 0,
      degenerateTriangles: 0,
      missingUvs: true,
      zeroNormals: false,
      openEdges: 0,
      nonManifoldEdges: 0,
    };
  }

  const normals = geometry.getAttribute('normal');
  const uvs = geometry.getAttribute('uv');
  const missingUvs = !uvs || uvs.count === 0;

  const indices = geometry.index;
  const triCount = indices ? Math.floor(indices.count / 3) : Math.floor(positions.count / 3);
  const a = new Three.Vector3();
  const b = new Three.Vector3();
  const c = new Three.Vector3();
  const ab = new Three.Vector3();
  const ac = new Three.Vector3();
  const cross = new Three.Vector3();

  // First pass: identify radial polar apexes (vertices shared by >= 4 valid triangles,
  // e.g. Three.js ConeGeometry / SphereGeometry poles even after toNonIndexed()/merge).
  const validVertexUse = new Map<string, number>();
  const trianglesData: {
    i0: number; i1: number; i2: number;
    k0: string; k1: string; k2: string;
    isDegenerate: boolean;
  }[] = [];

  for (let tri = 0; tri < triCount; tri++) {
    const i0 = indices ? indices.getX(tri * 3) : tri * 3;
    const i1 = indices ? indices.getX(tri * 3 + 1) : tri * 3 + 1;
    const i2 = indices ? indices.getX(tri * 3 + 2) : tri * 3 + 2;

    if (
      i0 < 0 || i1 < 0 || i2 < 0 ||
      i0 >= positions.count || i1 >= positions.count || i2 >= positions.count
    ) {
      continue;
    }

    const k0 = quantizeVertexKey(positions.getX(i0), positions.getY(i0), positions.getZ(i0));
    const k1 = quantizeVertexKey(positions.getX(i1), positions.getY(i1), positions.getZ(i1));
    const k2 = quantizeVertexKey(positions.getX(i2), positions.getY(i2), positions.getZ(i2));

    a.fromBufferAttribute(positions, i0).applyMatrix4(mesh.matrixWorld);
    b.fromBufferAttribute(positions, i1).applyMatrix4(mesh.matrixWorld);
    c.fromBufferAttribute(positions, i2).applyMatrix4(mesh.matrixWorld);

    ab.subVectors(b, a);
    ac.subVectors(c, a);
    cross.crossVectors(ab, ac);
    const isDegenerate = cross.lengthSq() < DEGENERATE_AREA_SQ_THRESHOLD;

    if (!isDegenerate) {
      validVertexUse.set(k0, (validVertexUse.get(k0) ?? 0) + 1);
      validVertexUse.set(k1, (validVertexUse.get(k1) ?? 0) + 1);
      validVertexUse.set(k2, (validVertexUse.get(k2) ?? 0) + 1);
    }

    trianglesData.push({ i0, i1, i2, k0, k1, k2, isDegenerate });
  }

  const edgeCounts = new Map<string, number>();
  const polarVertexIndices = new Set<number>();
  let degenerateTriangles = 0;

  for (const tri of trianglesData) {
    const sharedKey =
      tri.k0 === tri.k1 ? tri.k0 : tri.k1 === tri.k2 ? tri.k1 : tri.k2 === tri.k0 ? tri.k2 : undefined;
    const isCollapsedPolarCap =
      sharedKey !== undefined && (validVertexUse.get(sharedKey) ?? 0) >= 4;

    if (isCollapsedPolarCap) {
      polarVertexIndices.add(tri.i0);
      polarVertexIndices.add(tri.i1);
      polarVertexIndices.add(tri.i2);
      continue;
    }

    if (tri.isDegenerate) {
      degenerateTriangles++;
    }

    if (tri.k0 !== tri.k1) {
      const e01 = makeEdgeKey(tri.k0, tri.k1);
      edgeCounts.set(e01, (edgeCounts.get(e01) ?? 0) + 1);
    }
    if (tri.k1 !== tri.k2) {
      const e12 = makeEdgeKey(tri.k1, tri.k2);
      edgeCounts.set(e12, (edgeCounts.get(e12) ?? 0) + 1);
    }
    if (tri.k2 !== tri.k0) {
      const e20 = makeEdgeKey(tri.k2, tri.k0);
      edgeCounts.set(e20, (edgeCounts.get(e20) ?? 0) + 1);
    }
  }

  let zeroNormals = false;
  if (normals) {
    for (let index = 0; index < normals.count; index++) {
      if (polarVertexIndices.has(index)) {
        continue;
      }
      const nx = normals.getX(index);
      const ny = normals.getY(index);
      const nz = normals.getZ(index);
      if (nx * nx + ny * ny + nz * nz < 1e-6) {
        zeroNormals = true;
        break;
      }
    }
  }

  let openEdges = 0;
  let nonManifoldEdges = 0;
  for (const count of edgeCounts.values()) {
    if (count === 1) {
      openEdges++;
    } else if (count > 2) {
      nonManifoldEdges++;
    }
  }

  return {
    triangles: triCount,
    vertices: positions.count,
    degenerateTriangles,
    missingUvs,
    zeroNormals,
    openEdges,
    nonManifoldEdges,
  };
}

function isOpaqueClosedCandidate(mesh: Three.Mesh): boolean {
  if (OPEN_EDGE_EXEMPT_NAME.test(mesh.name)) {
    return false;
  }
  const materials = [mesh.material].flat();
  return materials.every(
    (material) => !material.transparent && material.side !== Three.DoubleSide,
  );
}

function findDisconnectedFloatingParts(snapshots: MeshSnapshot[]): string[] {
  if (snapshots.length <= 1) {
    return [];
  }
  const floating: string[] = [];
  const expanded = new Three.Box3();

  for (let index = 0; index < snapshots.length; index++) {
    const current = snapshots[index]!;
    if (current.box.min.y <= 0.35) {
      continue;
    }
    expanded.copy(current.box).expandByScalar(DISCONNECTED_TOLERANCE);
    let touchesNeighbor = false;
    for (let otherIndex = 0; otherIndex < snapshots.length; otherIndex++) {
      if (otherIndex === index) {
        continue;
      }
      if (expanded.intersectsBox(snapshots[otherIndex]!.box)) {
        touchesNeighbor = true;
        break;
      }
    }
    if (!touchesNeighbor) {
      floating.push(current.name);
    }
  }
  return floating;
}

export function diagnoseModel(
  root: Three.Group,
  options: DiagnoseModelOptions = {},
): ModelDiagnosticReport {
  root.updateMatrixWorld(true);

  const findings: ModelDiagnosticFinding[] = [];
  const validation = validateGeometryGroup(root);

  if (!validation.valid) {
    const groupedByCode = new Map<string, string[]>();
    for (const issue of validation.issues) {
      const list = groupedByCode.get(issue.code) ?? [];
      list.push(issue.objectName || 'malha-sem-nome');
      groupedByCode.set(issue.code, list);
    }
    for (const [code, parts] of groupedByCode.entries()) {
      const uniqueParts = [...new Set(parts)];
      findings.push({
        severity: 'error',
        code: `geometry.${code}`,
        title: `Erro geométrico (${code})`,
        detail: `${uniqueParts.length} peça(s) com dados inválidos para exportação GLB/OBJ.`,
        parts: uniqueParts.slice(0, 12),
      });
    }
  }

  const snapshots: MeshSnapshot[] = [];
  const materials = new Set<Three.Material>();
  let totalTriangles = 0;
  let totalVertices = 0;
  let totalDegenerate = 0;
  const degenerateParts: string[] = [];
  const missingUvParts: string[] = [];
  const zeroNormalParts: string[] = [];
  const openEdgeParts: string[] = [];
  const nonManifoldParts: string[] = [];

  const sceneBounds = new Three.Box3();

  root.traverse((object) => {
    if (!isAssetMesh(object)) {
      return;
    }
    const name = object.name || 'UnnamedMesh';
    const box = new Three.Box3().setFromObject(object);
    if (Number.isFinite(box.min.x) && Number.isFinite(box.max.x)) {
      sceneBounds.union(box);
      snapshots.push({ mesh: object, name, box });
    }

    for (const material of [object.material].flat()) {
      materials.add(material);
    }

    const inspection = inspectMeshTopology(object);
    totalTriangles += inspection.triangles;
    totalVertices += inspection.vertices;

    if (inspection.degenerateTriangles > 0) {
      totalDegenerate += inspection.degenerateTriangles;
      degenerateParts.push(name);
    }
    if (inspection.missingUvs) {
      missingUvParts.push(name);
    }
    if (inspection.zeroNormals) {
      zeroNormalParts.push(name);
    }
    if (inspection.nonManifoldEdges > 0) {
      nonManifoldParts.push(name);
    }
    if (inspection.openEdges > 0 && isOpaqueClosedCandidate(object)) {
      openEdgeParts.push(name);
    }
  });

  if (degenerateParts.length > 0) {
    findings.push({
      severity: 'warning',
      code: 'geometry.degenerate-triangles',
      title: 'Triângulos degenerados detectados',
      detail: `${totalDegenerate} triângulo(s) com área nula em ${degenerateParts.length} peça(s).`,
      parts: degenerateParts.slice(0, 12),
    });
  }

  if (missingUvParts.length > 0) {
    findings.push({
      severity: 'warning',
      code: 'geometry.missing-uv',
      title: 'Malhas sem coordenadas UV',
      detail: `${missingUvParts.length} peça(s) não possuem mapa UV; texturas externas não serão projetadas corretamente.`,
      parts: missingUvParts.slice(0, 12),
    });
  }

  if (zeroNormalParts.length > 0) {
    findings.push({
      severity: 'warning',
      code: 'geometry.zero-normals',
      title: 'Normais nulas encontradas',
      detail: `${zeroNormalParts.length} peça(s) possuem vetores normais zerados, podendo gerar manchas escuras no GLB.`,
      parts: zeroNormalParts.slice(0, 12),
    });
  }

  if (nonManifoldParts.length > 0) {
    findings.push({
      severity: 'warning',
      code: 'geometry.non-manifold',
      title: 'Arestas não-manifold detectadas',
      detail: `${nonManifoldParts.length} peça(s) têm arestas compartilhadas por mais de 2 faces.`,
      parts: nonManifoldParts.slice(0, 12),
    });
  }

  if (openEdgeParts.length > 0) {
    findings.push({
      severity: 'info',
      code: 'geometry.open-edges',
      title: 'Bordas abertas em malhas estruturais',
      detail: `${openEdgeParts.length} peça(s) possuem faces abertas (normal para planos ou perfis vazados, verifique se pretende imprimir em 3D).`,
      parts: openEdgeParts.slice(0, 12),
    });
  }

  const floatingParts = findDisconnectedFloatingParts(snapshots);
  if (floatingParts.length > 0) {
    findings.push({
      severity: 'warning',
      code: 'layout.floating-parts',
      title: 'Peças potencialmente flutuando',
      detail: `${floatingParts.length} peça(s) acima do piso sem contato detectado com vizinhos.`,
      parts: floatingParts.slice(0, 12),
    });
  }

  const articulations = collectArticulations(root);
  if (articulations.length > 0) {
    findings.push({
      severity: 'info',
      code: 'articulation.ready',
      title: 'Elementos articulados prontos para animação',
      detail: `${articulations.length} pivot(s) exportáveis com metadados de abertura/fechamento em userData.articulation.`,
      parts: articulations.slice(0, 12).map((entry) => entry.objectName),
    });
  }

  const size = sceneBounds.isEmpty()
    ? new Three.Vector3()
    : sceneBounds.getSize(new Three.Vector3());
  const minY = sceneBounds.isEmpty() ? 0 : sceneBounds.min.y;

  let objBytes = 0;
  if (typeof options.objSource === 'string') {
    objBytes = new TextEncoder().encode(options.objSource).byteLength;
  } else if (options.includeObjMetrics) {
    const preset: PresetName = isPresetName(options.presetName) ? options.presetName : 'modernHouse';
    const objText = serializeWavefrontObject(
      root,
      preset,
      new Date('2026-01-01T00:00:00Z'),
    );
    objBytes = new TextEncoder().encode(objText).byteLength;
  }

  const glbEstimated = typeof options.glbByteLength !== 'number';
  const glbBytes =
    options.glbByteLength ??
    Math.max(1024, Math.round(totalVertices * 44 + totalTriangles * 12 + materials.size * 1800));

  const hasError = findings.some((finding) => finding.severity === 'error');
  const hasWarning = findings.some((finding) => finding.severity === 'warning');
  const status: ModelDiagnosticReport['status'] = hasError
    ? 'error'
    : hasWarning
      ? 'warning'
      : 'ok';

  return {
    status,
    metrics: {
      meshes: snapshots.length,
      triangles: totalTriangles,
      vertices: totalVertices,
      uniqueMaterials: materials.size,
      drawCalls: snapshots.length,
      bounds: {
        width: Number(size.x.toFixed(2)),
        depth: Number(size.z.toFixed(2)),
        height: Number(size.y.toFixed(2)),
        minY: Number(minY.toFixed(2)),
      },
      objBytes,
      glbBytes,
      glbEstimated,
      articulationCount: articulations.length,
    },
    findings,
    articulations,
  };
}
