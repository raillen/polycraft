import { BufferGeometry, Float32BufferAttribute, ShapeUtils, Vector2 } from 'three';
import polygonClipping from 'polygon-clipping';
import type { Pair, Polygon } from 'polygon-clipping';
import type { WallCutout } from './wall-layout';

export const wallTextureRepeatsPerMeter = 1.25;

export function createFacadeWall(
  length: number, height: number, thickness: number, cutouts: readonly WallCutout[], windowContours: readonly Pair[][] = [],
  hasBakedExterior = false,
) {
  const outline = rectangleContour({ left: -length / 2, right: length / 2, bottom: 0, top: height });
  const holes = [...cutouts.map(rectangleContour), ...windowContours];
  const polygons = polygonClipping.difference([outline], ...holes.map(contour => [contour] satisfies Polygon));

  const positions: number[] = [];
  const textureCoordinates: number[] = [];
  for (const polygon of polygons) {
    const rings = polygon.map(ring => ring.slice(0, -1).map(([x, y]) => new Vector2(x, y)));
    const [outer, ...inner] = rings;
    if (!outer) continue;
    appendWallFaces(outer, inner, thickness, positions, textureCoordinates);
    for (const ring of rings) appendReveals(ring, length / 2, height, thickness, positions, textureCoordinates);
  }

  if (positions.length === 0) return undefined;
  const geometry = new BufferGeometry();
  if (hasBakedExterior) {
    const { indices, exteriorCount } = indexWallMaterials(positions, textureCoordinates, length, height);
    // The GLB exporter uses index ranges to assign each group its own material.
    geometry.setIndex(indices);
    geometry.addGroup(0, exteriorCount, 1);
    geometry.addGroup(exteriorCount, indices.length - exteriorCount, 0);
  }
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(textureCoordinates, 2));
  geometry.computeVertexNormals();
  return geometry;
}

function indexWallMaterials(positions: readonly number[], textureCoordinates: number[], length: number, height: number) {
  const exteriorIndices: number[] = [];
  const remainingIndices: number[] = [];
  for (let vertex = 0; vertex < positions.length / 3; vertex += 3) {
    const start = vertex * 3;
    const isExterior = positions[start + 2] === 0 && positions[start + 5] === 0 && positions[start + 8] === 0;
    const group = isExterior ? exteriorIndices : remainingIndices;
    group.push(vertex, vertex + 1, vertex + 2);
    if (!isExterior) continue;
    for (let corner = vertex; corner < vertex + 3; corner++) {
      textureCoordinates[corner * 2] = positions[corner * 3]! / length + 0.5;
      textureCoordinates[corner * 2 + 1] = positions[corner * 3 + 1]! / height;
    }
  }
  return { indices: exteriorIndices.concat(remainingIndices), exteriorCount: exteriorIndices.length };
}

function rectangleContour({ left, right, bottom, top }: WallCutout): Pair[] {
  return [[left, bottom], [right, bottom], [right, top], [left, top]];
}

function appendWallFaces(
  outer: Vector2[], holes: Vector2[][], thickness: number, positions: number[], textureCoordinates: number[],
) {
  const triangles = ShapeUtils.triangulateShape(outer, holes);
  const points = [outer, ...holes].flat();
  for (const triangle of triangles) {
    const [first, second, third] = triangle.map(index => points[index]);
    if (!first || !second || !third) continue;
    for (const point of [first, second, third]) positions.push(point.x, point.y, 0);
    for (const point of [third, second, first]) positions.push(point.x, point.y, -thickness);
    for (const point of [first, second, third, third, second, first]) {
      textureCoordinates.push(point.x * wallTextureRepeatsPerMeter, point.y * wallTextureRepeatsPerMeter);
    }
  }
}

function appendReveals(
  ring: readonly Vector2[], extent: number, height: number, thickness: number, positions: number[], textureCoordinates: number[],
) {
  let distance = 0;
  for (const [index, start] of ring.entries()) {
    const end = ring[(index + 1) % ring.length]!;
    const nextDistance = distance + start.distanceTo(end);
    // Perpendicular walls and slabs close the envelope at the original rectangle's edges.
    if (!isEnvelopeEdge(start, end, extent, height)) {
      positions.push(start.x, start.y, 0, start.x, start.y, -thickness, end.x, end.y, -thickness,
        start.x, start.y, 0, end.x, end.y, -thickness, end.x, end.y, 0);
      const startTexture = distance * wallTextureRepeatsPerMeter;
      const endTexture = nextDistance * wallTextureRepeatsPerMeter;
      const depthTexture = thickness * wallTextureRepeatsPerMeter;
      textureCoordinates.push(startTexture, 0, startTexture, depthTexture, endTexture, depthTexture,
        startTexture, 0, endTexture, depthTexture, endTexture, 0);
    }
    distance = nextDistance;
  }
}

function isEnvelopeEdge(start: Vector2, end: Vector2, extent: number, height: number) {
  return (start.x === end.x && Math.abs(start.x) === extent)
    || (start.y === end.y && (start.y === 0 || start.y === height));
}
