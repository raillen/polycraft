import * as Three from 'three';
import type { ArchitectureOptions } from '../model/architecture';
import { buildLetterSign, createPlacedGroup, placeBeam, placeBox } from './architectural-parts';
import { buildPergola, pergolaPlatformOverhang, pergolaRafterOverhang } from './exterior-structures';
import type { BuildingContext } from './parts';
import { findFlatRoofPlacement, findPitchedRoofPlacement, recordRoofAdjustment, roofFootprint } from './roof-surface';
import type { RoofAdjustment, RoofDimensions, RoofPoint, RoofReservation, RoofReservationSource, SampleRoofSurface } from './roof-surface';

export function buildRoofDetails(
  context: BuildingContext, roof: RoofDimensions, architecture: ArchitectureOptions, sampleRoof: SampleRoofSurface,
  reserved: RoofReservation[], adjustments: RoofAdjustment[],
) {
  const type = context.parameters.roofType;
  if (architecture.hasDormers && type !== 'flat' && type !== 'shed') {
    buildDormer(context, roof, type === 'gable' ? 'gable' : 'hip', sampleRoof, reserved, adjustments);
  }

  if (architecture.hasWaterTank || architecture.hasElevatorTower || architecture.hasAntennas) {
    buildUrbanRoofDetails(context, roof, architecture, sampleRoof, reserved, adjustments);
  }
  if (architecture.hasNeonSign) buildRoofSign(context, roof);
}

export function buildRoofPergola(
  context: BuildingContext, roof: RoofDimensions, architecture: ArchitectureOptions,
  sampleRoof: SampleRoofSurface, reserved: RoofReservation[], adjustments: RoofAdjustment[],
) {
  const annexTerrace = architecture.annexSide !== 'none' && architecture.hasAnnexTerrace;
  if (context.parameters.roofType !== 'flat' || architecture.pergola !== 'terrace' || annexTerrace) return;

  const preferred = { positionX: 0, positionZ: -roof.depth * 0.16 };
  const baseWidth = Math.min(3.35, roof.width * 0.57);
  const baseDepth = Math.min(2.2, roof.depth * 0.49);
  const intended = roofFootprint(preferred, baseWidth + pergolaRafterOverhang, baseDepth + pergolaPlatformOverhang);
  for (const scale of [1, 0.8, 0.62]) {
    const width = baseWidth * scale;
    const depth = baseDepth * scale;
    if (width < 1.65 || depth < 1.2) continue;
    const placement = findFlatRoofPlacement(roof, preferred, width + pergolaRafterOverhang, depth + pergolaPlatformOverhang, reserved);
    if (!placement) continue;

    const { positionX, positionZ } = placement.point;
    const surface = sampleRoof(positionX, positionZ);
    if (!surface) continue;
    recordRoofAdjustment(adjustments, intended, 'pergola', reserved, placement.footprint, scale < 1);
    reserved.push({ ...placement.footprint, source: 'pergola' });
    buildPergola(createPlacedGroup(context, [positionX, surface.height, positionZ]), width, depth);
    return;
  }
  recordRoofAdjustment(adjustments, intended, 'pergola', reserved);
}

function buildDormer(
  context: BuildingContext, roof: RoofDimensions, type: 'gable' | 'hip', sampleRoof: SampleRoofSurface,
  reserved: RoofReservation[], adjustments: RoofAdjustment[],
) {
  const { width, depth, height, overhang } = roof;
  const isGabled = type === 'gable';
  const outerDepth = depth + overhang * 2;
  const surfaceX = isGabled
    ? Math.min(width * 0.38, width * 0.31 + overhang * 0.2)
    : Math.max(0, (width - depth) * 0.15);
  const surfaceZ = isGabled ? depth * 0.19 : outerDepth * 0.32;
  const dormerWidth = Math.min(1.42, (isGabled ? depth : width) * 0.31);
  const dormerDepth = Math.min(1.12, (isGabled ? width : depth) * 0.27);
  const footprintWidth = dormerWidth * 1.24;
  const footprintDepth = Math.max(dormerDepth * 1.18 + 0.35, dormerDepth * 1.36 + 0.15);
  const point = { positionX: surfaceX, positionZ: surfaceZ };
  const sizeX = isGabled ? footprintDepth : footprintWidth;
  const sizeZ = isGabled ? footprintWidth : footprintDepth;
  const placement = findPitchedRoofPlacement(roof, point, sizeX, sizeZ, reserved, sampleRoof);
  recordRoofAdjustment(adjustments, roofFootprint(point, sizeX, sizeZ), 'dormer', reserved, placement?.footprint);
  if (!placement) return;
  const { positionX, positionZ } = placement.point;
  const surface = sampleRoof(positionX, positionZ);
  if (!surface) return;
  const dormer = createPlacedGroup(context, [positionX, surface.height - 0.23, positionZ], isGabled ? Math.PI / 2 : 0);
  const wallHeight = Math.min(1.18, Math.max(0.73, height * 0.57));
  buildDormerWalls(dormer, dormerWidth, dormerDepth, wallHeight);
  buildDormerRoof(dormer, dormerWidth, dormerDepth, wallHeight);
  reserved.push({ ...placement.footprint, source: 'dormer' });
}

function buildDormerWalls(context: BuildingContext, width: number, depth: number, height: number) {
  const { wall, frame, glass } = context.materials;
  const windowWidth = width - 0.32;
  for (const side of [-1, 1]) {
    placeBox(context, 'DormerCheek', wall, [0.12, height + 0.15, depth + 0.15],
      [side * (width / 2 - 0.06), (height - 0.15) / 2, -depth * 0.18]);
    placeBox(context, 'DormerWindowJamb', frame, [0.11, height, 0.14],
      [side * windowWidth / 2, height / 2, depth * 0.3]);
  }
  for (const level of [0.11, height - 0.06]) {
    placeBox(context, 'DormerWindowFrame', frame, [width, 0.13, 0.18], [0, level, depth * 0.3]);
  }
  placeBox(context, 'DormerGlass', glass, [windowWidth, height - 0.24, 0.032], [0, height / 2, depth * 0.32]);
}

function buildDormerRoof(context: BuildingContext, width: number, depth: number, wallHeight: number) {
  const { roof, frame } = context.materials;
  const pitch = 0.37;
  const span = width * 0.62;
  for (const side of [-1, 1]) {
    placeBox(context, 'DormerSlopingRoof', roof, [span / Math.cos(pitch), 0.1, depth + 0.35],
      [side * span / 2, wallHeight + Math.tan(pitch) * span / 2, -depth * 0.09], [0, 0, -side * pitch]);
  }
  const triangle = new Three.Shape();
  triangle.moveTo(-width / 2, 0);
  triangle.lineTo(width / 2, 0);
  triangle.lineTo(0, Math.tan(pitch) * span);
  triangle.closePath();
  context.addPart(context.buildingGroup, new Three.ExtrudeGeometry(triangle, { depth: 0.09, bevelEnabled: false }),
    frame, [0, wallHeight - 0.018, depth * 0.28], [0, 0, 0], 'DormerGable');
}

function buildUrbanRoofDetails(
  context: BuildingContext, roof: RoofDimensions, architecture: ArchitectureOptions, sampleRoof: SampleRoofSurface,
  reserved: RoofReservation[], adjustments: RoofAdjustment[],
) {
  const tower = architecture.hasElevatorTower
    ? mountRoofEquipment(context, roof, sampleRoof, reserved, adjustments,
      { positionX: roof.width * 0.31, positionZ: -roof.depth * 0.3 }, { source: 'elevator', supportSize: 1.48, width: 1.48, depth: 1.48 })
    : undefined;
  if (tower) buildElevatorTower(tower);

  if (architecture.hasWaterTank) {
    const preferred = {
      positionX: -roof.width * 0.3,
      positionZ: roof.depth * (context.parameters.hasAirConditioningUnits ? 0.22 : -0.27),
    };
    const tank = mountRoofEquipment(context, roof, sampleRoof, reserved, adjustments,
      preferred, { source: 'water-tank', supportSize: 1.22, width: 1.22, depth: 1.22 });
    if (tank) buildWaterTank(tank);
  }
  if (architecture.hasAntennas) {
    const mast = tower
      ? createPlacedGroup(tower, [0.2, 1.55, 0.06])
      : mountRoofEquipment(context, roof, sampleRoof, reserved, adjustments,
        { positionX: roof.width * 0.28, positionZ: roof.depth * 0.29 }, { source: 'antenna', supportSize: 0.43, width: 1.08, depth: 0.72 });
    if (mast) buildAntennas(mast);
  }
}

interface RoofEquipmentSize {
  source: RoofReservationSource;
  supportSize: number;
  width: number;
  depth: number;
}

function mountRoofEquipment(
  context: BuildingContext, roof: RoofDimensions, sampleRoof: SampleRoofSurface, reserved: RoofReservation[],
  adjustments: RoofAdjustment[], preferred: RoofPoint, { source, supportSize, width, depth }: RoofEquipmentSize,
) {
  const isFlat = context.parameters.roofType === 'flat';
  const placement = isFlat
    ? findFlatRoofPlacement(roof, preferred, width, depth, reserved)
    : findPitchedRoofPlacement(roof, preferred, width, depth, reserved, sampleRoof);
  recordRoofAdjustment(adjustments, roofFootprint(preferred, width, depth), source, reserved, placement?.footprint);
  if (!placement) return undefined;
  const { positionX: centerX, positionZ: centerZ } = placement.point;
  const center = sampleRoof(centerX, centerZ);
  if (!center) return undefined;
  if (isFlat) {
    reserved.push({ ...placement.footprint, source });
    return createPlacedGroup(context, [centerX, center.height, centerZ]);
  }

  const halfSpan = supportSize * 0.38;
  const feet = [];
  for (const positionX of [-halfSpan, halfSpan]) {
    for (const positionZ of [-halfSpan, halfSpan]) {
      const surface = sampleRoof(centerX + positionX, centerZ + positionZ);
      if (!surface) return undefined;
      feet.push({ positionX, positionZ, height: surface.height });
    }
  }

  const deckTop = Math.max(center.height, ...feet.map(foot => foot.height)) + 0.16;
  const stand = createPlacedGroup(context, [centerX, deckTop, centerZ]);
  placeBox(stand, 'RoofEquipmentPlatform', context.materials.equipmentMetal, [supportSize, 0.105, supportSize], [0, -0.05, 0]);
  for (const { positionX, positionZ, height } of feet) {
    const postHeight = deckTop - height + 0.02;
    placeBox(stand, 'RoofEquipmentSupport', context.materials.equipmentMetal, [0.08, postHeight, 0.08],
      [positionX, -postHeight / 2, positionZ]);
  }
  reserved.push({ ...placement.footprint, source });
  return stand;
}

function buildElevatorTower(context: BuildingContext) {
  const { dark, equipmentMetal } = context.materials;
  placeBox(context, 'ElevatorTower', equipmentMetal, [1.28, 1.46, 1.18], [0, 0.73, 0]);
  placeBox(context, 'ElevatorTowerCap', equipmentMetal, [1.4, 0.13, 1.3], [0, 1.49, 0]);
  placeBox(context, 'ElevatorAccessDoor', equipmentMetal, [0.52, 0.96, 0.062], [0, 0.6, 0.616]);
  placeBox(context, 'ElevatorDoorPull', dark, [0.027, 0.18, 0.042], [0.2, 0.63, 0.66]);
  for (const height of [0.97, 1.09, 1.21]) {
    placeBox(context, 'ElevatorVent', dark, [0.035, 0.055, 0.47], [0.652, height, 0]);
  }
}

function buildWaterTank(context: BuildingContext) {
  const { materials, addPart, buildingGroup } = context;
  placeBox(context, 'WaterTankPlinth', materials.pavement, [1.13, 0.15, 1.13], [0, 0.075, 0]);
  addPart(buildingGroup, new Three.CylinderGeometry(0.52, 0.47, 0.86, 12), materials.equipmentMetal,
    [0, 0.58, 0], [0, 0, 0], 'WaterTank');
  addPart(buildingGroup, new Three.CylinderGeometry(0.49, 0.545, 0.12, 12), materials.equipmentMetal,
    [0, 1.05, 0], [0, 0, 0], 'WaterTankLid');
  for (const level of [0.28, 0.54, 0.8]) {
    addPart(buildingGroup, new Three.CylinderGeometry(0.526, 0.52, 0.046, 12), materials.equipmentMetal,
      [0, level, 0], [0, 0, 0], 'WaterTankBand');
  }
}

function buildAntennas(context: BuildingContext) {
  const { metal, darkMetal } = context.materials;
  placeBox(context, 'AntennaMount', darkMetal, [0.28, 0.09, 0.28], [0, 0.045, 0]);
  placeBeam(context, 'AntennaMast', metal, [0, 0, 0], [0, 1.65, 0], 0.045);
  placeBeam(context, 'AntennaBoom', metal, [-0.51, 1.39, 0], [0.51, 1.39, 0], 0.036);
  for (const position of [-0.43, -0.24, 0, 0.24, 0.43]) {
    const length = 0.32 + (position + 0.43) * 0.36;
    placeBeam(context, 'AntennaElement', metal, [position, 1.42, -length / 2], [position, 1.42, length / 2], 0.022);
  }
  placeBeam(context, 'AntennaWhip', darkMetal, [0.42, 0, -0.26], [0.42, 1.11, -0.26], 0.027);
}

function buildRoofSign(context: BuildingContext, roof: RoofDimensions) {
  const { frame, signLetter, white } = context.materials;
  const sign = createPlacedGroup(context,
    [0, roof.roofBaseY + 0.29, roof.depth / 2 + Math.max(0.12, roof.overhang * 0.34)]);
  const width = Math.min(1.65, roof.width * 0.45);
  placeBox(sign, 'NeonSignPanel', frame, [width, 0.42, 0.11], [0, 0, 0]);
  for (const side of [-1, 1]) {
    placeBox(sign, 'NeonSignSupport', frame, [0.07, 0.57, 0.13], [side * width * 0.42, -0.17, -0.03]);
  }
  buildLetterSign(createPlacedGroup(sign, [0, 0, 0.067]), 'NeonTube', ['N', 'E', 'O', 'N'], signLetter ?? white, width * 0.052);
}
