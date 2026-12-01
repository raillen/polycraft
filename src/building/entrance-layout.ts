import { Shape } from 'three';
import type { ArchitectureOptions } from '../model/architecture';
import type { BuildingParameters } from '../model/parameters';
import { getPorchLayout, porchColumnCapWidth, porchDepth } from './facade-clearances';
import { resolveRotatingVolumes } from './piece-motion';
import type { MotionObstacle } from './piece-motion';
import { orientAxisAlignedVolume } from './spatial-reservations';
import type { OrientedVolume } from './spatial-reservations';
import type { WallOpenings, WallReservations } from './wall-layout';
import { createWindowProfile } from './window-profiles';

export const entranceHingeDepth = 0.06;

type EntranceBlocker = 'porch-column' | 'ground-railing' | 'corner' | 'bay' | 'interior-wall';

export interface EntranceAdjustment {
  angle: number;
  blockedPose: OrientedVolume;
  blockers: readonly EntranceBlocker[];
}

export function getEntranceDimensions(parameters: BuildingParameters) {
  return { width: Math.min(parameters.doorWidth, parameters.width - 0.8),
    height: Math.min(parameters.doorHeight, parameters.floorHeight - 0.22), frameThickness: 0.11 };
}

export function getEntranceProfile(width: number, height: number, border = 0, type: BuildingParameters['doorType'] = 'arch') {
  if (type !== 'pointed') return createWindowProfile('arch', width, height, border);
  const halfWidth = width / 2 + border;
  const halfHeight = height / 2 + border;
  const spring = halfHeight - Math.min(width * 0.66, height * 0.46);
  const shape = new Shape();
  shape.moveTo(-halfWidth, -halfHeight);
  shape.lineTo(halfWidth, -halfHeight);
  shape.lineTo(halfWidth, spring);
  shape.quadraticCurveTo(halfWidth * 0.88, halfHeight * 0.56 + spring * 0.44, 0, halfHeight);
  shape.quadraticCurveTo(-halfWidth * 0.88, halfHeight * 0.56 + spring * 0.44, -halfWidth, spring);
  return shape.getPoints(12);
}

export function hasCurvedEntrance(type: BuildingParameters['doorType']) {
  return type === 'arch' || type === 'pointed';
}

export function needsClearEntrance(parameters: BuildingParameters, architecture: ArchitectureOptions) {
  return (
    hasCurvedEntrance(parameters.doorType) ||
    architecture.entranceSwing !== 'closed' ||
    architecture.entranceOpenState !== 'closed'
  );
}

export function planEntranceMotion(
  parameters: BuildingParameters, architecture: ArchitectureOptions, center: number,
  openings: WallOpenings, reservations: WallReservations,
): { angles?: readonly number[]; adjustments: EntranceAdjustment[] } {
  const effectiveSwing = architecture.entranceSwing !== 'closed'
    ? architecture.entranceSwing
    : architecture.entranceOpenState !== 'closed'
      ? 'outward'
      : 'closed';
  if (effectiveSwing === 'closed') return { adjustments: [] };
  const openRatio = architecture.entranceOpenState === 'ajar' ? 0.42 : 1;
  const { width, height } = getEntranceDimensions(parameters);
  const vertical = { minimum: 0.085, maximum: height - 0.025 };
  const obstacles = getEntranceObstacles(parameters, architecture, center, openings, reservations);
  const direction = effectiveSwing === 'inward' ? 1 : -1;
  const isDoubleLeaf = parameters.doorType === 'double' || parameters.doorType === 'french';
  const leafSides = isDoubleLeaf ? [-1, 1] : [-1];
  const leafWidth = width / leafSides.length;
  const adjustments: EntranceAdjustment[] = [];
  const angles = leafSides.map(side => {
    const hingeX = center + side * width / 2;
    const radius = leafWidth + 0.12;
    const sweep = { centerX: hingeX, centerZ: entranceHingeDepth, halfWidth: radius, halfDepth: radius, rotationY: 0, vertical };
    const result = resolveRotatingVolumes(direction * -side * (Math.PI / 2) * openRatio, sweep, angle => {
      const reach = -side * leafWidth / 2;
      return [{ centerX: hingeX + reach * Math.cos(angle), centerZ: entranceHingeDepth - reach * Math.sin(angle),
        halfWidth: leafWidth / 2, halfDepth: 0.105, rotationY: angle, vertical }];
    }, obstacles);
    const angle = result.angle ?? 0;
    if (result.blockedPose) adjustments.push({ angle, blockers: result.blockers, blockedPose: result.blockedPose });
    return angle;
  });
  return { angles, adjustments };
}

function getEntranceObstacles(
  parameters: BuildingParameters, architecture: ArchitectureOptions, center: number, openings: WallOpenings, reservations: WallReservations,
) {
  const obstacles: MotionObstacle<EntranceBlocker>[] = [];
  function register(source: EntranceBlocker, left: number, right: number, back: number, front: number, bottom: number, top: number) {
    obstacles.push({ source, volume: orientAxisAlignedVolume({ horizontal: { minimum: left, maximum: right },
      depth: { minimum: back, maximum: front }, vertical: { minimum: bottom, maximum: top } }) });
  }
  const { width, depth, floorHeight } = parameters;
  register('interior-wall', -width / 2, -width / 2 + 0.18, -depth, -0.18, 0, floorHeight);
  register('interior-wall', width / 2 - 0.18, width / 2, -depth, -0.18, 0, floorHeight);
  register('interior-wall', -width / 2, width / 2, -depth, -depth + 0.18, 0, floorHeight);
  if (architecture.hasPorch) {
    for (const x of getPorchLayout(parameters, architecture.hasCommercialGroundFloor, center).columnCenters) {
      register('porch-column', x - porchColumnCapWidth / 2, x + porchColumnCapWidth / 2,
        porchDepth - 0.28, porchDepth - 0.02, 0, floorHeight - 0.25);
    }
  }
  for (const opening of openings.front) {
    if (opening.kind === 'bay' || opening.kind === 'corner') {
      register(opening.kind, opening.left, opening.right, 0, opening.kind === 'bay' ? 0.43 : 0.11, opening.bottom, opening.top);
    }
  }
  for (const reservation of reservations.front) {
    if (reservation.source === 'ground-railing' && reservation.depth && reservation.vertical) {
      register(reservation.source, reservation.left, reservation.right, reservation.depth.minimum, reservation.depth.maximum,
        reservation.vertical.minimum, reservation.vertical.maximum);
    }
  }
  return obstacles;
}
