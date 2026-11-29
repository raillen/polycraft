import type { ArchitectureOptions } from '../model/architecture';
import type { BuildingParameters } from '../model/parameters';
import type { FloorPlacement } from './parts';
import { getAnnexDimensions, getStorefrontOpeningWidth, getStorefrontPanelCount } from './placement';
import { getFreeWallSpans } from './wall-layout';
import type { WallReservations, WallSpan } from './wall-layout';

export function reserveAnnexFacade(
  reservations: WallReservations, parameters: BuildingParameters, floor: FloorPlacement, architecture: ArchitectureOptions,
) {
  const side = architecture.annexSide;
  if (side === 'none' || floor.isSetback || floor.index > 1) return;
  const annex = getAnnexDimensions(parameters, architecture);
  const front = annex.frontZ - floor.offsetZ;
  const back = front - annex.depth;
  const alongWall = (depth: number) => side === 'left' ? depth : -depth;
  if (floor.index === 0) {
    const first = alongWall(back - 0.065);
    const second = alongWall(front + 0.065);
    reservations[side].push({ left: Math.min(first, second), right: Math.max(first, second), source: 'annex',
      vertical: { minimum: -floor.baseY, maximum: annex.height - floor.baseY },
      depth: { minimum: -0.07, maximum: annex.width } });
  } else if (architecture.hasAnnexTerrace) {
    for (const center of [alongWall(front - 0.06), alongWall(back + 0.06)]) {
      reservations[side].push({ left: center - 0.14, right: center + 0.14, source: 'annex-railing',
        vertical: { minimum: annex.height - floor.baseY, maximum: annex.height - floor.baseY + 0.96 },
        depth: { minimum: -0.07, maximum: annex.width } });
    }
  }
}

export const porchColumnCapWidth = 0.25;
export const porchDepth = 1.85;
export const porchStepDepth = 0.31;
const columnEdgeInset = 0.18;

export function getPorchStepCount(foundationHeight: number) {
  return Math.max(1, Math.ceil(foundationHeight / 0.19));
}

export function getPorchLayout(parameters: BuildingParameters, isCommercial: boolean, doorCenterX: number) {
  const doorWidth = Math.min(parameters.doorWidth, parameters.width - 0.8);
  const shopWidth = getStorefrontOpeningWidth(parameters.width);
  const entranceWidth = isCommercial ? shopWidth / getStorefrontPanelCount(shopWidth) : doorWidth;
  const entranceCenter = isCommercial ? 0 : doorCenterX;
  const halfPassage = entranceWidth / 2 + 0.05;
  const passage = { left: entranceCenter - halfPassage, right: entranceCenter + halfPassage };
  const width = isCommercial ? parameters.width + 0.26
    : Math.max(parameters.width * 0.92, 2 * (Math.abs(entranceCenter) + halfPassage + columnEdgeInset + porchColumnCapWidth / 2 + 0.035));
  const stepsWidth = isCommercial ? width * 0.85 : Math.min(doorWidth + 0.42, width - Math.abs(entranceCenter) * 2);
  return { width, entranceCenter, stepsWidth, columnCenters: placePorchColumns(width, passage) };
}

function placePorchColumns(width: number, passage: WallSpan) {
  const exterior = width / 2 - columnEdgeInset;
  const outerAnchor = width * (width > 6.8 ? 0.46 : 0.45);
  const priorities = width > 6.8 ? [outerAnchor, width * 0.26] : [outerAnchor];
  const reserved = [passage];
  const columns: number[] = [];
  for (const anchor of priorities) {
    for (const sign of [-1, 1]) {
      const preferred = sign * anchor;
      const bounds = sign < 0 ? { left: -exterior, right: 0 } : { left: 0, right: exterior };
      const free = getFreeWallSpans(bounds, reserved, porchColumnCapWidth / 2 + 0.03);
      const candidates = free.map(span => Math.max(span.left, Math.min(preferred, span.right)));
      const closest = candidates.sort((first, second) => Math.abs(first - preferred) - Math.abs(second - preferred))[0];
      if (closest === undefined) continue;
      columns.push(closest);
      reserved.push({ left: closest - 0.45, right: closest + 0.45 });
    }
  }
  return columns.sort((first, second) => first - second);
}
