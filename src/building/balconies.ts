import * as Three from 'three';
import { createBeveledBox } from './geometry';
import { buildMiteredRailingCap } from './mitered-railing';
import type { BuildingContext } from './parts';
import type { BuildingParameters } from '../model/parameters';
import type { Coordinates } from './geometry';
import type { FloorPlacement } from './parts';
import { balconyDeckCenter, balconyDeckThickness, balconyRailingInset, balconySlabHeight,
  getBalconyRailReturnCenters, stairLandingDepth } from './placement';
import type { BalconyWing } from './placement';
import { balconyRailingHeight, getBalconyLandingCenter, railingCaps, splitRailingAtLanding } from './railing-layout';
import type { StairPlan } from './stair-layout';
import type { WallOpenings } from './wall-layout';

export function buildRailingSegment(
  context: BuildingContext,
  parent: Three.Group,
  length: number,
  height: number,
  railingType: BuildingParameters['railingType'],
  position: Coordinates,
  rotationY: number, withCap = true,
) {
  if (length <= 0.08 || height <= 0.12) return;
  const { addPart, materials } = context;
  const railingGroup = new Three.Group();
  railingGroup.position.set(position[0], position[1], position[2]);
  railingGroup.rotation.y = rotationY;
  parent.add(railingGroup);

  const cap = railingCaps[railingType];
  if (railingType === 'solid') {
    addPart(railingGroup, createBeveledBox(length, height, 0.14, 0.018), materials.wall, [0, height / 2, 0], [0, 0, 0], 'RailingWall', true, 0.5);
    if (withCap) addPart(railingGroup, createBeveledBox(length + cap.extension, cap.height, cap.depth, 0.015), materials.accent, [0, height + cap.elevation, 0], [0, 0, 0], 'RailingCap', false);
  } else if (railingType === 'glass') {
    const glassWidth = Math.max(0.02, length - 0.08);
    addPart(railingGroup, new Three.BoxGeometry(glassWidth, height - 0.12, 0.032), materials.balconyGlass, [0, height / 2, 0], [0, 0, 0], 'RailingGlass', false);

    if (withCap) addPart(railingGroup, createBeveledBox(length + cap.extension, cap.height, cap.depth, 0.012), materials.frame, [0, height + cap.elevation, 0], [0, 0, 0], 'Handrail', false);

    const postCount = Math.max(2, Math.ceil(length / 1.8) + 1);
    for (let railIndex = 0; railIndex < postCount; railIndex++) {
      const partX = -length / 2 + 0.04 + ((length - 0.08) * railIndex) / (postCount - 1);
      addPart(railingGroup, createBeveledBox(0.05, height, 0.05, 0.008), materials.darkMetal, [partX, height / 2, 0], [0, 0, 0], 'RailPost', false);

      addPart(railingGroup, new Three.BoxGeometry(0.09, 0.06, 0.065), materials.metal, [partX, 0.18, 0], [0, 0, 0], 'GlassClampB', false);
      addPart(railingGroup, new Three.BoxGeometry(0.09, 0.06, 0.065), materials.metal, [partX, height - 0.16, 0], [0, 0, 0], 'GlassClampT', false);
    }
  } else if (railingType === 'wood') {
    if (withCap) addPart(railingGroup, createBeveledBox(length + cap.extension, cap.height, cap.depth, 0.014), materials.woodAccent, [0, height + cap.elevation, 0], [0, 0, 0], 'WoodHandrail', false);
    const postCount = Math.max(2, Math.ceil(length / 1.4) + 1);
    for (let postIndex = 0; postIndex < postCount; postIndex++) {
      const postX = -length / 2 + 0.04 + ((length - 0.08) * postIndex) / (postCount - 1);
      addPart(railingGroup, createBeveledBox(0.075, height, 0.075, 0.01), materials.woodAccent, [postX, height / 2, 0], [0, 0, 0], 'WoodRailPost', false);
    }
    for (let slat = 0; slat < 4; slat++) {
      const slatY = 0.16 + ((height - 0.28) * slat) / 3;
      addPart(railingGroup, createBeveledBox(Math.max(0.04, length - 0.04), 0.08, 0.032, 0.006), materials.woodAccent, [0, slatY, 0], [0, 0, 0], `WoodRailSlat_${slat}`, false);
    }
  } else if (railingType === 'ornate') {
    if (withCap) addPart(railingGroup, createBeveledBox(length + cap.extension, cap.height, cap.depth, 0.012), materials.darkMetal, [0, height + cap.elevation, 0], [0, 0, 0], 'OrnateHandrail', false);
    addPart(railingGroup, new Three.BoxGeometry(length, 0.045, 0.045), materials.darkMetal, [0, 0.1, 0], [0, 0, 0], 'OrnateBotRail', false);
    addPart(railingGroup, new Three.BoxGeometry(length, 0.036, 0.04), materials.darkMetal, [0, height - 0.18, 0], [0, 0, 0], 'OrnateUpperBand', false);
    const count = Math.max(3, Math.floor(length / 0.22));
    for (let railIndex = 0; railIndex <= count; railIndex++) {
      const barX = -length / 2 + (length * railIndex) / count;
      addPart(railingGroup, new Three.BoxGeometry(0.028, height, 0.028), materials.darkMetal, [barX, height / 2, 0], [0, 0, 0], 'OrnateBar', false);
      if (railIndex < count && length / count > 0.15) {
        const midX = barX + (length / count) / 2;
        addPart(railingGroup, new Three.TorusGeometry(0.058, 0.014, 6, 12), materials.darkMetal, [midX, height - 0.09, 0], [0, 0, 0], 'OrnateRing', false);
      }
    }
  } else if (railingType === 'cable') {
    if (withCap) addPart(railingGroup, createBeveledBox(length + cap.extension, cap.height, cap.depth, 0.01), materials.frame, [0, height + cap.elevation, 0], [0, 0, 0], 'CableHandrail', false);
    const postCount = Math.max(2, Math.ceil(length / 1.5) + 1);
    for (let postIndex = 0; postIndex < postCount; postIndex++) {
      const postX = -length / 2 + 0.035 + ((length - 0.07) * postIndex) / (postCount - 1);
      addPart(railingGroup, createBeveledBox(0.046, height, 0.046, 0.008), materials.darkMetal, [postX, height / 2, 0], [0, 0, 0], 'CablePost', false);
    }
    for (let cable = 0; cable < 5; cable++) {
      const cableY = 0.14 + ((height - 0.26) * cable) / 4;
      addPart(railingGroup, new Three.CylinderGeometry(0.008, 0.008, Math.max(0.04, length - 0.04), 6), materials.metal, [0, cableY, 0], [0, 0, Math.PI / 2], `RailCable_${cable}`, false);
    }
  } else {

    if (withCap) addPart(railingGroup, createBeveledBox(length + cap.extension, cap.height, cap.depth, 0.012), materials.frame, [0, height + cap.elevation, 0], [0, 0, 0], 'Handrail', false);
    addPart(railingGroup, new Three.BoxGeometry(length, 0.045, 0.045), materials.frame, [0, 0.1, 0], [0, 0, 0], 'BotRail', false);
    const count = Math.max(3, Math.floor(length / 0.24));
    for (let railIndex = 0; railIndex <= count; railIndex++) {
      const barX = -length / 2 + (length * railIndex) / count;
      addPart(railingGroup, new Three.BoxGeometry(0.032, height, 0.032), materials.darkMetal, [barX, height / 2, 0], [0, 0, 0], 'RailBar', false);
    }
  }
}
export function buildBalcony(
  context: BuildingContext, floor: FloorPlacement, wings: readonly BalconyWing[], openings: WallOpenings, stair?: StairPlan,
) {
  const { parameters, materials, addPart, buildingGroup } = context;
  const { index: floorIndex, baseY } = floor;
  const balconyDepth = parameters.balconyDepth;
  const slabHeight = balconySlabHeight;
  const railingHeight = balconyRailingHeight;

  const makeBalconyWing = (wing: BalconyWing) => {
    const { width: wingWidth, centerX, centerZ, rotationY, wallCenter } = wing;
    const wingDepth = balconyDepth;
    const wingGroup = new Three.Group();
    wingGroup.position.set(centerX, baseY, centerZ);
    wingGroup.rotation.y = rotationY;
    buildingGroup.add(wingGroup);

    addPart(wingGroup, createBeveledBox(wingWidth, slabHeight, wingDepth, 0.02), materials.accent, [0, slabHeight / 2, wingDepth / 2], [0, 0, 0], `BalconySlab_${floorIndex}`);
    addPart(wingGroup, new Three.BoxGeometry(wingWidth - 0.14, balconyDeckThickness, wingDepth - 0.14), materials.woodAccent, [0, balconyDeckCenter, wingDepth / 2], [0, 0, 0], `BalconyDeck_${floorIndex}`, false, 1.1);

    const landingCenter = getBalconyLandingCenter(wing, stair);
    const useMiteredCap = parameters.architecture?.railingJoin === 'mitered';
    const outerDepth = wingDepth - balconyRailingInset;
    const returnCenters = getBalconyRailReturnCenters(wing);
    for (const { center, length } of splitRailingAtLanding(wingWidth, landingCenter)) {
      buildRailingSegment(context, wingGroup, length, railingHeight, parameters.railingType,
        [center, slabHeight, outerDepth], 0, !useMiteredCap);
      if (useMiteredCap && length > 0.08) {
        const left = center - length / 2;
        const right = center + length / 2;
        const leftReturn = returnCenters.find(position => Math.abs(position - left) <= balconyRailingInset + 0.000001);
        const rightReturn = returnCenters.find(position => Math.abs(position - right) <= balconyRailingInset + 0.000001);
        const path = [
          ...(leftReturn === undefined ? [] : [[leftReturn, 0] as const]),
          [leftReturn ?? left, outerDepth] as const, [rightReturn ?? right, outerDepth] as const,
          ...(rightReturn === undefined ? [] : [[rightReturn, 0] as const]),
        ];
        buildMiteredRailingCap(context, wingGroup, path, slabHeight + railingHeight);
      }
    }
    for (const returnCenter of returnCenters) {
      buildRailingSegment(context, wingGroup, wingDepth, railingHeight, parameters.railingType,
        [returnCenter, slabHeight, wingDepth / 2], Math.PI / 2, !useMiteredCap);
    }

    const plantCenter = -wingWidth / 2 + 0.32;
    const plantBlocksLanding = landingCenter !== undefined && Math.abs(plantCenter - landingCenter) < stairLandingDepth / 2 + 0.23;
    const plantPosition = wallCenter + plantCenter;
    const blocksDoor = parameters.balconySides && openings[wing.side].some(opening => opening.kind === 'balcony'
      && plantPosition + 0.26 > opening.left && plantPosition - 0.26 < opening.right);
    if (wingWidth > 1.8 && wingDepth >= 0.85 && !plantBlocksLanding && !blocksDoor) {
      const partX = plantCenter;
      const partZ = wingDepth - 0.32;
      addPart(wingGroup, new Three.CylinderGeometry(0.14, 0.1, 0.24, 8), materials.soil, [partX, slabHeight + 0.14, partZ], [0, 0, 0], 'BalconyPot', false);
      addPart(wingGroup, new Three.IcosahedronGeometry(0.18, 0), materials.lightFoliage, [partX, slabHeight + 0.36, partZ], [0.2, floorIndex, 0], 'BalconyPlant', false);
    }

    if (parameters.architecture?.hasBalconyPlanters && wingWidth >= 1.6) {
      const planterWidth = Math.min(1.1, wingWidth * 0.42);
      const planterY = slabHeight + railingHeight - 0.08;
      const planterZ = outerDepth + 0.12;
      addPart(wingGroup, createBeveledBox(planterWidth, 0.18, 0.2, 0.012), materials.woodAccent, [0, planterY, planterZ], [0, 0, 0], 'BalconyRailPlanter', false);
      addPart(wingGroup, new Three.BoxGeometry(planterWidth - 0.05, 0.05, 0.15), materials.soil, [0, planterY + 0.075, planterZ], [0, 0, 0], 'BalconyRailPlanterSoil', false);
      const bushCount = Math.max(2, Math.round(planterWidth / 0.28));
      for (let idx = 0; idx < bushCount; idx++) {
        const bx = -planterWidth / 2 + 0.14 + ((planterWidth - 0.28) * idx) / Math.max(1, bushCount - 1);
        addPart(wingGroup, new Three.IcosahedronGeometry(0.11, 0), idx % 2 === 0 ? materials.lightFoliage : materials.brightFoliage, [bx, planterY + 0.15, planterZ], [0.15, idx * 0.7, 0], 'BalconyPlanterFoliage', false);
        addPart(wingGroup, new Three.IcosahedronGeometry(0.045, 0), idx % 2 === 0 ? materials.pinkFlower : materials.yellowFlower, [bx, planterY + 0.22, planterZ + 0.03], [0, 0, 0], 'BalconyPlanterFlower', false);
      }
    }
  };

  for (const wing of wings) makeBalconyWing(wing);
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
  const useMiteredCap = context.parameters.architecture?.railingJoin === 'mitered';
  const halfWidth = width / 2 - 0.08;
  const halfDepth = depth / 2 - 0.08;
  buildRailingSegment(context, buildingGroup, width - 0.16, railingHeight, railingType, [0, baseY, halfDepth], 0, !useMiteredCap);
  buildRailingSegment(context, buildingGroup, width - 0.16, railingHeight, railingType, [0, baseY, -halfDepth], 0, !useMiteredCap);
  for (const side of ['right', 'left'] as const) {
    const positionX = (width / 2 - 0.08) * (side === 'right' ? 1 : -1);
    const landing = stair?.landing.usesPenthouse && stair.side === side ? -stair.landingZ : undefined;
    for (const { center, length } of splitRailingAtLanding(depth - 0.16, landing)) {
      buildRailingSegment(context, buildingGroup, length, railingHeight, railingType, [positionX, baseY, -center], Math.PI / 2, !useMiteredCap);
    }
  }
  if (useMiteredCap) {
    const top = baseY + railingHeight;
    if (!stair?.landing.usesPenthouse) {
      buildMiteredRailingCap(context, buildingGroup, [[-halfWidth, -halfDepth], [halfWidth, -halfDepth],
        [halfWidth, halfDepth], [-halfWidth, halfDepth]], top, true);
    } else {
      const side = stair.side === 'right' ? 1 : -1;
      const span = splitRailingAtLanding(halfDepth * 2, stair.landingZ);
      const minimum = span[0] ? span[0].center + span[0].length / 2 : -halfDepth;
      const maximum = span[1] ? span[1].center - span[1].length / 2 : halfDepth;
      buildMiteredRailingCap(context, buildingGroup, [[side * halfWidth, minimum], [side * halfWidth, -halfDepth],
        [-side * halfWidth, -halfDepth], [-side * halfWidth, halfDepth], [side * halfWidth, halfDepth],
        [side * halfWidth, maximum]], top);
    }
  }
}
