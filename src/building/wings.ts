import * as Three from 'three';
import type { ArchitectureOptions } from '../model/architecture';
import { getFacadeWindowOptions } from '../model/facade-window-options';
import type { FacadeSide } from '../model/window-layout';
import type { FoundationPlan, HouseWing } from './foundation';
import { createBeveledBox } from './geometry';
import type { BuildingContext, FloorPlacement } from './parts';
import type { WallReservations } from './wall-layout';
import type { WindowPlacement } from './window-layout';
import { buildSingleWindow } from './windows';

interface WingFacadeDescriptor {
  readonly suffix: string;
  readonly side: FacadeSide;
  readonly length: number;
  readonly centerX: number;
  readonly centerZ: number;
  readonly rotationY: number;
}

/**
 * Reserves the spans on the core walls covered by attached L, T, or U wings so that
 * core windows, louvers, and corner glazing never appear inside a wing volume.
 */
export function reserveWingFacades(
  reservations: WallReservations,
  floor: FloorPlacement,
  plan: FoundationPlan,
) {
  if (plan.wings.length === 0) return;
  const halfD = floor.depth / 2;
  for (const wing of plan.wings) {
    const coverMinZ = Math.max(-halfD, wing.rect.minZ);
    const coverMaxZ = Math.min(halfD, wing.rect.maxZ);
    if (coverMaxZ <= coverMinZ + 0.05) continue;
    // Matches getFloorWalls local axis: left wall +X points to +Z; right wall +X points to -Z.
    const alongWall = (z: number) => (wing.attachedSide === 'left' ? z : -z);
    const start = alongWall(coverMinZ - 0.08);
    const end = alongWall(coverMaxZ + 0.08);
    reservations[wing.attachedSide].push({
      left: Math.min(start, end),
      right: Math.max(start, end),
      source: 'annex',
      vertical: { minimum: -0.1, maximum: 10 },
      depth: { minimum: -0.1, maximum: wing.rect.maxX - wing.rect.minX },
    });
  }
}

/**
 * Builds the architectural floor volumes, exterior windows, and outer corner pillars
 * for every wing in an L, T, or U house plan.
 */
export function buildFloorWings(
  context: BuildingContext,
  floor: FloorPlacement,
  wallMaterial: Three.Material,
  architecture: ArchitectureOptions,
  plan: FoundationPlan,
) {
  if (plan.wings.length === 0) return;
  const { addPart, buildingGroup, materials, parameters } = context;
  const { floorHeight } = parameters;
  const centerY = floor.baseY + floorHeight / 2;

  // Wings use solid wall boxes; disable recessed wall cutouts when mounting wing windows.
  const surfaceArchitecture: ArchitectureOptions = architecture.hasDetailedFacade
    ? { ...architecture, hasDetailedFacade: false }
    : architecture;

  for (const wing of plan.wings) {
    const wingWidth = wing.rect.maxX - wing.rect.minX;
    const wingDepth = wing.rect.maxZ - wing.rect.minZ;
    const wingCenterX = (wing.rect.minX + wing.rect.maxX) / 2;
    const wingCenterZ = (wing.rect.minZ + wing.rect.maxZ) / 2;

    addPart(
      buildingGroup,
      new Three.BoxGeometry(wingWidth, floorHeight, wingDepth),
      wallMaterial,
      [wingCenterX, centerY, wingCenterZ],
      [0, 0, 0],
      `Floor_${floor.index + 1}_Wing_${wing.id}`,
      true,
      0.48,
    );

    const facades = getWingExposedFacades(wing, plan);
    for (const facade of facades) {
      buildWingFacadeWindows(context, floor, wing, facade, surfaceArchitecture);
    }

    if (parameters.hasCornerPillars) {
      buildWingCornerPillars(context, floor, wing, plan, materials.accent);
    }
  }
}

function getWingExposedFacades(wing: HouseWing, plan: FoundationPlan): WingFacadeDescriptor[] {
  const { minX, maxX, minZ, maxZ } = wing.rect;
  const width = maxX - minX;
  const depth = maxZ - minZ;
  const centerX = (minX + maxX) / 2;
  const centerZ = (minZ + maxZ) / 2;
  const isLeft = wing.id === 'left';

  const facades: WingFacadeDescriptor[] = [
    // Front tip of the wing (+Z)
    { suffix: 'front', side: 'front', length: width, centerX, centerZ: maxZ, rotationY: 0 },
    // Back face of the wing (-Z)
    { suffix: 'back', side: 'back', length: width, centerX, centerZ: minZ, rotationY: Math.PI },
    // Outer side face (-X for left wing, +X for right wing)
    {
      suffix: 'outer',
      side: isLeft ? 'left' : 'right',
      length: depth,
      centerX: isLeft ? minX : maxX,
      centerZ,
      rotationY: isLeft ? -Math.PI / 2 : Math.PI / 2,
    },
  ];

  // Inner courtyard face for L and U wings that project forward past coreRect.maxZ.
  const courtyardDepth = maxZ - plan.coreRect.maxZ;
  if (courtyardDepth >= 1.45) {
    facades.push({
      suffix: 'court',
      side: isLeft ? 'right' : 'left',
      length: courtyardDepth,
      centerX: isLeft ? maxX : minX,
      centerZ: (plan.coreRect.maxZ + maxZ) / 2,
      rotationY: isLeft ? Math.PI / 2 : -Math.PI / 2,
    });
  }

  return facades;
}

function buildWingFacadeWindows(
  context: BuildingContext,
  floor: FloorPlacement,
  wing: HouseWing,
  facade: WingFacadeDescriptor,
  architecture: ArchitectureOptions,
) {
  const { parameters, materials, buildingGroup } = context;
  const { floorHeight, windowType, windowWidth, windowHeight, windowFrame } = parameters;

  const sideOptions = getFacadeWindowOptions(parameters, facade.side, architecture.shutters);
  const windowContext = sideOptions.windowGlow === undefined
    ? context
    : { ...context, materials: { ...materials, ...materials.getWindowInterior(sideOptions.windowGlow) } };

  const usableSpan = facade.length - 0.85;
  if (usableSpan < 0.72) return;

  const desiredHeight = Math.min(windowHeight, floorHeight * 0.62);
  const effectiveHeight = Math.max(0.55, desiredHeight);
  const maxWidthForSpan = Math.min(windowWidth, usableSpan * 0.86);
  const effectiveWidth = Math.max(0.58, maxWidthForSpan);
  const maxColumns = Math.max(1, Math.min(3, Math.floor((usableSpan + 0.35) / (effectiveWidth + 0.45))));
  const columnCount = Math.min(maxColumns, Math.max(1, Math.round(facade.length / 2.75)));
  const fittedWidth = Math.min(effectiveWidth, (usableSpan - (columnCount - 1) * 0.4) / columnCount);
  if (fittedWidth < 0.5) return;

  const centerY = floorHeight * 0.53;
  const wallGroup = new Three.Group();
  wallGroup.position.set(facade.centerX, floor.baseY + centerY, facade.centerZ);
  wallGroup.rotation.y = facade.rotationY;
  buildingGroup.add(wallGroup);

  const allowFlowerBox = (sideOptions.hasFlowerBoxes ?? parameters.hasFlowerBoxes)
    && windowType !== 'round'
    && (centerY - effectiveHeight / 2 - windowFrame) > 0.38;

  for (let col = 0; col < columnCount; col++) {
    const step = facade.length / (columnCount + 1);
    const localX = -facade.length / 2 + step * (col + 1);
    const placement: WindowPlacement = {
      centerX: localX,
      centerY,
      width: fittedWidth,
      height: effectiveHeight,
      subdivisions: windowType === 'panoramic' && fittedWidth >= 1.55 ? 2 : 1,
      allowFlowerBox,
    };
    buildSingleWindow(
      windowContext,
      wallGroup,
      placement,
      architecture,
      `wing-${wing.id}-${facade.suffix}-${floor.index}-${col}`,
    );
  }
}

function buildWingCornerPillars(
  context: BuildingContext,
  floor: FloorPlacement,
  wing: HouseWing,
  plan: FoundationPlan,
  material: Three.Material,
) {
  const { addPart, buildingGroup, parameters: { floorHeight } } = context;
  const pillarSize = 0.26;
  const inset = pillarSize / 2 - 0.05;
  const centerY = floor.baseY + floorHeight / 2;
  const pillar = createBeveledBox(pillarSize, floorHeight, pillarSize, 0.02);
  const { minX, maxX, minZ, maxZ } = wing.rect;
  const outerX = wing.id === 'left' ? minX + inset : maxX - inset;
  const innerX = wing.id === 'left' ? maxX - inset : minX + inset;

  const corners: [number, number][] = [
    [outerX, minZ + inset],
    [outerX, maxZ - inset],
  ];
  // Add inner-front corner pillar for wings projecting ahead of the core (L and U).
  if (maxZ > plan.coreRect.maxZ + 0.3) {
    corners.push([innerX, maxZ - inset]);
  }

  corners.forEach(([x, z], index) => {
    addPart(buildingGroup, pillar, material, [x, centerY, z], [0, 0, 0], `WingPillar_${floor.index}_${wing.id}_${index}`);
  });
}
