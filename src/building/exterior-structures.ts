import * as Three from 'three';
import { createPlacedGroup, placeBeam, placeBox } from './architectural-parts';
import { getPorchLayout, getPorchStepCount, porchColumnCapWidth, porchDepth, porchStepDepth } from './facade-clearances';
import type { BuildingContext } from './parts';
import { stairLandingDepth } from './placement';
import { stairWidth } from './stair-layout';
import type { StairPlan } from './stair-layout';
import { buildRoutedStair } from './routed-stair';

export function buildPorch(context: BuildingContext, commercial: boolean, doorCenterX: number) {
  const { depth, foundationHeight, floorHeight } = context.parameters;
  const { width: porchWidth, entranceCenter, stepsWidth, columnCenters } = getPorchLayout(context.parameters, commercial, doorCenterX);
  const roofY = foundationHeight + floorHeight - 0.25;
  const porch = createPlacedGroup(context, [0, 0, depth / 2]);
  const { woodAccent, pavement, roof, frame, white } = porch.materials;
  placeBox(porch, 'PorchPlatform', pavement, [porchWidth, foundationHeight + 0.07, porchDepth],
    [0, (foundationHeight + 0.07) / 2, porchDepth / 2]);
  placeBox(porch, 'PorchDeck', woodAccent, [porchWidth, 0.045, porchDepth], [0, foundationHeight + 0.06, porchDepth / 2]);
  placeBox(porch, 'PorchRoof', roof, [porchWidth + 0.35, 0.15, porchDepth + 0.27],
    [0, roofY, porchDepth / 2], [0.1, 0, 0]);
  placeBox(porch, 'PorchFrontBeam', frame, [porchWidth + 0.18, 0.14, 0.21], [0, roofY - 0.16, porchDepth - 0.13]);

  for (const centerX of columnCenters) {
    const columnHeight = roofY - foundationHeight - 0.2;
    placeBox(porch, 'PorchColumn', white, [0.17, columnHeight, 0.17],
      [centerX, foundationHeight + columnHeight / 2, porchDepth - 0.15]);
    for (const level of [foundationHeight + 0.09, roofY - 0.25]) {
      placeBox(porch, 'PorchColumnCap', white, [porchColumnCapWidth, 0.12, porchColumnCapWidth], [centerX, level, porchDepth - 0.15]);
    }
  }
  const stepCount = getPorchStepCount(foundationHeight);
  for (let index = 0; index < stepCount; index++) {
    const height = foundationHeight * (stepCount - index) / stepCount;
    placeBox(porch, 'PorchStep', pavement, [stepsWidth, height, porchStepDepth],
      [entranceCenter, height / 2, porchDepth + porchStepDepth * (index + 0.5)]);
  }
}

export function buildExternalStair(context: BuildingContext, plan: StairPlan) {
  const { materials } = context;
  const { side, centerX, bridgeAnchor, landingZ, rise, direction, upperZ, lowerZ } = plan;
  const sign = side === 'right' ? 1 : -1;
  const innerX = centerX - sign * stairWidth / 2;
  const outerX = centerX + sign * stairWidth / 2;
  const rearZ = landingZ - direction * stairLandingDepth / 2;
  placeBox(context, 'ExternalStairTopLanding', materials.metal, [stairWidth, 0.1, stairLandingDepth],
    [centerX, rise - 0.05, landingZ]);
  const bridgeWidth = Math.abs(innerX - bridgeAnchor) + 0.04;
  placeBox(context, 'ExternalStairBridge', materials.darkMetal, [bridgeWidth, 0.09, stairLandingDepth],
    [(innerX + bridgeAnchor) / 2, rise - 0.045, landingZ]);
  for (const levelZ of [rearZ + direction * 0.08, upperZ - direction * 0.08]) {
    placeBox(context, 'ExternalStairPost', materials.frame, [0.11, rise, 0.11], [outerX - sign * 0.07, rise / 2, levelZ]);
  }
  if (plan.route) buildRoutedStair(context, plan, plan.route);
  else {
    placeBox(context, 'ExternalStairGroundLanding', materials.pavement, [stairWidth, 0.08, 0.92],
      [centerX, -0.04, lowerZ + direction * 0.46]);
    buildStairFlight(context, plan);
  }
  const railY = rise + 0.88;
  placeBeam(context, 'ExternalLandingRail', materials.darkMetal, [outerX, railY, rearZ], [outerX, railY, upperZ], 0.052);
  placeBeam(context, 'ExternalLandingRail', materials.darkMetal, [outerX, railY, rearZ], [bridgeAnchor, railY, rearZ], 0.052);
  if (bridgeWidth > 0.09) {
    placeBeam(context, 'ExternalLandingRail', materials.darkMetal, [innerX, railY, upperZ], [bridgeAnchor, railY, upperZ], 0.052);
  }
  for (const positionX of [outerX, bridgeAnchor]) {
    placeBox(context, 'ExternalLandingBaluster', materials.darkMetal, [0.048, 0.88, 0.048],
      [positionX, rise + 0.44, rearZ]);
  }
}

function buildStairFlight(context: BuildingContext, stair: StairPlan) {
  const { darkMetal, metal } = context.materials;
  const { centerX, rise, upperZ, lowerZ, direction, riserCount, treadDepth } = stair;
  const riser = rise / riserCount;
  for (let step = 1; step < riserCount; step++) {
    placeBox(context, 'ExternalStairTread', metal, [stairWidth, 0.065, treadDepth + 0.022],
      [centerX, rise - step * riser - 0.0325, upperZ + direction * (step - 0.5) * treadDepth]);
  }
  if (stair.layout === 'cantilever') {
    placeBeam(context, 'ExternalStairCenterSpine', darkMetal, [centerX, rise - 0.14, upperZ], [centerX, 0.05, lowerZ], 0.17);
  }
  for (const side of [-1, 1]) {
    const edgeX = centerX + side * stairWidth / 2;
    if (stair.layout !== 'cantilever') placeBeam(context, 'ExternalStairStringer', darkMetal,
      [edgeX, rise - 0.1, upperZ], [edgeX, 0.05, lowerZ], 0.1);
    placeBeam(context, 'ExternalStairHandrail', darkMetal, [edgeX, rise + 0.88, upperZ], [edgeX, 0.88, lowerZ], 0.055);
    for (const fraction of [0, 0.25, 0.5, 0.75, 1]) {
      const level = rise * (1 - fraction);
      placeBox(context, 'ExternalStairBaluster', darkMetal, [0.043, 0.91, 0.043],
        [edgeX, level + 0.425, Three.MathUtils.lerp(upperZ, lowerZ, fraction)]);
    }
  }
}

export const pergolaRafterOverhang = 0.22;
export const pergolaPlatformOverhang = 0.18;

export function buildPergola(context: BuildingContext, width: number, depth: number) {
  const { woodAccent, pavement, frame } = context.materials;
  const height = 2.15;
  placeBox(context, 'PergolaPlatform', pavement,
    [width + pergolaPlatformOverhang, 0.09, depth + pergolaPlatformOverhang], [0, 0.045, 0]);
  for (const side of [-1, 1]) {
    const postX = side * (width / 2 - 0.14);
    for (const end of [-1, 1]) {
      const postZ = end * (depth / 2 - 0.12);
      placeBox(context, 'PergolaPost', woodAccent, [0.14, height, 0.14], [postX, height / 2, postZ]);
      placeBox(context, 'PergolaPostFoot', frame, [0.17, 0.12, 0.17], [postX, 0.12, postZ]);
    }
    placeBox(context, 'PergolaBeam', woodAccent, [0.15, 0.19, depth + 0.13], [postX, height - 0.025, 0]);
  }
  const rafterCount = Math.max(4, Math.ceil(depth / 0.26));
  for (let index = 0; index < rafterCount; index++) {
    const positionZ = depth * ((index + 0.5) / rafterCount - 0.5);
    placeBox(context, 'PergolaRafter', woodAccent,
      [width + pergolaRafterOverhang, 0.13, 0.085], [0, height + 0.08, positionZ]);
  }
}
