import { Matrix4, Vector2 } from 'three';
import polygonClipping from 'polygon-clipping';
import type { Pair, Polygon } from 'polygon-clipping';
import type { ArchitectureOptions } from '../model/architecture';
import type { BuildingParameters } from '../model/parameters';
import { createPlacedGroup, placeBox } from './architectural-parts';
import type { BuildingContext } from './parts';
import { createWindowProfile, extrudeWindowProfile } from './window-profiles';

const minimumHingeDepth = 0.205;
const openAngle = Math.PI * 6 / 7;
const louverSlope = 0.33;

type ShutterMode = ArchitectureOptions['shutters'];
type WindowType = BuildingParameters['windowType'];

function getEffectiveSize(type: WindowType, width: number, height: number) {
  const diameter = Math.min(width, height);
  return type === 'round' ? { width: diameter, height: diameter } : { width, height };
}

function getShutterHingeDepth(type: WindowType, frameThickness: number) {
  // The rounded trim can project past the standard hinge position at larger thicknesses.
  return type === 'round' ? Math.max(minimumHingeDepth, 0.12 + frameThickness * 0.72) : minimumHingeDepth;
}

export function getShutterProjection(type: WindowType, width: number, height: number, mode: ShutterMode, frameThickness: number) {
  if (mode === 'none') return 0.18;
  const hingeDepth = getShutterHingeDepth(type, frameThickness);
  if (mode === 'closed') return hingeDepth + 0.06;
  return hingeDepth + 0.06 + Math.sin(openAngle) * getEffectiveSize(type, width, height).width / 2;
}

export function buildShutters(context: BuildingContext, type: WindowType, width: number, height: number, mode: ShutterMode) {
  if (mode === 'none') return;
  const size = getEffectiveSize(type, width, height);
  const halfWidth = size.width / 2;
  const halfHeight = size.height / 2;
  const hingeDepth = getShutterHingeDepth(type, context.parameters.windowFrame);
  const railWidth = Math.min(0.047, size.width * 0.12, size.height * 0.13);
  const outside = createWindowProfile(type, width, height, -0.007);
  const inside = createWindowProfile(type, width, height, -0.007 - railWidth);
  for (const side of [-1, 1]) {
    const hingeX = side * halfWidth;
    const leaf = createPlacedGroup(context, [hingeX, 0, hingeDepth], mode === 'open' ? side * openAngle : 0);
    const trimEdge = side * 0.008;
    const innerEdge = side * (0.008 + railWidth);
    const boundary = clipProfile(outside, side, trimEdge, halfWidth, -halfHeight, halfHeight);
    const opening = clipProfile(inside, side, innerEdge, halfWidth, -halfHeight, halfHeight);
    if (boundary.length < 3 || opening.length < 3) continue;

    addLeafPart(leaf, 'ShutterFrame', extrudeWindowProfile(boundary, 0.057, opening), hingeX);
    buildLouvers(leaf, opening, halfHeight, hingeX);
    placeBox(leaf, 'ShutterHinge', context.materials.darkMetal,
      [0.036, Math.min(0.11, size.height * 0.28), 0.035], [-side * 0.02, 0, 0.029]);
  }
}

function buildLouvers(context: BuildingContext, opening: readonly Vector2[], halfHeight: number, hingeX: number) {
  const count = Math.max(4, Math.ceil(halfHeight * 2 / 0.13));
  const pitch = halfHeight * 2 / count;
  const halfSlat = pitch * 0.46;
  const minimumX = Math.min(...opening.map(point => point.x));
  const maximumX = Math.max(...opening.map(point => point.x));
  for (let index = 0; index < count; index++) {
    const centerY = -halfHeight + (index + 0.5) * pitch;
    const contour = intersectBand(opening, minimumX, maximumX, centerY - halfSlat, centerY + halfSlat);
    if (contour.length < 3) continue;
    const geometry = extrudeWindowProfile(contour, 0.024);
    geometry.applyMatrix4(new Matrix4().set(
      1, 0, 0, 0,
      0, 1, 0, 0,
      0, louverSlope, 1, -centerY * louverSlope,
      0, 0, 0, 1,
    ));
    addLeafPart(context, 'ShutterLouver', geometry, hingeX);
  }
}

function clipProfile(contour: readonly Vector2[], side: number, centerEdge: number, halfWidth: number, bottom: number, top: number) {
  return side < 0 ? intersectBand(contour, -halfWidth, centerEdge, bottom, top)
    : intersectBand(contour, centerEdge, halfWidth, bottom, top);
}

function intersectBand(contour: readonly Vector2[], left: number, right: number, bottom: number, top: number) {
  const polygon: Polygon = [contour.map(({ x, y }): Pair => [x, y])];
  const [intersection] = polygonClipping.intersection(polygon, [[[left, bottom], [right, bottom], [right, top], [left, top]]]);
  return intersection?.[0]?.slice(0, -1).map(([x, y]) => new Vector2(x, y)) ?? [];
}

function addLeafPart(context: BuildingContext, name: string, geometry: ReturnType<typeof extrudeWindowProfile>, hingeX: number) {
  context.addPart(context.buildingGroup, geometry.translate(-hingeX, 0, 0), context.materials.woodAccent,
    undefined, undefined, name);
}
