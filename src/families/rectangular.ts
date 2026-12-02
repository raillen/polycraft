import * as Three from 'three';
import { cantileverDepths, getArchitectureOptions } from '../model/architecture';
import type { ArchitectureOptions } from '../model/architecture';
import { hasGroundBalcony } from '../model/balcony-sides';
import { buildFloorEnvelope } from '../building/advanced-openings';
import { createPlacedGroup, placeBox } from '../building/architectural-parts';
import { buildAnnex } from '../building/annex';
import type { BuildingDiagnostics, FloorDiagnostics } from '../building/diagnostics';
import { buildExternalStair, buildPergola, buildPorch } from '../building/exterior-structures';
import { getBalconyWallReservations, getFloorOpenings } from '../building/wall-layout';
import type { BayWindowAdjustment, FacadeAdjustment } from '../building/wall-layout';
import type { BuildingParameters } from '../model/parameters';
import { buildBalcony, buildGroundDeck, buildPenthouseRailing } from '../building/balconies';
import { buildDoor } from '../building/doors';
import { needsClearEntrance, planEntranceMotion } from '../building/entrance-layout';
import { planGarageMotion } from '../building/garage-motion';
import type { GarageMotion } from '../building/garage-motion';
import { buildDownspouts, buildFacadeLouvers, buildWallLanterns, getLouverAdjustment, getLouverSpan, resolveFacadeLouvers } from '../building/facade';
import { reserveAnnexFacade } from '../building/facade-clearances';
import { createPerimeterSlab, getRoomFootprint } from '../building/floor-surfaces';
import { createFoundationBodyGeometry, createFoundationLedgeGeometry, createPlanSlabGeometry, getFoundationPlan } from '../building/foundation';
import type { FoundationPlan } from '../building/foundation';
import { createBeveledBox } from '../building/geometry';
import { buildFloorWings, reserveWingFacades } from '../building/wings';
import type { BuildingContext, FloorPlacement } from '../building/parts';
import { balconyRailingInset, balconyWalkingHeight, getAnnexDimensions, getBalconyPlan, getBalconyWings, getDoorCenterX, getDownspoutAnchor, getEntranceReservation,
  getGroundDeckWidth, penthouseDeckThickness } from '../building/placement';
import { planExternalStair } from '../building/stair-layout';
import type { StairPlan } from '../building/stair-layout';
import { components } from '../components';
import { buildFloorWindows } from '../building/windows';
import { planFloorWindows } from '../building/window-layout';
import { buildFacadeSign, planFacadeSign } from '../building/signs';
import type { AssemblyResult } from '../core/asset-family';

export function assembleRectangular(context: BuildingContext): AssemblyResult {
  const { parameters } = context;
  const architecture = getArchitectureOptions(parameters.architecture);
  const { width, doorWidth, doorPosition, floorHeight } = parameters;
  const doorCenterX = getDoorCenterX(width, doorWidth, doorPosition);

  const foundationPlan = getFoundationPlan(parameters, architecture);
  const floors = Array.from({ length: parameters.floors }, (_, index) =>
    getFloorPlacement(parameters, index, architecture, foundationPlan));
  const stair = planExternalStair(parameters, floors, architecture, doorCenterX);
  if (parameters.showBase) components.terrain(context, architecture, stair?.plan);
  buildFoundation(context, architecture, foundationPlan);
  const topFloor = floors.at(-1) ?? getFloorPlacement(parameters, 0, architecture, foundationPlan);
  const facadeAdjustments: BayWindowAdjustment[] = [];
  const floorDiagnostics: FloorDiagnostics[] = [];
  for (const [index, floor] of floors.entries()) {
    const { bayWindowAdjustment, diagnostics } = buildFloor(context, floor, doorCenterX, architecture, foundationPlan,
      floors[index + 1], index === 1 ? stair?.plan : undefined);
    if (bayWindowAdjustment) facadeAdjustments.push(bayWindowAdjustment);
    floorDiagnostics.push(diagnostics);
  }
  const topY = topFloor.baseY + (parameters.floors > 0 ? floorHeight : 0);
  const roofWall = context.materials.getFloorWall(topFloor.index);
  const roofContext = placeRoofContext({ ...context, materials: { ...context.materials, wall: roofWall } }, topFloor.offsetZ);
  const roof = components.roof(roofContext, topFloor.width, topFloor.depth, topY, architecture);
  if (parameters.hasArchitecturalDetails) buildDownspouts(context, topFloor, architecture);
  const garage = planGarageMotion(parameters, architecture, doorCenterX, stair?.plan);
  buildExteriorOptions(context, architecture, doorCenterX, stair?.plan, garage);
  components.verandaPosts(context, floors);
  const diagnostics: BuildingDiagnostics = { floors: floorDiagnostics, stair, garage, roof: { ...roof, offsetZ: topFloor.offsetZ } };
  return { facadeAdjustments, diagnostics };
}

function getFloorPlacement(
  parameters: BuildingParameters,
  index: number,
  architecture: ArchitectureOptions,
  foundationPlan: FoundationPlan,
): FloorPlacement {
  const isRectangular = foundationPlan.shape === 'rectangle';
  const isSetback = isRectangular && parameters.topSetback && parameters.floors > 1 && index === parameters.floors - 1;
  const baseDepth = isSetback ? parameters.depth * 0.78 : parameters.depth;
  const projection = isRectangular && index === 1 ? cantileverDepths[architecture.cantilever] : 0;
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

function buildFoundation(context: BuildingContext, architecture: ArchitectureOptions, plan: FoundationPlan) {
  const { addPart, buildingGroup, materials, parameters: { foundationHeight } } = context;
  const foundation = createFoundationBodyGeometry(plan, foundationHeight);
  addPart(buildingGroup, foundation, materials.foundation, [0, foundationHeight / 2, 0], [0, 0, 0], 'Foundation', true, 0.65);
  const hasInterior = architecture.hasDetailedFacade || architecture.hasCommercialGroundFloor || needsClearEntrance(context.parameters, architecture)
    || architecture.hasBayWindows || architecture.hasCornerWindows;
  const ledgeGeometry = createFoundationLedgeGeometry(plan, context.parameters, hasInterior);
  addPart(buildingGroup, ledgeGeometry, materials.accent, [0, foundationHeight + 0.02, 0], undefined, 'FoundationLedge', false);
}

function buildFloor(
  root: BuildingContext, floor: FloorPlacement, doorCenterX: number, architecture: ArchitectureOptions,
  foundationPlan: FoundationPlan, floorAbove: FloorPlacement | undefined, stair?: StairPlan,
) {
  const { parameters } = root;
  const { index, depth, baseY, isSetback, offsetZ } = floor;
  const context = offsetZ ? createPlacedGroup(root, [0, 0, offsetZ]) : root;
  const wallMaterial = context.materials.getFloorWall(index);
  const { wings: balconyWings, adjustments: balconyAdjustments } = getBalconyPlan(floor, parameters);
  const reservations = getBalconyWallReservations(balconyWings, parameters.balconyDepth);
  reserveAnnexFacade(reservations, parameters, floor, architecture);
  reserveWingFacades(reservations, floor, foundationPlan);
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
  if (foundationPlan.wings.length > 0) buildFloorWings(context, floor, wallMaterial, architecture, foundationPlan);
  if (offsetZ) buildCantileverSoffit(context, floor, cantileverDepths[architecture.cantilever]);
  if (parameters.hasFloorTrim) buildFloorTrim(context, floor, hasInterior, foundationPlan);
  if (signPlan) buildFacadeSign(context, signPlan);
  if (parameters.hasCornerPillars) buildCornerPillars(context, floor, isCommercial, hasCornerGlazing, foundationPlan);
  if (louver) buildFacadeLouvers(context, floor, louver);
  if (isSetback) buildPenthouseDeck(root, floor, hasInterior, stair);
  const entrance = hasEntrance ? planEntranceMotion(parameters, architecture, doorCenterX, openings, reservations) : undefined;
  if (hasEntrance) {
    const awningCeiling = getEntranceAwningCeiling(parameters, floorAbove, doorCenterX);
    const openState = architecture.entranceOpenState !== 'closed'
      ? architecture.entranceOpenState
      : architecture.entranceSwing !== 'closed'
        ? 'open'
        : 'closed';
    buildDoor(context, doorCenterX, baseY, depth / 2, {
      awningCeiling,
      hasPorch: architecture.hasPorch,
      hasGroundDeck,
      foundationFrontProjection: foundationPlan.entranceFrontProjection,
      angles: entrance?.angles,
      openState,
    });
  }
  if (architecture.hasWallLanterns) buildWallLanterns(context, floor);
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

function buildFloorTrim(context: BuildingContext, floor: FloorPlacement, hasInterior: boolean, plan: FoundationPlan) {
  const { addPart, buildingGroup, materials, parameters: { floorHeight } } = context;
  const { index, width, depth, baseY } = floor;
  const trimHeight = 0.16;
  const room = getRoomFootprint({ width, depth });
  const trim = plan.shape !== 'rectangle'
    ? createPlanSlabGeometry(plan, 0.11, trimHeight, 0.025, hasInterior ? room : undefined)
    : hasInterior
      ? createPerimeterSlab({ width: width + 0.22, depth: depth + 0.22 }, room, trimHeight, 0.025)
      : createBeveledBox(width + 0.22, trimHeight, depth + 0.22, 0.025);
  const shadowLine = plan.shape !== 'rectangle'
    ? createPlanSlabGeometry(plan, 0.07, 0.05, 0.01, hasInterior ? room : undefined)
    : hasInterior
      ? createPerimeterSlab({ width: width + 0.14, depth: depth + 0.14 }, room, 0.05, 0.01)
      : createBeveledBox(width + 0.14, 0.05, depth + 0.14, 0.01);
  addPart(buildingGroup, trim,
    materials.accent, [0, baseY + floorHeight - trimHeight / 2, 0], [0, 0, 0], `Floor_${index + 1}_Trim`);
  addPart(buildingGroup, shadowLine,
    materials.frame, [0, baseY + floorHeight - trimHeight - 0.02, 0], [0, 0, 0], `Floor_${index + 1}_ShadowLine`, false);
}

function buildCornerPillars(
  context: BuildingContext,
  floor: FloorPlacement,
  hasShopFront: boolean,
  hasCornerGlazing: boolean,
  plan: FoundationPlan,
) {
  const { addPart, buildingGroup, materials, parameters: { floorHeight } } = context;
  const pillarSize = 0.26;
  const cornerX = floor.width / 2 - pillarSize / 2 + 0.05;
  const cornerZ = floor.depth / 2 - pillarSize / 2 + 0.05;
  const centerY = floor.baseY + floorHeight / 2;
  const pillar = createBeveledBox(pillarSize, floorHeight, pillarSize, 0.02);
  const corners = [[-cornerX, -cornerZ], [cornerX, -cornerZ], [-cornerX, cornerZ], [cornerX, cornerZ]] as const;
  corners.forEach(([positionX, positionZ], index) => {
    if (positionZ > 0 && (hasShopFront || (hasCornerGlazing && positionX > 0))) return;
    // Skip core corners that are absorbed into attached L, T, or U wings.
    if (plan.shape === 'lShape' && positionX < 0) return;
    if (plan.shape === 'tShape' && positionZ < 0) return;
    if (plan.shape === 'uShape') return;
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

