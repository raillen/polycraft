// Montagem da Casa-colmeia (ficha O06) reorientada pelas referências reais:
// cada célula é um prisma hexagonal DEITADO — face hexagonal para +Z (frente),
// profundidade ao longo de Z, favo no plano vertical XY com base no solo.
// A abertura frontal recebe vidro inteiro, ripado, brise, jardim ou sólido,
// por célula; o aro de madeira contorna a abertura. Sistemas em metros, Y para
// cima, grupo na origem, solo y=0.
import * as Three from 'three';
import { createHiveRandom, hiveDetailSettings, normalizeHive } from '../model/hive';
import type { HiveFacade, HiveParameters } from '../model/hive';
import type { CreateMaterial } from './materials';
import type { BuildingContext } from './parts';
import { createHiveGeometryLibrary } from './hive-geometry';
import type { HiveGeometryLibrary } from './hive-geometry';
import { createHiveMaterials } from './hive-materials';
import type { HiveMaterials } from './hive-materials';
import {
  axialToWorld, cellKey, compareAxial, hiveFaceAngle, hiveFaceNormal, hiveGroundOffset,
  hiveHalfHeightAt, hiveHalfWidthAt, hiveInradius, hiveNeighborInSet, hiveCellSet,
  planHiveCells, selectHiveEntry, selectHiveFacades,
} from './hive-layout';
import type { AxialCell } from './hive-layout';

type DetailSettings = (typeof hiveDetailSettings)[keyof typeof hiveDetailSettings];

interface CellFrame {
  group: Three.Group;
  cell: AxialCell;
  cx: number;
  cy: number;
  suffix: string;
}

function addShellAndRim(
  context: BuildingContext, geometry: HiveGeometryLibrary, materials: HiveMaterials,
  parameters: HiveParameters, set: Map<string, AxialCell>, frame: CellFrame,
) {
  const { cell, cx, cy, suffix } = frame;
  const inradius = hiveInradius(parameters.cellRadius);
  const rimDepth = parameters.wallThickness * 1.5 + 0.1;
  for (let face = 0; face < 6; face++) {
    const neighbor = hiveNeighborInSet(set, cell, face);
    // Aresta compartilhada: só a célula de menor ordem axial é dona (evita peça duplicada).
    if (neighbor && compareAxial(cell, neighbor) > 0) continue;
    const normal = hiveFaceNormal(face);
    const rotationZ = hiveFaceAngle(face) + Math.PI / 2;
    const edgeX = cx + normal.x * inradius;
    const edgeY = cy + normal.y * inradius;
    context.addPart(frame.group, geometry.box(parameters.cellRadius, parameters.wallThickness, parameters.cellDepth), materials.wall,
      [edgeX, edgeY, parameters.cellDepth / 2], [0, 0, rotationZ], `HiveShell_${suffix}_F${face}`, false, null);
    const rimCenter = inradius - parameters.rimThickness / 2;
    context.addPart(frame.group, geometry.box(parameters.cellRadius + parameters.rimThickness, parameters.rimThickness, rimDepth), materials.rim,
      [cx + normal.x * rimCenter, cy + normal.y * rimCenter, parameters.cellDepth - rimDepth / 2], [0, 0, rotationZ], `HiveRim_${suffix}_F${face}`, false, null);
  }
  context.addPart(frame.group, geometry.hexPane(parameters.cellRadius, parameters.wallThickness), materials.wall,
    [cx, cy, parameters.wallThickness / 2], [0, 0, 0], `HiveBack_${suffix}`, false, null);
}

function addMullions(context: BuildingContext, geometry: HiveGeometryLibrary, materials: HiveMaterials, detail: DetailSettings, frame: CellFrame, glassRadius: number, frontZ: number) {
  const { cx, cy, suffix } = frame;
  const count = detail.mullionCount;
  for (let index = 0; index < count; index++) {
    const x = count === 1 ? 0 : (index / (count - 1) - 0.5) * glassRadius * 1.2;
    const height = 2 * hiveHalfHeightAt(glassRadius, x) * 0.98;
    if (height <= 0.05) continue;
    context.addPart(frame.group, geometry.box(0.06, height, 0.06), materials.mullion,
      [cx + x, cy, frontZ], [0, 0, 0], `HiveMullion_${suffix}_V${index}`, false, null);
  }
  const width = 2 * hiveHalfWidthAt(glassRadius, 0) * 0.98;
  context.addPart(frame.group, geometry.box(width, 0.06, 0.06), materials.mullion,
    [cx, cy, frontZ], [0, 0, 0], `HiveMullion_${suffix}_H`, false, null);
}

function addFacade(
  context: BuildingContext, geometry: HiveGeometryLibrary, materials: HiveMaterials,
  parameters: HiveParameters, detail: DetailSettings, frame: CellFrame, facade: HiveFacade, isEntry: boolean,
) {
  const { cx, cy, suffix } = frame;
  const glassRadius = parameters.cellRadius - parameters.rimThickness * 1.2;
  const inradiusGlass = hiveInradius(glassRadius);
  const frontZ = parameters.cellDepth - 0.06;
  if (facade === 'glass' || facade === 'garden') {
    context.addPart(frame.group, geometry.hexPane(glassRadius, 0.04), materials.glass,
      [cx, cy, frontZ], [0, 0, 0], `HiveGlass_${suffix}`, false, null);
    if (facade === 'glass' && parameters.hasMullions) addMullions(context, geometry, materials, detail, frame, glassRadius, frontZ);
  }
  if (facade === 'glass' && isEntry) {
    const doorWidth = Math.min(1.0, parameters.cellRadius * 0.5);
    const doorHeight = Math.min(2.0, inradiusGlass * 1.6);
    context.addPart(frame.group, geometry.box(doorWidth, doorHeight, 0.06), materials.door,
      [cx, cy - inradiusGlass + doorHeight / 2 + 0.05, frontZ - 0.04], [0, 0, 0], 'HiveDoor', false, null);
  }
  if (facade === 'slats') {
    const width = (2 * glassRadius) / detail.slatCount;
    for (let index = 0; index < detail.slatCount; index++) {
      const x = -glassRadius + width * (index + 0.5);
      const height = 2 * hiveHalfHeightAt(glassRadius, x) * 0.98;
      if (height <= 0.05) continue;
      context.addPart(frame.group, geometry.box(width * 0.5, height, 0.06), materials.slat,
        [cx + x, cy, frontZ], [0, 0, 0], `HiveSlat_${suffix}_${index}`, false, null);
    }
  }
  if (facade === 'louvers') {
    const height = (2 * inradiusGlass) / detail.louverCount;
    for (let index = 0; index < detail.louverCount; index++) {
      const y = -inradiusGlass + height * (index + 0.5);
      const width = 2 * hiveHalfWidthAt(glassRadius, y) * 0.98;
      if (width <= 0.05) continue;
      context.addPart(frame.group, geometry.box(width, height * 0.5, 0.06), materials.louver,
        [cx, cy + y, frontZ], [0, 0, 0], `HiveLouver_${suffix}_${index}`, false, null);
    }
  }
  if (facade === 'garden') {
    const planterY = cy - inradiusGlass * 0.55;
    const planterWidth = 2 * hiveHalfWidthAt(glassRadius, -inradiusGlass * 0.55) * 0.9;
    context.addPart(frame.group, geometry.box(planterWidth, 0.4, parameters.cellDepth * 0.4), materials.rim,
      [cx, planterY, parameters.cellDepth * 0.5], [0, 0, 0], `HivePlanter_${suffix}`, false, null);
    const random = createHiveRandom(parameters.seed + frame.cell.q * 31 + frame.cell.r * 17);
    for (let index = 0; index < detail.plantCount; index++) {
      const x = (random() - 0.5) * planterWidth * 0.8;
      const size = 0.25 + random() * 0.3;
      context.addPart(frame.group, geometry.plant(size), materials.plant,
        [cx + x, planterY + 0.2 + size, parameters.cellDepth * 0.5 + (random() - 0.5) * parameters.cellDepth * 0.2], [0, 0, 0], `HivePlant_${suffix}_${index}`, false, null);
    }
  }
  if (facade === 'solid') {
    context.addPart(frame.group, geometry.hexPane(glassRadius, parameters.wallThickness), materials.wall,
      [cx, cy, frontZ], [0, 0, 0], `HiveSolid_${suffix}`, false, null);
  }
}

function addFloor(context: BuildingContext, geometry: HiveGeometryLibrary, materials: HiveMaterials, parameters: HiveParameters, frame: CellFrame) {
  const y = -hiveInradius(parameters.cellRadius) * 0.4;
  const width = 2 * hiveHalfWidthAt(parameters.cellRadius, y) * 0.95;
  context.addPart(frame.group, geometry.box(width, 0.1, parameters.cellDepth * 0.9), materials.floor,
    [frame.cx, frame.cy + y, parameters.cellDepth / 2], [0, 0, 0], `HiveFloor_${frame.suffix}`, false, null);
}

export function buildHiveHouse(context: BuildingContext, input: HiveParameters, createMaterial: CreateMaterial) {
  const parameters = normalizeHive(input);
  const detail = hiveDetailSettings[parameters.detail ?? 'standard'];
  const materials = createHiveMaterials(context, createMaterial, parameters);
  const geometry = createHiveGeometryLibrary();
  const cells = planHiveCells(parameters.variant, parameters.cellCount, parameters.seed);
  const set = hiveCellSet(cells);
  const entry = selectHiveEntry(cells, parameters.cellRadius);
  const facades = selectHiveFacades(cells, entry, parameters.glassRatio, parameters.gardenRatio, parameters.seed);
  const offsetY = hiveGroundOffset(cells, parameters.cellRadius);

  const bounds = cells.reduce((acc, cell) => {
    const world = axialToWorld(cell, parameters.cellRadius);
    return { minX: Math.min(acc.minX, world.x), maxX: Math.max(acc.maxX, world.x) };
  }, { minX: Infinity, maxX: -Infinity });
  const foundationWidth = bounds.maxX - bounds.minX + parameters.cellRadius * 2;
  context.addPart(context.buildingGroup, geometry.box(foundationWidth, 0.2, parameters.cellDepth + 1), materials.foundation,
    [(bounds.minX + bounds.maxX) / 2, -0.1, parameters.cellDepth / 2], [0, 0, 0], 'HiveFoundation', false, null);

  for (const cell of cells) {
    const world = axialToWorld(cell, parameters.cellRadius);
    const suffix = `q${cell.q}_r${cell.r}`;
    const group = new Three.Group();
    group.name = `HiveCell_${suffix}`;
    context.buildingGroup.add(group);
    const frame: CellFrame = { group, cell, cx: world.x, cy: world.y + offsetY, suffix };
    addShellAndRim(context, geometry, materials, parameters, set, frame);
    addFacade(context, geometry, materials, parameters, detail, frame, facades.get(cellKey(cell)) ?? 'solid', cellKey(cell) === cellKey(entry));
    if (parameters.hasFloors) addFloor(context, geometry, materials, parameters, frame);
  }
}
