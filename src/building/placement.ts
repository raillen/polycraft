import type { BuildingParameters } from '../model/parameters';
import type { FloorPlacement } from './parts';

export function getDoorCenterX(width: number, doorWidth: number, doorPosition: BuildingParameters['doorPosition']) {
  const margin = doorWidth / 2 + 0.6;
  const maximumOffset = Math.max(0, width / 2 - margin);
  if (doorPosition === 'left') return -maximumOffset * 0.7;
  if (doorPosition === 'right') return maximumOffset * 0.7;
  return 0;
}

export function getLouverPlacement(width: number, doorCenterX: number) {
  const panelWidth = Math.min(1.15, width * 0.2);
  const sideSign = doorCenterX <= 0 ? 1 : -1;
  return { panelWidth, centerX: sideSign * (width / 2 - panelWidth * 0.58) };
}


export const balconySlabHeight = 0.2;
export const balconyDeckThickness = 0.03;
export const balconyDeckCenter = balconySlabHeight + 0.012;
export const penthouseDeckThickness = 0.06;

interface BalconyWing {
  side: 'front' | 'right';
  width: number;
  centerX: number;
  centerZ: number;
  hasLeftRailing: boolean;
}

export function getBalconyWings(floor: FloorPlacement, parameters: BuildingParameters): BalconyWing[] {
  const { width, depth } = floor;
  const { balconyType, balconyDepth } = parameters;
  const wings: BalconyWing[] = [];
  if (balconyType === 'front' || balconyType === 'wrap') {
    const wrapsCorner = balconyType === 'wrap';
    wings.push({
      side: 'front',
      width: wrapsCorner ? width * 0.75 + balconyDepth : Math.min(width * 0.72, width - 0.6),
      centerX: wrapsCorner ? (width - width * 0.75) / 2 + balconyDepth / 2 : 0,
      centerZ: depth / 2,
      hasLeftRailing: true,
    });
  }
  if (balconyType === 'side' || balconyType === 'wrap') {
    const wrapsCorner = balconyType === 'wrap';
    const wingWidth = wrapsCorner ? depth * 0.7 : Math.min(depth * 0.68, depth - 0.6);
    wings.push({
      side: 'right', width: wingWidth, centerX: width / 2,
      centerZ: wrapsCorner ? (depth - wingWidth) / 2 : 0,
      hasLeftRailing: !wrapsCorner,
    });
  }
  return wings;
}
