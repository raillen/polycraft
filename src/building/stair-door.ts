import { resolveRotatingVolumes } from './piece-motion';
import { orientAxisAlignedVolume } from './spatial-reservations';
import type { WallOpening } from './wall-layout';

export interface StairDoorPose {
  hingeX: number;
  side: -1 | 1;
  angle: number;
}

export function getStairDoorPose(opening: WallOpening, wallLength: number, interiorDepth: number): StairDoorPose | undefined {
  const width = opening.right - opening.left;
  const center = (opening.left + opening.right) / 2;
  const leafWidth = width - 0.115;
  const hingeDepth = -0.05;
  const vertical = { minimum: 0.02, maximum: opening.top - opening.bottom - 0.06 };
  const perimeter = [
    { left: -wallLength / 2 - center, right: -wallLength / 2 - center + 0.18, back: -interiorDepth, front: -0.18 },
    { left: wallLength / 2 - center - 0.18, right: wallLength / 2 - center, back: -interiorDepth, front: -0.18 },
    { left: -wallLength / 2 - center, right: wallLength / 2 - center, back: -interiorDepth, front: -interiorDepth + 0.18 },
  ].map(({ left, right, back, front }) => ({ source: 'interior-wall', volume: orientAxisAlignedVolume({
    horizontal: { minimum: left, maximum: right }, vertical, depth: { minimum: back, maximum: front },
  }) }));
  for (const side of [-1, 1] as const) {
    const hingeX = side * (width / 2 - 0.055);
    const radius = leafWidth + 0.10;
    const requested = -side * Math.PI / 2;
    const sweep = { centerX: hingeX, centerZ: hingeDepth, halfWidth: radius, halfDepth: radius, rotationY: 0, vertical };
    const result = resolveRotatingVolumes(requested, sweep, angle => [{
      centerX: hingeX - side * leafWidth / 2 * Math.cos(angle),
      centerZ: hingeDepth + side * leafWidth / 2 * Math.sin(angle),
      halfWidth: leafWidth / 2, halfDepth: 0.06, rotationY: angle, vertical,
    }], perimeter);
    if (result.angle === requested) return { hingeX, angle: requested, side };
  }
  // A clear stair exit has priority when neither handing can reach the open position.
  return undefined;
}
