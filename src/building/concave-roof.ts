import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three';
import type { Coordinates } from './geometry';
import type { SampleRoofSurface } from './roof-surface';

export type ConcaveRoofType = 'hipL' | 'hipT' | 'hipU';
export type OrthogonalRoofPoint = readonly [number, number];
type Point = OrthogonalRoofPoint;
type Plane = readonly [number, number, number];
type RoofPatch = { polygon: Point[]; plane: Plane };
const epsilon = 1e-8;

export function createConcaveHipRoof(type: ConcaveRoofType, width: number, depth: number, height: number, overhang: number) {
  return createConcaveHipRoofFromOutline(getConcaveRoofOutline(type, width, depth, overhang), height);
}

export function createConcaveHipRoofFromOutline(outline: readonly Point[], height: number) {
  const cells = getRoofCells(outline);
  const edges = outline.map((start, index) => getDistancePlanes(start, outline[(index + 1) % outline.length]!));
  const patches = cells.flatMap(polygon => partitionSlopes(polygon, edges));
  const peak = Math.max(...patches.flatMap(({ polygon, plane }) => polygon.map(point => evaluate(plane, point))));
  const scale = height / peak;
  const vertices: Coordinates[] = [];
  const junctions = [...new Map([...outline, ...cells.flat(), ...patches.flatMap(({ polygon }) => polygon)]
    .map(point => [point.map(value => Math.round(value / epsilon)).join(','), point])).values()];
  for (const { polygon, plane } of patches) {
    appendTriangles(vertices, splitPolygonEdges(polygon, junctions), point => Math.max(0, evaluate(plane, point)) * scale, true);
  }
  for (const cell of cells) appendTriangles(vertices, splitPolygonEdges(cell, junctions), () => -0.10, false);
  const perimeter = splitPolygonEdges(outline, junctions);
  for (const [index, [startX, startZ]] of perimeter.entries()) {
    const [endX, endZ] = perimeter[(index + 1) % perimeter.length]!;
    const startTop = [startX, 0, startZ] as const;
    const endBottom = [endX, -0.10, endZ] as const;
    vertices.push(startTop, endBottom, [startX, -0.10, startZ], startTop, [endX, 0, endZ], endBottom);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(vertices.flat(), 3));
  geometry.computeVertexNormals();

  const sample: SampleRoofSurface = (x, z) => {
    const point: Point = [x, z];
    if (!cells.some(cell => insideCell(cell, point))) return undefined;
    let nearest: Plane | undefined;
    let distance = Infinity;
    for (const candidates of edges) {
      const plane = candidates.reduce((largest, candidate) => evaluate(candidate, point) > evaluate(largest, point) ? candidate : largest);
      const value = evaluate(plane, point);
      if (value < distance) {
        nearest = plane;
        distance = value;
      }
    }
    if (!nearest) return undefined;
    return { height: Math.max(0, distance) * scale, normal: new Vector3(-nearest[0] * scale, 1, -nearest[1] * scale).normalize() };
  };
  sample.coversFootprint = ({ left, right, back, front }) => {
    const covered = cells.reduce((area, cell) => {
      const [cellLeft, cellBack] = cell[0]!;
      const [cellRight, cellFront] = cell[2]!;
      return area + Math.max(0, Math.min(right, cellRight) - Math.max(left, cellLeft))
        * Math.max(0, Math.min(front, cellFront) - Math.max(back, cellBack));
    }, 0);
    return covered >= (right - left) * (front - back) - epsilon;
  };
  return { geometry, sample };
}

function getConcaveRoofOutline(type: ConcaveRoofType, width: number, depth: number, overhang: number): Point[] {
  const left = -width / 2 - overhang;
  const right = -left;
  const rear = -depth / 2 - overhang;
  const front = -rear;
  const shoulder = -depth * 0.02 + overhang * 0.35;
  // Widen the eaves while keeping the recess open at the maximum supported overhang.
  if (type === 'hipL') return [[left, rear], [right, rear], [right, shoulder], [right * 0.12, shoulder], [right * 0.12, front], [left, front]];
  if (type === 'hipT') return [[left, rear], [right, rear], [right, shoulder], [right * 0.45, shoulder],
    [right * 0.45, front], [left * 0.45, front], [left * 0.45, shoulder], [left, shoulder]];
  return [[left, rear], [right, rear], [right, front], [right * 0.4, front],
    [right * 0.4, shoulder], [left * 0.4, shoulder], [left * 0.4, front], [left, front]];
}

function getRoofCells(outline: readonly Point[]) {
  const columns = [...new Set(outline.map(([x]) => x))].sort((first, second) => first - second);
  const rows = [...new Set(outline.map(([, z]) => z))].sort((first, second) => first - second);
  return columns.slice(1).flatMap((right, column) => rows.slice(1).flatMap((front, row): Point[][] => {
    const left = columns[column]!;
    const rear = rows[row]!;
    const middleX = (left + right) / 2;
    const middleZ = (rear + front) / 2;
    const crossings = outline.filter(([x, z], index) => {
      const [, nextZ] = outline[(index + 1) % outline.length]!;
      return x > middleX && (z > middleZ) !== (nextZ > middleZ);
    });
    return crossings.length % 2 ? [[[left, rear], [right, rear], [right, front], [left, front]]] : [];
  }));
}

function insideCell(cell: readonly Point[], [x, z]: Point) {
  const [left, rear] = cell[0]!;
  const [right, front] = cell[2]!;
  return x >= left - epsilon && x <= right + epsilon && z >= rear - epsilon && z <= front + epsilon;
}

// The mitered distance to an orthogonal segment is the maximum of its four axial planes.
function getDistancePlanes([startX, startZ]: Point, [endX, endZ]: Point): readonly Plane[] {
  return [
    [-1, 0, Math.min(startX, endX)], [1, 0, -Math.max(startX, endX)],
    [0, -1, Math.min(startZ, endZ)], [0, 1, -Math.max(startZ, endZ)],
  ];
}

function partitionSlopes(cell: Point[], edges: readonly (readonly Plane[])[]): RoofPatch[] {
  let patches: RoofPatch[] = [{ polygon: cell, plane: [0, 0, Infinity] }];
  for (const planes of edges) {
    const pieces = planes.map(plane => ({
      plane, polygon: planes.reduce((polygon, other) => plane === other ? polygon : clip(polygon, subtract(plane, other)), cell),
    })).filter(({ polygon }) => hasArea(polygon));
    patches = patches.flatMap(current => pieces.flatMap(({ polygon, plane }): RoofPatch[] => {
      const overlap = polygon.reduce((points, start, index) => {
        const end = polygon[(index + 1) % polygon.length]!;
        return clip(points, [start[1] - end[1], end[0] - start[0], start[0] * end[1] - end[0] * start[1]]);
      }, current.polygon);
      if (!hasArea(overlap)) return [];
      if (!Number.isFinite(current.plane[2])) return [{ polygon: overlap, plane }];
      const difference = subtract(plane, current.plane);
      if (difference.every(value => Math.abs(value) < epsilon)) return [{ polygon: overlap, plane }];
      return [
        { polygon: clip(overlap, difference), plane: current.plane },
        { polygon: clip(overlap, subtract(current.plane, plane)), plane },
      ].filter(patch => hasArea(patch.polygon));
    }));
  }
  return patches;
}

function evaluate([horizontal, depth, offset]: Plane, [x, z]: Point) {
  return horizontal * x + depth * z + offset;
}

function subtract(first: Plane, second: Plane): Plane {
  return [first[0] - second[0], first[1] - second[1], first[2] - second[2]];
}

function clip(polygon: Point[], plane: Plane) {
  const result: Point[] = [];
  for (const [index, start] of polygon.entries()) {
    const end = polygon[(index + 1) % polygon.length]!;
    const first = evaluate(plane, start);
    const second = evaluate(plane, end);
    if (first >= -epsilon) result.push(start);
    if ((first >= -epsilon) === (second >= -epsilon)) continue;
    const fraction = Math.max(0, Math.min(1, first / (first - second)));
    result.push([start[0] + (end[0] - start[0]) * fraction, start[1] + (end[1] - start[1]) * fraction]);
  }
  return result;
}

function area(first: Point, second: Point, third: Point) {
  return (second[0] - first[0]) * (third[1] - first[1]) - (second[1] - first[1]) * (third[0] - first[0]);
}

function hasArea(polygon: readonly Point[]) {
  const first = polygon[0];
  return !!first && polygon.slice(1, -1).some((point, index) => area(first, point, polygon[index + 2]!) > epsilon);
}

function splitPolygonEdges(polygon: readonly Point[], junctions: readonly Point[]) {
  return polygon.flatMap((start, index): Point[] => {
    const end = polygon[(index + 1) % polygon.length]!;
    const horizontal = end[0] - start[0];
    const depth = end[1] - start[1];
    const lengthSquared = horizontal * horizontal + depth * depth;
    if (lengthSquared < epsilon * epsilon) return [];
    const shared = junctions.flatMap(point => {
      if (Math.abs(area(start, end, point)) > epsilon) return [];
      const along = ((point[0] - start[0]) * horizontal + (point[1] - start[1]) * depth) / lengthSquared;
      return along > epsilon && along < 1 - epsilon ? [{ point, along }] : [];
    });
    return [start, ...shared.sort((first, second) => first.along - second.along).map(({ point }) => point)];
  });
}

function appendTriangles(vertices: Coordinates[], polygon: readonly Point[], level: (point: Point) => number, top: boolean) {
  if (polygon.length < 3) return;
  const first: Point = [polygon.reduce((sum, point) => sum + point[0], 0) / polygon.length,
    polygon.reduce((sum, point) => sum + point[1], 0) / polygon.length];
  const vertex = (point: Point): Coordinates => [point[0], level(point), point[1]];
  for (const [index, second] of polygon.entries()) {
    const third = polygon[(index + 1) % polygon.length]!;
    if (area(first, second, third) <= epsilon) continue;
    vertices.push(vertex(first), vertex(top ? third : second), vertex(top ? second : third));
  }
}
