import type { ArchitectureOptions } from '../model/architecture';
import type { BuildingParameters } from '../model/parameters';
import { getPorchLayout, porchColumnCapWidth, porchDepth } from './facade-clearances';
import { getAnnexDimensions } from './placement';
import { resolveRotatingVolumes } from './piece-motion';
import { orientAxisAlignedVolume } from './spatial-reservations';
import type { OrientedVolume } from './spatial-reservations';
import { getStairClearanceVolumes } from './stair-layout';
import type { StairPlan } from './stair-layout';

type GarageBlocker = 'porch-column' | 'external-stair';

export function planGarageMotion(parameters: BuildingParameters, architecture: ArchitectureOptions, doorCenter: number, stair?: StairPlan) {
  if (architecture.annexSide === 'none' || architecture.annexUse !== 'garage'
    || (architecture.garageDoor !== 'tilt' && architecture.garageDoor !== 'raised')) return undefined;
  const annex = getAnnexDimensions(parameters, architecture);
  const leafHeight = annex.height - 0.42;
  const hingeHeight = leafHeight + 0.1;
  const depth = annex.frontZ + 0.06;
  const halfWidth = (annex.width - 0.48) / 2;
  // Relabel the axes so the shared yaw solver evaluates pitch in the Y/Z plane.
  const crossSpan = { minimum: annex.centerX - halfWidth, maximum: annex.centerX + halfWidth };
  const radius = leafHeight + 0.1;
  const sweep: OrientedVolume = { centerX: hingeHeight, centerZ: depth, halfWidth: radius, halfDepth: radius, rotationY: 0, vertical: crossSpan };
  const obstacles = (stair ? getStairClearanceVolumes(stair) : []).map(volume => ({ source: 'external-stair' as GarageBlocker,
    volume: orientAxisAlignedVolume({ horizontal: volume.vertical, vertical: volume.horizontal, depth: volume.depth }) }));
  if (architecture.hasPorch) {
    const depthCenter = parameters.depth / 2 + porchDepth - 0.15;
    for (const columnX of getPorchLayout(parameters, architecture.hasCommercialGroundFloor, doorCenter).columnCenters) {
      obstacles.push({ source: 'porch-column', volume: orientAxisAlignedVolume({
        horizontal: { minimum: 0, maximum: parameters.foundationHeight + parameters.floorHeight },
        vertical: { minimum: columnX - porchColumnCapWidth / 2, maximum: columnX + porchColumnCapWidth / 2 },
        depth: { minimum: depthCenter - porchColumnCapWidth / 2, maximum: depthCenter + porchColumnCapWidth / 2 },
      }) });
    }
  }
  const target = architecture.garageDoor === 'raised' ? Math.PI / 2 - 0.06 : 0.26;
  const result = resolveRotatingVolumes(target, sweep, angle => [{
    ...sweep, centerX: hingeHeight - leafHeight / 2 * Math.cos(angle), centerZ: depth + leafHeight / 2 * Math.sin(angle),
    halfWidth: leafHeight / 2, halfDepth: 0.1, rotationY: angle,
  }], obstacles);
  return { angle: -(result.angle ?? 0), blockers: result.blockers, blockedPose: result.blockedPose };
}

export type GarageMotion = NonNullable<ReturnType<typeof planGarageMotion>>;
