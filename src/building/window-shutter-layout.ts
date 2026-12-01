import type { ArchitectureOptions } from '../model/architecture';
import type { BuildingParameters } from '../model/parameters';
import { getFacadeWindowOptions } from '../model/facade-window-options';
import { facadeSides } from '../model/window-layout';
import type { FloorPlacement } from './parts';
import { balconyRailingInset, balconySlabHeight } from './placement';
import type { BalconyWing } from './placement';
import { balconyRailingHeight, getBalconyLandingCenter, railingCaps, splitRailingAtLanding } from './railing-layout';
import { getShutterMounts, getShutterVolumes, resolveShutterMotion } from './shutter-motion';
import type { ShutterAngles } from './shutter-motion';
import type { MotionObstacle } from './piece-motion';
import { orientAxisAlignedVolume, transformVolume } from './spatial-reservations';
import { createSpatialIndex } from './spatial-index';
import type { Interval, OrientedVolume } from './spatial-reservations';
import type { StairPlan } from './stair-layout';
import { bayWindowProjection, getFloorWalls } from './wall-layout';
import type { OpeningKind, WallObstacle, WallOpenings, WallReservationSource, WallReservations, WallSide, WallSpan } from './wall-layout';
import type { FloorWindowPlan, WindowPlacement } from './window-layout';

type ShutterBlocker = WallReservationSource | OpeningKind | 'ordinary-window' | 'shutter';

export interface ShutterAdjustment {
  side: WallSide;
  leaf: 'left' | 'right';
  angle: number | null;
  blockedPose: OrientedVolume;
  blockers: readonly ShutterBlocker[];
}

export function fitFloorShutters(
  parameters: BuildingParameters, floor: FloorPlacement, windows: FloorWindowPlan, openings: WallOpenings,
  reservations: WallReservations, architecture: ArchitectureOptions, wings: readonly BalconyWing[], stair?: StairPlan,
): ShutterAdjustment[] {
  const modes = facadeSides.map(side => ({ side, mode: getFacadeWindowOptions(parameters, side, architecture.shutters).shutters }));
  if (!modes.some(({ side, mode }) => mode !== 'none' && windows[side].length)) return [];
  const walls = getFloorWalls(floor);
  const toFloor = (side: WallSide, volume: OrientedVolume) => {
    const { centerX, centerZ, rotationY } = walls[side];
    return transformVolume(volume, centerX, centerZ, rotationY);
  };
  function toWall(side: WallSide, volume: OrientedVolume) {
    const { centerX, centerZ, rotationY } = walls[side];
    return transformVolume({ ...volume, centerX: volume.centerX - centerX, centerZ: volume.centerZ - centerZ }, 0, 0, -rotationY);
  }
  const fixed = facadeSides.flatMap(side => {
    const wing = wings.find(candidate => candidate.side === side);
    const obstacles = [...openings[side], ...reservations[side]].map(obstacle => getWallObstacleVolume(parameters, obstacle));
    if (wing) obstacles.push(...getBalconyRailVolumes(parameters, wing, stair));
    return obstacles.map(obstacle => ({ ...obstacle, volume: toFloor(side, obstacle.volume) }));
  });
  const assemblies = modes.flatMap(({ side, mode }) => windows[side].map(window => ({
    side, window, mode,
    frame: toFloor(side, getWindowFrameVolume(parameters, window).volume),
    leaves: mode === 'none' ? [] : getShutterMounts(parameters, window).map(mount => ({
      mount, occupied: getShutterVolumes(mount, 0).map(volume => toFloor(side, volume)),
    })),
  })));
  const indexed = [...fixed, ...assemblies.map(assembly => ({ source: 'ordinary-window' as const, volume: assembly.frame, assembly }))];
  const queryFixed = indexed.length >= 24 ? createSpatialIndex(indexed) : () => indexed;
  const adjustments: ShutterAdjustment[] = [];

  for (const assembly of assemblies) {
    const { side, window, mode, leaves } = assembly;
    if (!leaves.length) continue;
    const neighbourLeaves = assemblies.flatMap(other => other === assembly ? []
      : other.leaves.flatMap(leaf => leaf.occupied.map(volume => ({ source: 'shutter' as const, volume }))));
    const angles: [ShutterAngles[0], ShutterAngles[1]] = [null, null];
    for (const leaf of leaves) {
      const { mount } = leaf;
      const radius = mount.width / 2 + 0.08;
      const region = toFloor(side, { centerX: mount.hingeX, centerZ: mount.hingeZ, halfWidth: radius, halfDepth: radius, rotationY: 0,
        vertical: { minimum: mount.centerY - mount.height / 2, maximum: mount.centerY + mount.height / 2 } });
      const blockers = [...queryFixed(region).filter(obstacle => !('assembly' in obstacle) || obstacle.assembly !== assembly), ...neighbourLeaves]
        .map(({ source, volume }) => ({ source, volume: toWall(side, volume) }));
      const result = resolveShutterMotion(mount, mode === 'none' ? 'closed' : mode, blockers);
      angles[mount.side < 0 ? 0 : 1] = result.angle;
      leaf.occupied = result.angle === null ? [] : getShutterVolumes(mount, result.angle).map(volume => toFloor(side, volume));
      if (result.blockedPose) adjustments.push({
        side, leaf: mount.side < 0 ? 'left' : 'right', angle: result.angle, blockedPose: result.blockedPose, blockers: result.blockers,
      });
    }
    window.shutterAngles = angles;
  }
  return adjustments;
}

function getWindowFrameVolume(parameters: BuildingParameters, window: WindowPlacement) {
  const { centerX, centerY, width, height } = window;
  const isRound = parameters.windowType === 'round';
  const frame = parameters.windowFrame;
  const halfWidth = (isRound ? Math.min(width, height) : width) / 2 + frame;
  const halfHeight = (isRound ? Math.min(width, height) : height) / 2 + frame;
  const projection = isRound ? Math.max(0.18, 0.085 + 0.72 * frame) : 0.18;
  return createObstacle('ordinary-window', { left: centerX - halfWidth, right: centerX + halfWidth },
    { minimum: centerY - halfHeight, maximum: centerY + halfHeight }, { minimum: -0.18, maximum: projection });
}

function getWallObstacleVolume(parameters: BuildingParameters, obstacle: WallObstacle) {
  if ('kind' in obstacle) {
    const exteriorDepth = obstacle.kind === 'bay' ? bayWindowProjection
      : obstacle.kind === 'corner' || obstacle.kind === 'shop' ? 0.18 : Math.max(0.8, parameters.balconyDepth);
    return createObstacle(obstacle.kind, obstacle, { minimum: obstacle.bottom, maximum: obstacle.top },
      { minimum: 0, maximum: exteriorDepth });
  }
  return createObstacle(obstacle.source, obstacle, obstacle.vertical ?? { minimum: 0, maximum: parameters.floorHeight },
    obstacle.depth ?? { minimum: 0, maximum: obstacle.source === 'downspout' ? 0.16 : 0.12 });
}

function getBalconyRailVolumes(parameters: BuildingParameters, wing: BalconyWing, stair?: StairPlan) {
  const centerDepth = parameters.balconyDepth - balconyRailingInset;
  const cap = railingCaps[parameters.railingType];
  return splitRailingAtLanding(wing.width, getBalconyLandingCenter(wing, stair))
    .filter(({ length }) => length > 0.08)
    .map(({ center, length }) => {
      const centerX = wing.wallCenter + center;
      const halfWidth = (length + cap.extension) / 2;
      return createObstacle('balcony-railing', { left: centerX - halfWidth, right: centerX + halfWidth },
        { minimum: balconySlabHeight, maximum: balconySlabHeight + balconyRailingHeight + cap.elevation + cap.height / 2 },
        { minimum: centerDepth - cap.depth / 2, maximum: centerDepth + cap.depth / 2 });
    });
}

function createObstacle(source: ShutterBlocker, { left, right }: WallSpan, vertical: Interval, depth: Interval): MotionObstacle<ShutterBlocker> {
  return { source, volume: orientAxisAlignedVolume({ horizontal: { minimum: left, maximum: right }, vertical, depth }) };
}
