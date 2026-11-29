import * as Three from 'three';
import { createBeveledBox } from './geometry';
import type { BuildingContext } from './parts';
import { entranceHingeDepth, getEntranceDimensions, getEntranceProfile, hasCurvedEntrance } from './entrance-layout';
import { extrudeWindowProfile } from './window-profiles';

type DoorDimensions = { width: number; height: number; frameThickness: number };

interface EntranceSurroundings {
  awningCeiling: number;
  hasPorch: boolean;
  hasGroundDeck: boolean;
  angles?: readonly number[];
}

export function buildDoor(context: BuildingContext, doorCenterX: number, baseY: number, frontZ: number, surroundings: EntranceSurroundings) {
  const { parameters, buildingGroup } = context;
  const dimensions = getEntranceDimensions(parameters);
  const { width: doorWidth } = dimensions;
  const doorGroup = new Three.Group();
  doorGroup.position.set(doorCenterX, baseY, frontZ);
  buildingGroup.add(doorGroup);

  if (hasCurvedEntrance(parameters.doorType)) buildArchedDoorFrame(context, doorGroup, dimensions);
  else buildDoorFrame(context, doorGroup, dimensions, surroundings.angles === undefined);
  const drawLeaf = doorBuilders[parameters.doorType];
  const movingDimensions = { ...dimensions, height: dimensions.height - 0.11 };
  if (!surroundings.angles) drawLeaf(context, doorGroup, dimensions);
  else if (parameters.doorType === 'double') {
    for (const [index, side] of [-1, 1].entries()) {
      buildDoubleDoor(context, pivotDoorLeaf(doorGroup, side * doorWidth / 2, surroundings.angles[index] ?? 0), movingDimensions, side);
    }
  } else drawLeaf(context, pivotDoorLeaf(doorGroup, -doorWidth / 2, surroundings.angles[0] ?? 0), movingDimensions);
  if (parameters.hasArchitecturalDetails) buildDoorSconces(context, doorGroup, dimensions);
  if (parameters.hasAwning && !surroundings.hasPorch) buildDoorAwning(context, doorGroup, dimensions, surroundings.awningCeiling);
  if (parameters.hasSteps && !surroundings.hasPorch && baseY > 0.12) {
    const firstStepEdge = frontZ + (surroundings.hasGroundDeck ? parameters.balconyDepth - 0.12 : 0);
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
};

function pivotDoorLeaf(parent: Three.Group, hingeX: number, angle: number) {
  const hinge = new Three.Group();
  hinge.position.set(hingeX, 0.085, entranceHingeDepth);
  hinge.rotation.y = angle;
  parent.add(hinge);
  const leaf = new Three.Group();
  leaf.position.set(-hingeX, 0, -entranceHingeDepth);
  hinge.add(leaf);
  return leaf;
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
