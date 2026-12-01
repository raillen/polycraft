import type { Material } from 'three';
import type { ArchitectureOptions } from '../model/architecture';
import { buildCutWall } from './advanced-openings';
import { createPlacedGroup, placeBox } from './architectural-parts';
import { attachArticulation } from './articulation';
import { buildRailingSegment } from './balconies';
import { buildMiteredRailingCap } from './mitered-railing';
import type { BuildingContext } from './parts';
import { getAnnexDimensions } from './placement';
import type { WallCutout } from './wall-layout';

export function buildAnnex(context: BuildingContext, architecture: ArchitectureOptions, garageAngle?: number) {
  const { width, depth, height, centerX, frontZ, side } = getAnnexDimensions(context.parameters, architecture);
  const annex = createPlacedGroup(context, [centerX, 0, frontZ]);
  annex.buildingGroup.name = `Annex_${architecture.annexUse}`;
  const { materials } = annex;
  const openingHeight = height - 0.42;
  const slabThickness = 0.16;
  const wallHeight = height - slabThickness - 0.1;
  const wallMaterial = materials.getFloorWall(0);

  placeBox(annex, 'AnnexFoundation', materials.pavement, [width, 0.16, depth], [0, 0.035, -depth / 2]);

  if (architecture.annexUse === 'carport') {
    buildCarportAnnex(annex, width, depth, height, side, architecture.hasAnnexTerrace);
    return;
  }

  if (architecture.annexUse === 'sunroom') {
    buildSunroomAnnex(annex, width, depth, height, wallHeight, side, wallMaterial);
    return;
  }

  // Trim outer wall depth by back wall thickness (0.2) to avoid coplanar corner Z-fighting.
  const outerWallDepth = Math.max(0.2, depth - 0.2);
  placeBox(annex, 'AnnexOuterWall', wallMaterial, [0.2, wallHeight, outerWallDepth],
    [side * (width / 2 - 0.1), 0.1 + wallHeight / 2, -outerWallDepth / 2]);
  placeBox(annex, 'AnnexBackWall', wallMaterial, [width, wallHeight, 0.2],
    [0, 0.1 + wallHeight / 2, -depth + 0.1]);
  placeBox(annex, 'AnnexSlab', materials.roof, [width + 0.12, slabThickness, depth + 0.13],
    [0, height - slabThickness / 2, -depth / 2]);

  if (architecture.annexUse === 'garage') {
    buildGarageFront(annex, width, openingHeight, architecture.garageDoor, garageAngle);
  } else {
    buildEnclosedAnnexFront(annex, width, wallHeight, wallMaterial, architecture.annexUse === 'outbuilding');
  }
  if (architecture.hasAnnexTerrace) buildAnnexTerrace(annex, width, depth, height, side);
}

function buildCarportAnnex(
  annex: BuildingContext,
  width: number,
  depth: number,
  height: number,
  side: number,
  hasTerrace: boolean,
) {
  const { materials } = annex;
  const slabThickness = 0.14;
  const postHeight = height - slabThickness - 0.1;
  placeBox(annex, 'CarportDriveway', materials.pavement, [width - 0.12, 0.07, 0.92], [0, 0.02, 0.46]);
  // Outer steel/timber corner & mid posts
  const outerX = side * (width / 2 - 0.12);
  for (const postZ of [-0.14, -depth / 2, -depth + 0.14]) {
    placeBox(annex, 'CarportPost', materials.darkMetal, [0.14, postHeight, 0.14], [outerX, 0.1 + postHeight / 2, postZ]);
  }
  // Inner rear support post for structural clarity
  placeBox(annex, 'CarportInnerPost', materials.darkMetal, [0.12, postHeight, 0.12], [-outerX, 0.1 + postHeight / 2, -depth + 0.14]);
  // Overhead beam & roof canopy
  placeBox(annex, 'CarportBeamOuter', materials.darkMetal, [0.14, 0.16, depth], [outerX, height - slabThickness - 0.06, -depth / 2]);
  placeBox(annex, 'CarportRoofSlab', materials.roof, [width + 0.16, slabThickness, depth + 0.16], [0, height - slabThickness / 2, -depth / 2]);
  // Decorative timber soffit slats underneath
  const slatCount = Math.max(4, Math.floor(depth / 0.42));
  for (let idx = 0; idx < slatCount; idx++) {
    const z = -0.22 - ((depth - 0.44) * idx) / Math.max(1, slatCount - 1);
    placeBox(annex, `CarportRafter_${idx}`, materials.woodAccent, [width - 0.16, 0.08, 0.09], [0, height - slabThickness - 0.04, z]);
  }
  if (hasTerrace) buildAnnexTerrace(annex, width, depth, height, side);
}

function buildSunroomAnnex(
  annex: BuildingContext,
  width: number,
  depth: number,
  height: number,
  wallHeight: number,
  side: number,
  wallMaterial: Material,
) {
  const { materials } = annex;
  const kneeHeight = Math.min(0.68, wallHeight * 0.3);
  const glassHeight = Math.max(0.6, wallHeight - kneeHeight);
  const glassCenterY = 0.1 + kneeHeight + glassHeight / 2;
  const outerX = side * (width / 2 - 0.08);

  // Perimeter kneewall on front, outer side, and back
  placeBox(annex, 'SunroomKneeFront', wallMaterial, [width, kneeHeight, 0.16], [0, 0.1 + kneeHeight / 2, -0.08]);
  placeBox(annex, 'SunroomKneeOuter', wallMaterial, [0.16, kneeHeight, Math.max(0.2, depth - 0.32)], [outerX, 0.1 + kneeHeight / 2, -depth / 2]);
  placeBox(annex, 'SunroomKneeBack', wallMaterial, [width, kneeHeight, 0.16], [0, 0.1 + kneeHeight / 2, -depth + 0.08]);

  // Continuous glazed panels
  placeBox(annex, 'SunroomGlassFront', materials.glass, [width - 0.16, glassHeight, 0.03], [0, glassCenterY, -0.08]);
  placeBox(annex, 'SunroomGlassOuter', materials.glass, [0.03, glassHeight, depth - 0.16], [outerX, glassCenterY, -depth / 2]);
  placeBox(annex, 'SunroomGlassBack', materials.glass, [width - 0.16, glassHeight, 0.03], [0, glassCenterY, -depth + 0.08]);

  // Slender mullions & top perimeter ring
  for (const x of [-width / 2 + 0.08, 0, width / 2 - 0.08]) {
    placeBox(annex, 'SunroomFrontMullion', materials.windowFrame, [0.065, glassHeight, 0.08], [x, glassCenterY, -0.08]);
    placeBox(annex, 'SunroomBackMullion', materials.windowFrame, [0.065, glassHeight, 0.08], [x, glassCenterY, -depth + 0.08]);
  }
  const sideMullions = Math.max(2, Math.round(depth / 1.1));
  for (let idx = 0; idx <= sideMullions; idx++) {
    const z = -0.08 - ((depth - 0.16) * idx) / sideMullions;
    placeBox(annex, 'SunroomSideMullion', materials.windowFrame, [0.08, glassHeight, 0.065], [outerX, glassCenterY, z]);
  }
  placeBox(annex, 'SunroomTopRingFront', materials.windowFrame, [width + 0.06, 0.1, 0.12], [0, height - 0.12, -0.08]);
  placeBox(annex, 'SunroomTopRingOuter', materials.windowFrame, [0.12, 0.1, depth + 0.06], [outerX, height - 0.12, -depth / 2]);
  placeBox(annex, 'SunroomTopRingBack', materials.windowFrame, [width + 0.06, 0.1, 0.12], [0, height - 0.12, -depth + 0.08]);

  // Glazed conservatory roof with cross rafters
  placeBox(annex, 'SunroomRoofGlass', materials.balconyGlass, [width - 0.08, 0.035, depth - 0.08], [0, height - 0.05, -depth / 2]);
  for (let idx = 1; idx < sideMullions; idx++) {
    const z = -0.08 - ((depth - 0.16) * idx) / sideMullions;
    placeBox(annex, `SunroomRoofRafter_${idx}`, materials.windowFrame, [width, 0.07, 0.06], [0, height - 0.07, z]);
  }
}

function buildGarageFront(
  context: BuildingContext, width: number, openingHeight: number, doorType: ArchitectureOptions['garageDoor'], garageAngle?: number,
) {
  const { materials } = context;
  const doorWidth = width - 0.48;
  for (const jambSide of [-1, 1]) {
    placeBox(context, 'GarageJamb', materials.doorFrame, [0.22, openingHeight, 0.21],
      [jambSide * (doorWidth / 2 + 0.095), 0.1 + openingHeight / 2, 0.01]);
  }
  placeBox(context, 'GarageLintel', materials.doorFrame, [width, 0.2, 0.23], [0, openingHeight + 0.175, 0.03]);
  placeBox(context, 'GarageDriveway', materials.pavement, [doorWidth + 0.28, 0.075, 0.98], [0, 0.02, 0.49]);
  if (doorType !== 'open') buildGarageDoor(context, doorWidth, openingHeight, doorType, garageAngle);
}

function buildEnclosedAnnexFront(
  context: BuildingContext, width: number, height: number, wallMaterial: Material, hasResidentialWindow: boolean,
) {
  const face = createPlacedGroup(context, [0, 0.1, 0]);
  const { materials } = face;
  const doorWidth = Math.min(0.95, width * 0.31);
  const doorCenter = hasResidentialWindow ? -width * 0.25 : 0;
  const doorHeight = Math.min(height * 0.9, 1.95);
  const door = { left: doorCenter - doorWidth / 2, right: doorCenter + doorWidth / 2, bottom: 0, top: doorHeight };
  const openings: WallCutout[] = [door];
  const windowWidth = width * 0.34;
  const windowCenter = width * 0.22;
  const window = { left: windowCenter - windowWidth / 2, right: windowCenter + windowWidth / 2,
    bottom: height * 0.39, top: height * 0.77 };
  if (hasResidentialWindow) openings.push(window);
  buildCutWall(face, wallMaterial, width, height, openings, 'AnnexFrontWall');
  // Proper door frame jambs & lintel
  for (const jambSide of [-1, 1]) {
    placeBox(face, 'AnnexDoorJamb', materials.doorFrame, [0.06, doorHeight + 0.06, 0.14],
      [doorCenter + jambSide * (doorWidth / 2 + 0.03), doorHeight / 2, 0.02]);
  }
  placeBox(face, 'AnnexDoorHeader', materials.doorFrame, [doorWidth + 0.12, 0.07, 0.15],
    [doorCenter, doorHeight + 0.035, 0.02]);

  const doorLeaf = createPlacedGroup(face, [doorCenter - doorWidth / 2, 0, 0.016]);
  doorLeaf.buildingGroup.name = 'AnnexDoorPivot';
  attachArticulation(doorLeaf.buildingGroup, {
    id: 'annex-door',
    element: 'door',
    kind: 'hinge',
    axis: 'y',
    state: 'closed',
    openness: 0,
    minValue: 0,
    maxValue: Math.PI / 2,
    currentValue: 0,
    pivotLabel: 'annex',
  });
  placeBox(doorLeaf, 'AnnexDoor', hasResidentialWindow ? materials.door : materials.darkMetal,
    [doorWidth, doorHeight, 0.085], [doorWidth / 2, doorHeight / 2, 0]);
  placeBox(doorLeaf, 'AnnexDoorHandle', materials.metal, [0.08, 0.05, 0.05],
    [doorWidth * 0.85, doorHeight * 0.51, 0.052]);
  if (hasResidentialWindow) buildAnnexWindow(face, window, windowCenter);
}

function buildAnnexWindow(context: BuildingContext, opening: WallCutout, center: number) {
  const { windowFrame, glass } = context.materials;
  const width = opening.right - opening.left;
  const height = opening.top - opening.bottom;
  const positionY = (opening.bottom + opening.top) / 2;
  placeBox(context, 'AnnexWindowGlass', glass, [width, height, 0.035], [center, positionY, 0.025]);
  for (const positionX of [opening.left, center, opening.right]) {
    placeBox(context, 'AnnexWindowFrame', windowFrame, [0.055, height + 0.05, 0.08], [positionX, positionY, 0.034]);
  }
  for (const edge of [opening.bottom, opening.top]) {
    placeBox(context, 'AnnexWindowFrame', windowFrame, [width + 0.055, 0.055, 0.08], [center, edge, 0.034]);
  }
}

function buildGarageDoor(context: BuildingContext, width: number, height: number, doorType: ArchitectureOptions['garageDoor'], angle = -0.26) {
  const { woodAccent, darkMetal, metal, doorFrame } = context.materials;
  if (doorType === 'slatted') {
    const group = createPlacedGroup(context, [0, 0.1 + height / 2, -0.05]);
    group.buildingGroup.name = 'GarageSlattedDoor';
    attachArticulation(group.buildingGroup, {
      id: 'garage-door',
      element: 'garageDoor',
      kind: 'roll',
      axis: 'y',
      state: 'closed',
      openness: 0,
      minValue: 0,
      maxValue: height,
      currentValue: 0,
      pivotLabel: 'slatted',
    });
    placeBox(group, 'GarageSlattedPanel', darkMetal, [width, height, 0.075], [0, 0, -0.02]);
    const count = Math.ceil(width / 0.135);
    for (let index = 0; index < count; index++) {
      placeBox(group, 'GarageTimberSlat', woodAccent, [width / count * 0.78, height, 0.085],
        [width * ((index + 0.5) / count - 0.5), 0, 0.025]);
    }
    return;
  }
  const hinge = createPlacedGroup(context, [0, height + 0.1, 0.06]);
  hinge.buildingGroup.name = 'GarageDoorPivot';
  hinge.buildingGroup.rotation.x = angle;
  const openness = Math.min(1, Math.abs(angle) / 1.45);
  attachArticulation(hinge.buildingGroup, {
    id: 'garage-door',
    element: 'garageDoor',
    kind: 'tilt',
    axis: 'x',
    state: openness <= 0.05 ? 'closed' : openness < 0.7 ? 'ajar' : 'open',
    openness,
    minValue: 0,
    maxValue: 1.45,
    currentValue: Math.abs(angle),
    pivotLabel: doorType,
  });
  placeBox(hinge, 'GarageUpAndOverPanel', metal, [width, height, 0.08], [0, -height / 2, 0]);
  for (let index = 1; index < 5; index++) {
    placeBox(hinge, 'GaragePanelSeam', darkMetal, [width, 0.035, 0.02], [0, -height * index / 5, 0.044]);
  }
  placeBox(hinge, 'GarageHandle', doorFrame, [0.25, 0.047, 0.075], [0, -height * 0.8, 0.055]);
}

function buildAnnexTerrace(context: BuildingContext, width: number, depth: number, height: number, side: number) {
  const { materials, buildingGroup, parameters } = context;
  placeBox(context, 'AnnexTerraceDeck', materials.woodAccent, [width - 0.12, 0.04, depth - 0.12], [0, height + 0.02, -depth / 2]);
  const terraceHeight = height + 0.04;
  const railing = parameters.railingType;
  const mitered = parameters.architecture?.railingJoin === 'mitered';
  const sideRailDepth = mitered ? depth : Math.max(0.2, depth - 0.18);
  buildRailingSegment(context, buildingGroup, width, 0.85, railing, [0, terraceHeight, -0.06], 0, !mitered);
  buildRailingSegment(context, buildingGroup, width, 0.85, railing, [0, terraceHeight, -depth + 0.06], 0, !mitered);
  buildRailingSegment(context, buildingGroup, sideRailDepth, 0.85, railing,
    [side * (width / 2 - 0.06), terraceHeight, -depth / 2], Math.PI / 2, !mitered);
  if (parameters.floors === 1) {
    buildRailingSegment(context, buildingGroup, sideRailDepth, 0.85, railing,
      [-side * (width / 2 - 0.06), terraceHeight, -depth / 2], Math.PI / 2, !mitered);
  }
  if (mitered) {
    const edge = side * (width / 2 - 0.06);
    buildMiteredRailingCap(context, buildingGroup, [[-edge, -depth + 0.06], [edge, -depth + 0.06],
      [edge, -0.06], [-edge, -0.06]], terraceHeight + 0.85, parameters.floors === 1);
  }
}
