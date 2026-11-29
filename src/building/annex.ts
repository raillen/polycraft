import type { Material } from 'three';
import type { ArchitectureOptions } from '../model/architecture';
import { buildCutWall } from './advanced-openings';
import { createPlacedGroup, placeBox } from './architectural-parts';
import { buildRailingSegment } from './balconies';
import { buildMiteredRailingCap } from './mitered-railing';
import type { BuildingContext } from './parts';
import { getAnnexDimensions } from './placement';
import type { WallCutout } from './wall-layout';

export function buildAnnex(context: BuildingContext, architecture: ArchitectureOptions, garageAngle?: number) {
  const { width, depth, height, centerX, frontZ, side } = getAnnexDimensions(context.parameters, architecture);
  const annex = createPlacedGroup(context, [centerX, 0, frontZ]);
  const { materials } = annex;
  const openingHeight = height - 0.42;
  const slabThickness = 0.16;
  const wallHeight = height - slabThickness - 0.1;
  const wallMaterial = materials.getFloorWall(0);

  placeBox(annex, 'AnnexFoundation', materials.pavement, [width, 0.16, depth], [0, 0.035, -depth / 2]);
  placeBox(annex, 'AnnexOuterWall', wallMaterial, [0.2, wallHeight, depth],
    [side * (width / 2 - 0.1), 0.1 + wallHeight / 2, -depth / 2]);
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
  placeBox(face, 'AnnexDoor', hasResidentialWindow ? materials.door : materials.darkMetal,
    [doorWidth, doorHeight, 0.085], [doorCenter, doorHeight / 2, 0.016]);
  placeBox(face, 'AnnexDoorHandle', materials.metal, [0.08, 0.05, 0.05],
    [doorCenter + doorWidth * 0.35, doorHeight * 0.51, 0.068]);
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
    placeBox(context, 'GarageSlattedPanel', darkMetal, [width, height, 0.075], [0, 0.1 + height / 2, -0.07]);
    const count = Math.ceil(width / 0.135);
    for (let index = 0; index < count; index++) {
      placeBox(context, 'GarageTimberSlat', woodAccent, [width / count * 0.78, height, 0.085],
        [width * ((index + 0.5) / count - 0.5), 0.1 + height / 2, -0.025]);
    }
    return;
  }
  const hinge = createPlacedGroup(context, [0, height + 0.1, 0.06]);
  hinge.buildingGroup.rotation.x = angle;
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
  buildRailingSegment(context, buildingGroup, width, 0.85, railing, [0, terraceHeight, -0.06], 0, !mitered);
  buildRailingSegment(context, buildingGroup, width, 0.85, railing, [0, terraceHeight, -depth + 0.06], 0, !mitered);
  buildRailingSegment(context, buildingGroup, depth, 0.85, railing,
    [side * (width / 2 - 0.06), terraceHeight, -depth / 2], Math.PI / 2, !mitered);
  if (parameters.floors === 1) {
    buildRailingSegment(context, buildingGroup, depth, 0.85, railing,
      [-side * (width / 2 - 0.06), terraceHeight, -depth / 2], Math.PI / 2, !mitered);
  }
  if (mitered) {
    const edge = side * (width / 2 - 0.06);
    buildMiteredRailingCap(context, buildingGroup, [[-edge, -depth + 0.06], [edge, -depth + 0.06],
      [edge, -0.06], [-edge, -0.06]], terraceHeight + 0.85, parameters.floors === 1);
  }
}
