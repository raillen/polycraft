import * as Three from 'three';
import { createBeveledBox } from './geometry';
import type { BuildingContext } from './parts';
import type { BuildingParameters } from '../model/parameters';
import type { Coordinates } from './geometry';
import type { FloorPlacement } from './parts';
import { balconyDeckCenter, balconyDeckThickness, balconyRailingInset, balconySlabHeight,
  getBalconyRailReturnCenters, getBalconyWallCenter, getBalconyWings, stairLandingDepth } from './placement';
import type { BalconyWing } from './placement';
import { stairLandingClearance } from './stair-layout';
import type { StairPlan } from './stair-layout';
import { getFreeWallSpans } from './wall-layout';
import type { WallSpan } from './wall-layout';

export function buildRailingSegment(
  context: BuildingContext,
  parent: Three.Group,
  length: number,
  height: number,
  railingType: BuildingParameters['railingType'],
  position: Coordinates,
  rotationY: number,
) {
  if (length <= 0.08 || height <= 0.12) return;
  const { addPart, materials } = context;
  const railingGroup = new Three.Group();
  railingGroup.position.set(position[0], position[1], position[2]);
  railingGroup.rotation.y = rotationY;
  parent.add(railingGroup);

  if (railingType === 'solid') {
    addPart(railingGroup, createBeveledBox(length, height, 0.14, 0.018), materials.wall, [0, height / 2, 0], [0, 0, 0], 'RailingWall', true, 0.5);
    addPart(railingGroup, createBeveledBox(length + 0.05, 0.075, 0.19, 0.015), materials.accent, [0, height + 0.025, 0], [0, 0, 0], 'RailingCap', false);
  } else if (railingType === 'glass') {

    addPart(railingGroup, new Three.BoxGeometry(length - 0.08, height - 0.12, 0.032), materials.balconyGlass, [0, height / 2, 0], [0, 0, 0], 'RailingGlass', false);

    addPart(railingGroup, createBeveledBox(length + 0.04, 0.055, 0.075, 0.012), materials.frame, [0, height, 0], [0, 0, 0], 'Handrail', false);

    const postCount = Math.max(2, Math.ceil(length / 1.8) + 1);
    for (let railIndex = 0; railIndex < postCount; railIndex++) {
      const partX = -length / 2 + 0.04 + ((length - 0.08) * railIndex) / (postCount - 1);
      addPart(railingGroup, createBeveledBox(0.05, height, 0.05, 0.008), materials.darkMetal, [partX, height / 2, 0], [0, 0, 0], 'RailPost', false);

      addPart(railingGroup, new Three.BoxGeometry(0.09, 0.06, 0.065), materials.metal, [partX, 0.18, 0], [0, 0, 0], 'GlassClampB', false);
      addPart(railingGroup, new Three.BoxGeometry(0.09, 0.06, 0.065), materials.metal, [partX, height - 0.16, 0], [0, 0, 0], 'GlassClampT', false);
    }
  } else {

    addPart(railingGroup, createBeveledBox(length + 0.04, 0.055, 0.07, 0.012), materials.frame, [0, height, 0], [0, 0, 0], 'Handrail', false);
    addPart(railingGroup, new Three.BoxGeometry(length, 0.045, 0.045), materials.frame, [0, 0.1, 0], [0, 0, 0], 'BotRail', false);
    const count = Math.max(3, Math.floor(length / 0.24));
    for (let railIndex = 0; railIndex <= count; railIndex++) {
      const barX = -length / 2 + (length * railIndex) / count;
      addPart(railingGroup, new Three.BoxGeometry(0.032, height, 0.032), materials.darkMetal, [barX, height / 2, 0], [0, 0, 0], 'RailBar', false);
    }
  }
}

export function buildBalcony(context: BuildingContext, floor: FloorPlacement, stair?: StairPlan) {
  const { parameters, materials, addPart, buildingGroup } = context;
  const { index: floorIndex, baseY } = floor;
  const balconyDepth = parameters.balconyDepth;
  const slabHeight = balconySlabHeight;
  const railingHeight = 0.88;

  const makeBalconyWing = (wing: BalconyWing) => {
    const { width: wingWidth, centerX, centerZ } = wing;
    const wingDepth = balconyDepth;
    const rotationY = wing.side === 'right' ? Math.PI / 2 : 0;
    const wingGroup = new Three.Group();
    wingGroup.position.set(centerX, baseY, centerZ);
    wingGroup.rotation.y = rotationY;
    buildingGroup.add(wingGroup);

    addPart(wingGroup, createBeveledBox(wingWidth, slabHeight, wingDepth, 0.02), materials.accent, [0, slabHeight / 2, wingDepth / 2], [0, 0, 0], `BalconySlab_${floorIndex}`);
    addPart(wingGroup, new Three.BoxGeometry(wingWidth - 0.14, balconyDeckThickness, wingDepth - 0.14), materials.woodAccent, [0, balconyDeckCenter, wingDepth / 2], [0, 0, 0], `BalconyDeck_${floorIndex}`, false, 1.1);

    const landingCenter = stair?.landing.usesBalcony && wing.side === stair.side
      ? stair.landing.wallCenter - getBalconyWallCenter(wing) : undefined;
    for (const { center, length } of splitRailingAtLanding(wingWidth, landingCenter)) {
      buildRailingSegment(context, wingGroup, length, railingHeight, parameters.railingType,
        [center, slabHeight, wingDepth - balconyRailingInset], 0);
    }
    for (const returnCenter of getBalconyRailReturnCenters(wing)) {
      buildRailingSegment(context, wingGroup, wingDepth, railingHeight, parameters.railingType,
        [returnCenter, slabHeight, wingDepth / 2], Math.PI / 2);
    }

    const plantCenter = -wingWidth / 2 + 0.32;
    const plantBlocksLanding = landingCenter !== undefined && Math.abs(plantCenter - landingCenter) < stairLandingDepth / 2 + 0.23;
    if (wingWidth > 1.8 && wingDepth >= 0.85 && !plantBlocksLanding) {
      const partX = plantCenter;
      const partZ = wingDepth - 0.32;
      addPart(wingGroup, new Three.CylinderGeometry(0.14, 0.1, 0.24, 8), materials.soil, [partX, slabHeight + 0.14, partZ], [0, 0, 0], 'BalconyPot', false);
      addPart(wingGroup, new Three.IcosahedronGeometry(0.18, 0), materials.lightFoliage, [partX, slabHeight + 0.36, partZ], [0.2, floorIndex, 0], 'BalconyPlant', false);
    }
  };

  for (const wing of getBalconyWings(floor, parameters)) makeBalconyWing(wing);
}

export function buildGroundDeck(context: BuildingContext, deckWidth: number) {
  const { parameters, materials, addPart, buildingGroup } = context;
  const { depth, foundationHeight } = parameters;
  const balconyDepth = parameters.balconyDepth;
  addPart(buildingGroup, createBeveledBox(deckWidth, foundationHeight, balconyDepth, 0.02), materials.woodAccent, [0, foundationHeight / 2, depth / 2 + balconyDepth / 2], [0, 0, 0], 'GroundDeck', true, 0.9);
  for (const side of [-1, 1]) {
    buildRailingSegment(context, buildingGroup, balconyDepth, 0.78, parameters.railingType,
      [side * (deckWidth / 2 - balconyRailingInset), foundationHeight, depth / 2 + balconyDepth / 2], Math.PI / 2);
  }
}

export function buildPenthouseRailing(context: BuildingContext, baseY: number, stair?: StairPlan) {
  const { buildingGroup, parameters: { width, depth, railingType } } = context;
  const railingHeight = 0.78;
  buildRailingSegment(context, buildingGroup, width - 0.16, railingHeight, railingType, [0, baseY, depth / 2 - 0.08], 0);
  buildRailingSegment(context, buildingGroup, width - 0.16, railingHeight, railingType, [0, baseY, -depth / 2 + 0.08], 0);
  for (const side of ['right', 'left'] as const) {
    const positionX = (width / 2 - 0.08) * (side === 'right' ? 1 : -1);
    const landing = stair?.landing.usesPenthouse && stair.side === side ? -stair.landingZ : undefined;
    for (const { center, length } of splitRailingAtLanding(depth - 0.16, landing)) {
      buildRailingSegment(context, buildingGroup, length, railingHeight, railingType, [positionX, baseY, -center], Math.PI / 2);
    }
  }
}

function splitRailingAtLanding(length: number, center: number | undefined) {
  if (center === undefined) return [{ center: 0, length }];
  const extent = length / 2;
  const gap: WallSpan = { left: center - stairLandingDepth / 2, right: center + stairLandingDepth / 2 };
  return getFreeWallSpans({ left: -extent, right: extent }, [gap], stairLandingClearance)
    .map(({ left, right }) => ({ center: (left + right) / 2, length: right - left }));
}
