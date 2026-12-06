// Montagem da Casa-colmeia (ficha O06) pelas referências/pranchas 01, 04 e 06:
// cada célula é um prisma hexagonal DEITADO — face hexagonal para +Z (frente),
// profundidade ao longo de Z, favo no plano vertical XY com base no solo.
// A abertura frontal recebe vidro inteiro, porta de correr, ripado, brise,
// jardim ou sólido, por célula; o aro de madeira contorna a abertura. O vidro
// pode recuar (varanda frontal) e ganhar extensão de deck; a célula de entrada
// tem escada + mezanino; arestas compartilhadas ganham placa de junção e
// passagem de circulação. Faces coplanares são deslocadas para evitar flicker.
import * as Three from 'three';
import { createHiveRandom, hiveDetailSettings, normalizeHive } from '../model/hive';
import type { HiveFacade, HiveParameters, HiveRoom } from '../model/hive';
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

interface BuildKit {
  context: BuildingContext;
  geometry: HiveGeometryLibrary;
  materials: HiveMaterials;
  parameters: HiveParameters;
  detail: DetailSettings;
}

function addBox(kit: BuildKit, group: Three.Group, material: Three.Material, width: number, height: number, depth: number, position: [number, number, number], rotationZ: number, name: string) {
  kit.context.addPart(group, kit.geometry.box(width, height, depth), material, position, [0, 0, rotationZ], name, false, null);
}

// Casca lateral + aro + fundo. Arestas compartilhadas têm dono único; com
// ligações ativas a casca compartilhada ganha uma passagem (furo) e placa de
// junção. Deslocamentos de 0.02–0.03 m eliminam faces coplanares (flicker).
function addShellAndRim(kit: BuildKit, set: Map<string, AxialCell>, frame: CellFrame) {
  const { parameters, materials } = kit;
  const { cell, cx, cy, suffix } = frame;
  const inradius = hiveInradius(parameters.cellRadius);
  const rimDepth = parameters.wallThickness * 1.5 + 0.1;
  const doorHeight = 2.0;
  const doorDepth = 1.2;
  for (let face = 0; face < 6; face++) {
    const neighbor = hiveNeighborInSet(set, cell, face);
    const isShared = Boolean(neighbor);
    if (isShared && compareAxial(cell, neighbor!) > 0) continue;
    const normal = hiveFaceNormal(face);
    const tangent = { x: -Math.sin(hiveFaceAngle(face)), y: Math.cos(hiveFaceAngle(face)) };
    const rotationZ = hiveFaceAngle(face) + Math.PI / 2;
    const edgeX = cx + normal.x * inradius;
    const edgeY = cy + normal.y * inradius;
    const shellName = `HiveShell_${suffix}_F${face}`;
    const hasPassage = isShared && parameters.hasConnectors && parameters.cellRadius > doorHeight / 2 + 0.2;
    if (hasPassage) {
      const sideDepth = (parameters.cellDepth - doorDepth) / 2;
      const sideTangent = (parameters.cellRadius - doorHeight) / 2;
      for (const sign of [-1, 1]) {
        addBox(kit, frame.group, materials.wall, parameters.cellRadius, parameters.wallThickness, sideDepth,
          [edgeX, edgeY, parameters.cellDepth / 2 + sign * (doorDepth / 2 + sideDepth / 2)], rotationZ, shellName);
        addBox(kit, frame.group, materials.wall, sideTangent, parameters.wallThickness, doorDepth,
          [edgeX + tangent.x * sign * (doorHeight / 2 + sideTangent / 2), edgeY + tangent.y * sign * (doorHeight / 2 + sideTangent / 2), parameters.cellDepth / 2], rotationZ, shellName);
      }
      addBox(kit, frame.group, materials.rim, parameters.cellRadius * 0.6, 0.3, 0.34,
        [edgeX, edgeY, parameters.cellDepth / 2], rotationZ, `HiveJoint_${suffix}_F${face}`);
    } else if (parameters.sideStyle === 'ventilated') {
      // Ripado lateral real: ripas ao longo da profundidade, espaçadas na tangente,
      // sobre um painel interno recuado (não fica totalmente aberto).
      addBox(kit, frame.group, materials.wall, parameters.cellRadius, parameters.wallThickness * 0.5, parameters.cellDepth,
        [edgeX - normal.x * parameters.wallThickness, edgeY - normal.y * parameters.wallThickness, parameters.cellDepth / 2], rotationZ, `${shellName}_Inner`);
      const count = kit.detail.slatCount;
      const slot = parameters.cellRadius / count;
      for (let index = 0; index < count; index++) {
        const offset = -parameters.cellRadius / 2 + slot * (index + 0.5);
        addBox(kit, frame.group, materials.slat, slot * 0.55, parameters.wallThickness, parameters.cellDepth,
          [edgeX + tangent.x * offset, edgeY + tangent.y * offset, parameters.cellDepth / 2], rotationZ, `HiveSideSlat_${suffix}_F${face}_${index}`);
      }
    } else if (parameters.sideStyle === 'window') {
      addBox(kit, frame.group, materials.wall, parameters.cellRadius, parameters.wallThickness, parameters.cellDepth,
        [edgeX, edgeY, parameters.cellDepth / 2], rotationZ, shellName);
      addBox(kit, frame.group, materials.glass, parameters.cellRadius * 0.7, parameters.wallThickness + 0.04, parameters.cellDepth * 0.35,
        [edgeX + tangent.x * parameters.cellRadius * 0.18, edgeY + tangent.y * parameters.cellRadius * 0.18, parameters.cellDepth / 2], rotationZ, `HiveSideWindow_${suffix}_F${face}`);
    } else {
      addBox(kit, frame.group, materials.wall, parameters.cellRadius, parameters.wallThickness, parameters.cellDepth,
        [edgeX, edgeY, parameters.cellDepth / 2], rotationZ, shellName);
    }
    const rimCenter = inradius - parameters.rimThickness / 2;
    addBox(kit, frame.group, materials.rim, parameters.cellRadius + parameters.rimThickness, parameters.rimThickness, rimDepth,
      [cx + normal.x * rimCenter, cy + normal.y * rimCenter, parameters.cellDepth - rimDepth / 2 + 0.03], rotationZ, `HiveRim_${suffix}_F${face}`);
    // Terraço verde nas faces de topo sem vizinho acima (fotos com green roof).
    if (!isShared && parameters.hasGreenRoof && normal.y > 0.3) {
      const greenOffset = parameters.wallThickness / 2 + 0.08;
      addBox(kit, frame.group, materials.plant, parameters.cellRadius * 0.9, 0.12, parameters.cellDepth * 0.9,
        [edgeX + normal.x * greenOffset, edgeY + normal.y * greenOffset, parameters.cellDepth / 2], rotationZ, `HiveGreenRoof_${suffix}_F${face}`);
      const random = createHiveRandom(parameters.seed + cell.q * 13 + cell.r * 7 + face);
      for (let index = 0; index < kit.detail.plantCount; index++) {
        const along = (random() - 0.5) * parameters.cellRadius * 0.8;
        const size = 0.18 + random() * 0.22;
        kit.context.addPart(frame.group, kit.geometry.plant(size), materials.plant,
          [edgeX + normal.x * (greenOffset + 0.1) + tangent.x * along, edgeY + normal.y * (greenOffset + 0.1) + tangent.y * along, parameters.cellDepth * (0.2 + random() * 0.6)],
          [0, 0, 0], `HiveRoofPlant_${suffix}_F${face}_${index}`, false, null);
      }
    }
  }
  kit.context.addPart(frame.group, kit.geometry.hexPane(parameters.cellRadius, parameters.wallThickness), materials.wall,
    [cx, cy, parameters.wallThickness / 2 + 0.02], [0, 0, 0], `HiveBack_${suffix}`, false, null);
}

function addMullions(kit: BuildKit, frame: CellFrame, glassRadius: number, frontZ: number) {
  const { cx, cy, suffix } = frame;
  const count = kit.detail.mullionCount;
  for (let index = 0; index < count; index++) {
    const x = count === 1 ? 0 : (index / (count - 1) - 0.5) * glassRadius * 1.2;
    const height = 2 * hiveHalfHeightAt(glassRadius, x) * 0.98;
    if (height <= 0.05) continue;
    addBox(kit, frame.group, kit.materials.mullion, 0.06, height, 0.06, [cx + x, cy, frontZ], 0, `HiveMullion_${suffix}_V${index}`);
  }
  const width = 2 * hiveHalfWidthAt(glassRadius, 0) * 0.98;
  addBox(kit, frame.group, kit.materials.mullion, width, 0.06, 0.06, [cx, cy, frontZ], 0, `HiveMullion_${suffix}_H`);
}

// Porta principal de correr em vidro (prancha 04): duas folhas deslizantes sobre
// trilho inferior + superior, em vez de uma folha de madeira sólida.
function addSlidingDoor(kit: BuildKit, frame: CellFrame, inradiusGlass: number, frontZ: number, floorY: number) {
  const { cx, suffix } = frame;
  const doorWidth = Math.min(1.6, kit.parameters.cellRadius * 0.7);
  const doorHeight = Math.min(2.1, inradiusGlass * 1.7);
  const baseY = floorY + 0.08;
  addBox(kit, frame.group, kit.materials.mullion, doorWidth + 0.2, 0.08, 0.14, [cx, floorY + 0.04, frontZ], 0, 'HiveDoorTrack');
  addBox(kit, frame.group, kit.materials.mullion, doorWidth + 0.2, 0.08, 0.14, [cx, baseY + doorHeight + 0.04, frontZ], 0, `HiveDoorTrackTop_${suffix}`);
  addBox(kit, frame.group, kit.materials.glass, doorWidth / 2, doorHeight, 0.05, [cx - doorWidth / 4, baseY + doorHeight / 2, frontZ - 0.02], 0, 'HiveDoor');
  addBox(kit, frame.group, kit.materials.glass, doorWidth / 2, doorHeight, 0.05, [cx + doorWidth / 4, baseY + doorHeight / 2, frontZ - 0.07], 0, `HiveDoor_LeafR_${suffix}`);
  for (const sign of [-1, 1]) {
    addBox(kit, frame.group, kit.materials.mullion, 0.08, doorHeight, 0.1, [cx + sign * doorWidth / 2, baseY + doorHeight / 2, frontZ], 0, `HiveDoorFrame_Post${sign}_${suffix}`);
  }
}

function addFacade(kit: BuildKit, frame: CellFrame, facade: HiveFacade, isEntry: boolean, floorY: number) {
  const { parameters, materials, geometry, context } = kit;
  const { cx, cy, suffix } = frame;
  const glassRadius = parameters.cellRadius - parameters.rimThickness * 1.2;
  const inradiusGlass = hiveInradius(glassRadius);
  const frontZ = parameters.cellDepth - parameters.glassRecess - 0.06;
  const isOpen = facade === 'glass' || facade === 'garden' || isEntry;
  if (facade === 'glass' || facade === 'garden') {
    context.addPart(frame.group, geometry.hexPane(glassRadius, 0.04), materials.glass, [cx, cy, frontZ], [0, 0, 0], `HiveGlass_${suffix}`, false, null);
    if (facade === 'glass' && parameters.hasMullions && !isEntry) addMullions(kit, frame, glassRadius, frontZ);
  }
  if (isEntry) addSlidingDoor(kit, frame, inradiusGlass, frontZ, floorY);
  if (facade === 'slats') {
    const width = (2 * glassRadius) / kit.detail.slatCount;
    for (let index = 0; index < kit.detail.slatCount; index++) {
      const x = -glassRadius + width * (index + 0.5);
      const height = 2 * hiveHalfHeightAt(glassRadius, x) * 0.98;
      if (height <= 0.05) continue;
      addBox(kit, frame.group, materials.slat, width * 0.5, height, 0.06, [cx + x, cy, frontZ], 0, `HiveSlat_${suffix}_${index}`);
    }
  }
  if (facade === 'louvers') {
    const height = (2 * inradiusGlass) / kit.detail.louverCount;
    for (let index = 0; index < kit.detail.louverCount; index++) {
      const y = -inradiusGlass + height * (index + 0.5);
      const width = 2 * hiveHalfWidthAt(glassRadius, y) * 0.98;
      if (width <= 0.05) continue;
      addBox(kit, frame.group, materials.louver, width, height * 0.5, 0.06, [cx, cy + y, frontZ], 0, `HiveLouver_${suffix}_${index}`);
    }
  }
  if (facade === 'garden') {
    const planterY = cy - inradiusGlass * 0.55;
    const planterWidth = 2 * hiveHalfWidthAt(glassRadius, -inradiusGlass * 0.55) * 0.9;
    addBox(kit, frame.group, materials.rim, planterWidth, 0.4, parameters.cellDepth * 0.4, [cx, planterY, parameters.cellDepth * 0.5], 0, `HivePlanter_${suffix}`);
    const random = createHiveRandom(parameters.seed + frame.cell.q * 31 + frame.cell.r * 17);
    for (let index = 0; index < kit.detail.plantCount; index++) {
      const x = (random() - 0.5) * planterWidth * 0.8;
      const size = 0.25 + random() * 0.3;
      context.addPart(frame.group, geometry.plant(size), materials.plant,
        [cx + x, planterY + 0.2 + size, parameters.cellDepth * 0.5 + (random() - 0.5) * parameters.cellDepth * 0.2], [0, 0, 0], `HivePlant_${suffix}_${index}`, false, null);
    }
  }
  if (facade === 'solid') {
    context.addPart(frame.group, geometry.hexPane(glassRadius, parameters.wallThickness), materials.wall, [cx, cy, frontZ], [0, 0, 0], `HiveSolid_${suffix}`, false, null);
  }
  // Recuo do vidro forma uma varanda frontal: deck lip entre o vidro e o aro.
  if (isOpen && parameters.glassRecess > 0.05) {
    const width = 2 * hiveHalfWidthAt(parameters.cellRadius, -hiveInradius(parameters.cellRadius) * 0.4) * 0.95;
    addBox(kit, frame.group, materials.floor, width, 0.1, parameters.glassRecess + 0.12,
      [cx, floorY, parameters.cellDepth - parameters.glassRecess / 2], 0, `HivePorch_${suffix}`);
  }
}

function addFloor(kit: BuildKit, frame: CellFrame, floorY: number) {
  const width = 2 * hiveHalfWidthAt(kit.parameters.cellRadius, -hiveInradius(kit.parameters.cellRadius) * 0.4) * 0.95;
  addBox(kit, frame.group, kit.materials.floor, width, 0.1, kit.parameters.cellDepth * 0.9, [frame.cx, floorY, kit.parameters.cellDepth / 2], 0, `HiveFloor_${frame.suffix}`);
}

// Varanda frontal em dois níveis (térreo ou mezanino) e quatro estilos
// (deck, sacada com gradil, terraço verde, pergolado), com vegetação opcional
// (rameiras pendentes, flores, vasos) e escada externa de acesso.
function addVaranda(kit: BuildKit, frame: CellFrame, floorY: number, mezY: number) {
  const { parameters, materials, geometry, context } = kit;
  const depth = parameters.varandaDepth;
  if (depth <= 0.05) return;
  const levelY = parameters.varandaLevel === 'upper' ? mezY : floorY;
  const style = parameters.varandaStyle;
  const width = 2 * hiveHalfWidthAt(parameters.cellRadius, -hiveInradius(parameters.cellRadius) * 0.4) * 0.95;
  const frontZ = parameters.cellDepth + depth;
  const railMat = style === 'balcony' ? materials.mullion : materials.rim;
  const railH = style === 'balcony' ? 1.0 : 0.9;
  addBox(kit, frame.group, materials.floor, width, 0.12, depth, [frame.cx, levelY - 0.02, parameters.cellDepth + depth / 2], 0, `HiveVaranda_${frame.suffix}`);
  if (style === 'terrace') {
    addBox(kit, frame.group, materials.plant, width * 0.9, 0.1, depth * 0.9, [frame.cx, levelY + 0.06, parameters.cellDepth + depth / 2], 0, `HiveVarandaGreen_${frame.suffix}`);
  }
  addBox(kit, frame.group, railMat, width, 0.06, 0.06, [frame.cx, levelY + railH, frontZ], 0, `HiveVarandaRailFront_${frame.suffix}`);
  for (const sign of [-1, 1]) {
    addBox(kit, frame.group, railMat, 0.06, 0.06, depth, [frame.cx + sign * width / 2, levelY + railH, parameters.cellDepth + depth / 2], 0, `HiveVarandaRailSide_${frame.suffix}_${sign}`);
    for (const fraction of [0, 0.5, 1]) {
      addBox(kit, frame.group, railMat, 0.06, railH, 0.06, [frame.cx + sign * width / 2, levelY + railH / 2, parameters.cellDepth + depth * fraction], 0, `HiveVarandaPost_${frame.suffix}_${sign}_${fraction}`);
    }
  }
  for (const fraction of [0, 0.5, 1]) {
    addBox(kit, frame.group, railMat, 0.06, railH, 0.06, [frame.cx + (fraction - 0.5) * width, levelY + railH / 2, frontZ], 0, `HiveVarandaPostF_${frame.suffix}_${fraction}`);
  }
  if (style === 'balcony') {
    for (let index = 0; index < 7; index++) {
      addBox(kit, frame.group, materials.mullion, 0.04, railH, 0.04, [frame.cx + (index / 6 - 0.5) * width * 0.9, levelY + railH / 2, frontZ], 0, `HiveVarandaBaluster_${frame.suffix}_${index}`);
    }
  }
  if (style === 'pergola') {
    const postH = 2.2;
    for (const sign of [-1, 1]) {
      addBox(kit, frame.group, materials.rim, 0.08, postH, 0.08, [frame.cx + sign * width / 2, levelY + postH / 2, frontZ], 0, `HivePergolaPost_${frame.suffix}_${sign}`);
    }
    addBox(kit, frame.group, materials.rim, width, 0.08, 0.08, [frame.cx, levelY + postH, frontZ], 0, `HivePergolaBeamF_${frame.suffix}`);
    addBox(kit, frame.group, materials.rim, width, 0.08, 0.08, [frame.cx, levelY + postH, parameters.cellDepth], 0, `HivePergolaBeamB_${frame.suffix}`);
    for (let index = 0; index < 5; index++) {
      addBox(kit, frame.group, materials.rim, 0.06, 0.06, depth, [frame.cx + (index / 4 - 0.5) * width * 0.9, levelY + postH + 0.06, parameters.cellDepth + depth / 2], 0, `HivePergolaSlat_${frame.suffix}_${index}`);
    }
  }
  if (parameters.hasVarandaPlants) {
    const random = createHiveRandom(parameters.seed + frame.cell.q * 11 + frame.cell.r * 5);
    for (let index = 0; index < 4; index++) {
      const x = frame.cx + (random() - 0.5) * width * 0.85;
      addBox(kit, frame.group, materials.plant, 0.08, 0.5 + random() * 0.4, 0.05, [x, levelY + railH - 0.3, frontZ + 0.04], 0, `HiveVine_${frame.suffix}_${index}`);
      context.addPart(frame.group, geometry.plant(0.14 + random() * 0.1), materials.flower, [x, levelY + railH - 0.55, frontZ + 0.06], [0, 0, 0], `HiveVineFlower_${frame.suffix}_${index}`, false, null);
    }
    for (let index = 0; index < 3; index++) {
      const x = frame.cx + (index / 2 - 0.5) * width * 0.7;
      addBox(kit, frame.group, materials.rim, 0.3, 0.3, 0.3, [x, levelY + 0.15, parameters.cellDepth + depth * 0.5], 0, `HiveVarandaPot_${frame.suffix}_${index}`);
      context.addPart(frame.group, geometry.plant(0.24), materials.plant, [x, levelY + 0.45, parameters.cellDepth + depth * 0.5], [0, 0, 0], `HiveVarandaPlant_${frame.suffix}_${index}`, false, null);
    }
  }
  if (parameters.hasExternalStair) {
    const steps = Math.max(3, Math.ceil(levelY / 0.18));
    const rise = levelY / steps;
    for (let index = 0; index < steps; index++) {
      addBox(kit, frame.group, materials.floor, width * 0.5, 0.08, 0.3,
        [frame.cx, (index + 1) * rise, frontZ + (steps - index) * 0.3], 0, `HiveExternalStair_${frame.suffix}_${index}`);
    }
  }
}

// Escada interna + mezanino na célula de entrada (prancha 06).
function addStairAndMezanino(kit: BuildKit, frame: CellFrame, floorY: number, mezY: number) {
  const { parameters, materials } = kit;
  // Hexágono de 1 andar: sem a tábua divisória (mezanino) nem escada interna.
  if (!parameters.hasMezanino || parameters.stairType === 'none') return;
  const inradius = hiveInradius(parameters.cellRadius);
  const width = 2 * hiveHalfWidthAt(parameters.cellRadius, -inradius * 0.4) * 0.95;
  addBox(kit, frame.group, materials.floor, width * 0.5, 0.1, parameters.cellDepth * 0.45,
    [frame.cx - width * 0.22, mezY, parameters.cellDepth * 0.3], 0, `HiveMezanino_${frame.suffix}`);
  addBox(kit, frame.group, materials.rim, width * 0.5, 0.06, 0.06,
    [frame.cx - width * 0.22, mezY + 0.9, parameters.cellDepth * 0.52], 0, `HiveMezaninoRail_${frame.suffix}`);
  const steps = 6;
  const rise = (mezY - floorY) / steps;
  for (let index = 0; index < steps; index++) {
    const y = floorY + (index + 1) * rise;
    if (parameters.stairType === 'spiral') {
      const angle = index * 0.7;
      addBox(kit, frame.group, materials.floor, 0.55, 0.06, 0.26,
        [frame.cx + width * 0.2 + Math.cos(angle) * 0.45, y, parameters.cellDepth * 0.5 + Math.sin(angle) * 0.45], angle, `HiveStair_${frame.suffix}_${index}`);
    } else {
      addBox(kit, frame.group, materials.floor, 0.3, 0.06, parameters.cellDepth * 0.4,
        [frame.cx + width * 0.1 + index * 0.28, y, parameters.cellDepth * 0.5], 0, `HiveStair_${frame.suffix}_${index}`);
    }
  }
  if (parameters.stairType === 'spiral') {
    addBox(kit, frame.group, materials.rim, 0.1, mezY - floorY, 0.1, [frame.cx + width * 0.2, (mezY + floorY) / 2, parameters.cellDepth * 0.5], 0, `HiveStairPole_${frame.suffix}`);
  }
}

// Interiores mobiliados low-poly por célula, apoiados no piso e recortados
// dentro do hexágono. O papel do cômodo deriva da posição/seed (estar na
// entrada, quartos acima, jantar/escritório nos demais).
function addFurniture(kit: BuildKit, frame: CellFrame, floorY: number, room: HiveRoom) {
  const { materials, geometry, context } = kit;
  const { cx, suffix } = frame;
  const dz = kit.parameters.cellDepth;
  const baseY = floorY + 0.05;
  const name = (item: string) => `HiveFurniture_${suffix}_${item}`;
  if (room === 'living') {
    addBox(kit, frame.group, materials.louver, 1.5, 0.4, 0.7, [cx - 0.3, baseY + 0.2, dz * 0.35], 0, name('Sofa'));
    addBox(kit, frame.group, materials.louver, 1.5, 0.45, 0.15, [cx - 0.3, baseY + 0.55, dz * 0.35 - 0.32], 0, name('SofaBack'));
    addBox(kit, frame.group, materials.floor, 0.8, 0.32, 0.5, [cx + 0.6, baseY + 0.16, dz * 0.6], 0, name('CoffeeTable'));
    context.addPart(frame.group, geometry.plant(0.3), materials.plant, [cx + 0.9, baseY + 0.3, dz * 0.3], [0, 0, 0], name('Plant'), false, null);
  } else if (room === 'bedroom') {
    addBox(kit, frame.group, materials.floor, 1.3, 0.3, 1.8, [cx, baseY + 0.15, dz * 0.45], 0, name('Bed'));
    addBox(kit, frame.group, materials.louver, 1.2, 0.14, 1.7, [cx, baseY + 0.37, dz * 0.45], 0, name('Mattress'));
    addBox(kit, frame.group, materials.wall, 0.5, 0.12, 0.35, [cx, baseY + 0.5, dz * 0.45 - 0.65], 0, name('Pillow'));
    addBox(kit, frame.group, materials.floor, 1.3, 0.5, 0.1, [cx, baseY + 0.4, dz * 0.45 - 0.9], 0, name('Headboard'));
  } else if (room === 'dining') {
    addBox(kit, frame.group, materials.floor, 1.1, 0.07, 0.75, [cx, baseY + 0.72, dz * 0.5], 0, name('Table'));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      addBox(kit, frame.group, materials.floor, 0.07, 0.7, 0.07, [cx + sx * 0.48, baseY + 0.35, dz * 0.5 + sz * 0.3], 0, name(`TableLeg${sx}${sz}`));
    }
    for (const sx of [-1, 1]) addBox(kit, frame.group, materials.louver, 0.35, 0.45, 0.35, [cx + sx * 0.85, baseY + 0.22, dz * 0.5], 0, name(`Stool${sx}`));
  } else {
    addBox(kit, frame.group, materials.floor, 1.2, 0.06, 0.6, [cx, baseY + 0.72, dz * 0.4], 0, name('Desk'));
    for (const sx of [-1, 1]) addBox(kit, frame.group, materials.floor, 0.06, 0.7, 0.5, [cx + sx * 0.55, baseY + 0.35, dz * 0.4], 0, name(`DeskLeg${sx}`));
    addBox(kit, frame.group, materials.louver, 0.45, 0.45, 0.45, [cx, baseY + 0.22, dz * 0.65], 0, name('Chair'));
    addBox(kit, frame.group, materials.louver, 0.45, 0.5, 0.08, [cx, baseY + 0.6, dz * 0.65 + 0.2], 0, name('ChairBack'));
  }
}

export function buildHiveHouse(context: BuildingContext, input: HiveParameters, createMaterial: CreateMaterial) {
  const parameters = normalizeHive(input);
  const detail = hiveDetailSettings[parameters.detail ?? 'standard'];
  const materials = createHiveMaterials(context, createMaterial, parameters);
  const geometry = createHiveGeometryLibrary();
  const kit: BuildKit = { context, geometry, materials, parameters, detail };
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
  // Topo da fundação em +0.02 m embute a base da célula (evita face coplanar y=0).
  context.addPart(context.buildingGroup, geometry.box(foundationWidth, 0.2, parameters.cellDepth + 1), materials.foundation,
    [(bounds.minX + bounds.maxX) / 2, -0.08, parameters.cellDepth / 2], [0, 0, 0], 'HiveFoundation', false, null);

  for (const cell of cells) {
    const world = axialToWorld(cell, parameters.cellRadius);
    const suffix = `q${cell.q}_r${cell.r}`;
    const group = new Three.Group();
    group.name = `HiveCell_${suffix}`;
    context.buildingGroup.add(group);
    const frame: CellFrame = { group, cell, cx: world.x, cy: world.y + offsetY, suffix };
    const floorY = frame.cy - hiveInradius(parameters.cellRadius) * 0.4;
    const key = cellKey(cell);
    const isEntry = key === cellKey(entry);
    const cellOverride = parameters.cellOverrides?.[key];
    const effectiveFacade = cellOverride?.facade ?? facades.get(key) ?? 'solid';
    addShellAndRim(kit, set, frame);
    addFacade(kit, frame, effectiveFacade, isEntry, floorY);
    if (parameters.hasFloors) addFloor(kit, frame, floorY);
    if (parameters.hasFurniture) {
      const rooms: readonly HiveRoom[] = ['bedroom', 'dining', 'office'];
      const defaultRoom: HiveRoom = isEntry ? 'living' : rooms[Math.abs(cell.q * 3 + cell.r * 5) % 3]!;
      const room: HiveRoom = cellOverride?.room ?? defaultRoom;
      addFurniture(kit, frame, floorY, room);
    }
    if (isEntry) {
      const mezY = floorY + hiveInradius(parameters.cellRadius) * 0.9;
      addVaranda(kit, frame, floorY, mezY);
      addStairAndMezanino(kit, frame, floorY, mezY);
    }
  }
  // Achatar (vertical) e alongar (horizontal) o hexágono sem quebrar o favo:
  // escala não-uniforme do grupo inteiro mantém o encaixe entre células.
  context.buildingGroup.scale.set(parameters.hexStretch, parameters.hexSquash, 1);
}
