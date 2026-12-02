import * as Three from 'three';
import type { ArchitectureOptions } from '../model/architecture';
import { getFacadeWindowOptions } from '../model/facade-window-options';
import type { BuildingParameters } from '../model/parameters';
import { facadeSides } from '../model/window-layout';
import { buildArchedWindow } from './arched-window';
import { attachArticulation, resolveOpenStateRatio } from './articulation';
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
    for (const [windowIndex, window] of plan[side].entries()) {
      const wallGroup = createWallGroup(context.buildingGroup, walls[side], floor.baseY + window.centerY);
      buildSingleWindow(windowContext, wallGroup, window, architecture, `${side}-${floor.index}-${windowIndex}`);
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

export function buildSingleWindow(
  context: BuildingContext,
  parent: Three.Group,
  window: WindowPlacement,
  architecture: ArchitectureOptions,
  windowId: string,
) {
  const windowGroup = new Three.Group();
  windowGroup.name = `Window_${windowId}`;
  windowGroup.position.set(window.centerX, 0, 0);
  parent.add(windowGroup);

  const { parameters } = context;
  const { width, height, allowFlowerBox } = window;
  const { windowFrame: frameThickness, windowType } = parameters;
  const { hasDetailedFacade, shutterStyle, blinds, blindsStyle, windowOpenState, hasWindowMoldings } = architecture;

  if (window.shutterAngles) {
    buildShutters({ ...context, buildingGroup: windowGroup }, width, height, window.shutterAngles, shutterStyle);
  }
  const frameGroup = hasDetailedFacade ? createRecessedFrameGroup(windowGroup) : windowGroup;

  if (windowType === 'round') {
    buildRoundWindow(context, frameGroup, width, height, frameThickness, hasDetailedFacade);
    attachArticulation(windowGroup, {
      id: `window-${windowId}`,
      element: 'window',
      kind: 'tilt',
      axis: 'x',
      state: windowOpenState,
      openness: resolveOpenStateRatio(windowOpenState),
      minValue: 0,
      maxValue: 0.35,
      currentValue: resolveOpenStateRatio(windowOpenState) * 0.35,
      pivotLabel: windowType,
    });
    return;
  }

  if (windowType === 'arch') {
    buildArchedWindow(context, frameGroup, width, height, frameThickness);
    attachArticulation(windowGroup, {
      id: `window-${windowId}`,
      element: 'window',
      kind: 'hinge',
      axis: 'y',
      state: windowOpenState,
      openness: resolveOpenStateRatio(windowOpenState),
      minValue: 0,
      maxValue: Math.PI / 3,
      currentValue: resolveOpenStateRatio(windowOpenState) * (Math.PI / 3),
      pivotLabel: windowType,
    });
  } else {
    buildRectangularWindow(context, frameGroup, window, hasDetailedFacade, windowOpenState, windowId);
    if (blinds !== 'none') {
      buildWindowBlinds(context, frameGroup, width, height, blinds, blindsStyle, windowId);
    }
    if (hasWindowMoldings) {
      buildWindowMoldingHeader(context, windowGroup, width, height, frameThickness);
    }
  }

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

function buildRectangularWindow(
  context: BuildingContext,
  windowGroup: Three.Group,
  window: WindowPlacement,
  detailed: boolean,
  openState: ArchitectureOptions['windowOpenState'],
  windowId: string,
) {
  const { addPart, materials, parameters } = context;
  const { width, height, subdivisions } = window;
  const frameThickness = parameters.windowFrame;
  const windowType = parameters.windowType;
  if (detailed) buildProfileFrame(context, windowGroup, windowType, width, height, frameThickness, 'WinProfileFrame');
  else buildLegacyRectangularFrame(context, windowGroup, width, height, frameThickness);

  addPart(windowGroup, new Three.BoxGeometry(width, height, 0.03), materials.interiorBack, [0, 0, 0.025], [0, 0, 0], 'WinInteriorBack', false);

  if (parameters.hasCurtains) {
    const drapeWidth = Math.min(0.28, width * 0.22);

    addPart(windowGroup, createBeveledBox(drapeWidth, height * 0.96, 0.035, 0.008), materials.curtain, [-width / 2 + drapeWidth / 2 + 0.01, 0, 0.055], [0, 0, 0], 'CurtainL', false);
    addPart(windowGroup, createBeveledBox(drapeWidth, height * 0.96, 0.035, 0.008), materials.curtain, [width / 2 - drapeWidth / 2 - 0.01, 0, 0.055], [0, 0, 0], 'CurtainR', false);

    addPart(windowGroup, new Three.BoxGeometry(width * 0.96, height * 0.14, 0.03), materials.curtain, [0, height / 2 - height * 0.07, 0.055], [0, 0, 0], 'BlindTop', false);
  }

  const openRatio = resolveOpenStateRatio(openState);

  if (windowType === 'casement') {
    buildCasementSashes(context, windowGroup, width, height, frameThickness, openState, openRatio, windowId);
    addPart(windowGroup, createBeveledBox(width + frameThickness * 2 + 0.18, frameThickness * 1.15, 0.26, 0.015), materials.windowSill, [0, -height / 2 - frameThickness, 0.095], [0, 0, 0], 'WinSill', false);
    return;
  }

  if (windowType === 'sash') {
    buildVerticalSashWindow(context, windowGroup, width, height, frameThickness, openState, openRatio, windowId);
    addPart(windowGroup, createBeveledBox(width + frameThickness * 2 + 0.18, frameThickness * 1.15, 0.26, 0.015), materials.windowSill, [0, -height / 2 - frameThickness, 0.095], [0, 0, 0], 'WinSill', false);
    return;
  }

  if (windowType === 'industrial') {
    buildIndustrialWindow(context, windowGroup, width, height, frameThickness, openState, openRatio, windowId);
    addPart(windowGroup, createBeveledBox(width + frameThickness * 2 + 0.18, frameThickness * 1.15, 0.26, 0.015), materials.windowSill, [0, -height / 2 - frameThickness, 0.095], [0, 0, 0], 'WinSill', false);
    return;
  }

  // Standard types ('modern', 'panoramic', 'grid'): preserve exact geometry when closed, articulate when ajar/open.
  if (openState !== 'closed') {
    const tiltPivot = new Three.Group();
    tiltPivot.name = `WinTiltSash_${windowId}`;
    tiltPivot.position.set(0, height / 2, 0.095);
    const tiltAngle = -openRatio * 0.42;
    tiltPivot.rotation.x = tiltAngle;
    windowGroup.add(tiltPivot);
    attachArticulation(tiltPivot, {
      id: `window-${windowId}`,
      element: 'window',
      kind: 'tilt',
      axis: 'x',
      state: openState,
      openness: openRatio,
      minValue: 0,
      maxValue: 0.42,
      currentValue: Math.abs(tiltAngle),
      pivotLabel: windowType,
    });
    const sashThickness = Math.max(0.025, frameThickness * 0.45);
    addPart(tiltPivot, new Three.BoxGeometry(width, height, 0.02), materials.glass, [0, -height / 2, 0], [0, 0, 0], 'WinGlass', false);
    addPart(tiltPivot, new Three.BoxGeometry(width, sashThickness, 0.036), materials.windowFrame, [0, -sashThickness / 2, 0.008], [0, 0, 0], 'WinSashT', false);
    addPart(tiltPivot, new Three.BoxGeometry(width, sashThickness, 0.036), materials.windowFrame, [0, -height + sashThickness / 2, 0.008], [0, 0, 0], 'WinSashB', false);
    addPart(tiltPivot, new Three.BoxGeometry(sashThickness, height, 0.036), materials.windowFrame, [-width / 2 + sashThickness / 2, -height / 2, 0.008], [0, 0, 0], 'WinSashL', false);
    addPart(tiltPivot, new Three.BoxGeometry(sashThickness, height, 0.036), materials.windowFrame, [width / 2 - sashThickness / 2, -height / 2, 0.008], [0, 0, 0], 'WinSashR', false);
    if (windowType === 'grid') {
      addPart(tiltPivot, new Three.BoxGeometry(frameThickness * 0.55, height, 0.04), materials.windowFrame, [0, -height / 2, 0.012], [0, 0, 0], 'WinGridV', false);
      addPart(tiltPivot, new Three.BoxGeometry(width, frameThickness * 0.55, 0.04), materials.windowFrame, [0, -height / 2, 0.012], [0, 0, 0], 'WinGridH', false);
    }
    addPart(windowGroup, createBeveledBox(width + frameThickness * 2 + 0.18, frameThickness * 1.15, 0.26, 0.015), materials.windowSill, [0, -height / 2 - frameThickness, 0.095], [0, 0, 0], 'WinSill', false);
    return;
  }

  attachArticulation(windowGroup, {
    id: `window-${windowId}`,
    element: 'window',
    kind: 'tilt',
    axis: 'x',
    state: 'closed',
    openness: 0,
    minValue: 0,
    maxValue: 0.42,
    currentValue: 0,
    pivotLabel: windowType,
  });

  addPart(windowGroup, new Three.BoxGeometry(width, height, 0.02), materials.glass, [0, 0, 0.095], [0, 0, 0], 'WinGlass', false);

  addPart(windowGroup, createBeveledBox(width + frameThickness * 2 + 0.18, frameThickness * 1.15, 0.26, 0.015), materials.windowSill, [0, -height / 2 - frameThickness, 0.095], [0, 0, 0], 'WinSill', false);

  if (windowType === 'grid') {
    addPart(windowGroup, new Three.BoxGeometry(frameThickness * 0.55, height, 0.04), materials.windowFrame, [0, 0, 0.11], [0, 0, 0], 'WinGridV', false);
    addPart(windowGroup, new Three.BoxGeometry(width, frameThickness * 0.55, 0.04), materials.windowFrame, [0, 0, 0.11], [0, 0, 0], 'WinGridH', false);
  } else if (windowType === 'panoramic' && subdivisions > 1) {
    for (let divisionIndex = 1; divisionIndex < subdivisions; divisionIndex++) {
      const mullionX = -width / 2 + (width / subdivisions) * divisionIndex;
      addPart(windowGroup, createBeveledBox(frameThickness * 0.65, height, 0.06, 0.008), materials.windowFrame, [mullionX, 0, 0.105], [0, 0, 0], 'WinMullion', false);
    }
  } else if (windowType === 'modern' && width > 0.85) {

    addPart(windowGroup, new Three.BoxGeometry(frameThickness * 0.5, height, 0.045), materials.windowFrame, [width * 0.16, 0, 0.105], [0, 0, 0], 'WinModBar', false);
  }
}

function buildCasementSashes(
  context: BuildingContext,
  windowGroup: Three.Group,
  width: number,
  height: number,
  frameThickness: number,
  openState: ArchitectureOptions['windowOpenState'],
  openRatio: number,
  windowId: string,
) {
  const { addPart, materials } = context;
  const sashBar = Math.max(0.032, frameThickness * 0.52);
  const leafWidth = Math.max(0.14, width / 2 - 0.01);
  const swingAngle = openRatio * 1.18;

  for (const side of [-1, 1] as const) {
    const hingeX = side * (width / 2);
    const pivot = new Three.Group();
    pivot.name = `CasementPivot_${side < 0 ? 'L' : 'R'}`;
    pivot.position.set(hingeX, 0, 0.095);
    pivot.rotation.y = side * swingAngle;
    windowGroup.add(pivot);

    attachArticulation(pivot, {
      id: `window-${windowId}-casement-${side < 0 ? 'left' : 'right'}`,
      element: 'window',
      kind: 'hinge',
      axis: 'y',
      state: openState,
      openness: openRatio,
      minValue: 0,
      maxValue: 1.18,
      currentValue: side * swingAngle,
      pivotLabel: 'casement',
    });

    const centerX = -side * (leafWidth / 2);
    addPart(pivot, new Three.BoxGeometry(leafWidth - sashBar * 1.6, height - sashBar * 1.6, 0.018), materials.glass, [centerX, 0, 0], [0, 0, 0], 'CasementGlass', false);
    addPart(pivot, new Three.BoxGeometry(leafWidth, sashBar, 0.038), materials.windowFrame, [centerX, height / 2 - sashBar / 2, 0.005], [0, 0, 0], 'CasementTop', false);
    addPart(pivot, new Three.BoxGeometry(leafWidth, sashBar, 0.038), materials.windowFrame, [centerX, -height / 2 + sashBar / 2, 0.005], [0, 0, 0], 'CasementBot', false);
    addPart(pivot, new Three.BoxGeometry(sashBar, height, 0.038), materials.windowFrame, [centerX - leafWidth / 2 + sashBar / 2, 0, 0.005], [0, 0, 0], 'CasementStileL', false);
    addPart(pivot, new Three.BoxGeometry(sashBar, height, 0.038), materials.windowFrame, [centerX + leafWidth / 2 - sashBar / 2, 0, 0.005], [0, 0, 0], 'CasementStileR', false);
    addPart(pivot, new Three.BoxGeometry(leafWidth - sashBar, sashBar * 0.55, 0.032), materials.windowFrame, [centerX, 0, 0.008], [0, 0, 0], 'CasementMuntin', false);
    // Latch handle on inner edge
    const latchX = centerX - side * (leafWidth / 2 - sashBar * 1.2);
    addPart(pivot, new Three.BoxGeometry(0.022, 0.09, 0.035), materials.metal, [latchX, -0.02, 0.028], [0, 0, 0], 'CasementLatch', false);
  }
}

function buildVerticalSashWindow(
  context: BuildingContext,
  windowGroup: Three.Group,
  width: number,
  height: number,
  frameThickness: number,
  openState: ArchitectureOptions['windowOpenState'],
  openRatio: number,
  windowId: string,
) {
  const { addPart, materials } = context;
  const bar = Math.max(0.03, frameThickness * 0.48);
  const halfHeight = height / 2;

  // Fixed upper sash
  const upperY = halfHeight / 2;
  addPart(windowGroup, new Three.BoxGeometry(width - bar * 1.4, halfHeight - bar, 0.018), materials.glass, [0, upperY, 0.085], [0, 0, 0], 'SashUpperGlass', false);
  addPart(windowGroup, new Three.BoxGeometry(width, bar, 0.036), materials.windowFrame, [0, height / 2 - bar / 2, 0.088], [0, 0, 0], 'SashUpperTop', false);
  addPart(windowGroup, new Three.BoxGeometry(width, bar, 0.036), materials.windowFrame, [0, 0.01, 0.088], [0, 0, 0], 'SashUpperMeeting', false);
  addPart(windowGroup, new Three.BoxGeometry(bar * 0.6, halfHeight, 0.032), materials.windowFrame, [0, upperY, 0.092], [0, 0, 0], 'SashUpperMuntin', false);

  // Sliding lower sash
  const maxTravel = Math.max(0.12, halfHeight - bar * 1.5);
  const slideOffset = openRatio * maxTravel;
  const lowerGroup = new Three.Group();
  lowerGroup.name = `SashLowerSlide_${windowId}`;
  lowerGroup.position.set(0, -halfHeight / 2 + slideOffset, 0.112);
  windowGroup.add(lowerGroup);

  attachArticulation(lowerGroup, {
    id: `window-${windowId}-sash`,
    element: 'window',
    kind: 'slide',
    axis: 'y',
    state: openState,
    openness: openRatio,
    minValue: 0,
    maxValue: maxTravel,
    currentValue: slideOffset,
    pivotLabel: 'sash',
  });

  addPart(lowerGroup, new Three.BoxGeometry(width - bar * 1.4, halfHeight - bar, 0.018), materials.glass, [0, 0, 0], [0, 0, 0], 'SashLowerGlass', false);
  addPart(lowerGroup, new Three.BoxGeometry(width, bar, 0.036), materials.windowFrame, [0, halfHeight / 2 - bar / 2, 0.004], [0, 0, 0], 'SashLowerTop', false);
  addPart(lowerGroup, new Three.BoxGeometry(width, bar * 1.15, 0.036), materials.windowFrame, [0, -halfHeight / 2 + bar / 2, 0.004], [0, 0, 0], 'SashLowerBot', false);
  addPart(lowerGroup, new Three.BoxGeometry(bar, halfHeight, 0.036), materials.windowFrame, [-width / 2 + bar / 2, 0, 0.004], [0, 0, 0], 'SashLowerL', false);
  addPart(lowerGroup, new Three.BoxGeometry(bar, halfHeight, 0.036), materials.windowFrame, [width / 2 - bar / 2, 0, 0.004], [0, 0, 0], 'SashLowerR', false);
  addPart(lowerGroup, new Three.BoxGeometry(bar * 0.6, halfHeight, 0.032), materials.windowFrame, [0, 0, 0.008], [0, 0, 0], 'SashLowerMuntin', false);
  addPart(lowerGroup, new Three.BoxGeometry(0.12, 0.025, 0.032), materials.metal, [0, -halfHeight / 2 + bar * 1.1, 0.024], [0, 0, 0], 'SashLowerLift', false);
}

function buildIndustrialWindow(
  context: BuildingContext,
  windowGroup: Three.Group,
  width: number,
  height: number,
  frameThickness: number,
  openState: ArchitectureOptions['windowOpenState'],
  openRatio: number,
  windowId: string,
) {
  const { addPart, materials } = context;
  const bar = Math.max(0.022, frameThickness * 0.34);
  const cols = Math.max(2, Math.min(4, Math.round(width / 0.42)));
  const rows = Math.max(2, Math.min(4, Math.round(height / 0.42)));

  // Fixed perimeter steel grid with central pivoting awning vent pane
  addPart(windowGroup, new Three.BoxGeometry(width, height, 0.018), materials.glass, [0, 0, 0.09], [0, 0, 0], 'IndustrialGlass', false);
  for (let col = 1; col < cols; col++) {
    const x = -width / 2 + (width * col) / cols;
    addPart(windowGroup, new Three.BoxGeometry(bar, height, 0.044), materials.darkMetal, [x, 0, 0.1], [0, 0, 0], `IndustrialBarV_${col}`, false);
  }
  for (let row = 1; row < rows; row++) {
    const y = -height / 2 + (height * row) / rows;
    addPart(windowGroup, new Three.BoxGeometry(width, bar, 0.044), materials.darkMetal, [0, y, 0.1], [0, 0, 0], `IndustrialBarH_${row}`, false);
  }

  // Pivoting hopper vent in center-lower section
  const ventW = width * 0.62;
  const ventH = height * 0.38;
  const pivot = new Three.Group();
  pivot.name = `IndustrialVent_${windowId}`;
  pivot.position.set(0, -height * 0.06 + ventH / 2, 0.112);
  const tiltAngle = -openRatio * 0.55;
  pivot.rotation.x = tiltAngle;
  windowGroup.add(pivot);

  attachArticulation(pivot, {
    id: `window-${windowId}-industrial-vent`,
    element: 'window',
    kind: 'tilt',
    axis: 'x',
    state: openState,
    openness: openRatio,
    minValue: 0,
    maxValue: 0.55,
    currentValue: Math.abs(tiltAngle),
    pivotLabel: 'industrial',
  });

  if (openState !== 'closed') {
    addPart(pivot, new Three.BoxGeometry(ventW, ventH, 0.016), materials.glass, [0, -ventH / 2, 0.01], [0, 0, 0], 'IndustrialVentGlass', false);
    addPart(pivot, new Three.BoxGeometry(ventW, bar * 1.1, 0.032), materials.darkMetal, [0, -bar / 2, 0.016], [0, 0, 0], 'IndustrialVentTop', false);
    addPart(pivot, new Three.BoxGeometry(ventW, bar * 1.1, 0.032), materials.darkMetal, [0, -ventH + bar / 2, 0.016], [0, 0, 0], 'IndustrialVentBot', false);
    addPart(pivot, new Three.BoxGeometry(bar * 1.1, ventH, 0.032), materials.darkMetal, [-ventW / 2 + bar / 2, -ventH / 2, 0.016], [0, 0, 0], 'IndustrialVentL', false);
    addPart(pivot, new Three.BoxGeometry(bar * 1.1, ventH, 0.032), materials.darkMetal, [ventW / 2 - bar / 2, -ventH / 2, 0.016], [0, 0, 0], 'IndustrialVentR', false);
  }
}

function buildWindowBlinds(
  context: BuildingContext,
  windowGroup: Three.Group,
  width: number,
  height: number,
  blindsState: Exclude<ArchitectureOptions['blinds'], 'none'>,
  style: ArchitectureOptions['blindsStyle'],
  windowId: string,
) {
  const { addPart, materials } = context;
  const dropRatio = blindsState === 'closed' ? 0.94 : blindsState === 'half' ? 0.52 : 0.1;
  const blindsGroup = new Three.Group();
  blindsGroup.name = `WindowBlinds_${windowId}`;
  blindsGroup.position.set(0, height / 2 - 0.03, 0.072);
  windowGroup.add(blindsGroup);

  attachArticulation(blindsGroup, {
    id: `blinds-${windowId}`,
    element: 'blinds',
    kind: 'roll',
    axis: 'y',
    state: blindsState === 'open' ? 'open' : blindsState === 'half' ? 'ajar' : 'closed',
    openness: Number((1 - dropRatio).toFixed(3)),
    minValue: 0.1,
    maxValue: 0.94,
    currentValue: dropRatio,
    pivotLabel: style,
  });

  // Top headbox / cassette rail
  addPart(blindsGroup, createBeveledBox(width - 0.03, 0.06, 0.055, 0.008), materials.white, [0, 0, 0], [0, 0, 0], 'BlindsHeadbox', false);

  const dropHeight = Math.max(0.08, height * dropRatio);
  if (style === 'roller') {
    addPart(blindsGroup, new Three.BoxGeometry(width - 0.05, dropHeight, 0.014), materials.curtain,
      [0, -dropHeight / 2 - 0.025, -0.004], [0, 0, 0], 'RollerBlindFabric', false);
    addPart(blindsGroup, new Three.BoxGeometry(width - 0.04, 0.028, 0.024), materials.metal,
      [0, -dropHeight - 0.025, 0], [0, 0, 0], 'RollerBlindBottomBar', false);
    // Pull cord on right side
    addPart(blindsGroup, new Three.CylinderGeometry(0.005, 0.005, Math.min(height * 0.72, dropHeight + 0.18), 6), materials.metal,
      [width / 2 - 0.05, -Math.min(height * 0.72, dropHeight + 0.18) / 2 - 0.02, 0.012], [0, 0, 0], 'RollerBlindCord', false);
    return;
  }

  // Venetian horizontal slats
  const slatCount = Math.max(3, Math.min(18, Math.round(dropHeight / 0.065)));
  const slatPitch = dropHeight / slatCount;
  const slatTilt = blindsState === 'closed' ? 0.95 : 0.32;
  for (let index = 0; index < slatCount; index++) {
    const slatY = -0.035 - (index + 0.5) * slatPitch;
    addPart(blindsGroup, new Three.BoxGeometry(width - 0.05, 0.014, 0.038), materials.white,
      [0, slatY, -0.002], [slatTilt, 0, 0], `VenetianSlat_${index}`, false);
  }
  addPart(blindsGroup, new Three.BoxGeometry(width - 0.045, 0.024, 0.032), materials.windowFrame,
    [0, -dropHeight - 0.035, 0], [0, 0, 0], 'VenetianBottomRail', false);
}

function buildWindowMoldingHeader(
  context: BuildingContext,
  windowGroup: Three.Group,
  width: number,
  height: number,
  frameThickness: number,
) {
  const { addPart, materials } = context;
  const headerY = height / 2 + frameThickness + 0.065;
  addPart(windowGroup, createBeveledBox(width + frameThickness * 2 + 0.24, 0.095, 0.22, 0.016), materials.accent,
    [0, headerY, 0.1], [0, 0, 0], 'WinHeaderCornice', false);
  addPart(windowGroup, createBeveledBox(0.14, 0.13, 0.23, 0.014), materials.accent,
    [0, headerY + 0.02, 0.115], [0, 0, 0], 'WinKeystone', false);
  for (const side of [-1, 1]) {
    addPart(windowGroup, createBeveledBox(0.08, 0.14, 0.16, 0.01), materials.accent,
      [side * (width / 2 + frameThickness * 0.7), headerY - 0.08, 0.08], [0, 0, 0], 'WinHeaderCorbel', false);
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
