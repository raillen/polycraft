import { MathUtils, Vector3 } from 'three';
import type { Camera } from 'three';
import type { DiagnosticKind, DiagnosticOutline } from './diagnostic-outlines';

interface ViewportPoint {
  x: number;
  y: number;
  width: number;
  height: number;
}

const pickingPriority: Record<DiagnosticKind, number> = { rejected: 0, reservation: 1, opening: 2, connector: 2, roof: 3 };

export function pickDiagnosticOutline(
  outlines: readonly DiagnosticOutline[], camera: Camera, click: ViewportPoint,
  isVisible: (point: Vector3) => boolean = () => true,
) {
  const cameraPosition = camera.getWorldPosition(new Vector3());
  const fromOutlineToCamera = new Vector3();
  const candidates: { index: number; distance: number; depth: number; priority: number }[] = [];
  for (const [index, { points, facing, kind }] of outlines.entries()) {
    const firstPoint = points[0];
    if (!firstPoint || (facing && fromOutlineToCamera.subVectors(cameraPosition, firstPoint).dot(facing) <= 0)) continue;
    const match = findClosestSegment(points, camera, click);
    if (match.distance > 8 || !match.point || (kind !== 'roof' && !isVisible(match.point))) continue;
    candidates.push({ index, distance: match.distance, depth: match.depth, priority: pickingPriority[kind] });
  }
  const closest = candidates.reduce((distance, candidate) => Math.min(distance, candidate.distance), Infinity);
  // When lines share pixels, prefer the rejected position so it can be inspected directly.
  return candidates.filter(candidate => candidate.distance <= closest + 1)
    .sort((first, second) => first.priority - second.priority || first.depth - second.depth || first.distance - second.distance)[0]?.index;
}

function findClosestSegment(points: readonly Vector3[], camera: Camera, { x, y, width, height }: ViewportPoint) {
  const projected = points.map(point => point.clone().project(camera));
  let distance = Infinity;
  let depth = Infinity;
  let point: Vector3 | undefined;
  for (const [index, start] of projected.entries()) {
    const end = projected[(index + 1) % projected.length]!;
    if (start.z < -1 || start.z > 1 || end.z < -1 || end.z > 1) continue;
    const startX = (start.x + 1) * width / 2;
    const startY = (1 - start.y) * height / 2;
    const deltaX = (end.x - start.x) * width / 2;
    const deltaY = (start.y - end.y) * height / 2;
    const lengthSquared = deltaX ** 2 + deltaY ** 2;
    if (lengthSquared === 0) continue;
    const along = MathUtils.clamp(((x - startX) * deltaX + (y - startY) * deltaY) / lengthSquared, 0, 1);
    const distanceToSegment = Math.hypot(x - startX - along * deltaX, y - startY - along * deltaY);
    if (distanceToSegment >= distance) continue;
    distance = distanceToSegment;
    depth = MathUtils.lerp(start.z, end.z, along);
    point = new Vector3((startX + deltaX * along) * 2 / width - 1, 1 - (startY + deltaY * along) * 2 / height, depth)
      .unproject(camera);
  }
  return { distance, depth, point };
}
