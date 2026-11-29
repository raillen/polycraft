import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three';
import type { Coordinates } from './geometry';
import type { SampleRoofSurface } from './roof-surface';

type RoofVertex = readonly [x: number, z: number];
type MeasureEdgeDistance = (point: RoofVertex) => number;
const tolerance = 0.000001;

export function getChamferedRoofOutline(width: number, depth: number, overhang: number): RoofVertex[] {
  const halfWidth = width / 2 + overhang;
  const halfDepth = depth / 2 + overhang;
  // Each wall corner must stay under the roof, including recipes with no overhang.
  const chamfer = Math.min(0.78, overhang * 1.8, width * 0.16, depth * 0.16);
  if (chamfer <= tolerance) return [[-halfWidth, -halfDepth], [halfWidth, -halfDepth], [halfWidth, halfDepth], [-halfWidth, halfDepth]];
  return [
    [-halfWidth + chamfer, -halfDepth], [halfWidth - chamfer, -halfDepth],
    [halfWidth, -halfDepth + chamfer], [halfWidth, halfDepth - chamfer],
    [halfWidth - chamfer, halfDepth], [-halfWidth + chamfer, halfDepth],
    [-halfWidth, halfDepth - chamfer], [-halfWidth, -halfDepth + chamfer],
  ];
}

export function createConvexHipRoof(outline: readonly RoofVertex[], height: number, thickness = 0.11) {
  const edges = outline.map((start, index) => getRoofEdge(start, outline[(index + 1) % outline.length]!));
  const slopes = edges.map(edge => ({
    edge,
    polygon: edges.reduce((polygon, other) =>
      edge === other ? polygon : clipPolygon(polygon, point => other.distance(point) - edge.distance(point)), [...outline]),
  }));
  const highest = Math.max(...slopes.flatMap(({ edge, polygon }) => polygon.map(edge.distance)));
  const gradient = height / highest;
  const vertices: Coordinates[] = [];

  for (const { edge, polygon } of slopes) {
    appendFan(vertices, polygon.map(([x, z]) => [x, Math.max(0, edge.distance([x, z])) * gradient, z]), true);
  }
  appendFan(vertices, outline.map(([x, z]) => [x, -thickness, z]), false);
  for (const [[firstX, firstZ], [lastX, lastZ]] of outline.map((start, index) => [start, outline[(index + 1) % outline.length]!] as const)) {
    const firstTop = [firstX, 0, firstZ] as const;
    const firstBottom = [firstX, -thickness, firstZ] as const;
    const lastTop = [lastX, 0, lastZ] as const;
    const lastBottom = [lastX, -thickness, lastZ] as const;
    vertices.push(firstTop, lastBottom, firstBottom, firstTop, lastTop, lastBottom);
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(vertices.flat(), 3));
  geometry.computeVertexNormals();
  // Use the same planes as the mesh to give shared edges one consistent support height.
  const sample: SampleRoofSurface = (x, z) => {
    let nearest: (typeof edges)[number] | undefined;
    let distance = Infinity;
    for (const edge of edges) {
      const candidate = edge.distance([x, z]);
      if (candidate < -tolerance) return undefined;
      if (candidate < distance) {
        distance = candidate;
        nearest = edge;
      }
    }
    if (!nearest) return undefined;
    return { height: Math.max(0, distance) * gradient,
      normal: new Vector3(-nearest.inwardX * gradient, 1, -nearest.inwardZ * gradient).normalize() };
  };
  return { geometry, sample };
}

function getRoofEdge([startX, startZ]: RoofVertex, [endX, endZ]: RoofVertex) {
  const length = Math.hypot(endX - startX, endZ - startZ);
  const inwardX = (startZ - endZ) / length;
  const inwardZ = (endX - startX) / length;
  const distance: MeasureEdgeDistance = ([x, z]) => inwardX * (x - startX) + inwardZ * (z - startZ);
  return { inwardX, inwardZ, distance };
}

function clipPolygon(polygon: readonly RoofVertex[], distance: MeasureEdgeDistance) {
  const clipped: RoofVertex[] = [];
  for (const [index, start] of polygon.entries()) {
    const end = polygon[(index + 1) % polygon.length]!;
    const startDistance = distance(start);
    const endDistance = distance(end);
    const startIsInside = startDistance >= -tolerance;
    const endIsInside = endDistance >= -tolerance;
    if (startIsInside) clipped.push(start);
    if (startIsInside === endIsInside) continue;
    const fraction = startDistance / (startDistance - endDistance);
    const boundedFraction = Math.min(1, Math.max(0, fraction));
    clipped.push([start[0] + (end[0] - start[0]) * boundedFraction, start[1] + (end[1] - start[1]) * boundedFraction]);
  }
  return clipped;
}

function appendFan(vertices: Coordinates[], polygon: readonly Coordinates[], facesUp: boolean) {
  const first = polygon[0];
  if (!first) return;
  for (let index = 1; index < polygon.length - 1; index++) {
    const next = polygon[index]!;
    const last = polygon[index + 1]!;
    const area = (next[0] - first[0]) * (last[2] - first[2]) - (next[2] - first[2]) * (last[0] - first[0]);
    if (Math.abs(area) <= tolerance) continue;
    if (facesUp) vertices.push(first, last, next);
    else vertices.push(first, next, last);
  }
}
