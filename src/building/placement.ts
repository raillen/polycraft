import { resolveHouseShape } from '../model/architecture';
import type { ArchitectureOptions } from '../model/architecture';
import type { BuildingParameters } from '../model/parameters';
import { facadeSides } from '../model/window-layout';
import type { FacadeSide } from '../model/window-layout';
import type { FloorPlacement } from './parts';

export function getDoorCenterX(width: number, doorWidth: number, doorPosition: BuildingParameters['doorPosition']) {
  const margin = doorWidth / 2 + 0.6;
  const maximumOffset = Math.max(0, width / 2 - margin);
  if (doorPosition === 'left') return -maximumOffset * 0.7;
  if (doorPosition === 'right') return maximumOffset * 0.7;
  return 0;
}

export function getEntranceReservation(parameters: BuildingParameters, centerX: number) {
  const width = Math.min(parameters.doorWidth, parameters.width - 0.8);
  const halfWidth = width / 2 + (parameters.hasArchitecturalDetails ? 0.41 : 0.18);
  return { left: centerX - halfWidth, right: centerX + halfWidth };
}

export function getStorefrontOpeningWidth(facadeWidth: number) {
  return facadeWidth - 0.44;
}

export function getStorefrontPanelCount(openingWidth: number) {
  return openingWidth > 5 ? 5 : 3;
}

export function getGroundDeckWidth(parameters: BuildingParameters, doorCenterX: number) {
  const entranceWidth = Math.min(parameters.doorWidth, parameters.width - 0.8);
  const requiredWidth = (Math.abs(doorCenterX) + entranceWidth / 2 + 0.28) * 2;
  return Math.min(parameters.width - 0.05, Math.max(parameters.width * 0.85, requiredWidth));
}

export function getAnnexDimensions(parameters: BuildingParameters, architecture: Pick<ArchitectureOptions, 'annexSide'>) {
  const side = architecture.annexSide === 'left' ? -1 : 1;
  const width = Math.min(4.9, Math.max(2.7, parameters.width * 0.48));
  const depth = Math.min(5.8, parameters.depth * 0.93);
  const height = parameters.floors > 1
    ? parameters.foundationHeight + parameters.floorHeight + 0.04
    : parameters.floorHeight * 0.82 + parameters.foundationHeight * 0.5;
  return {
    side, width, depth, height,
    centerX: side * (parameters.width / 2 + width / 2 - 0.07),
    frontZ: parameters.depth / 2 - 0.24,
  };
}

export function getDownspoutAnchor(parameters: BuildingParameters, floor: FloorPlacement, architecture: ArchitectureOptions) {
  const width = floor.isSetback ? floor.width : parameters.width;
  const depth = floor.isSetback ? floor.depth : parameters.depth;
  const offsetZ = floor.isSetback ? floor.offsetZ : 0;
  const houseShape = architecture.foundationShape !== 'rectangle' ? architecture.foundationShape : resolveHouseShape(parameters);
  if (architecture.annexSide === 'left' || houseShape !== 'rectangle') {
    const positionX = -width / 2 + 0.22;
    return { side: 'back' as const, wallCenter: -positionX, positionX, positionZ: offsetZ - depth / 2 - 0.07,
      rotationY: -Math.PI / 2 };
  }
  const positionZ = offsetZ + depth / 2 - 0.22;
  return { side: 'left' as const, wallCenter: positionZ - floor.offsetZ, positionX: -width / 2 - 0.07, positionZ, rotationY: 0 };
}

export function getLouverPlacement(width: number, doorCenterX: number) {
  const panelWidth = Math.min(1.15, width * 0.2);
  const sideSign = doorCenterX <= 0 ? 1 : -1;
  return { panelWidth, centerX: sideSign * (width / 2 - panelWidth * 0.58) };
}


export const balconySlabHeight = 0.2;
export const balconyDeckThickness = 0.03;
export const balconyDeckCenter = balconySlabHeight + 0.012;
export const balconyWalkingHeight = balconyDeckCenter + balconyDeckThickness / 2;
export const penthouseDeckThickness = 0.06;
export const balconyRailingInset = 0.06;
export const stairLandingDepth = 1.18;

export function getUpperAccessDoorTop(floorHeight: number) {
  return Math.min(2.15, floorHeight - 0.24);
}

export interface BalconyWing {
  side: FacadeSide;
  width: number;
  centerX: number;
  centerZ: number;
  wallCenter: number;
  rotationY: number;
  hasLeftRailing: boolean;
}

export interface BalconyAdjustment {
  side: FacadeSide;
  width: number;
  change: 'omitted' | 'narrowed' | 'relocated';
}

export function getBalconyWings(floor: FloorPlacement, parameters: BuildingParameters): BalconyWing[] {
  return getBalconyPlan(floor, parameters).wings;
}

export function getBalconyPlan(floor: FloorPlacement, parameters: BuildingParameters): {
  wings: BalconyWing[];
  adjustments: BalconyAdjustment[];
} {
  if (floor.index === 0 || (floor.isSetback && floor.offsetZ === 0)) return { wings: [], adjustments: [] };
  if (parameters.balconySides) return planIndependentBalconies(floor, parameters, parameters.balconySides);
  return { wings: getLegacyBalconyWings(floor, parameters), adjustments: [] };
}

function getLegacyBalconyWings(floor: FloorPlacement, parameters: BuildingParameters): BalconyWing[] {
  const { width, depth } = floor;
  const { balconyType, balconyDepth } = parameters;
  const houseShape = resolveHouseShape(parameters);
  // O anexo ou alas em T/U ocupam a lateral direita da estrutura principal.
  const hasRightObstacle = (floor.index === 1 && parameters.architecture?.annexSide === 'right')
    || houseShape === 'tShape' || houseShape === 'uShape';
  const wrapsCorner = balconyType === 'wrap' && !hasRightObstacle;
  const hasSideWing = (balconyType === 'side' || balconyType === 'wrap') && !hasRightObstacle;
  const wings: BalconyWing[] = [];
  if (balconyType === 'front' || balconyType === 'wrap' || (balconyType === 'side' && hasRightObstacle)) {
    const wingWidth = wrapsCorner ? width * 0.75 + balconyDepth : Math.min(width * 0.72, width - 0.6);
    const wallCenter = wrapsCorner ? (width - width * 0.75) / 2 + balconyDepth / 2 : 0;
    wings.push(placeBalconyWing(floor, 'front', wingWidth, wallCenter));
  }
  if (hasSideWing) {
    const wingWidth = wrapsCorner ? depth * 0.7 : Math.min(depth * 0.68, depth - 0.6);
    wings.push(placeBalconyWing(floor, 'right', wingWidth, wrapsCorner ? -(depth - wingWidth) / 2 : 0, !wrapsCorner));
  }
  return wings;
}

function placeBalconyWing(floor: FloorPlacement, side: FacadeSide, width: number, wallCenter: number, hasLeftRailing = true): BalconyWing {
  const facadePlacement = {
    front: { centerX: wallCenter, centerZ: floor.depth / 2, rotationY: 0 },
    back: { centerX: -wallCenter, centerZ: -floor.depth / 2, rotationY: Math.PI },
    right: { centerX: floor.width / 2, centerZ: -wallCenter, rotationY: Math.PI / 2 },
    left: { centerX: -floor.width / 2, centerZ: wallCenter, rotationY: -Math.PI / 2 },
  };
  return { side, width, wallCenter, hasLeftRailing, ...facadePlacement[side] };
}

function planIndependentBalconies(floor: FloorPlacement, parameters: BuildingParameters, sides: readonly FacadeSide[]) {
  const wings: BalconyWing[] = [];
  const adjustments: BalconyAdjustment[] = [];
  const houseShape = resolveHouseShape(parameters);
  for (const side of facadeSides) {
    if (!sides.includes(side)) continue;
    if (side === 'left' && houseShape !== 'rectangle') continue;
    if (side === 'right' && (houseShape === 'tShape' || houseShape === 'uShape')) continue;
    const isLateral = side === 'left' || side === 'right';
    const wallLength = isLateral ? floor.depth : floor.width;
    const width = Math.min(wallLength * (isLateral ? 0.68 : 0.72), wallLength - 0.6);
    if (floor.index !== 1 || parameters.architecture?.annexSide !== side || !isLateral) {
      wings.push(placeBalconyWing(floor, side, width, 0));
      continue;
    }
    const annex = getAnnexDimensions(parameters, { annexSide: side });
    const direction = side === 'left' ? 1 : -1;
    const front = direction * (annex.frontZ - floor.offsetZ);
    const back = front - direction * annex.depth;
    const extent = wallLength / 2 - 0.3;
    const annexLeft = Math.min(front, back) - 0.12;
    const annexRight = Math.max(front, back) + 0.12;
    const freeSpans = [
      { left: -extent, right: Math.min(extent, annexLeft) },
      { left: Math.max(-extent, annexRight), right: extent },
    ];
    const free = freeSpans.find(span => span.left <= -width / 2 && span.right >= width / 2)
      ?? freeSpans.sort((first, second) => (second.right - second.left) - (first.right - first.left))[0];
    if (!free || free.right - free.left < 1.55) {
      adjustments.push({ side, width, change: 'omitted' });
      continue;
    }
    const fittedWidth = Math.min(width, free.right - free.left);
    const center = Math.max(free.left + fittedWidth / 2, Math.min(0, free.right - fittedWidth / 2));
    wings.push(placeBalconyWing(floor, side, fittedWidth, center));
    if (fittedWidth < width || center !== 0) {
      adjustments.push({ side, width, change: fittedWidth < width ? 'narrowed' : 'relocated' });
    }
  }
  return { wings, adjustments };
}

export function getBalconyRailReturnCenters(wing: BalconyWing) {
  const outerReturn = wing.width / 2 - balconyRailingInset;
  return wing.hasLeftRailing ? [-outerReturn, outerReturn] : [outerReturn];
}

export function getStairLanding(floor: FloorPlacement, parameters: BuildingParameters, side: 'left' | 'right') {
  const sideWing = getBalconyWings(floor, parameters).find(wing => wing.side === side);
  const preferredCenterZ = -Math.min(floor.depth * 0.31, parameters.floorHeight * 0.62);
  const margin = stairLandingDepth / 2 + 0.18;
  const halfRange = Math.max(0, (sideWing?.width ?? floor.depth) / 2 - margin);
  const centerZ = sideWing?.centerZ ?? 0;
  const landingZ = Math.max(centerZ - halfRange, Math.min(preferredCenterZ, centerZ + halfRange));
  const usesPenthouse = floor.isSetback && floor.offsetZ === 0;
  return {
    centerZ: landingZ,
    wallCenter: side === 'right' ? -landingZ : landingZ,
    deckHeight: sideWing ? balconyWalkingHeight : usesPenthouse ? penthouseDeckThickness : 0.08,
    usesBalcony: Boolean(sideWing),
    usesPenthouse,
  };
}
