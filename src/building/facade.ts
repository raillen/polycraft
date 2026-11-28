import * as Three from 'three';
import type { ArchitectureOptions } from '../model/architecture';
import { createPlacedGroup } from './architectural-parts';
import { createBeveledBox } from './geometry';
import type { BuildingContext } from './parts';
import type { FloorPlacement } from './parts';
import { getDownspoutAnchor, getLouverPlacement, penthouseDeckThickness } from './placement';
import { fitWidestWallSpan, getWallBlockers, hasWallSpanClearance } from './wall-layout';
import type { FacadeAdjustment, WallObstacle, WallSpan } from './wall-layout';

export function resolveFacadeLouvers(floor: FloorPlacement, doorCenterX: number, reservations: readonly WallSpan[]) {
  const preferred = getLouverPlacement(floor.width, doorCenterX);
  if (hasWallSpanClearance(getLouverSpan(preferred), reservations, 0.05)) return preferred;
  const extent = floor.width / 2 - 0.12;
  const fit = fitWidestWallSpan({ left: -extent, right: extent }, reservations, 0.05, preferred.panelWidth, preferred.centerX);
  return fit.width >= 0.43 ? { centerX: fit.centerX, panelWidth: fit.width } : undefined;
}

export function getLouverSpan({ centerX, panelWidth }: ReturnType<typeof getLouverPlacement>): WallSpan {
  return { left: centerX - panelWidth / 2, right: centerX + panelWidth / 2 };
}

export function getLouverAdjustment(
  floor: FloorPlacement, floorHeight: number, doorCenterX: number, obstacles: readonly WallObstacle[],
  installed?: ReturnType<typeof getLouverPlacement>,
): FacadeAdjustment[] {
  const preferred = getLouverPlacement(floor.width, doorCenterX);
  if (installed && installed.centerX === preferred.centerX && installed.panelWidth === preferred.panelWidth) return [];
  const span = getLouverSpan(preferred);
  return [{ source: 'louvers', side: 'front', preferred: { ...span, bottom: 0.13, top: floorHeight - 0.13 },
    change: !installed ? 'omitted' : installed.panelWidth < preferred.panelWidth - 0.000001 ? 'narrowed' : 'relocated',
    blockers: getWallBlockers(span, obstacles, 0.05) }];
}

export function buildFacadeLouvers(context: BuildingContext, floor: FloorPlacement, placement: ReturnType<typeof getLouverPlacement>) {
  const { buildingGroup, materials, addPart, parameters: { floorHeight } } = context;
  const { index: floorIndex, depth, baseY } = floor;

  const { panelWidth, centerX } = placement;
  const slatCount = Math.max(4, Math.floor(panelWidth / 0.15));
  const slatHeight = floorHeight - 0.26;

  addPart(buildingGroup, new Three.BoxGeometry(panelWidth, slatHeight, 0.04), materials.darkMetal, [centerX, baseY + floorHeight / 2, depth / 2 + 0.02], [0, 0, 0], `LouverBack_${floorIndex}`, false);

  for (let partIndex = 0; partIndex < slatCount; partIndex++) {
    const slatX = centerX - panelWidth / 2 + 0.06 + (partIndex / (slatCount - 1)) * (panelWidth - 0.12);
    addPart(
      buildingGroup,
      createBeveledBox(0.06, slatHeight, 0.1, 0.01),
      materials.woodAccent,
      [slatX, baseY + floorHeight / 2, depth / 2 + 0.06],
      [0, 0, 0],
      `LouverSlat_${floorIndex}_${partIndex}`,
      false,
      1.2
    );
  }
}

export function buildDownspouts(context: BuildingContext, topFloor: FloorPlacement, architecture: ArchitectureOptions) {
  const { parameters } = context;
  const top = topFloor.baseY + parameters.floorHeight;
  const mainAnchor = getDownspoutAnchor(parameters, { ...topFloor, isSetback: false, offsetZ: 0 }, architecture);
  const main = createPlacedGroup(context, [mainAnchor.positionX, 0, mainAnchor.positionZ], mainAnchor.rotationY);
  buildDownspoutSection(main, parameters.foundationHeight, topFloor.isSetback ? topFloor.baseY : top);
  if (!topFloor.isSetback) return;
  const upperAnchor = getDownspoutAnchor(parameters, topFloor, architecture);
  const upper = createPlacedGroup(context, [upperAnchor.positionX, 0, upperAnchor.positionZ], upperAnchor.rotationY);
  buildDownspoutSection(upper, topFloor.baseY + penthouseDeckThickness, top);
}

function buildDownspoutSection(context: BuildingContext, bottom: number, top: number) {
  const { buildingGroup, materials, addPart } = context;
  const pipeHeight = top - bottom + 0.1;
  addPart(buildingGroup, new Three.CylinderGeometry(0.045, 0.045, pipeHeight, 8), materials.darkMetal,
    [0, bottom + pipeHeight / 2, 0], [0, 0, 0], 'Downspout', false);
  addPart(buildingGroup, new Three.CylinderGeometry(0.048, 0.048, 0.22, 8), materials.darkMetal,
    [-0.06, bottom + 0.08, 0], [0, 0, Math.PI / 3], 'DownspoutElbow', false);

  const clampCount = Math.max(2, Math.floor(pipeHeight / 1.8));
  for (let partIndex = 0; partIndex < clampCount; partIndex++) {
    const clampY = bottom + 0.6 + (pipeHeight - 1.1) * (partIndex / Math.max(1, clampCount - 1));
    addPart(buildingGroup, new Three.BoxGeometry(0.14, 0.05, 0.12), materials.metal,
      [0.04, clampY, 0], [0, 0, 0], 'PipeClamp', false);
  }
}
