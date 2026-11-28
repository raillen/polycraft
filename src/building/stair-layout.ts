import type { ArchitectureOptions } from '../model/architecture';
import type { BuildingParameters } from '../model/parameters';
import { getPorchLayout, getPorchStepCount, porchDepth, porchStepDepth } from './facade-clearances';
import type { FloorPlacement } from './parts';
import { getAnnexDimensions, getBalconyWings, getStairLanding, getUpperAccessDoorTop, stairLandingDepth } from './placement';
import { volumesOverlap } from './spatial-reservations';
import type { Volume } from './spatial-reservations';

export type StairSide = 'left' | 'right';
export const stairWidth = 0.92;
export const stairLandingClearance = 0.06;

type StairObstacle = 'alpendre' | 'anexo' | 'sacada superior' | 'altura insuficiente no vão';
const minimumStairDoorHeight = 1.5;

export interface StairPlan {
  side: StairSide;
  landing: ReturnType<typeof getStairLanding>;
  centerX: number;
  bridgeAnchor: number;
  landingZ: number;
  rise: number;
  riserCount: number;
  treadDepth: number;
  direction: 1 | -1;
  upperZ: number;
  lowerZ: number;
}

export interface StairResolution {
  plan?: StairPlan;
  preferred: StairPlan;
  blockers: readonly StairObstacle[];
}

export function planExternalStair(
  parameters: BuildingParameters, floors: readonly FloorPlacement[], architecture: ArchitectureOptions, doorCenterX: number,
): StairResolution | undefined {
  const destination = floors[1];
  if (!architecture.hasExternalStair || !destination) return undefined;
  const firstSide = architecture.annexSide === 'right' ? 'left' : 'right';
  const alternateSide = firstSide === 'right' ? 'left' : 'right';
  const preferred = createStairPlan(parameters, destination, firstSide, 1);
  const obstacles = getStairObstacles(parameters, floors, architecture, doorCenterX);
  const blockers = getStairBlockers(preferred, obstacles, parameters.floorHeight);
  if (!blockers.length) return { plan: preferred, preferred, blockers };

  const allBlockers = new Set(blockers);
  for (const [side, direction] of [[firstSide, -1], [alternateSide, 1], [alternateSide, -1]] as const) {
    const candidate = createStairPlan(parameters, destination, side, direction);
    const candidateBlockers = getStairBlockers(candidate, obstacles, parameters.floorHeight);
    if (!candidateBlockers.length) return { plan: candidate, preferred, blockers };
    for (const source of candidateBlockers) allBlockers.add(source);
  }
  return { preferred, blockers: [...allBlockers] };
}

function createStairPlan(parameters: BuildingParameters, floor: FloorPlacement, side: StairSide, direction: 1 | -1): StairPlan {
  const sign = side === 'right' ? 1 : -1;
  const landing = getStairLanding(floor, parameters, side);
  const bridgeEdge = landing.usesPenthouse ? parameters.width / 2 - 0.05
    : floor.width / 2 + (landing.usesBalcony ? parameters.balconyDepth : 0);
  const innerEdge = Math.max(parameters.width / 2 + 0.22, bridgeEdge);
  const centerX = sign * (innerEdge + stairWidth / 2);
  const rise = floor.baseY + landing.deckHeight;
  const riserCount = Math.ceil(rise / 0.18);
  const treadDepth = Math.max(0.25, Math.min(0.32, 0.63 - 2 * rise / riserCount));
  const landingZ = landing.centerZ + floor.offsetZ;
  const upperZ = landingZ + direction * stairLandingDepth / 2;
  const lowerZ = upperZ + direction * treadDepth * (riserCount - 1);
  return { side, landing, centerX, bridgeAnchor: sign * bridgeEdge, landingZ, rise, riserCount, treadDepth, direction, upperZ, lowerZ };
}

function getStairObstacles(
  parameters: BuildingParameters, floors: readonly FloorPlacement[], architecture: ArchitectureOptions, doorCenterX: number,
) {
  const obstacles: { source: StairObstacle; volume: Volume }[] = [];
  if (architecture.hasPorch) {
    const { width, entranceCenter, stepsWidth } = getPorchLayout(parameters, architecture.hasCommercialGroundFloor, doorCenterX);
    const front = parameters.depth / 2;
    obstacles.push({ source: 'alpendre', volume: box(-width / 2 - 0.175, width / 2 + 0.175, 0,
      parameters.foundationHeight + parameters.floorHeight, front - 0.15, front + porchDepth + 0.15) });
    const run = getPorchStepCount(parameters.foundationHeight) * porchStepDepth;
    obstacles.push({ source: 'alpendre', volume: box(entranceCenter - stepsWidth / 2, entranceCenter + stepsWidth / 2,
      0, parameters.foundationHeight, front + porchDepth, front + porchDepth + run) });
  }
  if (architecture.annexSide !== 'none') {
    const annex = getAnnexDimensions(parameters, architecture);
    obstacles.push({ source: 'anexo', volume: box(annex.centerX - annex.width / 2 - 0.06,
      annex.centerX + annex.width / 2 + 0.06, 0, annex.height + (architecture.hasAnnexTerrace ? 0.95 : 0),
      annex.frontZ - annex.depth - 0.07, annex.frontZ + 0.07) });
  }
  for (const floor of floors.slice(2)) {
    for (const wing of getBalconyWings(floor, parameters)) {
      if (wing.side !== 'right') continue;
      const centerZ = floor.offsetZ + wing.centerZ;
      obstacles.push({ source: 'sacada superior', volume: box(wing.centerX, wing.centerX + parameters.balconyDepth,
        floor.baseY, floor.baseY + 1.15, centerZ - wing.width / 2, centerZ + wing.width / 2) });
    }
  }
  return obstacles;
}

function getStairBlockers(
  plan: StairPlan, obstacles: readonly { source: StairObstacle; volume: Volume }[], floorHeight: number,
) {
  if (getUpperAccessDoorTop(floorHeight) - plan.landing.deckHeight < minimumStairDoorHeight) return ['altura insuficiente no vão'] as const;
  const { centerX, bridgeAnchor, rise, riserCount, treadDepth, direction, upperZ, lowerZ, landingZ, side } = plan;
  const minimumX = centerX - stairWidth / 2;
  const maximumX = centerX + stairWidth / 2;
  const volumes = [
    box(side === 'right' ? bridgeAnchor : minimumX, side === 'right' ? maximumX : bridgeAnchor,
      rise - 0.1, rise + 2, landingZ - stairLandingDepth / 2, landingZ + stairLandingDepth / 2),
    box(minimumX, maximumX, 0, 2, lowerZ, lowerZ + direction * 0.92),
  ];
  for (let index = 0; index < riserCount - 1; index++) {
    const start = upperZ + direction * index * treadDepth;
    const height = rise * (1 - (index + 1) / riserCount);
    volumes.push(box(minimumX, maximumX, height - 0.1, height + 2, start, start + direction * treadDepth));
  }
  return [...new Set(obstacles.filter(({ volume }) => volumes.some(candidate => volumesOverlap(candidate, volume, 0.025)))
    .map(({ source }) => source))];
}

function box(left: number, right: number, bottom: number, top: number, firstDepth: number, lastDepth: number): Volume {
  return {
    horizontal: { minimum: left, maximum: right },
    vertical: { minimum: bottom, maximum: top },
    depth: { minimum: Math.min(firstDepth, lastDepth), maximum: Math.max(firstDepth, lastDepth) },
  };
}
