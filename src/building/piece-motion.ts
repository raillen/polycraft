import { orientedVolumesOverlap } from './spatial-reservations';
import type { OrientedVolume } from './spatial-reservations';

const maximumSweepStep = Math.PI / 36;
const fitClearance = 0.015;

export interface MotionObstacle<Source extends string> {
  source: Source;
  volume: OrientedVolume;
}

export function resolveRotatingVolumes<Source extends string>(
  target: number, sweepBounds: OrientedVolume, getVolumes: (angle: number) => readonly [OrientedVolume, ...OrientedVolume[]],
  obstacles: readonly MotionObstacle<Source>[],
) {
  const nearby = obstacles.filter(({ volume }) => orientedVolumesOverlap(sweepBounds, volume, fitClearance));
  const closed = getVolumes(0);
  const closedBlockers = findMotionBlockers(closed, nearby, fitClearance);
  if (closedBlockers.length) return { angle: null, blockers: closedBlockers, blockedPose: closed[0] };
  if (target === 0 || nearby.length === 0) return { angle: target, blockers: [] };

  const steps = Math.ceil(Math.abs(target) / maximumSweepStep);
  const step = target / steps;
  // Bound the travel between samples by the greatest chord from the midpoint to either end.
  const travel = 2 * sweepBounds.halfWidth * Math.sin(Math.abs(step) / 4);
  for (let index = 0; index < steps; index++) {
    const poses = getVolumes((index + 0.5) * step);
    // The extra allowance is horizontal. A turning leaf never changes its vertical interval.
    const swept = poses.map(pose => ({ ...pose, halfWidth: pose.halfWidth + travel, halfDepth: pose.halfDepth + travel }));
    const blockers = findMotionBlockers(swept, nearby, fitClearance);
    if (blockers.length) return { angle: index * step, blockers, blockedPose: poses[0] };
  }
  return { angle: target, blockers: [] };
}

function findMotionBlockers<Source extends string>(
  poses: readonly OrientedVolume[], obstacles: readonly MotionObstacle<Source>[], clearance: number,
) {
  return [...new Set(obstacles.filter(({ volume }) => poses.some(pose => orientedVolumesOverlap(pose, volume, clearance)))
    .map(({ source }) => source))];
}
