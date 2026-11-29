import type { ArchitectureOptions } from '../model/architecture';
import type { BuildingParameters } from '../model/parameters';
import type { FacadeSide } from '../model/window-layout';
import type { FloorPlacement } from './parts';
import { balconyWalkingHeight, getAnnexDimensions, getBalconyRailReturnCenters,
  getStorefrontOpeningWidth, getUpperAccessDoorTop, penthouseDeckThickness } from './placement';
import type { BalconyWing } from './placement';
import type { StairPlan } from './stair-layout';
import { intervalsOverlap } from './spatial-reservations';
import type { Interval } from './spatial-reservations';
import { getStairDoorPose } from './stair-door';
import type { StairDoorPose } from './stair-door';

export type WallSide = FacadeSide;
export type OpeningKind = 'entrance' | 'shop' | 'bay' | 'corner' | 'balcony' | 'stairs' | 'annex-terrace';

export interface WallSpan {
  left: number;
  right: number;
}

export interface WallCutout extends WallSpan {
  bottom: number;
  top: number;
}

export interface WallOpening extends WallCutout {
  kind: OpeningKind;
  stairDoor?: StairDoorPose;
}

export type WallOpenings = Record<WallSide, WallOpening[]>;
export type WallReservationSource = 'balcony-railing' | 'annex' | 'annex-railing' | 'entry-clearance' | 'downspout' | 'ground-railing' | 'louvers' | 'sign' | 'ordinary-window';
export interface WallReservation extends WallSpan {
  source: WallReservationSource;
  vertical?: Interval;
  depth?: Interval;
}
export type WallReservations = Record<WallSide, WallReservation[]>;
export type WallObstacle = WallOpening | WallReservation;

export interface FacadeAdjustment {
  source: 'ordinary-window' | 'corner' | 'louvers' | 'balcony-platform' | 'sign';
  side: WallSide;
  preferred: WallCutout;
  change: 'relocated' | 'narrowed' | 'omitted';
  blockers: readonly (OpeningKind | WallReservationSource)[];
}

export function getWallBlockers(position: WallSpan, obstacles: readonly WallObstacle[], clearance: number) {
  return [...new Set(obstacles.filter(obstacle => !hasWallSpanClearance(position, [obstacle], clearance))
    .map(obstacle => 'kind' in obstacle ? obstacle.kind : obstacle.source))];
}

export function getWallObstacles<T extends WallSpan>(
  obstacles: readonly T[], vertical: Interval, depth: Interval, clearance = 0.04,
) {
  return obstacles.filter(obstacle => {
    if ('bottom' in obstacle && 'top' in obstacle && typeof obstacle.bottom === 'number' && typeof obstacle.top === 'number') {
      return intervalsOverlap(vertical, { minimum: obstacle.bottom, maximum: obstacle.top }, clearance);
    }
    const reservation: WallSpan & Pick<WallReservation, 'vertical' | 'depth'> = obstacle;
    return (!reservation.vertical || intervalsOverlap(vertical, reservation.vertical, clearance))
      && (!reservation.depth || intervalsOverlap(depth, reservation.depth, clearance));
  });
}

export interface BayWindowAdjustment {
  floorNumber: number;
  change: 'relocated' | 'narrowed' | 'omitted';
  reason: 'circulation' | 'wall-space';
}

export interface BayWindowRejection {
  position: WallCutout;
  adjustment: BayWindowAdjustment;
  blockers: readonly (OpeningKind | WallReservationSource | 'circulation')[];
}

interface FloorOpeningLayout {
  openings: WallOpenings;
  cornerAdjustments?: readonly FacadeAdjustment[];
  bayCirculation?: readonly WallSpan[];
  rejectedBayWindow?: BayWindowRejection;
}

export function getFreeWallSpans(wall: WallSpan, reservations: readonly WallSpan[], clearance: number) {
  const available: WallSpan[] = [];
  let availableLeft = wall.left;
  for (const reservation of [...reservations].sort((first, second) => first.left - second.left)) {
    const availableRight = Math.min(wall.right, reservation.left - clearance);
    if (availableRight > availableLeft) available.push({ left: availableLeft, right: availableRight });
    availableLeft = Math.max(availableLeft, reservation.right + clearance);
  }
  if (wall.right > availableLeft) available.push({ left: availableLeft, right: wall.right });
  return available;
}

export function hasWallSpanClearance(candidate: WallSpan, reservations: readonly WallSpan[], clearance: number) {
  const tolerance = 0.000001;
  return reservations.every(existing => existing.right + clearance <= candidate.left + tolerance
    || candidate.right + clearance <= existing.left + tolerance);
}

export function fitWidestWallSpan(
  wall: WallSpan, reservations: readonly WallSpan[], clearance: number, preferredWidth: number, preferredCenter = 0,
) {
  const widest = getFreeWallSpans(wall, reservations, clearance).reduce((best, span) =>
    span.right - span.left > best.right - best.left ? span : best, { left: wall.left, right: wall.left });
  const width = Math.min(preferredWidth, widest.right - widest.left);
  const centerX = Math.max(widest.left + width / 2, Math.min(preferredCenter, widest.right - width / 2));
  return { centerX, width };
}

export function getFloorWalls(floor: FloorPlacement) {
  const { width, depth } = floor;
  return {
    front: { length: width, centerX: 0, centerZ: depth / 2, rotationY: 0 },
    back: { length: width, centerX: 0, centerZ: -depth / 2, rotationY: Math.PI },
    right: { length: depth, centerX: width / 2, centerZ: 0, rotationY: Math.PI / 2 },
    left: { length: depth, centerX: -width / 2, centerZ: 0, rotationY: -Math.PI / 2 },
  } satisfies Record<WallSide, { length: number; centerX: number; centerZ: number; rotationY: number }>;
}

export function getBalconyWallReservations(wings: readonly BalconyWing[], depth: number): WallReservations {
  const reservations: WallReservations = { front: [], back: [], right: [], left: [] };
  for (const wing of wings) {
    for (const returnCenter of getBalconyRailReturnCenters(wing)) {
      const center = wing.wallCenter + returnCenter;
      reservations[wing.side].push({ left: center - 0.11, right: center + 0.11, source: 'balcony-railing',
        vertical: { minimum: 0.2, maximum: 1.143 }, depth: { minimum: 0, maximum: depth } });
    }
  }
  return reservations;
}

export function getFloorOpenings(
  parameters: BuildingParameters,
  floor: FloorPlacement,
  architecture: ArchitectureOptions,
  doorCenterX: number,
  balconyReservations: WallReservations,
  balconyWings: readonly BalconyWing[],
  stair?: StairPlan,
): FloorOpeningLayout {
  const openings: WallOpenings = { front: [], back: [], right: [], left: [] };
  const { index, width } = floor;
  const { floorHeight } = parameters;
  const isCommercial = index === 0 && architecture.hasCommercialGroundFloor;
  const isUpperFloor = index > 0;
  const hasTerrace = floor.isSetback && floor.offsetZ === 0;
  const canAddBalconyDoor = isUpperFloor && architecture.balconyDoors !== 'none'
    && (balconyWings.length > 0 || hasTerrace);
  const needsOpenings = (index === 0 && (architecture.hasDetailedFacade || parameters.doorType === 'arch'
    || parameters.doorType === 'pointed' || architecture.entranceSwing !== 'closed'))
    || isCommercial || architecture.hasBayWindows || architecture.hasCornerWindows
    || canAddBalconyDoor || (index === 1 && (stair || hasAnnexAccess(architecture, floor)));
  if (!needsOpenings) return { openings };

  if (isCommercial) openings.front.push(centerOpening('shop', 0, getStorefrontOpeningWidth(width), 0.015, floorHeight - 0.29));
  else if (index === 0) {
    openings.front.push(centerOpening('entrance', doorCenterX, Math.min(parameters.doorWidth, width - 0.8),
      0, Math.min(parameters.doorHeight, floorHeight - 0.22)));
  }

  const doorTop = getUpperAccessDoorTop(floorHeight);
  if (index === 1) addSideAccessOpenings(openings, architecture, parameters, floor, doorTop, stair);
  const corners = getCornerOpenings(openings, balconyReservations, architecture, floor, floorHeight, isCommercial);
  if (canAddBalconyDoor) addBalconyOpenings(openings, balconyReservations, corners, balconyWings, floor, doorTop);
  if (corners && canPlaceCorner(openings, balconyReservations, floor, corners, architecture.hasDetailedFacade)) {
    openings.front.push(corners.front);
    openings.right.push(corners.right);
  }
  const cornerAdjustments = architecture.hasDetailedFacade && architecture.hasCornerWindows && !isCommercial
    ? getCornerAdjustments(openings, balconyReservations, floor, floorHeight) : undefined;
  if (isCommercial || !architecture.hasBayWindows) return { openings, cornerAdjustments };

  const circulation = getBayCirculationReservations(parameters, floor, balconyWings);
  const preferredCenter = width * 0.25 * (index === 0 && doorCenterX < 0 ? 1 : -1);
  const preferredWidth = Math.min(2.2, width * 0.35);
  const preferred = centerOpening('bay', preferredCenter, preferredWidth, floorHeight * 0.34, floorHeight * 0.83);
  const frontObstacles = [...openings.front, ...balconyReservations.front];
  const occupied = architecture.hasDetailedFacade
    ? getWallObstacles(frontObstacles, { minimum: preferred.bottom - 0.072, maximum: preferred.top + 0.072 },
      { minimum: -0.02, maximum: bayWindowProjection })
    : frontObstacles;
  const bayWindow = resolveBayOpening(preferred, preferredWidth, preferredCenter, [...occupied, ...circulation], width);
  if (bayWindow) openings.front.push(bayWindow);
  if (!architecture.hasDetailedFacade || bayWindow === preferred) return { openings, cornerAdjustments, bayCirculation: circulation };

  const unrestricted = circulation.length > 0
    ? resolveBayOpening(preferred, preferredWidth, preferredCenter, occupied, width)
    : bayWindow;
  const circulationChangedPlacement = unrestricted?.left !== bayWindow?.left || unrestricted?.right !== bayWindow?.right;
  const change = getBayWindowChange(bayWindow, preferredWidth);
  const blockers = getWallBlockers(preferred, occupied, 0.07);
  return { openings, cornerAdjustments, bayCirculation: circulation, rejectedBayWindow: {
    position: preferred,
    adjustment: { floorNumber: index + 1, change, reason: circulationChangedPlacement ? 'circulation' : 'wall-space' },
    blockers: [...new Set<BayWindowRejection['blockers'][number]>([
      ...blockers, ...(hasWallSpanClearance(preferred, circulation, 0.07) ? [] : ['circulation'] as const),
    ])],
  } };
}

export const bayWindowProjection = 0.42;

function hasAnnexAccess(architecture: ArchitectureOptions, floor: FloorPlacement) {
  return architecture.annexSide !== 'none' && architecture.hasAnnexTerrace && !floor.isSetback;
}

function addBalconyOpenings(
  openings: WallOpenings, balconyReservations: WallReservations, corners: CornerOpenings | undefined,
  wings: readonly BalconyWing[], floor: FloorPlacement, doorTop: number,
) {
  if (floor.isSetback && floor.offsetZ === 0) {
    const width = Math.min(2.25, floor.width * 0.48);
    const extent = floor.width / 2 - 0.15;
    const reserve = [...openings.front, ...balconyReservations.front];
    const placement = fitBalconyDoor({ left: -extent, right: extent }, reserve, width, 0, corners?.front);
    if (placement) openings.front.push(centerOpening('balcony', placement.centerX, placement.width, penthouseDeckThickness, doorTop));
    return;
  }

  const walls = getFloorWalls(floor);
  for (const wing of wings) {
    if (openings[wing.side].some(opening => opening.kind === 'stairs')) continue;
    const wallLength = walls[wing.side].length;
    const deckCenter = wing.wallCenter;
    const sharedLeft = Math.max(-wallLength / 2 + 0.15, deckCenter - wing.width / 2 + 0.08);
    const sharedRight = Math.min(wallLength / 2 - 0.15, deckCenter + wing.width / 2 - 0.08);
    const preferredWidth = wing.side === 'front' ? Math.min(2.25, wallLength * 0.48) : Math.min(2.1, wallLength * 0.45);
    const reserved = [...openings[wing.side], ...balconyReservations[wing.side]];
    const corner = wing.side === 'front' || wing.side === 'right' ? corners?.[wing.side] : undefined;
    const placement = fitBalconyDoor({ left: sharedLeft, right: sharedRight }, reserved, preferredWidth, deckCenter, corner);
    if (placement) openings[wing.side].push(centerOpening('balcony', placement.centerX, placement.width, balconyWalkingHeight, doorTop));
  }
}

function fitBalconyDoor(
  bounds: WallSpan, reserved: readonly WallSpan[], width: number, center: number, corner: WallOpening | undefined,
) {
  const minimumWidth = 0.9;
  if (corner) {
    const preservingCorner = fitWidestWallSpan(bounds, [...reserved, corner], 0.07, width, center);
    if (preservingCorner.width >= minimumWidth) return preservingCorner;
  }
  const placement = fitWidestWallSpan(bounds, reserved, 0.07, width, center);
  return placement.width >= minimumWidth ? placement : undefined;
}

function addSideAccessOpenings(
  openings: WallOpenings,
  architecture: ArchitectureOptions,
  parameters: BuildingParameters,
  floor: FloorPlacement,
  doorTop: number,
  stair: StairPlan | undefined,
) {
  if (stair) {
    const { side, landing } = stair;
    const opening = centerOpening('stairs', landing.wallCenter, 1.02, landing.deckHeight, doorTop);
    opening.stairDoor = getStairDoorPose(opening, floor.depth, floor.width);
    tryAddOpening(openings[side], opening, floor.depth);
  }
  const annexSide = architecture.annexSide;
  if (annexSide !== 'none' && hasAnnexAccess(architecture, floor)) {
    const annex = getAnnexDimensions(parameters, architecture);
    const doorWidth = 0.96;
    const inset = doorWidth / 2 + 0.15;
    const wallLeft = Math.max(-floor.depth / 2, annex.frontZ - annex.depth - floor.offsetZ);
    const wallRight = Math.min(floor.depth / 2, annex.frontZ - floor.offsetZ);
    if (wallRight - wallLeft >= inset * 2) {
      const preferred = parameters.depth * 0.22 - floor.offsetZ;
      const center = Math.max(wallLeft + inset, Math.min(preferred, wallRight - inset));
      const wallCenter = annexSide === 'right' ? -center : center;
      const threshold = annex.height + 0.04 - floor.baseY;
      const sideOpenings = openings[annexSide];
      const initial = centerOpening('annex-terrace', wallCenter, doorWidth, threshold, doorTop);
      if (!tryAddOpening(sideOpenings, initial, floor.depth)) {
        const bounds = annexSide === 'right' ? { left: -wallRight + 0.15, right: -wallLeft - 0.15 }
          : { left: wallLeft + 0.15, right: wallRight - 0.15 };
        const available = fitWidestWallSpan(bounds, sideOpenings, 0.14, doorWidth, wallCenter);
        if (available.width >= 0.9) {
          tryAddOpening(sideOpenings, centerOpening('annex-terrace', available.centerX, available.width, threshold, doorTop), floor.depth);
        }
      }
    }
  }
}

type CornerOpenings = Record<'front' | 'right', WallOpening>;

function getPreferredCornerOpenings({ width, depth }: FloorPlacement, height: number): CornerOpenings {
  const bottom = height * 0.34;
  const top = height * 0.83;
  return {
    front: { kind: 'corner', left: width / 2 - Math.min(1.4, width * 0.28), right: width / 2, bottom, top },
    right: { kind: 'corner', left: -depth / 2, right: -depth / 2 + Math.min(1.3, depth * 0.28), bottom, top },
  };
}

function getCornerOpenings(openings: WallOpenings, reserved: WallReservations, architecture: ArchitectureOptions,
  floor: FloorPlacement, height: number, isCommercial: boolean): CornerOpenings | undefined {
  if (!architecture.hasCornerWindows || isCommercial) return undefined;
  const { width, depth } = floor;
  const preferred = getPreferredCornerOpenings(floor, height);
  const obstacles = (side: keyof CornerOpenings) =>
    getCornerObstacles(openings[side], reserved[side], preferred[side], architecture.hasDetailedFacade);
  const front = getCornerSpan(width, preferred.front.right - preferred.front.left, obstacles('front'), 'right');
  const right = getCornerSpan(depth, preferred.right.right - preferred.right.left, obstacles('right'), 'left');
  if (!front || !right) return undefined;
  const corners: CornerOpenings = {
    front: { ...preferred.front, ...front },
    right: { ...preferred.right, ...right },
  };
  return corners;
}

function getCornerAdjustments(
  openings: WallOpenings, reservations: WallReservations, floor: FloorPlacement, height: number,
): FacadeAdjustment[] {
  const preferred = getPreferredCornerOpenings(floor, height);
  const sides = ['front', 'right'] as const;
  const blockers = [...new Set(sides.flatMap(side => getWallBlockers(preferred[side],
    getCornerObstacles(openings[side].filter(opening => opening.kind !== 'corner'), reservations[side], preferred[side], true), 0.07)))];
  return sides.flatMap(side => {
    const original = preferred[side];
    const installed = openings[side].find(opening => opening.kind === 'corner');
    if (installed && Math.abs(installed.right - installed.left - (original.right - original.left)) < 0.000001) return [];
    return [{ source: 'corner', side, preferred: original, change: installed ? 'narrowed' : 'omitted', blockers }];
  });
}

function getCornerObstacles(
  openings: readonly WallOpening[], reservations: readonly WallReservation[], vertical: Pick<WallCutout, 'bottom' | 'top'>, detailed: boolean,
) {
  const obstacles = [...openings, ...reservations];
  return detailed ? getWallObstacles(obstacles, { minimum: vertical.bottom, maximum: vertical.top }, { minimum: -0.18, maximum: 0.055 })
    : obstacles;
}

function getCornerSpan(length: number, width: number, reserved: readonly WallSpan[], edge: 'left' | 'right') {
  const extent = length / 2;
  const free = getFreeWallSpans({ left: -extent, right: extent }, reserved, 0.07);
  const corner = free.find(span => edge === 'left' ? span.left === -extent : span.right === extent);
  if (!corner || corner.right - corner.left < 0.53) return undefined;
  return edge === 'left' ? { left: -extent, right: Math.min(corner.right, -extent + width) }
    : { left: Math.max(corner.left, extent - width), right: extent };
}

function canPlaceCorner(
  openings: WallOpenings, reserved: WallReservations, floor: FloorPlacement, corners: CornerOpenings, detailed: boolean,
) {
  return canPlaceOpening(getCornerObstacles(openings.front, reserved.front, corners.front, detailed), corners.front, floor.width, 0)
    && canPlaceOpening(getCornerObstacles(openings.right, reserved.right, corners.right, detailed), corners.right, floor.depth, 0);
}

function getBayCirculationReservations(parameters: BuildingParameters, floor: FloorPlacement, wings: readonly BalconyWing[]): WallSpan[] {
  const frontWing = wings.find(wing => wing.side === 'front');
  if (frontWing && parameters.balconyDepth < 1.18) {
    return [{ left: frontWing.wallCenter - frontWing.width / 2, right: frontWing.wallCenter + frontWing.width / 2 }];
  }
  if (floor.isSetback && floor.offsetZ === 0 && (parameters.depth - floor.depth) / 2 < 1.18) {
    return [{ left: -floor.width / 2, right: floor.width / 2 }];
  }
  return [];
}

function resolveBayOpening(
  preferred: WallOpening, preferredWidth: number, preferredCenter: number, occupied: readonly WallSpan[], wallLength: number,
) {
  if (canPlaceOpening(occupied, preferred, wallLength)) return preferred;
  const { bottom, top } = preferred;
  const opposite = centerOpening('bay', -preferredCenter, preferredWidth, bottom, top);
  if (canPlaceOpening(occupied, opposite, wallLength)) return opposite;

  const extent = wallLength / 2 - 0.1;
  const available = fitWidestWallSpan({ left: -extent, right: extent }, occupied, 0.07, preferredWidth, preferredCenter);
  if (available.width >= 1.15) return centerOpening('bay', available.centerX, available.width, bottom, top);
  return undefined;
}

function getBayWindowChange(opening: WallOpening | undefined, preferredWidth: number): BayWindowAdjustment['change'] {
  if (!opening) return 'omitted';
  return opening.right - opening.left < preferredWidth - 0.000001 ? 'narrowed' : 'relocated';
}

function centerOpening(kind: OpeningKind, center: number, width: number, bottom: number, top: number): WallOpening {
  return { kind, left: center - width / 2, right: center + width / 2, bottom, top };
}

function tryAddOpening(openings: WallOpening[], opening: WallOpening, length: number) {
  if (!canPlaceOpening(openings, opening, length)) return false;
  openings.push(opening);
  return true;
}

function canPlaceOpening(openings: readonly WallSpan[], opening: WallOpening, length: number, edgeMargin = 0.1) {
  return opening.left >= -length / 2 + edgeMargin && opening.right <= length / 2 - edgeMargin
    && hasWallSpanClearance(opening, openings, 0.07);
}
