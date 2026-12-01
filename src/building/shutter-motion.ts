import type { BuildingParameters } from '../model/parameters';
import { resolveRotatingVolumes } from './piece-motion';
import type { MotionObstacle } from './piece-motion';
import type { OrientedVolume } from './spatial-reservations';

const minimumHingeDepth = 0.205;
const openAngle = Math.PI * 6 / 7;

export const shutterSides = [-1, 1] as const;
type ShutterSide = (typeof shutterSides)[number];
export type ShutterAngles = readonly [number | null, number | null];
type WindowType = BuildingParameters['windowType'];

export const shutterFrameDepth = 0.057;
export const shutterLouverDepth = 0.024;
export const shutterLouverSlope = 0.33;
export const shutterLouverPitch = 0.13;
export const shutterLouverFill = 0.46;
export const shutterEdgeInset = 0.007;
export const shutterCenterGap = 0.008;

export function getShutterSize(type: WindowType, width: number, height: number) {
  const diameter = Math.min(width, height);
  return type === 'round' ? { width: diameter, height: diameter } : { width, height };
}

export function getShutterHingeDepth(type: WindowType, frameThickness: number) {
  // The thicker round trim extends beyond the standard position of the hinge.
  return type === 'round' ? Math.max(minimumHingeDepth, 0.12 + frameThickness * 0.72) : minimumHingeDepth;
}

export function getShutterHinge(height: number, side: ShutterSide) {
  return { width: 0.036, height: Math.min(0.11, height * 0.28), depth: 0.035, centerX: -side * 0.02, centerZ: 0.029 };
}

interface ShutterMount {
  hingeX: number;
  hingeZ: number;
  centerY: number;
  width: number;
  height: number;
  side: ShutterSide;
}

export function getShutterMounts(
  { windowType, windowFrame }: BuildingParameters, { centerX, centerY, width, height }: { centerX: number; centerY: number; width: number; height: number },
) {
  const size = getShutterSize(windowType, width, height);
  const hingeZ = getShutterHingeDepth(windowType, windowFrame);
  return shutterSides.map((side): ShutterMount =>
    ({ ...size, hingeX: centerX + side * size.width / 2, hingeZ, centerY, side }));
}

export function getShutterVolumes(mount: ShutterMount, rotationY: number): readonly [OrientedVolume, OrientedVolume] {
  const { side, width, height } = mount;
  const leafLength = width / 2 - shutterEdgeInset - shutterCenterGap;
  const halfDepth = Math.max(shutterFrameDepth / 2, shutterLouverDepth / 2 + shutterLouverPitch * shutterLouverFill * shutterLouverSlope);
  const hinge = getShutterHinge(height, side);
  return [
    placeVolume(mount, rotationY, -side * (shutterEdgeInset + leafLength / 2), 0, leafLength, height - shutterEdgeInset * 2, halfDepth * 2),
    placeVolume(mount, rotationY, hinge.centerX, hinge.centerZ, hinge.width, hinge.height, hinge.depth),
  ];
}

function placeVolume(
  { hingeX, hingeZ, centerY }: ShutterMount, rotationY: number, localX: number, localZ: number,
  width: number, height: number, depth: number,
): OrientedVolume {
  const cosine = Math.cos(rotationY);
  const sine = Math.sin(rotationY);
  return {
    centerX: hingeX + localX * cosine + localZ * sine,
    centerZ: hingeZ - localX * sine + localZ * cosine,
    halfWidth: width / 2,
    halfDepth: depth / 2,
    vertical: { minimum: centerY - height / 2, maximum: centerY + height / 2 },
    rotationY,
  };
}

const ajarAngle = Math.PI * 0.36;

export function resolveShutterMotion<Source extends string>(
  mount: ShutterMount, state: boolean | 'open' | 'ajar' | 'closed', obstacles: readonly MotionObstacle<Source>[],
) {
  const target = state === true || state === 'open'
    ? mount.side * openAngle
    : state === 'ajar'
      ? mount.side * ajarAngle
      : 0;
  const sweepRadius = mount.width / 2 + 0.055;
  const sweepBounds: OrientedVolume = {
    centerX: mount.hingeX, centerZ: mount.hingeZ, halfWidth: sweepRadius, halfDepth: sweepRadius, rotationY: 0,
    vertical: { minimum: mount.centerY - mount.height / 2, maximum: mount.centerY + mount.height / 2 },
  };
  return resolveRotatingVolumes(target, sweepBounds, angle => getShutterVolumes(mount, angle), obstacles);
}
