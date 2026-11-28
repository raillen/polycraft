import type { ArchitectureOptions } from '../model/architecture';
import type { BuildingParameters } from '../model/parameters';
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

export function getAnnexDimensions(parameters: BuildingParameters, architecture: ArchitectureOptions) {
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
  if (architecture.annexSide === 'left') {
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
  side: 'front' | 'right';
  width: number;
  centerX: number;
  centerZ: number;
  hasLeftRailing: boolean;
}

export function getBalconyWings(floor: FloorPlacement, parameters: BuildingParameters): BalconyWing[] {
  if (floor.index === 0 || (floor.isSetback && floor.offsetZ === 0)) return [];
  const { width, depth } = floor;
  const { balconyType, balconyDepth } = parameters;
  // O anexo ocupa o mesmo espaço da ala lateral no primeiro pavimento superior.
  const hasRightAnnex = floor.index === 1 && parameters.architecture?.annexSide === 'right';
  const wrapsCorner = balconyType === 'wrap' && !hasRightAnnex;
  const hasSideWing = (balconyType === 'side' || balconyType === 'wrap') && !hasRightAnnex;
  const wings: BalconyWing[] = [];
  if (balconyType === 'front' || balconyType === 'wrap' || (balconyType === 'side' && hasRightAnnex)) {
    wings.push({
      side: 'front',
      width: wrapsCorner ? width * 0.75 + balconyDepth : Math.min(width * 0.72, width - 0.6),
      centerX: wrapsCorner ? (width - width * 0.75) / 2 + balconyDepth / 2 : 0,
      centerZ: depth / 2,
      hasLeftRailing: true,
    });
  }
  if (hasSideWing) {
    const wingWidth = wrapsCorner ? depth * 0.7 : Math.min(depth * 0.68, depth - 0.6);
    wings.push({
      side: 'right', width: wingWidth, centerX: width / 2,
      centerZ: wrapsCorner ? (depth - wingWidth) / 2 : 0,
      hasLeftRailing: !wrapsCorner,
    });
  }
  return wings;
}

export function getBalconyWallCenter(wing: BalconyWing) {
  return wing.side === 'right' ? -wing.centerZ : wing.centerX;
}

export function getBalconyRailReturnCenters(wing: BalconyWing) {
  const outerReturn = wing.width / 2 - balconyRailingInset;
  return wing.hasLeftRailing ? [-outerReturn, outerReturn] : [outerReturn];
}

export function getStairLanding(floor: FloorPlacement, parameters: BuildingParameters, side: 'left' | 'right') {
  const sideWing = side === 'right' ? getBalconyWings(floor, parameters).find(wing => wing.side === 'right') : undefined;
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
