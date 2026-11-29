import * as Three from 'three';
import type { ArchitectureOptions } from '../model/architecture';
import { getFacadeWindowOptions } from '../model/facade-window-options';
import type { BuildingParameters } from '../model/parameters';
import { facadeSides } from '../model/window-layout';
import { buildArchedWindow } from './arched-window';
import { getFloorWalls } from './wall-layout';
import { createBeveledBox } from './geometry';
import type { BuildingContext, FloorPlacement } from './parts';
import { buildShutters } from './shutters';
import type { FloorWindowPlan, WindowPlacement } from './window-layout';
import { createWindowProfile, extrudeWindowProfile } from './window-profiles';

export function buildFloorWindows(
  context: BuildingContext, floor: FloorPlacement, plan: FloorWindowPlan, architecture: ArchitectureOptions,
) {
  const walls = getFloorWalls(floor);
  for (const side of facadeSides) {
    if (plan[side].length === 0) continue;
    const { windowGlow } = getFacadeWindowOptions(context.parameters, side, architecture.shutters);
    const { materials } = context;
    const windowContext = windowGlow === undefined ? context
      : { ...context, materials: { ...materials, ...materials.getWindowInterior(windowGlow) } };
    for (const window of plan[side]) {
      const wallGroup = createWallGroup(context.buildingGroup, walls[side], floor.baseY + window.centerY);
      buildSingleWindow(windowContext, wallGroup, window, architecture.hasDetailedFacade);
    }
  }
}

function createWallGroup(buildingGroup: Three.Group, wall: ReturnType<typeof getFloorWalls>['front'], centerY: number) {
  const wallGroup = new Three.Group();
  wallGroup.position.set(wall.centerX, centerY, wall.centerZ);
  wallGroup.rotation.y = wall.rotationY;
  buildingGroup.add(wallGroup);
  return wallGroup;
}

function buildSingleWindow(
  context: BuildingContext, parent: Three.Group, window: WindowPlacement,
  hasDetailedFacade: boolean,
) {
  const windowGroup = new Three.Group();
  windowGroup.position.set(window.centerX, 0, 0);
  parent.add(windowGroup);

  const { parameters } = context;
  const { width, height, allowFlowerBox } = window;
  const { windowFrame: frameThickness, windowType } = parameters;
  if (window.shutterAngles) buildShutters({ ...context, buildingGroup: windowGroup }, width, height, window.shutterAngles);
  const frameGroup = hasDetailedFacade ? createRecessedFrameGroup(windowGroup) : windowGroup;

  if (windowType === 'round') {
    buildRoundWindow(context, frameGroup, width, height, frameThickness, hasDetailedFacade);
    return;
  }

  if (windowType === 'arch') buildArchedWindow(context, frameGroup, width, height, frameThickness);
  else buildRectangularWindow(context, frameGroup, window, hasDetailedFacade);

  if (allowFlowerBox && width < 2.2) {
    buildFlowerBox(context, windowGroup, width, height, frameThickness);
  }
}

function createRecessedFrameGroup(windowGroup: Three.Group) {
  const frame = new Three.Group();
  frame.position.z = -0.143;
  windowGroup.add(frame);
  return frame;
}

function buildRoundWindow(
  context: BuildingContext, windowGroup: Three.Group, width: number, height: number, frameThickness: number, hasDetailedFacade: boolean,
) {
  const { addPart, materials } = context;
  const radius = Math.min(width, height) * 0.5;

  if (hasDetailedFacade) {
    const profile = createWindowProfile('round', width, height);
    buildProfileFrame(context, windowGroup, 'round', width, height, frameThickness, 'WinRoundFrame');
    addPart(windowGroup, extrudeWindowProfile(profile, 0.028), materials.interiorBack, [0, 0, 0.018], undefined, 'WinRoundBack', false);
    addPart(windowGroup, extrudeWindowProfile(profile, 0.016), materials.glass, [0, 0, 0.105], undefined, 'WinRoundGlass', false);
  } else {
    addPart(windowGroup, new Three.CylinderGeometry(radius * 0.98, radius * 0.98, 0.04, 16), materials.interiorBack, [0, 0, 0.025], [Math.PI / 2, 0, 0], 'WinRoundBack', false);
    addPart(windowGroup, new Three.TorusGeometry(radius + frameThickness * 0.4, frameThickness * 0.72, 8, 18), materials.windowFrame, [0, 0, 0.085], [0, 0, 0], 'WinRoundFrame');
    addPart(windowGroup, new Three.CylinderGeometry(radius, radius, 0.02, 16), materials.glass, [0, 0, 0.1], [Math.PI / 2, 0, 0], 'WinRoundGlass', false);
  }

  addPart(windowGroup, new Three.BoxGeometry(radius * 1.95, frameThickness * 0.55, 0.035), materials.windowFrame, [0, 0, 0.115], [0, 0, 0], 'WinCrossH', false);
  addPart(windowGroup, new Three.BoxGeometry(frameThickness * 0.55, radius * 1.95, 0.035), materials.windowFrame, [0, 0, 0.115], [0, 0, 0], 'WinCrossV', false);
}

function buildProfileFrame(
  { addPart, materials }: Pick<BuildingContext, 'addPart' | 'materials'>, group: Three.Group,
  style: BuildingParameters['windowType'], width: number, height: number, frameThickness: number, name: string,
) {
  const glazing = createWindowProfile(style, width, height);
  const outline = createWindowProfile(style, width, height, frameThickness);
  const bevel = Math.min(0.008, frameThickness / 5);
  addPart(group, extrudeWindowProfile(outline, 0.12, glazing, bevel), materials.windowFrame, [0, 0, 0.07], undefined, name);
}

function buildRectangularWindow(context: BuildingContext, windowGroup: Three.Group, window: WindowPlacement, detailed: boolean) {
  const { addPart, materials, parameters } = context;
  const { width, height, subdivisions } = window;
  const frameThickness = parameters.windowFrame;
  if (detailed) buildProfileFrame(context, windowGroup, parameters.windowType, width, height, frameThickness, 'WinProfileFrame');
  else buildLegacyRectangularFrame(context, windowGroup, width, height, frameThickness);

  addPart(windowGroup, new Three.BoxGeometry(width, height, 0.03), materials.interiorBack, [0, 0, 0.025], [0, 0, 0], 'WinInteriorBack', false);

  if (parameters.hasCurtains) {
    const drapeWidth = Math.min(0.28, width * 0.22);

    addPart(windowGroup, createBeveledBox(drapeWidth, height * 0.96, 0.035, 0.008), materials.curtain, [-width / 2 + drapeWidth / 2 + 0.01, 0, 0.055], [0, 0, 0], 'CurtainL', false);
    addPart(windowGroup, createBeveledBox(drapeWidth, height * 0.96, 0.035, 0.008), materials.curtain, [width / 2 - drapeWidth / 2 - 0.01, 0, 0.055], [0, 0, 0], 'CurtainR', false);

    addPart(windowGroup, new Three.BoxGeometry(width * 0.96, height * 0.14, 0.03), materials.curtain, [0, height / 2 - height * 0.07, 0.055], [0, 0, 0], 'BlindTop', false);
  }

  addPart(windowGroup, new Three.BoxGeometry(width, height, 0.02), materials.glass, [0, 0, 0.095], [0, 0, 0], 'WinGlass', false);

  addPart(windowGroup, createBeveledBox(width + frameThickness * 2 + 0.18, frameThickness * 1.15, 0.26, 0.015), materials.windowSill, [0, -height / 2 - frameThickness, 0.095], [0, 0, 0], 'WinSill', false);

  if (parameters.windowType === 'grid') {
    addPart(windowGroup, new Three.BoxGeometry(frameThickness * 0.55, height, 0.04), materials.windowFrame, [0, 0, 0.11], [0, 0, 0], 'WinGridV', false);
    addPart(windowGroup, new Three.BoxGeometry(width, frameThickness * 0.55, 0.04), materials.windowFrame, [0, 0, 0.11], [0, 0, 0], 'WinGridH', false);
  } else if (parameters.windowType === 'panoramic' && subdivisions > 1) {
    for (let divisionIndex = 1; divisionIndex < subdivisions; divisionIndex++) {
      const mullionX = -width / 2 + (width / subdivisions) * divisionIndex;
      addPart(windowGroup, createBeveledBox(frameThickness * 0.65, height, 0.06, 0.008), materials.windowFrame, [mullionX, 0, 0.105], [0, 0, 0], 'WinMullion', false);
    }
  } else if (parameters.windowType === 'modern' && width > 0.85) {

    addPart(windowGroup, new Three.BoxGeometry(frameThickness * 0.5, height, 0.045), materials.windowFrame, [width * 0.16, 0, 0.105], [0, 0, 0], 'WinModBar', false);
  }
}

function buildLegacyRectangularFrame(context: BuildingContext, group: Three.Group, width: number, height: number, frameThickness: number) {
  const { addPart, materials } = context;
  const depth = 0.16;
  addPart(group, createBeveledBox(width + frameThickness * 2, frameThickness, depth, 0.012), materials.windowFrame, [0, height / 2 + frameThickness / 2, depth * 0.38], [0, 0, 0], 'WinFrameT');
  addPart(group, createBeveledBox(width + frameThickness * 2, frameThickness, depth, 0.012), materials.windowFrame, [0, -height / 2 - frameThickness / 2, depth * 0.38], [0, 0, 0], 'WinFrameB');
  addPart(group, createBeveledBox(frameThickness, height, depth, 0.012), materials.windowFrame, [-width / 2 - frameThickness / 2, 0, depth * 0.38], [0, 0, 0], 'WinFrameL');
  addPart(group, createBeveledBox(frameThickness, height, depth, 0.012), materials.windowFrame, [width / 2 + frameThickness / 2, 0, depth * 0.38], [0, 0, 0], 'WinFrameR');
}

function buildFlowerBox(context: BuildingContext, windowGroup: Three.Group, width: number, height: number, frameThickness: number) {
  const { addPart, materials } = context;
  const boxWidth = width + 0.14;
  const boxY = -height / 2 - frameThickness - 0.16;
  addPart(windowGroup, createBeveledBox(boxWidth, 0.22, 0.28, 0.015), materials.woodAccent, [0, boxY, 0.18], [0, 0, 0], 'FlowerBox', false, 1.2);
  addPart(windowGroup, new Three.BoxGeometry(boxWidth - 0.06, 0.06, 0.22), materials.soil, [0, boxY + 0.09, 0.18], [0, 0, 0], 'FlowerSoil', false);
  const count = Math.max(2, Math.round(boxWidth / 0.3));
  for (let flowerIndex = 0; flowerIndex < count; flowerIndex++) {
    const flowerX = -boxWidth / 2 + 0.16 + ((boxWidth - 0.32) * flowerIndex) / Math.max(1, count - 1);
    addPart(windowGroup, new Three.IcosahedronGeometry(0.135, 0), flowerIndex % 2 === 0 ? materials.lightFoliage : materials.brightFoliage, [flowerX, boxY + 0.18, 0.19], [0.2, flowerIndex * 0.8, 0], 'FlowerBush', false);
    addPart(windowGroup, new Three.IcosahedronGeometry(0.055, 0), flowerIndex % 2 === 0 ? materials.pinkFlower : materials.yellowFlower, [flowerX, boxY + 0.27, 0.22], [0, 0, 0], 'FlowerDot', false);
  }
}
