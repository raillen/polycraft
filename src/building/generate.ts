import * as Three from 'three';
import { registerAssetFamily, resolveAssetFamily } from '../core/asset-family';
import type { FamilyContext } from '../core/asset-family';
import { cantileverDepths, getArchitectureOptions } from '../model/architecture';
import type { ArchitectureOptions } from '../model/architecture';
import { hasGroundBalcony } from '../model/balcony-sides';
import { buildFloorEnvelope } from './advanced-openings';
import { createPlacedGroup, placeBox } from './architectural-parts';
import { buildAnnex } from './annex';
import type { BuildingDiagnostics, FloorDiagnostics } from './diagnostics';
import { buildExternalStair, buildPergola, buildPorch } from './exterior-structures';
import { getBalconyWallReservations, getFloorOpenings } from './wall-layout';
import type { BayWindowAdjustment, FacadeAdjustment } from './wall-layout';
import type { BuildingParameters } from '../model/parameters';
import { buildBalcony, buildGroundDeck, buildPenthouseRailing } from './balconies';
import { buildDoor } from './doors';
import { needsClearEntrance, planEntranceMotion } from './entrance-layout';
import { planGarageMotion } from './garage-motion';
import type { GarageMotion } from './garage-motion';
import { buildDownspouts, buildFacadeLouvers, getLouverAdjustment, getLouverSpan, resolveFacadeLouvers } from './facade';
import { reserveAnnexFacade } from './facade-clearances';
import { createPerimeterSlab, getRoomFootprint } from './floor-surfaces';
import { createBeveledBox } from './geometry';
import { createBuildingMaterials } from './materials';
import type { CreateMaterial } from './materials';
import { createPartWriter, isAssetMesh } from './parts';
import type { BuildingContext, FloorPlacement, SmokePuff } from './parts';
import { balconyRailingInset, balconyWalkingHeight, getAnnexDimensions, getBalconyPlan, getBalconyWings, getDoorCenterX, getDownspoutAnchor, getEntranceReservation,
  getGroundDeckWidth, penthouseDeckThickness } from './placement';
import { buildRoof } from './roof';
import { planExternalStair } from './stair-layout';
import type { StairPlan } from './stair-layout';
import { buildTerrain } from './terrain';
import { buildChaletVerandaPosts } from './veranda-posts';
import { buildFloorWindows } from './windows';
import { buildMushroomHouse } from './mushroom-house';
import { planFloorWindows } from './window-layout';
import { buildFacadeSign, planFacadeSign } from './signs';

export interface GeneratedBuilding {
  buildingGroup: Three.Group;
  smokeGroup: Three.Group;
  smokePuffs: SmokePuff[];
  facadeAdjustments: BayWindowAdjustment[];
  diagnostics: BuildingDiagnostics;
}

// Famílias de arquétipo. O núcleo (contexto, materiais, export, validação) é
// compartilhado; cada família decide como compor os componentes.
registerAssetFamily({
  id: 'mushroomHouse',
  name: 'Casa-cogumelo',
  matches: parameters => Boolean(parameters.mushroom),
  assemble: context => {
    const mushroom = context.parameters.mushroom;
    if (!mushroom) throw new Error('Família orgânica sem parâmetros.');
    buildMushroomHouse(context, mushroom, context.createMaterial, context.isNight);
    return {
      facadeAdjustments: [],
      diagnostics: { floors: [], roof: { footprints: [], adjustments: [], sample: () => undefined, baseY: 0, offsetZ: 0 } },
    };
  },
});
registerAssetFamily({
  id: 'chalet',
  name: 'Chalé de montanha',
  matches: parameters => Boolean(parameters.chalet),
  assemble: assembleBuilding,
});
registerAssetFamily({
  id: 'rectangularBuilding',
  name: 'Edifício retangular',
  matches: () => true,
  assemble: assembleBuilding,
});

export function generateBuilding(
  parameters: BuildingParameters,
  isNight: boolean,
  createMaterial: CreateMaterial,
  outlineMaterial: Three.ShaderMaterial | null = null,
): GeneratedBuilding {
  const buildingGroup = new Three.Group();
  const smokeGroup = new Three.Group();
  const smokePuffs: SmokePuff[] = [];
  buildingGroup.name = 'PolyCraft_Asset';

  const materials = createBuildingMaterials(parameters, isNight, createMaterial);
  const context: FamilyContext = {
    parameters, materials, buildingGroup, smokeGroup, smokePuffs,
    addPart: createPartWriter(outlineMaterial), createMaterial, isNight,
  };
  try {
    const family = resolveAssetFamily(parameters);
    const { facadeAdjustments, diagnostics } = family.assemble(context);
    return { buildingGroup, smokeGroup, smokePuffs, facadeAdjustments, diagnostics };
  } catch (error) {
    disposeBuildingGeometry(buildingGroup, smokeGroup);
    throw error;
  }
}

function assembleBuilding(context: BuildingContext) {
  const { parameters } = context;
  const architecture = getArchitectureOptions(parameters.architecture);
  const { width, doorWidth, doorPosition, floorHeight } = parameters;
  const doorCenterX = getDoorCenterX(width, doorWidth, doorPosition);

  const floors = Array.from({ length: parameters.floors }, (_, index) => getFloorPlacement(parameters, index, architecture));
  const stair = planExternalStair(parameters, floors, architecture, doorCenterX);
  if (parameters.showBase) buildTerrain(context, architecture, stair?.plan);
  buildFoundation(context, architecture);
  const topFloor = floors.at(-1) ?? getFloorPlacement(parameters, 0, architecture);
  const facadeAdjustments: BayWindowAdjustment[] = [];
  const floorDiagnostics: FloorDiagnostics[] = [];
  for (const [index, floor] of floors.entries()) {
    const { bayWindowAdjustment, diagnostics } = buildFloor(context, floor, doorCenterX, architecture, floors[index + 1],
      index === 1 ? stair?.plan : undefined);
    if (bayWindowAdjustment) facadeAdjustments.push(bayWindowAdjustment);
    floorDiagnostics.push(diagnostics);
  }
  const topY = topFloor.baseY + (parameters.floors > 0 ? floorHeight : 0);
  const roofWall = context.materials.getFloorWall(topFloor.index);
  const roofContext = placeRoofContext({ ...context, materials: { ...context.materials, wall: roofWall } }, topFloor.offsetZ);
  const roof = buildRoof(roofContext, topFloor.width, topFloor.depth, topY, architecture);
  if (parameters.hasArchitecturalDetails) buildDownspouts(context, topFloor, architecture);
  const garage = planGarageMotion(parameters, architecture, doorCenterX, stair?.plan);
  buildExteriorOptions(context, architecture, doorCenterX, stair?.plan, garage);
  buildChaletVerandaPosts(context, floors);
  const diagnostics: BuildingDiagnostics = { floors: floorDiagnostics, stair, garage, roof: { ...roof, offsetZ: topFloor.offsetZ } };
  return { facadeAdjustments, diagnostics };
}

function getFloorPlacement(parameters: BuildingParameters, index: number, architecture: ArchitectureOptions): FloorPlacement {
  const isSetback = parameters.topSetback && parameters.floors > 1 && index === parameters.floors - 1;
  const baseDepth = isSetback ? parameters.depth * 0.78 : parameters.depth;
  const projection = index === 1 ? cantileverDepths[architecture.cantilever] : 0;
  const extension = projection > 0 ? projection + (parameters.depth - baseDepth) / 2 : 0;
  return {
    index,
    width: isSetback ? parameters.width * 0.78 : parameters.width,
    depth: baseDepth + extension,
    baseY: parameters.foundationHeight + index * parameters.floorHeight,
    isSetback,
    offsetZ: extension / 2,
  };
}

function placeRoofContext(context: BuildingContext, offsetZ: number) {
  if (!offsetZ) return context;
  const roof = createPlacedGroup(context, [0, 0, offsetZ]);
  const smokeGroup = new Three.Group();
  smokeGroup.position.z = offsetZ;
  context.smokeGroup.add(smokeGroup);
  return { ...roof, smokeGroup };
}

function buildExteriorOptions(context: BuildingContext, architecture: ArchitectureOptions, doorCenterX: number, stair?: StairPlan, garage?: GarageMotion) {
  const { parameters } = context;
  if (architecture.annexSide !== 'none') {
    buildAnnex(context, architecture, garage?.angle);
    if (architecture.pergola === 'terrace' && architecture.hasAnnexTerrace) {
      const annex = getAnnexDimensions(parameters, architecture);
      const terrace = createPlacedGroup(context, [annex.centerX, annex.height + 0.04, annex.frontZ - annex.depth / 2]);
      buildPergola(terrace, annex.width * 0.74, Math.min(2.45, annex.depth * 0.71));
    }
  }
  if (architecture.hasPorch) buildPorch(context, architecture.hasCommercialGroundFloor, doorCenterX);
  if (stair) buildExternalStair(context, stair);
  if (architecture.pergola === 'yard') {
    const yard = createPlacedGroup(context, [0, 0, -parameters.depth / 2 - 1.66]);
    buildPergola(yard, Math.min(3.35, parameters.width * 0.7), 2.28);
  }
}

function buildFoundation(context: BuildingContext, architecture: ArchitectureOptions) {
  const { addPart, buildingGroup, materials, parameters: { width, depth, foundationHeight } } = context;
  const foundation = createBeveledBox(width + 0.28, foundationHeight, depth + 0.28, 0.03);
  addPart(buildingGroup, foundation, materials.foundation, [0, foundationHeight / 2, 0], [0, 0, 0], 'Foundation', true, 0.65);
  const hasInterior = architecture.hasDetailedFacade || architecture.hasCommercialGroundFloor || needsClearEntrance(context.parameters, architecture)
    || architecture.hasBayWindows || architecture.hasCornerWindows;
  const ledge = { width: width + 0.34, depth: depth + 0.34 };
  const geometry = hasInterior ? createPerimeterSlab(ledge, getRoomFootprint({ width, depth }), 0.07, 0.02)
    : createBeveledBox(ledge.width, 0.07, ledge.depth, 0.02);
  addPart(buildingGroup, geometry, materials.accent, [0, foundationHeight + 0.02, 0], undefined, 'FoundationLedge', false);
}

function buildFloor(
  root: BuildingContext, floor: FloorPlacement, doorCenterX: number, architecture: ArchitectureOptions,
  floorAbove: FloorPlacement | undefined, stair?: StairPlan,
) {
  const { parameters } = root;
  const { index, depth, baseY, isSetback, offsetZ } = floor;
  const context = offsetZ ? createPlacedGroup(root, [0, 0, offsetZ]) : root;
  const wallMaterial = context.materials.getFloorWall(index);
  const { wings: balconyWings, adjustments: balconyAdjustments } = getBalconyPlan(floor, parameters);
  const reservations = getBalconyWallReservations(balconyWings, parameters.balconyDepth);
  reserveAnnexFacade(reservations, parameters, floor, architecture);
  const hasEntrance = index === 0 && !architecture.hasCommercialGroundFloor;
  if (hasEntrance) reservations.front.push({ ...getEntranceReservation(parameters, doorCenterX), source: 'entry-clearance',
    vertical: { minimum: 0, maximum: Math.min(floorHeightForEntry(parameters), parameters.floorHeight) },
    depth: { minimum: -0.18, maximum: architecture.entranceSwing === 'outward' ? parameters.doorWidth + 0.18 : 1 } });
  if (parameters.hasArchitecturalDetails) {
    const pipe = getDownspoutAnchor(parameters, floor, architecture);
    reservations[pipe.side].push({ left: pipe.wallCenter - 0.12, right: pipe.wallCenter + 0.12, source: 'downspout' });
  }
  const hasGroundDeck = parameters.floors === 1 && index === 0 && hasGroundBalcony(parameters)
    && !architecture.hasPorch && !architecture.hasCommercialGroundFloor;
  if (hasGroundDeck) {
    const returnCenter = getGroundDeckWidth(parameters, doorCenterX) / 2 - balconyRailingInset;
    for (const center of [-returnCenter, returnCenter]) {
      reservations.front.push({ left: center - 0.11, right: center + 0.11, source: 'ground-railing',
        vertical: { minimum: 0, maximum: 0.86 }, depth: { minimum: 0, maximum: parameters.balconyDepth } });
    }
  }
  const { openings, bayCirculation, rejectedBayWindow, cornerAdjustments } =
    getFloorOpenings(parameters, floor, architecture, doorCenterX, reservations, balconyWings, stair);
  const isCommercial = openings.front.some(opening => opening.kind === 'shop');
  const hasCornerGlazing = openings.front.some(opening => opening.kind === 'corner');

  const hasLouver = parameters.hasLouvers && !isSetback && !isCommercial;
  const louverObstacles = [...openings.front, ...reservations.front];
  const louver = hasLouver ? resolveFacadeLouvers(floor, doorCenterX, louverObstacles) : undefined;
  const louverAdjustments = hasLouver ? getLouverAdjustment(floor, parameters.floorHeight, doorCenterX, louverObstacles, louver) : [];
  if (louver) reservations.front.push({ ...getLouverSpan(louver), source: 'louvers' });
  const { plan: windows, adjustments: windowAdjustments, shutterAdjustments } = planFloorWindows(
    parameters, floor, openings, reservations, architecture, balconyWings, stair);
  const windowObstacles = windows.front.map(window => ({
    left: window.centerX - window.width / 2,
    right: window.centerX + window.width / 2,
    source: 'ordinary-window' as const,
    vertical: { minimum: window.centerY - window.height / 2, maximum: window.centerY + window.height / 2 },
  }));
  const signPlan = architecture.hasNeonSign && architecture.signPlacement !== 'roof' && !floorAbove
    ? planFacadeSign(floor, parameters, architecture, [...openings.front, ...reservations.front, ...windowObstacles])
    : undefined;
  if (signPlan && signPlan.adjustment?.change !== 'omitted') reservations.front.push(signPlan.reservation);

  const hasInterior = buildFloorEnvelope(context, floor, wallMaterial, openings, architecture, windows);
  if (offsetZ) buildCantileverSoffit(context, floor, cantileverDepths[architecture.cantilever]);
  if (parameters.hasFloorTrim) buildFloorTrim(context, floor, hasInterior);
  if (signPlan) buildFacadeSign(context, signPlan);
  if (parameters.hasCornerPillars) buildCornerPillars(context, floor, isCommercial, hasCornerGlazing);
  if (louver) buildFacadeLouvers(context, floor, louver);
  if (isSetback) buildPenthouseDeck(root, floor, hasInterior, stair);
  const entrance = hasEntrance ? planEntranceMotion(parameters, architecture, doorCenterX, openings, reservations) : undefined;
  if (hasEntrance) {
    const awningCeiling = getEntranceAwningCeiling(parameters, floorAbove, doorCenterX);
    buildDoor(context, doorCenterX, baseY, depth / 2, { awningCeiling, hasPorch: architecture.hasPorch, hasGroundDeck, angles: entrance?.angles });
  }
  if (balconyWings.length) buildBalcony(context, floor, balconyWings, openings, stair);
  else if (hasGroundDeck) buildGroundDeck(context, getGroundDeckWidth(parameters, doorCenterX));
  buildFloorWindows(context, floor, windows, architecture);
  const deckAdjustments = balconyAdjustments.map(({ side, width, change }): FacadeAdjustment => ({
    source: 'balcony-platform', side, change, blockers: ['annex'],
    preferred: { left: -width / 2, right: width / 2, bottom: 0, top: balconyWalkingHeight },
  }));
  const facadePlacementAdjustments = [...deckAdjustments, ...(cornerAdjustments ?? []), ...louverAdjustments, ...windowAdjustments,
    ...(signPlan?.adjustment ? [signPlan.adjustment] : [])];
  const diagnostics: FloorDiagnostics = {
    floor, openings, reservations, windows, facadePlacementAdjustments, shutterAdjustments, bayCirculation, rejectedBayWindow,
    entranceAdjustments: entrance?.adjustments ?? [],
  };
  return { bayWindowAdjustment: rejectedBayWindow?.adjustment, diagnostics };
}

function floorHeightForEntry(parameters: BuildingParameters) {
  return Math.min(parameters.doorHeight, parameters.floorHeight - 0.22) + (parameters.hasAwning ? 0.56 : 0.26);
}

function getEntranceAwningCeiling(parameters: BuildingParameters, floorAbove: FloorPlacement | undefined, centerX: number) {
  if (parameters.hasFloorTrim) return parameters.floorHeight - 0.22;
  if (!floorAbove) return parameters.floorHeight;

  const canopyWidth = Math.min(parameters.doorWidth, parameters.width - 0.8) + 0.78;
  const underFrontWing = getBalconyWings(floorAbove, parameters).some(wing => wing.side === 'front'
    && Math.abs(wing.centerX - centerX) < (wing.width + canopyWidth) / 2
    && wing.centerZ + floorAbove.offsetZ < parameters.depth / 2 + 1.02);
  if (floorAbove.offsetZ > 0 && floorAbove.depth / 2 + floorAbove.offsetZ > parameters.depth / 2) {
    return parameters.floorHeight - 0.095;
  }
  return parameters.floorHeight - (underFrontWing ? 0.035 : 0);
}

function buildCantileverSoffit(context: BuildingContext, floor: FloorPlacement, projection: number) {
  const { accent, warmBulb } = context.materials;
  const centerZ = floor.depth / 2 - projection / 2;
  placeBox(context, 'CantileverSoffit', accent, [floor.width, 0.085, projection],
    [0, floor.baseY - 0.0525, centerZ]);
  for (const position of [-0.27, 0, 0.27]) {
    placeBox(context, 'CantileverDownlight', warmBulb, [0.17, 0.04, 0.17],
      [floor.width * position, floor.baseY - 0.112, centerZ]);
  }
}

function buildFloorTrim(context: BuildingContext, floor: FloorPlacement, hasInterior: boolean) {
  const { addPart, buildingGroup, materials, parameters: { floorHeight } } = context;
  const { index, width, depth, baseY } = floor;
  const trimHeight = 0.16;
  const room = getRoomFootprint({ width, depth });
  const trim = hasInterior ? createPerimeterSlab({ width: width + 0.22, depth: depth + 0.22 }, room, trimHeight, 0.025)
    : createBeveledBox(width + 0.22, trimHeight, depth + 0.22, 0.025);
  const shadowLine = hasInterior ? createPerimeterSlab({ width: width + 0.14, depth: depth + 0.14 }, room, 0.05, 0.01)
    : createBeveledBox(width + 0.14, 0.05, depth + 0.14, 0.01);
  addPart(buildingGroup, trim,
    materials.accent, [0, baseY + floorHeight - trimHeight / 2, 0], [0, 0, 0], `Floor_${index + 1}_Trim`);
  addPart(buildingGroup, shadowLine,
    materials.frame, [0, baseY + floorHeight - trimHeight - 0.02, 0], [0, 0, 0], `Floor_${index + 1}_ShadowLine`, false);
}

function buildCornerPillars(context: BuildingContext, floor: FloorPlacement, hasShopFront: boolean, hasCornerGlazing: boolean) {
  const { addPart, buildingGroup, materials, parameters: { floorHeight } } = context;
  const pillarSize = 0.26;
  const cornerX = floor.width / 2 - pillarSize / 2 + 0.05;
  const cornerZ = floor.depth / 2 - pillarSize / 2 + 0.05;
  const centerY = floor.baseY + floorHeight / 2;
  const pillar = createBeveledBox(pillarSize, floorHeight, pillarSize, 0.02);
  const corners = [[-cornerX, -cornerZ], [cornerX, -cornerZ], [-cornerX, cornerZ], [cornerX, cornerZ]] as const;
  corners.forEach(([positionX, positionZ], index) => {
    if (positionZ > 0 && (hasShopFront || (hasCornerGlazing && positionX > 0))) return;
    addPart(buildingGroup, pillar, materials.accent, [positionX, centerY, positionZ], [0, 0, 0], `Pillar_${floor.index}_${index}`);
  });
}

function buildPenthouseDeck(context: BuildingContext, floor: FloorPlacement, hasInterior: boolean, stair?: StairPlan) {
  const { addPart, buildingGroup, materials, parameters: { width, depth } } = context;
  const { baseY } = floor;
  const deck = { width: width - 0.1, depth: depth - 0.1 };
  const geometry = hasInterior ? createPerimeterSlab(deck, getRoomFootprint(floor), penthouseDeckThickness, 0.01)
    : createBeveledBox(deck.width, penthouseDeckThickness, deck.depth, 0.01);
  addPart(buildingGroup, geometry,
    materials.woodAccent, [0, baseY + penthouseDeckThickness / 2, 0], [0, 0, 0], 'PenthouseDeck', false, 0.8);
  buildPenthouseRailing(context, baseY + 0.04, stair);
}

export function getBuildingStatistics(group: Three.Group) {
  let triangles = 0;
  let parts = 0;
  group.traverse(object => {
    if (!isAssetMesh(object)) return;
    parts++;
    const vertexCount = object.geometry.index?.count ?? object.geometry.getAttribute('position')?.count ?? 0;
    triangles += vertexCount / 3;
  });
  return { triangles: Math.round(triangles), parts };
}

function getArrayByteLength(array: ArrayLike<number>) {
  return ArrayBuffer.isView(array) ? array.byteLength : 0;
}

// Aproxima o tamanho do GLB pela soma dos buffers de geometria exportados.
// Texturas e metadados do contêiner ficam fora para manter a medição barata.
export function estimateModelMegabytes(group: Three.Group) {
  const geometries = new Set<Three.BufferGeometry>();
  const interleavedBuffers = new Set<Three.InterleavedBuffer>();
  group.traverse(object => {
    if (isAssetMesh(object)) geometries.add(object.geometry);
  });
  let bytes = 0;
  for (const geometry of geometries) {
    for (const attribute of Object.values(geometry.attributes)) {
      if (attribute instanceof Three.InterleavedBufferAttribute) {
        interleavedBuffers.add(attribute.data);
        continue;
      }
      bytes += getArrayByteLength(attribute.array);
    }
    if (geometry.index) bytes += getArrayByteLength(geometry.index.array);
  }
  for (const buffer of interleavedBuffers) bytes += getArrayByteLength(buffer.array);
  return bytes / 1_000_000;
}

export function disposeBuildingGeometry(...groups: Three.Group[]) {
  const geometries = new Set<Three.BufferGeometry>();
  for (const group of groups) {
    group.traverse(object => {
      if (object instanceof Three.Mesh) geometries.add(object.geometry);
    });
  }
  for (const geometry of geometries) geometry.dispose();
}
