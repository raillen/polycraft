import * as Three from 'three';
import type { ArchitectureOptions } from '../model/architecture';
import { createPlacedGroup, placeBox } from './architectural-parts';
import { attachArticulation } from './articulation';
import type { ArticulationState } from './articulation';
import { createFacadeWall } from './facade-wall';
import { getEntranceProfile, hasCurvedEntrance } from './entrance-layout';
import { planFacadeWear } from './facade-wear';
import { buildInteriorSurfaces } from './floor-surfaces';
import { createBeveledBox } from './geometry';
import type { BuildingContext, FloorPlacement } from './parts';
import { getStorefrontPanelCount } from './placement';
import { bayWindowProjection, getFloorWalls } from './wall-layout';
import type { WallCutout, WallOpening, WallOpenings, WallSide } from './wall-layout';
import type { FloorWindowPlan } from './window-layout';
import { getWindowCutout } from './window-profiles';
import type { StairDoorPose } from './stair-door';

const wallThickness = 0.18;
const wallSides = ['front', 'back', 'right', 'left'] as const;

export function buildFloorEnvelope(
  context: BuildingContext,
  floor: FloorPlacement,
  material: Three.Material,
  openings: WallOpenings,
  architecture: ArchitectureOptions,
  windows: FloorWindowPlan,
) {
  const { floorHeight } = context.parameters;
  const { width, depth, baseY, index } = floor;
  if (!architecture.hasDetailedFacade && wallSides.every(side => openings[side].length === 0)) {
    const body = createBeveledBox(width, floorHeight, depth, 0.035);
    context.addPart(context.buildingGroup, body, material, [0, baseY + floorHeight / 2, 0], [0, 0, 0],
      `Floor_${index + 1}_Body`, true, 0.48);
    return false;
  }

  buildInteriorSurfaces(context, floor, material);

  const walls = getFloorWalls(floor);
  for (const side of wallSides) {
    const wall = walls[side];
    const face = createPlacedGroup(context, [wall.centerX, baseY, wall.centerZ], wall.rotationY);
    const arch = hasCurvedEntrance(context.parameters.doorType) ? openings[side].find(opening => opening.kind === 'entrance') : undefined;
    if (architecture.hasDetailedFacade || arch) {
      const contours = architecture.hasDetailedFacade ? windows[side].map(window => getWindowCutout(context.parameters, window)) : [];
      const rectangularOpenings = arch ? openings[side].filter(opening => opening !== arch) : openings[side];
      if (arch) {
        const centerX = (arch.left + arch.right) / 2;
        const centerY = (arch.bottom + arch.top) / 2;
        contours.push(getEntranceProfile(arch.right - arch.left, arch.top - arch.bottom, 0, context.parameters.doorType)
          .map(point => [point.x + centerX, point.y + centerY]));
      }
      const wallSeed = architecture.weatheringSeed + index * 97 + wallSides.indexOf(side) * 7_919;
      const wear = planFacadeWear(
        wall.length, floorHeight, index === 0, architecture.facadeWear,
        architecture.facadeWearIntensity, architecture.facadeMossAmount, wallSeed,
        rectangularOpenings, contours,
      );
      const geometry = createFacadeWall(wall.length, floorHeight, wallThickness, rectangularOpenings, contours, Boolean(wear));
      if (geometry) {
        const wallMaterial = wear ? [material, context.materials.createWeatheredWall(index, wear, wallSeed)] : material;
        face.addPart(face.buildingGroup, geometry, wallMaterial, undefined, undefined, 'WallPanel', false, null);
      }
    } else {
      buildCutWall(face, material, wall.length, floorHeight, openings[side]);
    }
    for (const opening of openings[side]) decorateOpening(face, opening, side, architecture);
  }
  return true;
}

export function buildCutWall(
  context: BuildingContext,
  material: Three.Material,
  length: number,
  height: number,
  openings: readonly WallCutout[],
  name = 'WallPanel',
) {
  const addPanel = (left: number, right: number, bottom: number, top: number) => {
    if (right - left < 0.002 || top - bottom < 0.002) return;
    placeBox(context, name, material, [right - left, top - bottom, wallThickness],
      [(left + right) / 2, (bottom + top) / 2, -wallThickness / 2]);
  };

  let previousEdge = -length / 2;
  for (const opening of [...openings].sort((first, second) => first.left - second.left)) {
    addPanel(previousEdge, opening.left, 0, height);
    addPanel(opening.left, opening.right, 0, opening.bottom);
    addPanel(opening.left, opening.right, opening.top, height);
    previousEdge = opening.right;
  }
  addPanel(previousEdge, length / 2, 0, height);
}

function decorateOpening(context: BuildingContext, opening: WallOpening, side: WallSide, architecture: ArchitectureOptions) {
  const width = opening.right - opening.left;
  const height = opening.top - opening.bottom;
  const feature = createPlacedGroup(context, [(opening.left + opening.right) / 2, opening.bottom, 0]);
  switch (opening.kind) {
    case 'entrance': break;
    case 'shop': buildStorefront(feature, width, height, architecture.hasPorch); break;
    case 'bay': buildBayWindow(feature, width, height); break;
    case 'corner': buildCornerWindow(feature, width, height, side); break;
    case 'balcony': {
      const jamb = architecture.hasDetailedFacade ? createPlacedGroup(feature, [0, 0, -0.075]) : feature;
      const state: ArticulationState = architecture.balconyDoors === 'open'
        ? 'open'
        : architecture.balconyDoors === 'ajar'
          ? 'ajar'
          : 'closed';
      buildSlidingAccess(jamb, width, height, state, 'Balcony');
      break;
    }
    case 'stairs': buildClearAccess(feature, width, height, 'Stair', opening.stairDoor); break;
    case 'annex-terrace': buildSlidingAccess(feature, width, height, 'open', 'AnnexTerrace'); break;
  }
}

function buildClearAccess(context: BuildingContext, width: number, height: number, name: string, pose: StairDoorPose | undefined) {
  const { doorFrame, glass, metal } = context.materials;
  for (const side of [-1, 1]) {
    placeBox(context, `${name}DoorJamb`, doorFrame, [0.045, height, 0.16], [side * (width / 2 - 0.0225), height / 2, -0.025]);
  }
  placeBox(context, `${name}DoorHead`, doorFrame, [width, 0.045, 0.16], [0, height - 0.0225, -0.025]);
  placeBox(context, `${name}DoorThreshold`, metal, [width - 0.09, 0.018, 0.2], [0, 0.009, -0.04]);

  if (!pose) return;
  const leaf = createPlacedGroup(context, [pose.hingeX, 0.02, -0.05], pose.angle);
  leaf.buildingGroup.name = `${name}DoorPivot`;
  attachArticulation(leaf.buildingGroup, {
    id: `${name.toLowerCase()}-door`,
    element: 'door',
    kind: 'hinge',
    axis: 'y',
    state: Math.abs(pose.angle) <= 0.05 ? 'closed' : Math.abs(pose.angle) < 0.8 ? 'ajar' : 'open',
    openness: Math.min(1, Math.abs(pose.angle) / (Math.PI / 2)),
    minValue: 0,
    maxValue: Math.PI / 2,
    currentValue: pose.angle,
    pivotLabel: 'clear-access',
  });
  if (pose.side === 1) leaf.buildingGroup.scale.x = -1;
  const leafWidth = width - 0.115;
  const leafHeight = height - 0.08;
  for (const center of [0.035, leafWidth - 0.035]) {
    placeBox(leaf, `${name}DoorStile`, doorFrame, [0.07, leafHeight, 0.04], [center, leafHeight / 2, 0]);
  }
  for (const level of [0.045, leafHeight - 0.045]) {
    placeBox(leaf, `${name}DoorLeafRail`, doorFrame, [leafWidth - 0.14, 0.09, 0.04], [leafWidth / 2, level, 0]);
  }
  placeBox(leaf, `${name}DoorGlazing`, glass, [leafWidth - 0.13, leafHeight - 0.17, 0.027],
    [leafWidth / 2, leafHeight / 2, 0]);
  placeBox(leaf, `${name}DoorHandle`, metal, [0.065, 0.12, 0.042], [leafWidth - 0.09, height * 0.49, -0.036]);
}

function buildSlidingAccess(context: BuildingContext, width: number, height: number, state: ArticulationState, name: string) {
  const { doorFrame, glass, metal } = context.materials;
  const panelWidth = width / 2 - 0.08;
  const panelHeight = height - 0.13;
  const slideRatio = state === 'open' ? 1 : state === 'ajar' ? 0.45 : 0;
  const maxTravel = width / 2;

  for (const side of [-1, 1]) {
    placeBox(context, `${name}DoorJamb`, doorFrame, [0.07, height, 0.14], [side * (width / 2 - 0.035), height / 2, 0.015]);
    placeBox(context, `${name}DoorTrack`, metal, [width, 0.055, 0.14], [0, side < 0 ? 0.03 : height - 0.03, 0.03]);
    const center = side < 0 ? -width / 4 : width / 4 - maxTravel * slideRatio;
    const track = side < 0 ? 0.035 : 0.085;
    if (side > 0) {
      const slidingPanel = createPlacedGroup(context, [center, 0, 0]);
      slidingPanel.buildingGroup.name = `${name}SlidingLeaf`;
      attachArticulation(slidingPanel.buildingGroup, {
        id: `${name.toLowerCase()}-sliding-door`,
        element: 'balconyDoor',
        kind: 'slide',
        axis: 'x',
        state,
        openness: slideRatio,
        minValue: 0,
        maxValue: maxTravel,
        currentValue: maxTravel * slideRatio,
        pivotLabel: 'sliding',
      });
      placeBox(slidingPanel, `${name}SlidingGlass`, glass, [panelWidth, panelHeight, 0.025],
        [0, height / 2, track]);
      for (const edge of [-1, 1]) {
        placeBox(slidingPanel, `${name}SlidingStile`, doorFrame, [0.032, panelHeight, 0.046], [edge * panelWidth / 2, height / 2, track]);
      }
      placeBox(slidingPanel, `${name}DoorHandle`, metal, [0.032, 0.19, 0.05],
        [panelWidth * 0.37, height * 0.52, track + 0.03]);
    } else {
      placeBox(context, `${name}SlidingGlass`, glass, [panelWidth, panelHeight, 0.025],
        [center, height / 2, track]);
      for (const edge of [-1, 1]) {
        placeBox(context, `${name}SlidingStile`, doorFrame, [0.032, panelHeight, 0.046], [center + edge * panelWidth / 2, height / 2, track]);
      }
      const handleOffset = state === 'open' ? -0.04 : 0.03;
      placeBox(context, `${name}DoorHandle`, metal, [0.032, 0.19, 0.05],
        [center + panelWidth * 0.37, height * 0.52, track + handleOffset]);
    }
  }
}

function buildBayWindow(context: BuildingContext, width: number, height: number) {
  const { windowFrame, glass, metal } = context.materials;
  const projection = bayWindowProjection;
  const centralWidth = width * 0.64;
  const sideShift = (width - centralWidth) / 2;
  const flankLength = Math.hypot(projection, sideShift);
  const flankAngle = Math.atan2(projection, sideShift);

  placeBox(context, 'BayWindowGlass', glass, [centralWidth, height, 0.034], [0, height / 2, projection]);
  const perimeter = new Three.Shape();
  perimeter.moveTo(-width / 2, 0);
  perimeter.lineTo(-centralWidth / 2, projection);
  perimeter.lineTo(centralWidth / 2, projection);
  perimeter.lineTo(width / 2, 0);
  perimeter.closePath();

  for (const level of [0, height]) {
    const ledge = new Three.ExtrudeGeometry(perimeter, { depth: 0.072, bevelEnabled: false });
    ledge.rotateX(Math.PI / 2);
    context.addPart(context.buildingGroup, ledge, metal, [0, level + 0.036, 0], [0, 0, 0], 'BayWindowLedge');
  }
  for (const side of [-1, 1]) {
    const flankX = side * (width + centralWidth) / 4;
    placeBox(context, 'BayWindowAngledGlass', glass, [flankLength, height, 0.034],
      [flankX, height / 2, projection / 2], [0, side * flankAngle, 0]);
    for (const [edgeX, edgeZ] of [[width / 2, 0], [centralWidth / 2, projection]] as const) {
      placeBox(context, 'BayWindowFrame', windowFrame, [0.054, height, 0.055], [side * edgeX, height / 2, edgeZ]);
    }
  }
}

function buildCornerWindow(context: BuildingContext, width: number, height: number, side: WallSide) {
  const { windowFrame, glass } = context.materials;
  // As duas chapas atravessam ligeiramente a linha da junta e dispensam um pilar no encontro.
  const cornerSign = side === 'front' ? 1 : -1;
  placeBox(context, 'CornerWindowGlass', glass, [width + 0.028, height - 0.07, 0.024],
    [cornerSign * 0.014, height / 2, 0.014]);
  placeBox(context, 'CornerWindowJamb', windowFrame, [0.052, height, 0.085], [-cornerSign * (width / 2 - 0.022), height / 2, 0.015]);
  for (const level of [0.024, height - 0.024]) {
    placeBox(context, 'CornerWindowEdge', windowFrame, [width + 0.018, 0.047, 0.064], [cornerSign * 0.009, level, 0.018]);
  }
}

function buildStorefront(context: BuildingContext, width: number, height: number, hasPorch: boolean) {
  const { windowFrame, glass, metal, white, pavement, awningStripe } = context.materials;
  const panelCount = getStorefrontPanelCount(width);
  const panelWidth = width / panelCount;
  for (let index = 0; index < panelCount; index++) {
    const center = -width / 2 + panelWidth * (index + 0.5);
    if (index === Math.floor(panelCount / 2)) {
      buildSlidingAccess(createPlacedGroup(context, [center, 0, 0]), panelWidth, height, 'closed', 'Shop');
    } else {
      placeBox(context, 'ShopDisplayGlass', glass, [panelWidth - 0.05, height - 0.14, 0.035], [center, height / 2, 0.024]);
      placeBox(context, 'ShopDisplayMullion', windowFrame, [0.045, height, 0.1], [center - panelWidth / 2, height / 2, 0]);
      placeBox(context, 'ShopDisplayMullion', windowFrame, [0.045, height, 0.1], [center + panelWidth / 2, height / 2, 0]);
    }
  }

  placeBox(context, 'ShopThreshold', pavement, [width + 0.22, 0.09, 0.65], [0, 0.025, 0.28]);
  if (!hasPorch && context.parameters.foundationHeight > 0.12) {
    const rise = context.parameters.foundationHeight / 2;
    placeBox(context, 'ShopEntryStep', pavement, [width + 0.1, rise, 0.34], [0, -rise * 1.5, 0.68]);
  }
  placeBox(context, 'ShopFascia', windowFrame, [width + 0.12, 0.32, 0.14], [0, height + 0.12, 0.05]);
  // Sem letreiro procedural: texto de placa é sempre campo personalizado.
  if (!hasPorch) buildStripedAwning(context, width + 0.16, height - 0.025, awningStripe ?? metal, white);
}

function buildStripedAwning(context: BuildingContext, width: number, height: number, stripe: Three.Material, fabric: Three.Material) {
  const stripes = 13;
  const stripWidth = width / stripes;
  for (let index = 0; index < stripes; index++) {
    const material = index % 2 === 0 ? stripe : fabric;
    const center = (index + 0.5) * stripWidth - width / 2;
    placeBox(context, 'ShopAwningStripe', material, [stripWidth, 0.048, 0.99], [center, height - 0.13, 0.48], [0.28, 0, 0]);
    placeBox(context, 'ShopAwningValance', material, [stripWidth, 0.15, 0.033], [center, height - 0.34, 0.952]);
  }
}
