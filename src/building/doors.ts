import * as Three from 'three';
import { attachArticulation } from './articulation';
import type { ArticulationState } from './articulation';
import { createBeveledBox } from './geometry';
import type { BuildingContext } from './parts';
import { entranceHingeDepth, getEntranceDimensions, getEntranceProfile, hasCurvedEntrance } from './entrance-layout';
import { extrudeWindowProfile } from './window-profiles';

type DoorDimensions = { width: number; height: number; frameThickness: number };

interface EntranceSurroundings {
  awningCeiling: number;
  hasPorch: boolean;
  hasGroundDeck: boolean;
  foundationFrontProjection?: number;
  angles?: readonly number[];
  openState?: ArticulationState;
}

export function buildDoor(context: BuildingContext, doorCenterX: number, baseY: number, frontZ: number, surroundings: EntranceSurroundings) {
  const { parameters, buildingGroup } = context;
  const dimensions = getEntranceDimensions(parameters);
  const { width: doorWidth } = dimensions;
  const doorGroup = new Three.Group();
  doorGroup.name = 'MainEntranceDoor';
  doorGroup.position.set(doorCenterX, baseY, frontZ);
  buildingGroup.add(doorGroup);

  if (hasCurvedEntrance(parameters.doorType)) buildArchedDoorFrame(context, doorGroup, dimensions);
  else buildDoorFrame(context, doorGroup, dimensions, surroundings.angles === undefined);
  const drawLeaf = doorBuilders[parameters.doorType];
  const movingDimensions = { ...dimensions, height: dimensions.height - 0.11 };
  const resolvedState: ArticulationState = surroundings.openState
    ?? (surroundings.angles ? 'open' : 'closed');
  if (!surroundings.angles) {
    drawLeaf(context, doorGroup, dimensions);
    attachArticulation(doorGroup, {
      id: 'entrance-door',
      element: 'door',
      kind: 'hinge',
      axis: 'y',
      state: 'closed',
      openness: 0,
      minValue: 0,
      maxValue: Math.PI / 2,
      currentValue: 0,
      pivotLabel: parameters.doorType,
    });
  } else if (parameters.doorType === 'double' || parameters.doorType === 'french') {
    for (const [index, side] of [-1, 1].entries()) {
      const angle = surroundings.angles[index] ?? 0;
      const { hinge, leaf } = createPivotedDoorLeaf(doorGroup, side * doorWidth / 2, angle, `DoorLeafPivot_${side < 0 ? 'L' : 'R'}`);
      attachArticulation(hinge, {
        id: `entrance-door-${side < 0 ? 'left' : 'right'}`,
        element: 'door',
        kind: 'hinge',
        axis: 'y',
        state: resolvedState,
        openness: Math.min(1, Math.abs(angle) / (Math.PI / 2)),
        minValue: 0,
        maxValue: Math.PI / 2,
        currentValue: angle,
        pivotLabel: parameters.doorType,
      });
      if (parameters.doorType === 'french') buildFrenchDoor(context, leaf, movingDimensions, side);
      else buildDoubleDoor(context, leaf, movingDimensions, side);
    }
  } else if (parameters.doorType === 'dutch') {
    const angle = surroundings.angles[0] ?? 0;
    const upperAngle = angle;
    const lowerAngle = resolvedState === 'ajar' ? 0 : angle * 0.72;
    const lowerPivot = createPivotedDoorLeaf(doorGroup, -doorWidth / 2, lowerAngle, 'DutchDoorLowerPivot');
    const upperPivot = createPivotedDoorLeaf(doorGroup, -doorWidth / 2, upperAngle, 'DutchDoorUpperPivot');
    attachArticulation(lowerPivot.hinge, {
      id: 'entrance-door-dutch-lower',
      element: 'door',
      kind: 'hinge',
      axis: 'y',
      state: lowerAngle === 0 ? 'closed' : resolvedState,
      openness: Math.min(1, Math.abs(lowerAngle) / (Math.PI / 2)),
      minValue: 0,
      maxValue: Math.PI / 2,
      currentValue: lowerAngle,
      pivotLabel: 'dutch-lower',
    });
    attachArticulation(upperPivot.hinge, {
      id: 'entrance-door-dutch-upper',
      element: 'door',
      kind: 'hinge',
      axis: 'y',
      state: resolvedState,
      openness: Math.min(1, Math.abs(upperAngle) / (Math.PI / 2)),
      minValue: 0,
      maxValue: Math.PI / 2,
      currentValue: upperAngle,
      pivotLabel: 'dutch-upper',
    });
    buildDutchDoorHalf(context, lowerPivot.leaf, movingDimensions, 'lower');
    buildDutchDoorHalf(context, upperPivot.leaf, movingDimensions, 'upper');
  } else {
    const angle = surroundings.angles[0] ?? 0;
    const { hinge, leaf } = createPivotedDoorLeaf(doorGroup, -doorWidth / 2, angle, 'DoorLeafPivot');
    attachArticulation(hinge, {
      id: 'entrance-door',
      element: 'door',
      kind: 'hinge',
      axis: 'y',
      state: resolvedState,
      openness: Math.min(1, Math.abs(angle) / (Math.PI / 2)),
      minValue: 0,
      maxValue: Math.PI / 2,
      currentValue: angle,
      pivotLabel: parameters.doorType,
    });
    drawLeaf(context, leaf, movingDimensions);
  }
  if (parameters.hasArchitecturalDetails) buildDoorSconces(context, doorGroup, dimensions);
  if (parameters.hasAwning && !surroundings.hasPorch) buildDoorAwning(context, doorGroup, dimensions, surroundings.awningCeiling);
  if (parameters.hasSteps && !surroundings.hasPorch && baseY > 0.12) {
    const groundDeckOffset = surroundings.hasGroundDeck ? parameters.balconyDepth - 0.12 : 0;
    const foundationOffset = surroundings.foundationFrontProjection ?? 0;
    const firstStepEdge = frontZ + Math.max(groundDeckOffset, foundationOffset);
    buildDoorSteps(context, doorCenterX, baseY, firstStepEdge, doorWidth);
  }
}

const doorBuilders = {
  modern: buildModernDoor,
  double: buildDoubleDoor,
  cartoon: buildCartoonDoor,
  commercial: buildCommercialDoor,
  arch: buildArchedDoor,
  pointed: buildArchedDoor,
  french: buildFrenchDoor,
  paneled: buildPaneledDoor,
  dutch: buildDutchDoor,
  industrial: buildIndustrialDoor,
};

function createPivotedDoorLeaf(parent: Three.Group, hingeX: number, angle: number, name: string) {
  const hinge = new Three.Group();
  hinge.name = name;
  hinge.position.set(hingeX, 0.085, entranceHingeDepth);
  hinge.rotation.y = angle;
  parent.add(hinge);
  const leaf = new Three.Group();
  leaf.position.set(-hingeX, 0, -entranceHingeDepth);
  hinge.add(leaf);
  return { hinge, leaf };
}

function buildArchedDoorFrame(context: BuildingContext, doorGroup: Three.Group, { width, height, frameThickness }: DoorDimensions) {
  const { addPart, materials } = context;
  const border = getEntranceProfile(width, height, frameThickness, context.parameters.doorType);
  const opening = getEntranceProfile(width, height, 0, context.parameters.doorType);
  addPart(doorGroup, extrudeWindowProfile(border, 0.18, opening, 0.012), materials.doorFrame,
    [0, height / 2, 0.065], undefined, 'ArchedDoorFrame');
  addPart(doorGroup, createBeveledBox(width + 0.18, 0.06, 0.29, 0.012), materials.pavement,
    [0, 0.03, 0.06], undefined, 'DoorThreshold', false);
}

function buildArchedDoor(context: BuildingContext, doorGroup: Three.Group, { width, height }: DoorDimensions) {
  const { addPart, materials } = context;
  addPart(doorGroup, extrudeWindowProfile(getEntranceProfile(width, height, -0.019, context.parameters.doorType), 0.075, undefined, 0.008),
    materials.door, [0, height / 2, 0.06], undefined, 'ArchedDoorLeaf', true, 0.9);
  for (const displacement of [-0.23, 0, 0.23]) {
    addPart(doorGroup, createBeveledBox(width * 0.18, height * 0.48, 0.022, 0.008), materials.woodAccent,
      [width * displacement, height * 0.34, 0.1], undefined, 'ArchedDoorInset', false);
  }
  addPart(doorGroup, new Three.CylinderGeometry(0.035, 0.035, 0.045, 10), materials.metal,
    [width * 0.36, height * 0.48, 0.131], [Math.PI / 2, 0, 0], 'DoorHandle', false);
}

function buildDoorFrame(context: BuildingContext, doorGroup: Three.Group, { width: doorWidth, height: doorHeight, frameThickness }: DoorDimensions,
  includeBacking: boolean,
) {
  const { addPart, materials } = context;
  const jambDepth = 0.2;
  addPart(doorGroup, createBeveledBox(frameThickness, doorHeight + frameThickness, jambDepth, 0.015), materials.doorFrame, [-doorWidth / 2 - frameThickness / 2, (doorHeight + frameThickness) / 2, jambDepth * 0.35], [0, 0, 0], 'DoorJambL');
  addPart(doorGroup, createBeveledBox(frameThickness, doorHeight + frameThickness, jambDepth, 0.015), materials.doorFrame, [doorWidth / 2 + frameThickness / 2, (doorHeight + frameThickness) / 2, jambDepth * 0.35], [0, 0, 0], 'DoorJambR');
  addPart(doorGroup, createBeveledBox(doorWidth + frameThickness * 2 + 0.06, frameThickness * 1.15, jambDepth + 0.04, 0.02), materials.doorFrame, [0, doorHeight + frameThickness / 2, jambDepth * 0.38], [0, 0, 0], 'DoorHeader');
  addPart(doorGroup, createBeveledBox(doorWidth + frameThickness * 2 + 0.14, 0.07, jambDepth + 0.12, 0.015), materials.pavement, [0, 0.035, jambDepth * 0.45], [0, 0, 0], 'DoorThreshold', false);

  if (includeBacking) addPart(doorGroup, new Three.BoxGeometry(doorWidth, doorHeight, 0.03), materials.interiorBack, [0, doorHeight / 2, 0.02], [0, 0, 0], 'DoorInterior', false);
}

function buildModernDoor(context: BuildingContext, doorGroup: Three.Group, { width: doorWidth, height: doorHeight }: DoorDimensions) {
  const { addPart, materials } = context;
  addPart(doorGroup, createBeveledBox(doorWidth, doorHeight, 0.08, 0.015), materials.door, [0, doorHeight / 2, 0.06], [0, 0, 0], 'DoorPanel', true, 0.9);

  for (let grooveIndex = 1; grooveIndex <= 3; grooveIndex++) {
    addPart(doorGroup, new Three.BoxGeometry(doorWidth * 0.65, 0.025, 0.09), materials.darkMetal, [doorWidth * 0.1, doorHeight * (0.22 * grooveIndex), 0.065], [0, 0, 0], 'DoorGroove', false);
  }

  const glassWidth = doorWidth * 0.18;
  addPart(doorGroup, createBeveledBox(glassWidth + 0.06, doorHeight * 0.72 + 0.06, 0.1, 0.01), materials.doorFrame, [-doorWidth * 0.26, doorHeight * 0.52, 0.07], [0, 0, 0], 'DoorGlassFrame', false);
  addPart(doorGroup, new Three.BoxGeometry(glassWidth, doorHeight * 0.72, 0.03), materials.interiorBack, [-doorWidth * 0.26, doorHeight * 0.52, 0.08], [0, 0, 0], 'DoorGlassBack', false);
  addPart(doorGroup, new Three.BoxGeometry(glassWidth, doorHeight * 0.72, 0.02), materials.glass, [-doorWidth * 0.26, doorHeight * 0.52, 0.115], [0, 0, 0], 'DoorGlass', false);

  addPart(doorGroup, new Three.CylinderGeometry(0.022, 0.022, doorHeight * 0.42, 8), materials.metal, [doorWidth * 0.34, doorHeight * 0.5, 0.155], [0, 0, 0], 'DoorHandle', false);
  addPart(doorGroup, new Three.CylinderGeometry(0.016, 0.016, 0.07, 6), materials.metal, [doorWidth * 0.34, doorHeight * 0.66, 0.12], [Math.PI / 2, 0, 0], 'HandlePin1', false);
  addPart(doorGroup, new Three.CylinderGeometry(0.016, 0.016, 0.07, 6), materials.metal, [doorWidth * 0.34, doorHeight * 0.34, 0.12], [Math.PI / 2, 0, 0], 'HandlePin2', false);
}

function buildDoubleDoor(context: BuildingContext, doorGroup: Three.Group, { width: doorWidth, height: doorHeight }: DoorDimensions, onlySide?: number) {
  const { addPart, materials } = context;
  const leafWidth = doorWidth / 2 - 0.02;
  (onlySide === undefined ? [-1, 1] : [onlySide]).forEach((side) => {
    const localX = side * (leafWidth / 2 + 0.015);

    addPart(doorGroup, createBeveledBox(leafWidth, doorHeight * 0.32, 0.08, 0.01), materials.door, [localX, doorHeight * 0.16, 0.065], [0, 0, 0], 'DoorKick', true, 1.0);
    addPart(doorGroup, createBeveledBox(leafWidth, 0.12, 0.08, 0.01), materials.door, [localX, doorHeight - 0.06, 0.065], [0, 0, 0], 'DoorTopRail', false);
    addPart(doorGroup, createBeveledBox(0.1, doorHeight, 0.08, 0.01), materials.door, [localX - leafWidth / 2 + 0.05, doorHeight / 2, 0.065], [0, 0, 0], 'DoorStileL', false);
    addPart(doorGroup, createBeveledBox(0.1, doorHeight, 0.08, 0.01), materials.door, [localX + leafWidth / 2 - 0.05, doorHeight / 2, 0.065], [0, 0, 0], 'DoorStileR', false);

    addPart(doorGroup, new Three.BoxGeometry(leafWidth - 0.18, doorHeight * 0.6, 0.025), materials.glass, [localX, doorHeight * 0.62, 0.085], [0, 0, 0], 'DoorDoubleGlass', false);

    addPart(doorGroup, new Three.CylinderGeometry(0.018, 0.018, 0.28, 8), materials.metal, [side * 0.09, doorHeight * 0.45, 0.14], [0, 0, 0], 'DoorHandle', false);
  });
}

function buildFrenchDoor(context: BuildingContext, doorGroup: Three.Group, { width: doorWidth, height: doorHeight }: DoorDimensions, onlySide?: number) {
  const { addPart, materials } = context;
  const leafWidth = doorWidth / 2 - 0.018;
  (onlySide === undefined ? [-1, 1] : [onlySide]).forEach((side) => {
    const localX = side * (leafWidth / 2 + 0.014);
    const kickHeight = doorHeight * 0.24;
    const glassHeight = doorHeight - kickHeight - 0.11;
    const glassCenterY = kickHeight + glassHeight / 2;

    addPart(doorGroup, createBeveledBox(leafWidth, kickHeight, 0.075, 0.01), materials.door, [localX, kickHeight / 2, 0.065], [0, 0, 0], 'FrenchDoorKick', true, 1.0);
    addPart(doorGroup, createBeveledBox(leafWidth, 0.11, 0.075, 0.01), materials.door, [localX, doorHeight - 0.055, 0.065], [0, 0, 0], 'FrenchDoorTopRail', false);
    addPart(doorGroup, createBeveledBox(0.085, doorHeight, 0.075, 0.01), materials.door, [localX - leafWidth / 2 + 0.042, doorHeight / 2, 0.065], [0, 0, 0], 'FrenchDoorStileL', false);
    addPart(doorGroup, createBeveledBox(0.085, doorHeight, 0.075, 0.01), materials.door, [localX + leafWidth / 2 - 0.042, doorHeight / 2, 0.065], [0, 0, 0], 'FrenchDoorStileR', false);

    const glassWidth = Math.max(0.12, leafWidth - 0.16);
    addPart(doorGroup, new Three.BoxGeometry(glassWidth, glassHeight, 0.022), materials.glass, [localX, glassCenterY, 0.08], [0, 0, 0], 'FrenchDoorGlass', false);

    // Classic French muntin grid (2x4 panes per leaf)
    addPart(doorGroup, new Three.BoxGeometry(0.028, glassHeight, 0.042), materials.doorFrame, [localX, glassCenterY, 0.082], [0, 0, 0], 'FrenchDoorMuntinV', false);
    for (let row = 1; row <= 3; row++) {
      const muntinY = kickHeight + (glassHeight * row) / 4;
      addPart(doorGroup, new Three.BoxGeometry(glassWidth, 0.028, 0.042), materials.doorFrame, [localX, muntinY, 0.082], [0, 0, 0], `FrenchDoorMuntinH_${row}`, false);
    }

    addPart(doorGroup, createBeveledBox(0.032, 0.18, 0.03, 0.006), materials.metal, [side * 0.075, doorHeight * 0.47, 0.115], [0, 0, 0], 'FrenchDoorEscutcheon', false);
    addPart(doorGroup, new Three.CylinderGeometry(0.014, 0.014, 0.12, 8), materials.metal, [side * 0.11, doorHeight * 0.47, 0.14], [0, 0, Math.PI / 2], 'FrenchDoorLever', false);
  });
}

function buildPaneledDoor(context: BuildingContext, doorGroup: Three.Group, { width: doorWidth, height: doorHeight }: DoorDimensions) {
  const { addPart, materials } = context;
  addPart(doorGroup, createBeveledBox(doorWidth, doorHeight, 0.085, 0.012), materials.door, [0, doorHeight / 2, 0.062], [0, 0, 0], 'PaneledDoorSlab', true, 0.95);
  const panelWidth = doorWidth * 0.34;
  const rows = [
    { y: doorHeight * 0.22, h: doorHeight * 0.26 },
    { y: doorHeight * 0.56, h: doorHeight * 0.26 },
    { y: doorHeight * 0.84, h: doorHeight * 0.14 },
  ];
  for (const [rowIndex, row] of rows.entries()) {
    for (const side of [-1, 1]) {
      const panelX = side * (doorWidth * 0.22);
      addPart(doorGroup, createBeveledBox(panelWidth, row.h, 0.028, 0.008), materials.woodAccent,
        [panelX, row.y, 0.104], [0, 0, 0], `DoorRaisedPanel_${rowIndex}_${side < 0 ? 'L' : 'R'}`, false);
    }
  }
  // Transom top glass strip
  addPart(doorGroup, createBeveledBox(doorWidth * 0.82, 0.03, 0.035, 0.006), materials.doorFrame,
    [0, doorHeight * 0.95, 0.105], [0, 0, 0], 'PaneledDoorTrim', false);
  // Brass kickplate & lever handle
  addPart(doorGroup, new Three.BoxGeometry(doorWidth * 0.88, 0.14, 0.015), materials.metal,
    [0, 0.09, 0.105], [0, 0, 0], 'DoorKickplate', false);
  addPart(doorGroup, new Three.CylinderGeometry(0.034, 0.034, 0.025, 12), materials.metal,
    [doorWidth * 0.37, doorHeight * 0.46, 0.112], [Math.PI / 2, 0, 0], 'DoorRosette', false);
  addPart(doorGroup, new Three.CylinderGeometry(0.015, 0.015, 0.13, 8), materials.metal,
    [doorWidth * 0.32, doorHeight * 0.46, 0.145], [0, 0, Math.PI / 2], 'DoorLever', false);
}

function buildDutchDoor(context: BuildingContext, doorGroup: Three.Group, dimensions: DoorDimensions) {
  buildDutchDoorHalf(context, doorGroup, dimensions, 'lower');
  buildDutchDoorHalf(context, doorGroup, dimensions, 'upper');
}

function buildDutchDoorHalf(
  context: BuildingContext,
  doorGroup: Three.Group,
  { width: doorWidth, height: doorHeight }: DoorDimensions,
  half: 'lower' | 'upper',
) {
  const { addPart, materials } = context;
  const splitY = doorHeight * 0.49;
  if (half === 'lower') {
    const lowerHeight = splitY - 0.015;
    addPart(doorGroup, createBeveledBox(doorWidth, lowerHeight, 0.082, 0.012), materials.door,
      [0, lowerHeight / 2, 0.062], [0, 0, 0], 'DutchDoorLowerSlab', true, 0.95);
    addPart(doorGroup, createBeveledBox(doorWidth + 0.03, 0.055, 0.135, 0.01), materials.woodAccent,
      [0, lowerHeight - 0.02, 0.088], [0, 0, 0], 'DutchDoorShelf', false);
    addPart(doorGroup, createBeveledBox(doorWidth * 0.72, lowerHeight * 0.56, 0.025, 0.008), materials.woodAccent,
      [0, lowerHeight * 0.44, 0.104], [0, 0, 0], 'DutchDoorLowerPanel', false);
    addPart(doorGroup, new Three.CylinderGeometry(0.026, 0.026, 0.04, 10), materials.metal,
      [doorWidth * 0.35, lowerHeight * 0.74, 0.118], [Math.PI / 2, 0, 0], 'DutchDoorLowerKnob', false);
    return;
  }

  const upperHeight = doorHeight - splitY - 0.015;
  const upperCenterY = splitY + 0.015 + upperHeight / 2;
  addPart(doorGroup, createBeveledBox(doorWidth, upperHeight, 0.082, 0.012), materials.door,
    [0, upperCenterY, 0.062], [0, 0, 0], 'DutchDoorUpperSlab', true, 0.95);
  const windowW = doorWidth * 0.66;
  const windowH = upperHeight * 0.62;
  addPart(doorGroup, new Three.BoxGeometry(windowW, windowH, 0.025), materials.glass,
    [0, upperCenterY + 0.02, 0.1], [0, 0, 0], 'DutchDoorUpperGlass', false);
  addPart(doorGroup, new Three.BoxGeometry(0.028, windowH, 0.038), materials.doorFrame,
    [0, upperCenterY + 0.02, 0.106], [0, 0, 0], 'DutchDoorUpperCrossV', false);
  addPart(doorGroup, new Three.BoxGeometry(windowW, 0.028, 0.038), materials.doorFrame,
    [0, upperCenterY + 0.02, 0.106], [0, 0, 0], 'DutchDoorUpperCrossH', false);
  addPart(doorGroup, new Three.CylinderGeometry(0.022, 0.022, 0.04, 10), materials.metal,
    [doorWidth * 0.35, splitY + 0.12, 0.118], [Math.PI / 2, 0, 0], 'DutchDoorUpperLatch', false);
}

function buildIndustrialDoor(context: BuildingContext, doorGroup: Three.Group, { width: doorWidth, height: doorHeight }: DoorDimensions) {
  const { addPart, materials } = context;
  addPart(doorGroup, createBeveledBox(doorWidth, doorHeight, 0.075, 0.008), materials.darkMetal,
    [0, doorHeight / 2, 0.06], [0, 0, 0], 'IndustrialDoorLeaf', true, 0.95);
  const glassW = doorWidth * 0.72;
  const glassH = doorHeight * 0.52;
  const glassY = doorHeight * 0.64;
  addPart(doorGroup, new Three.BoxGeometry(glassW, glassH, 0.025), materials.glass,
    [0, glassY, 0.095], [0, 0, 0], 'IndustrialDoorGlass', false);
  // Steel loft mullions
  for (const offset of [-0.18, 0.18]) {
    addPart(doorGroup, new Three.BoxGeometry(0.026, glassH, 0.04), materials.darkMetal,
      [doorWidth * offset, glassY, 0.1], [0, 0, 0], 'IndustrialDoorMullionV', false);
  }
  for (const ratio of [-0.18, 0.18]) {
    addPart(doorGroup, new Three.BoxGeometry(glassW, 0.026, 0.04), materials.darkMetal,
      [0, glassY + glassH * ratio, 0.1], [0, 0, 0], 'IndustrialDoorMullionH', false);
  }
  // Ribbed steel lower kick panel + long bar pull
  for (let rib = 0; rib < 4; rib++) {
    addPart(doorGroup, new Three.BoxGeometry(doorWidth * 0.84, 0.024, 0.022), materials.metal,
      [0, 0.12 + rib * 0.11, 0.1], [0, 0, 0], `IndustrialDoorRib_${rib}`, false);
  }
  addPart(doorGroup, new Three.CylinderGeometry(0.02, 0.02, doorHeight * 0.34, 8), materials.metal,
    [doorWidth * 0.36, doorHeight * 0.45, 0.145], [0, 0, 0], 'IndustrialDoorPull', false);
}

function buildCartoonDoor(context: BuildingContext, doorGroup: Three.Group, { width: doorWidth, height: doorHeight }: DoorDimensions) {
  const { addPart, materials } = context;
  addPart(doorGroup, createBeveledBox(doorWidth, doorHeight, 0.09, 0.02), materials.door, [0, doorHeight / 2, 0.065], [0, 0, 0], 'DoorWood', true, 1.0);

  addPart(doorGroup, createBeveledBox(doorWidth * 0.74, doorHeight * 0.3, 0.05, 0.015), materials.accent, [0, doorHeight * 0.24, 0.105], [0, 0, 0], 'DoorInset', false);

  const portholeRadius = doorWidth * 0.18;
  addPart(doorGroup, new Three.TorusGeometry(portholeRadius, 0.038, 8, 14), materials.doorFrame, [0, doorHeight * 0.68, 0.115], [0, 0, 0], 'DoorPortholeRing', false);
  addPart(doorGroup, new Three.CylinderGeometry(portholeRadius, portholeRadius, 0.02, 14), materials.glass, [0, doorHeight * 0.68, 0.112], [Math.PI / 2, 0, 0], 'DoorPortholeGlass', false);

  addPart(doorGroup, new Three.CylinderGeometry(0.06, 0.06, 0.02, 10), materials.metal, [doorWidth * 0.34, doorHeight * 0.45, 0.115], [Math.PI / 2, 0, 0], 'KnobPlate', false);
  addPart(doorGroup, new Three.IcosahedronGeometry(0.055, 1), materials.yellowFlower, [doorWidth * 0.34, doorHeight * 0.45, 0.165], [0, 0, 0], 'DoorKnob', false);
}

function buildCommercialDoor(context: BuildingContext, doorGroup: Three.Group, { width: doorWidth, height: doorHeight }: DoorDimensions) {
  const { addPart, materials } = context;
  addPart(doorGroup, new Three.BoxGeometry(doorWidth, doorHeight, 0.03), materials.glass, [0, doorHeight / 2, 0.08], [0, 0, 0], 'LobbyGlass', false);
  addPart(doorGroup, createBeveledBox(0.08, doorHeight, 0.1, 0.01), materials.doorFrame, [0, doorHeight / 2, 0.085], [0, 0, 0], 'LobbyMullion', false);
  addPart(doorGroup, createBeveledBox(doorWidth, 0.16, 0.1, 0.01), materials.doorFrame, [0, 0.08, 0.085], [0, 0, 0], 'LobbyKick', false);
  addPart(doorGroup, new Three.CylinderGeometry(0.024, 0.024, doorWidth * 0.84, 8), materials.metal, [0, doorHeight * 0.45, 0.145], [0, 0, Math.PI / 2], 'LobbyPushBar', false);
}

function buildDoorSconces(context: BuildingContext, doorGroup: Three.Group, { width: doorWidth, height: doorHeight, frameThickness }: DoorDimensions) {
  const { addPart, materials } = context;
  [-1, 1].forEach((side) => {
    const localX = side * (doorWidth / 2 + frameThickness + 0.24);
    const localY = doorHeight * 0.76;
    addPart(doorGroup, createBeveledBox(0.11, 0.22, 0.1, 0.015), materials.darkMetal, [localX, localY, 0.05], [0, 0, 0], 'SconceBody', false);
    addPart(doorGroup, new Three.BoxGeometry(0.08, 0.14, 0.06), materials.warmBulb, [localX, localY, 0.085], [0, 0, 0], 'SconceGlow', false);
  });
}

function buildDoorAwning(
  context: BuildingContext, doorGroup: Three.Group, { width: doorWidth, height: doorHeight, frameThickness }: DoorDimensions,
  maximumHeight: number,
) {
  const { addPart, materials, parameters } = context;
  const awningWidth = doorWidth + 0.78;
  const awningDepth = 0.95;
  const isSloped = parameters.doorType === 'cartoon';
  const awningY = Math.min(doorHeight + frameThickness + 0.14, maximumHeight - (isSloped ? 0.19 : 0.065));
  if (awningY < doorHeight + frameThickness + (isSloped ? 0.08 : 0.065)) return;
  if (isSloped) {
    addPart(doorGroup, createBeveledBox(awningWidth, 0.12, awningDepth, 0.02), materials.roof, [0, awningY, awningDepth / 2], [0.26, 0, 0], 'Awning', true, 0.9);

    [-awningWidth / 2 + 0.12, awningWidth / 2 - 0.12].forEach((supportX) => {
      addPart(doorGroup, new Three.BoxGeometry(0.08, 0.34, 0.08), materials.woodAccent, [supportX, awningY - 0.2, 0.22], [0.6, 0, 0], 'AwningCorbel', false);
    });
  } else {

    addPart(doorGroup, createBeveledBox(awningWidth, 0.1, 0.12, 0.015), materials.doorFrame, [0, awningY, 0.06], [0, 0, 0], 'CanopyWallBeam', false);
    addPart(doorGroup, createBeveledBox(awningWidth, 0.09, 0.1, 0.015), materials.doorFrame, [0, awningY, awningDepth], [0, 0, 0], 'CanopyFrontBeam', false);
    [-awningWidth / 2 + 0.05, 0, awningWidth / 2 - 0.05].forEach((supportX) => {
      addPart(doorGroup, createBeveledBox(0.08, 0.08, awningDepth, 0.01), materials.doorFrame, [supportX, awningY, awningDepth / 2], [0, 0, 0], 'CanopyRib', false);
    });

    addPart(doorGroup, new Three.BoxGeometry(awningWidth - 0.1, 0.03, awningDepth - 0.1), materials.balconyGlass, [0, awningY + 0.045, awningDepth / 2], [0, 0, 0], 'CanopyGlass', false);

    if (awningY + 0.43 <= maximumHeight) {
      for (const supportX of [-awningWidth / 2 + 0.14, awningWidth / 2 - 0.14]) {
        addPart(doorGroup, new Three.CylinderGeometry(0.015, 0.015, awningDepth * 0.98, 6), materials.metal,
          [supportX, awningY + 0.22, awningDepth * 0.45], [Math.PI / 2 + 0.42, 0, 0], 'CanopyRod', false);
      }
    }
  }
}

function buildDoorSteps(context: BuildingContext, doorCenterX: number, baseY: number, frontZ: number, doorWidth: number) {
  const { addPart, materials, buildingGroup } = context;
  const stepCount = Math.max(1, Math.min(4, Math.ceil(baseY / 0.2)));
  const stepHeight = baseY / stepCount;
  const stepWidth = doorWidth + 0.52;
  for (let stepIndex = 0; stepIndex < stepCount; stepIndex++) {
    const currentHeight = stepHeight * (stepCount - stepIndex);
    const currentZ = frontZ + 0.14 + 0.36 * (stepIndex + 0.5);
    addPart(buildingGroup, createBeveledBox(stepWidth, currentHeight, 0.38, 0.015), materials.pavement, [doorCenterX, currentHeight / 2, currentZ], [0, 0, 0], `Step_${stepIndex}`, true, 0.8);

    addPart(buildingGroup, createBeveledBox(stepWidth + 0.04, 0.045, 0.41, 0.01), materials.accent, [doorCenterX, currentHeight, currentZ + 0.01], [0, 0, 0], `StepTread_${stepIndex}`, false);
  }
}
